import assert from 'node:assert/strict';

const base = process.env.API_URL ?? 'http://localhost:3000';
const password = '123456';
const stamp = Date.now();

async function request(path, { token, expected = 200, ...options } = {}) {
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      'content-type': 'application/json',
      ...(token && { authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  assert.equal(response.status, expected, `${options.method ?? 'GET'} ${path}: ${response.status} ${text}`);
  return body;
}

const login = (email) => request('/auth/login', {
  method: 'POST', expected: 200, body: JSON.stringify({ email, password }),
});

let sellerToken;
let productA;
let productB;

try {
  sellerToken = (await login('seller@test.com')).accessToken;
  const email = `cart-selection-${stamp}@test.com`;
  await request('/auth/register', {
    method: 'POST', expected: 201, body: JSON.stringify({ email, password }),
  });
  const buyerToken = (await login(email)).accessToken;
  const address = await request('/auth/addresses', {
    token: buyerToken,
    method: 'POST',
    expected: 201,
    body: JSON.stringify({
      recipient: 'Buyer 10.3', phone: '0901234567', province: 'Hồ Chí Minh',
      district: 'Quận 1', ward: 'Bến Nghé', street: '10.3 Test',
    }),
  });

  productA = await request('/products', {
    token: sellerToken, method: 'POST', expected: 201,
    body: JSON.stringify({ name: `Selection A ${stamp}`, price: 10000, stock: 10 }),
  });
  productB = await request('/products', {
    token: sellerToken, method: 'POST', expected: 201,
    body: JSON.stringify({ name: `Selection B ${stamp}`, price: 20000, stock: 10 }),
  });

  for (const product of [productA, productB]) {
    await request('/cart/items', {
      token: buyerToken, method: 'POST', expected: 201,
      body: JSON.stringify({ productId: product.id, quantity: 2 }),
    });
  }
  await request('/cart/selection', {
    token: buyerToken, method: 'PATCH',
    body: JSON.stringify({ selected: false, items: [{ productId: productB.id }] }),
  });

  const selectedOrders = await request('/orders', {
    token: buyerToken, method: 'POST', expected: 201,
    body: JSON.stringify({ addressId: address.id }),
  });
  assert.equal(selectedOrders.length, 1);
  assert.deepEqual(selectedOrders[0].items.map((item) => item.productId), [productA.id]);

  const cartAfterSelection = await request('/cart', { token: buyerToken });
  assert.equal(cartAfterSelection.items.length, 1);
  assert.equal(cartAfterSelection.items[0].productId, productB.id);
  assert.equal(cartAfterSelection.items[0].quantity, 2);
  assert.equal(cartAfterSelection.items[0].selected, false);

  const buyNowOrders = await request('/orders', {
    token: buyerToken, method: 'POST', expected: 201,
    body: JSON.stringify({
      addressId: address.id,
      buyNow: { productId: productB.id, quantity: 1 },
    }),
  });
  assert.equal(buyNowOrders.length, 1);
  assert.equal(buyNowOrders[0].items[0].productId, productB.id);
  assert.equal(buyNowOrders[0].items[0].quantity, 1);

  const cartAfterBuyNow = await request('/cart', { token: buyerToken });
  assert.equal(cartAfterBuyNow.items.length, 1);
  assert.equal(cartAfterBuyNow.items[0].productId, productB.id);
  assert.equal(cartAfterBuyNow.items[0].quantity, 2);

  console.log('10.3 E2E PASS: selected checkout removes only selected items; buy-now leaves cart unchanged');
} finally {
  if (sellerToken && productA) await request(`/products/${productA.id}`, { token: sellerToken, method: 'DELETE', expected: 204 });
  if (sellerToken && productB) await request(`/products/${productB.id}`, { token: sellerToken, method: 'DELETE', expected: 204 });
}
