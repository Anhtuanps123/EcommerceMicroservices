import { createHmac, timingSafeEqual } from 'node:crypto';

// Kết quả chuẩn hoá từ cổng: PAID / FAILED (huỷ, lỗi) / PENDING (chưa có kết quả)
export interface GatewayResult {
  txnRef: string;
  amount: number;
  status: 'PAID' | 'FAILED' | 'PENDING';
  providerTxn?: string;
  message?: string;
}

export interface VnpayConfig { tmnCode: string; hashSecret: string; payUrl: string; apiUrl: string }
export interface MomoConfig { partnerCode: string; accessKey: string; secretKey: string; endpoint: string }

const hmac = (algorithm: 'sha256' | 'sha512', key: string, data: string) => createHmac(algorithm, key).update(data).digest('hex');
const sameHex = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a.toLowerCase()), Buffer.from(b.toLowerCase()));

// yyyyMMddHHmmss giờ Việt Nam (GMT+7), định dạng VNPay
export const vnpDate = (date: Date) => new Date(date.getTime() + 7 * 3600_000).toISOString().replace(/\D/g, '').slice(0, 14);

// --- VNPay (v2.1.0, HMAC-SHA512 trên chuỗi tham số đã sort + encode như code mẫu VNPay) ---
const vnpQuery = (params: Record<string, string>) =>
  Object.keys(params).sort().map((key) => `${key}=${encodeURIComponent(params[key]).replace(/%20/g, '+')}`).join('&');

export function vnpayPayUrl(config: VnpayConfig, input: { txnRef: string; amount: number; info: string; returnUrl: string; ip: string; createdAt: Date; expiresAt: Date }) {
  const query = vnpQuery({
    vnp_Version: '2.1.0', vnp_Command: 'pay', vnp_TmnCode: config.tmnCode, vnp_Amount: String(input.amount * 100), vnp_CurrCode: 'VND',
    vnp_TxnRef: input.txnRef, vnp_OrderInfo: input.info, vnp_OrderType: 'other', vnp_Locale: 'vn', vnp_ReturnUrl: input.returnUrl,
    vnp_IpAddr: input.ip, vnp_CreateDate: vnpDate(input.createdAt), vnp_ExpireDate: vnpDate(input.expiresAt),
  });
  return `${config.payUrl}?${query}&vnp_SecureHash=${hmac('sha512', config.hashSecret, query)}`;
}

// Return URL / IPN: sai chữ ký → null
export function vnpayVerify(config: VnpayConfig, params: Record<string, string>): GatewayResult | null {
  const { vnp_SecureHash: hash, vnp_SecureHashType: _type, ...rest } = params;
  const signed = Object.fromEntries(Object.entries(rest).filter(([key]) => key.startsWith('vnp_')));
  if (!hash || !sameHex(hash, hmac('sha512', config.hashSecret, vnpQuery(signed)))) return null;
  const paid = params.vnp_ResponseCode === '00' && params.vnp_TransactionStatus === '00';
  return { txnRef: params.vnp_TxnRef, amount: Number(params.vnp_Amount) / 100, status: paid ? 'PAID' : 'FAILED', providerTxn: params.vnp_TransactionNo, message: `VNPay ${params.vnp_ResponseCode}` };
}

// Tra cứu giao dịch (querydr) khi không nhận được IPN; gọi thẳng HTTPS tới VNPay
export async function vnpayQuery(config: VnpayConfig, input: { txnRef: string; createdAt: Date; ip: string }): Promise<GatewayResult> {
  const body = {
    vnp_RequestId: `${input.txnRef.slice(0, 20)}${Date.now()}`, vnp_Version: '2.1.0', vnp_Command: 'querydr', vnp_TmnCode: config.tmnCode,
    vnp_TxnRef: input.txnRef, vnp_OrderInfo: `Tra cuu ${input.txnRef}`, vnp_TransactionDate: vnpDate(input.createdAt), vnp_CreateDate: vnpDate(new Date()), vnp_IpAddr: input.ip,
  };
  const data = [body.vnp_RequestId, body.vnp_Version, body.vnp_Command, body.vnp_TmnCode, body.vnp_TxnRef, body.vnp_TransactionDate, body.vnp_CreateDate, body.vnp_IpAddr, body.vnp_OrderInfo].join('|');
  const response = await fetch(config.apiUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, vnp_SecureHash: hmac('sha512', config.hashSecret, data) }), signal: AbortSignal.timeout(10_000) });
  const result = await response.json() as Record<string, string>;
  // 00 + 00: đã trả; 01: chưa hoàn tất; còn lại coi là thất bại
  const status = result.vnp_ResponseCode !== '00' || result.vnp_TransactionStatus === '01' ? 'PENDING' : result.vnp_TransactionStatus === '00' ? 'PAID' : 'FAILED';
  return { txnRef: input.txnRef, amount: Number(result.vnp_Amount ?? 0) / 100, status, providerTxn: result.vnp_TransactionNo, message: `VNPay query ${result.vnp_ResponseCode}/${result.vnp_TransactionStatus}` };
}

// --- MoMo (v2, HMAC-SHA256 trên chuỗi key=value theo thứ tự tài liệu) ---
const momoSign = (config: MomoConfig, fields: Record<string, string | number>) =>
  hmac('sha256', config.secretKey, Object.keys(fields).sort().map((key) => `${key}=${fields[key]}`).join('&'));

async function momoCall<T>(config: MomoConfig, path: string, body: object) {
  const response = await fetch(`${config.endpoint}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
  return response.json() as Promise<T>;
}

export async function momoCreate(config: MomoConfig, input: { txnRef: string; amount: number; info: string; redirectUrl: string; ipnUrl: string }) {
  const fields = { accessKey: config.accessKey, amount: input.amount, extraData: '', ipnUrl: input.ipnUrl, orderId: input.txnRef, orderInfo: input.info, partnerCode: config.partnerCode, redirectUrl: input.redirectUrl, requestId: input.txnRef, requestType: 'payWithMethod' };
  const { accessKey: _key, ...body } = fields;
  const result = await momoCall<{ resultCode: number; message: string; payUrl?: string }>(config, '/v2/gateway/api/create', { ...body, lang: 'vi', autoCapture: true, signature: momoSign(config, fields) });
  if (result.resultCode !== 0 || !result.payUrl) throw new Error(`MoMo ${result.resultCode}: ${result.message}`);
  return result.payUrl;
}

// Redirect / IPN: sai chữ ký → null; resultCode 0 = thành công, 1000 / 7000 = đang xử lý
export function momoVerify(config: MomoConfig, params: Record<string, string | number>): GatewayResult | null {
  const keys = ['amount', 'extraData', 'message', 'orderId', 'orderInfo', 'orderType', 'partnerCode', 'payType', 'requestId', 'responseTime', 'resultCode', 'transId'];
  const fields = Object.fromEntries([['accessKey', config.accessKey], ...keys.map((key) => [key, params[key] ?? ''])]);
  if (typeof params.signature !== 'string' || !sameHex(params.signature, momoSign(config, fields))) return null;
  return momoResult(params);
}

export async function momoQuery(config: MomoConfig, txnRef: string): Promise<GatewayResult> {
  const fields = { accessKey: config.accessKey, orderId: txnRef, partnerCode: config.partnerCode, requestId: txnRef };
  const result = await momoCall<Record<string, string | number>>(config, '/v2/gateway/api/query', { partnerCode: config.partnerCode, requestId: txnRef, orderId: txnRef, lang: 'vi', signature: momoSign(config, fields) });
  return momoResult(result);
}

function momoResult(params: Record<string, string | number>): GatewayResult {
  const code = Number(params.resultCode);
  return { txnRef: String(params.orderId), amount: Number(params.amount ?? 0), status: code === 0 ? 'PAID' : [1000, 7000, 7002].includes(code) ? 'PENDING' : 'FAILED', providerTxn: params.transId ? String(params.transId) : undefined, message: `MoMo ${code}: ${params.message ?? ''}` };
}
