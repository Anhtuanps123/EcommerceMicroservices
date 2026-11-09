// Load test đọc sản phẩm qua Gateway: 50% list, 30% detail, 20% search
// docker run --rm -i -e BASE_URL=http://host.docker.internal:3000 grafana/k6:1.4.2 run - < loadtest/products.js
import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3000';
const SEARCH = ['Sản phẩm 1', 'phẩm 42', '999', 'load test'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export const options = {
  scenarios: { read: { executor: 'constant-vus', vus: Number(__ENV.VUS || 50), duration: __ENV.DURATION || '30s' } },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:list}': ['p(95)<500'],
    'http_req_duration{name:detail}': ['p(95)<500'],
    'http_req_duration{name:search}': ['p(95)<500'],
  },
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max'],
};

// 100 sản phẩm seed để gọi detail
export function setup() {
  const ids = http.get(`${BASE}/products?limit=100&search=[k6]`).json('items').map((p) => p.id);
  if (!ids.length) throw new Error('Chưa seed dữ liệu (loadtest/seed.sql)');
  return ids;
}

export default function (ids) {
  const r = Math.random();
  const res =
    r < 0.5
      ? http.get(`${BASE}/products?page=${1 + Math.floor(Math.random() * 5)}&limit=20`, { tags: { name: 'list' } })
      : r < 0.8
        ? http.get(`${BASE}/products/${pick(ids)}`, { tags: { name: 'detail' } })
        : http.get(`${BASE}/products?search=${encodeURIComponent(pick(SEARCH))}&limit=20`, { tags: { name: 'search' } });
  check(res, { 'status 200': (res) => res.status === 200 });
}
