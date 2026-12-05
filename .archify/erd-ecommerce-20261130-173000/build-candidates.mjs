import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = dirname(fileURLToPath(import.meta.url));
const revision = 'd071db57b8584666a77e880c926f0812bde23b45';
const scopes = [
  { id: 'auth', title: 'auth_db ERD', path: 'apps/auth-service/prisma/schema.prisma', columns: 2, cards: ['User owns addresses and password reset tokens.', 'Other databases retain user IDs as plain text; PostgreSQL does not enforce cross-database FKs.'] },
  { id: 'product', title: 'product_db ERD', path: 'apps/product-service/prisma/schema.prisma', columns: 3, cards: ['Category, Product, ProductImage and ProductVariant have physical FKs.', 'Product.sellerId and ProductVariant.sellerId reference Auth user IDs logically, without a database FK.', 'StockReservation and StockRelease track stock operations; their JSON and IDs are not relational FKs.'] },
  { id: 'order', title: 'order_db ERD', path: 'apps/order-service/prisma/schema.prisma', columns: 3, cards: ['Solid links represent Prisma relations enforced inside order_db.', 'buyerId, sellerId, productId and variantId refer to other services by ID only; no cross-database FK exists.', 'CheckoutAttempt.orderIds is a text array and OutboxEvent.payload is JSON; neither creates a physical relation.'] }
];

function sqlType(raw, suffix) {
  const nullable = raw.endsWith('?') ? ' NULL' : '';
  const base = raw.replace(/[?\[\]]/g, '');
  const decimal = suffix.match(/@db\.Decimal\((\d+),\s*(\d+)\)/);
  const types = { String: 'text', Int: 'integer', Boolean: 'boolean', DateTime: 'timestamp(3)', Decimal: decimal ? `decimal(${decimal[1]},${decimal[2]})` : 'decimal', Json: 'jsonb' };
  const mapped = types[base] ?? base;
  return `${mapped}${raw.includes('[]') ? '[]' : ''}${nullable}`;
}

for (const scope of scopes) {
  const source = readFileSync(scope.path, 'utf8');
  const models = [...source.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)];
  const names = new Set(models.map((match) => match[1]));
  const entities = [];
  const relationships = [];
  for (const [index, match] of models.entries()) {
    const [, name, body] = match;
    const line = source.slice(0, match.index).split('\n').length;
    const endLine = line + match[0].split('\n').length - 1;
    const entity = {
      id: name.toLowerCase(), label: name,
      row: Math.floor(index / scope.columns), col: index % scope.columns,
      attributes: [], sources: [{ path: scope.path, line, end_line: endLine }]
    };
    for (const rawLine of body.split('\n')) {
      const field = rawLine.trimEnd().match(/^\s*(\w+)\s+(\w+(?:\[\])?\??)\s*(.*)$/);
      if (!field) continue;
      const [, fieldName, rawType, suffix] = field;
      const base = rawType.replace(/[?\[\]]/g, '');
      if (names.has(base)) {
        const relation = suffix.match(/@relation\(fields:\s*\[(\w+)\],\s*references:\s*\[(\w+)\]/);
        if (relation) {
          const [, fk, target] = relation;
          const unique = body.includes(`${fk} `) && new RegExp(`^\\s*${fk}\\s+[^\\n]*@unique`, 'm').test(body);
          relationships.push({ id: `${name.toLowerCase()}_${base.toLowerCase()}_${fk.toLowerCase()}`, from: name.toLowerCase(), to: base.toLowerCase(), fromCardinality: unique ? 'one' : 'many', toCardinality: 'one', ...(rawType.endsWith('?') ? { fromOptional: true } : {}) });
          entity.attributes.find((attribute) => attribute.name === fk).key = unique ? ['fk', 'uk'] : 'fk';
          entity.attributes.find((attribute) => attribute.name === fk).references = `${base.toLowerCase()}.${target}`;
        }
        continue;
      }
      const key = suffix.includes('@id') ? 'pk' : suffix.includes('@unique') ? 'uk' : undefined;
      entity.attributes.push({ name: fieldName, type: sqlType(rawType, suffix), ...(key ? { key } : {}) });
    }
    entities.push(entity);
  }
  const folder = '.archify/erd-ecommerce-20261130-173000';
  const candidate = {
    schema_version: 1, diagram_type: 'erd',
    meta: { title: scope.title, output: `${folder}/${scope.id}-erd.html`, quality_profile: 'standard', repository: { url: 'https://github.com/Anhtuanps123/EcommerceMicroservices.git', revision } },
    layout: { mode: 'grid', gapX: 100, gapY: 60 },
    entities, relationships,
    cards: [{ dot: 'cyan', title: 'How to read this database', items: scope.cards }, { dot: 'amber', title: 'Column notation', items: ['Types reflect PostgreSQL mappings of Prisma fields. NULL marks optional fields.', 'PK and UK badges mark individual keys; composite unique constraints remain in the linked Prisma source.'] }]
  };
  writeFileSync(join(out, `${scope.id}-candidate.json`), `${JSON.stringify(candidate, null, 2)}\n`);
  console.log(`${scope.id}: ${entities.length} tables, ${relationships.length} FK relationships`);
}
