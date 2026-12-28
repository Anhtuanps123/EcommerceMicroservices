// Gọi API MarketHub qua Gateway (dùng chung cho các script import)
export const API = process.env.API_URL ?? 'http://localhost:3000';
export const PASSWORD = '123456';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function call(method, path, token, body, form) {
  for (;;) {
    const res = await fetch(API + path, {
      method,
      headers: { ...(!form && body && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) },
      body: form ?? (body && JSON.stringify(body)),
    });
    // Rate limit Gateway → chờ theo Retry-After rồi gửi lại
    if (res.status === 429) {
      await sleep(Number(res.headers.get('retry-after') ?? 5) * 1000);
      continue;
    }
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${JSON.stringify(data?.message ?? data)}`);
    return data;
  }
}

export const login = async (email, password = PASSWORD) => (await call('POST', '/auth/login', null, { email, password })).accessToken;

// Đăng ký (đã có thì bỏ qua) → đăng nhập → lên SELLER nếu cần
export async function seller(email, fullName) {
  await call('POST', '/auth/register', null, { email, password: PASSWORD, fullName }).catch((e) => {
    if (!e.message.includes('409')) throw e;
  });
  const token = await login(email);
  const me = await call('GET', '/auth/me', token);
  return { id: me.id, token: me.role === 'SELLER' ? token : (await call('POST', '/auth/become-seller', token)).accessToken };
}

// Tên sp đã có của shop
export async function productNames(sellerId) {
  const names = new Set();
  for (let page = 1; ; page++) {
    const { items, total } = await call('GET', `/products?sellerId=${sellerId}&limit=100&page=${page}`);
    items.forEach((p) => names.add(p.name));
    if (page * 100 >= total) return names;
  }
}

// Tải tối đa 9 ảnh → upload /media/images → url MarketHub
export async function uploadImages(urls, token) {
  const form = new FormData();
  for (const [i, url] of urls.slice(0, 9).entries()) {
    const res = await fetch(url).catch(() => null);
    if (res?.ok) form.append('files', new Blob([await res.arrayBuffer()], { type: res.headers.get('content-type') ?? 'image/jpeg' }), `${i}.jpg`);
  }
  return form.has('files') ? (await call('POST', '/media/images', token, null, form)).urls : [];
}
