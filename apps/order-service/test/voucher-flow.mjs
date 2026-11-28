import assert from 'node:assert/strict';

const base = process.env.API_URL ?? 'http://localhost:3000';
const password = '123456';
const stamp = Date.now();
const startsAt = new Date(Date.now() - 60_000).toISOString();
const endsAt = new Date(Date.now() + 86_400_000).toISOString();

async function raw(path, { token, ...options } = {}) {
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      'content-type': 'application/json',
      ...(token && { authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

async function request(path, { expected = 200, ...options } = {}) {
  const result = await raw(path, options);
  assert.equal(result.status, expected, `${options.method ?? 'GET'} ${path}: ${result.status} ${JSON.stringify(result.body)}`);
  return result.body;
}

const login = async (email) => (await request('/auth/login', {
  method: 'POST', body: JSON.stringify({ email, password }),
})).accessToken;

function subject(token) {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).sub;
}

async function buyer(label) {
  const email = `voucher-${label}-${stamp}@test.com`;
  await request('/auth/register', { method: 'POST', expected: 201, body: JSON.stringify({ email, password }) });
  const token = await login(email);
  const address = await request('/auth/addresses', {
    token, method: 'POST', expected: 201,
    body: JSON.stringify({
      recipient: `Buyer ${label}`, phone: '0901234567', province: 'Hồ Chí Minh',
      district: 'Quận 1', ward: 'Bến Nghé', street: `Voucher ${label}`,
    }),
  });
  return { token, addressId: address.id };
}

const voucherBody = (code, type, value, extra = {}) => ({
  code, type, value, minOrder: 0, startsAt, endsAt, usageLimit: 10, ...extra,
});

async function buyNow(user, productId, code, sellerId, expected = 201) {
  return request('/orders', {
    token: user.token, method: 'POST', expected,
    body: JSON.stringify({
      addressId: user.addressId,
      buyNow: { productId, quantity: 1 },
      vouchers: code ? [{ sellerId, code }] : [],
    }),
  });
}

let sellerToken;
let adminToken;
let product;
const sellerVouchers = [];
const adminVouchers = [];

try {
  sellerToken = await login('seller@test.com');
  adminToken = await login('admin@test.com');
  const sellerId = subject(sellerToken);
  product = await request('/products', {
    token: sellerToken, method: 'POST', expected: 201,
    body: JSON.stringify({ name: `Voucher E2E ${stamp}`, price: 100000, stock: 30 }),
  });

  const createVoucher = async (token, body, bucket) => {
    const voucher = await request('/vouchers', { token, method: 'POST', expected: 201, body: JSON.stringify(body) });
    bucket.push(voucher.id);
    return voucher;
  };

  const amount = await createVoucher(sellerToken, voucherBody(`AMT${stamp}`.slice(-20), 'AMOUNT', 10000, { minOrder: 50000 }), sellerVouchers);
  const percent = await createVoucher(sellerToken, voucherBody(`PCT${stamp}`.slice(-20), 'PERCENT', 10, { maxDiscount: 5000 }), sellerVouchers);
  const freeship = await createVoucher(sellerToken, voucherBody(`SHP${stamp}`.slice(-20), 'FREESHIP', 50000), sellerVouchers);
  const market = await createVoucher(adminToken, voucherBody(`MKT${stamp}`.slice(-20), 'AMOUNT', 7000), adminVouchers);
  const minimum = await createVoucher(sellerToken, voucherBody(`MIN${stamp}`.slice(-20), 'AMOUNT', 1000, { minOrder: 200000 }), sellerVouchers);
  const lastSlot = await createVoucher(sellerToken, voucherBody(`ONE${stamp}`.slice(-20), 'AMOUNT', 2000, { usageLimit: 1 }), sellerVouchers);

  const amountBuyer = await buyer('amount');
  const available = await request(`/vouchers/available?sellerId=${sellerId}&subtotal=100000&shippingFee=30000`, { token: amountBuyer.token });
  assert.equal(available.find((v) => v.id === amount.id).discount, 10000);
  assert.match(available.find((v) => v.id === minimum.id).error, /tối thiểu/i);

  const amountOrder = (await buyNow(amountBuyer, product.id, amount.code, sellerId))[0];
  assert.equal(Number(amountOrder.discount), 10000);
  assert.equal(Number(amountOrder.shippingDiscount), 0);
  assert.equal(Number(amountOrder.total), 120000);
  await buyNow(amountBuyer, product.id, amount.code, sellerId, 409);

  await request(`/orders/${amountOrder.id}/status`, {
    token: sellerToken, method: 'PATCH',
    body: JSON.stringify({ status: 'CANCELLED' }),
  });
  const reusedAfterCancel = (await buyNow(amountBuyer, product.id, amount.code, sellerId))[0];
  assert.equal(reusedAfterCancel.voucherCode, amount.code);

  const percentOrder = (await buyNow(await buyer('percent'), product.id, percent.code, sellerId))[0];
  assert.equal(Number(percentOrder.discount), 5000);
  assert.equal(Number(percentOrder.total), 125000);

  const freeshipOrder = (await buyNow(await buyer('freeship'), product.id, freeship.code, sellerId))[0];
  assert.equal(Number(freeshipOrder.shippingDiscount), 30000);
  assert.equal(Number(freeshipOrder.total), 100000);

  const marketOrder = (await buyNow(await buyer('market'), product.id, market.code, sellerId))[0];
  assert.equal(Number(marketOrder.discount), 7000);
  assert.equal(Number(marketOrder.total), 123000);

  await buyNow(await buyer('minimum'), product.id, minimum.code, sellerId, 400);

  const concurrentBuyers = await Promise.all([buyer('race-a'), buyer('race-b')]);
  const race = await Promise.all(concurrentBuyers.map((user) => raw('/orders', {
    token: user.token, method: 'POST',
    body: JSON.stringify({
      addressId: user.addressId,
      buyNow: { productId: product.id, quantity: 1 },
      vouchers: [{ sellerId, code: lastSlot.code }],
    }),
  })));
  assert.deepEqual(race.map((r) => r.status).sort(), [201, 409]);

  console.log('10.5 E2E PASS: shop amount/percent/freeship, MarketHub, minimum, one-use, cancel release, atomic last slot');
} finally {
  for (const id of sellerVouchers) {
    if (sellerToken) await raw(`/vouchers/${id}`, { token: sellerToken, method: 'DELETE' });
  }
  for (const id of adminVouchers) {
    if (adminToken) await raw(`/vouchers/${id}`, { token: adminToken, method: 'DELETE' });
  }
  if (sellerToken && product) await raw(`/products/${product.id}`, { token: sellerToken, method: 'DELETE' });
}
