// Test luồng realtime: pnpm test:flow [socketUrl] [apiUrl] (mặc định qua Gateway :3000)
// Cần chạy đủ service + Docker, sẵn admin@test.com / seller@test.com (pass 123456). POLLING=1 để test transport polling.
import { io } from 'socket.io-client';

const [socketUrl = 'http://localhost:3000', api = 'http://localhost:3000'] = process.argv.slice(2);
const auth = process.env.AUTH_URL ?? api, order = process.env.ORDER_URL ?? api, product = process.env.PRODUCT_URL ?? api;
let pass = 0, fail = 0;
const check = (name, ok) => (ok ? pass++ : fail++, console.log(`${ok ? '✓' : '✗'} ${name}`));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(base, method, path, token, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    ...(body && { body: JSON.stringify(body) }),
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
}
const login = async (email) => (await call(auth, 'POST', '/auth/login', null, { email, password: '123456' })).body.accessToken;

function connect(opts) {
  return new Promise((resolve) => {
    const socket = io(socketUrl, { transports: process.env.POLLING ? ['polling'] : ['websocket'], reconnection: false, ...opts });
    socket.events = [];
    socket.onAny((event, payload) => socket.events.push({ event, payload }));
    socket.on('connect', () => resolve({ socket }));
    socket.on('connect_error', (err) => resolve({ error: err.message }));
  });
}

// Xác thực khi connect
check('no token → Unauthorized', (await connect({})).error === 'Unauthorized');
check('bad token → Unauthorized', (await connect({ auth: { token: 'abc' } })).error === 'Unauthorized');

const [adminToken, sellerToken] = [await login('admin@test.com'), await login('seller@test.com')];
const buyers = [];
for (const i of [1, 2]) {
  const email = `rt${Date.now()}${i}@mail.com`;
  await call(auth, 'POST', '/auth/register', null, { email, password: '123456' });
  buyers.push(await login(email));
}
const [buyer, admin, seller, other] = await Promise.all([
  connect({ auth: { token: buyers[0] } }),
  connect({ auth: { token: adminToken } }),
  connect({ extraHeaders: { Authorization: `Bearer ${sellerToken}` } }),
  connect({ auth: { token: buyers[1] } }),
]);
check('valid token (auth.token + header) → connected', [buyer, admin, seller, other].every((c) => c.socket));

// Tạo đơn: 1 sp seller + 1 sp admin → 2 đơn
const pA = (await call(product, 'POST', '/products', sellerToken, { name: 'RT A', price: 5, stock: 5 })).body.id;
const pC = (await call(product, 'POST', '/products', adminToken, { name: 'RT C', price: 3, stock: 5 })).body.id;
await call(order, 'POST', '/cart/items', buyers[0], { productId: pA, quantity: 1 });
await call(order, 'POST', '/cart/items', buyers[0], { productId: pC, quantity: 2 });
const address = (await call(auth, 'POST', '/auth/addresses', buyers[0], { recipient: 'RT Buyer', phone: '0901234567', province: 'HCM', district: 'Quan 1', ward: 'Ben Nghe', street: '12 Nguyen Hue' })).body;
const orders = (await call(order, 'POST', '/orders', buyers[0], { addressId: address.id })).body;
await sleep(500);
const count = (c, event) => c.socket.events.filter((e) => e.event === event).length;
check('buyer nhận 2 order.created', count(buyer, 'order.created') === 2);
check('seller nhận 1 order.created (đơn của mình)', count(seller, 'order.created') === 1 && seller.socket.events[0].payload.sellerId === orders.find((o) => o.items[0].productId === pA).sellerId);
check('admin nhận 1 order.created (đơn của mình)', count(admin, 'order.created') === 1);
check('payload kèm items', buyer.socket.events[0].payload.items?.length === 1);

// Đổi trạng thái
const sellerOrder = orders.find((o) => o.items[0].productId === pA), adminOrder = orders.find((o) => o.items[0].productId === pC);
await call(order, 'PATCH', `/orders/${sellerOrder.id}/status`, sellerToken, { status: 'CONFIRMED' });
await call(order, 'PATCH', `/orders/${adminOrder.id}/status`, buyers[0], { status: 'CANCELLED' });
await sleep(500);
const changed = (c) => c.socket.events.filter((e) => e.event === 'order.status_changed').map((e) => e.payload);
check('buyer nhận 2 status_changed', changed(buyer).length === 2);
check('seller nhận CONFIRMED', changed(seller).length === 1 && changed(seller)[0].to === 'CONFIRMED');
check('admin nhận CANCELLED', changed(admin).length === 1 && changed(admin)[0].to === 'CANCELLED');
check('buyer khác không nhận gì', other.socket.events.length === 0);

// Cleanup
await call(product, 'DELETE', `/products/${pA}`, sellerToken);
await call(product, 'DELETE', `/products/${pC}`, adminToken);
[buyer, admin, seller, other].forEach((c) => c.socket.disconnect());
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
