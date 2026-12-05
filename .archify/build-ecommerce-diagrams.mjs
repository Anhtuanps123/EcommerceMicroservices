import { readFileSync, writeFileSync } from 'node:fs';

const diagrams = [
  ['architecture', 'Kiến trúc', '.archify/architecture-ecommerce-20261130-171334/ecommerce-architecture.html'],
  ['auth', 'ERD Auth', '.archify/erd-ecommerce-20261130-173000/auth-erd.html'],
  ['product', 'ERD Product', '.archify/erd-ecommerce-20261130-173000/product-erd.html'],
  ['order', 'ERD Order', '.archify/erd-ecommerce-20261130-173000/order-erd.html']
];

const payload = Object.fromEntries(diagrams.map(([id, , path]) => [id, readFileSync(path).toString('base64')]));
const choices = diagrams.map(([id, label], index) =>
  `<button type="button" role="tab" id="tab-${id}" aria-controls="diagram" aria-selected="${index === 0}" data-diagram="${id}">${label}</button>`
).join('\n');

const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Ecommerce: Kiến trúc và ERD</title>
  <style>
    *{box-sizing:border-box}html,body{height:100%;margin:0}body{font:15px system-ui,sans-serif;background:#f3f5f9;color:#18243b;display:flex;flex-direction:column}
    header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 20px;background:#fff;border-bottom:1px solid #dfe4ed}
    h1{font-size:18px;margin:0}p{margin:2px 0 0;font-size:12px;color:#607087}
    [role=tablist]{display:flex;gap:6px;flex-wrap:wrap}button{border:1px solid #cad3e1;border-radius:8px;background:#fff;color:#24334c;padding:9px 13px;font:inherit;font-size:13px;cursor:pointer}
    button:hover{background:#e9f3f8}button[aria-selected=true]{background:#087ca1;color:#fff;border-color:#087ca1;font-weight:650}
    button:focus-visible{outline:3px solid #f9a826;outline-offset:2px}main{flex:1;min-height:0;padding:10px}iframe{display:block;width:100%;height:100%;border:1px solid #dfe4ed;border-radius:10px;background:#fff}
    @media(max-width:700px){header{align-items:flex-start;flex-direction:column;padding:10px}h1{font-size:16px}main{padding:5px}button{padding:8px 10px}}
  </style>
</head>
<body>
  <header><div><h1>Ecommerce: Kiến trúc và ERD</h1><p>4 sơ đồ Archify trong một file HTML tự chứa</p></div><nav role="tablist" aria-label="Chọn sơ đồ">${choices}</nav></header>
  <main><iframe id="diagram" title="Sơ đồ Archify: Kiến trúc" loading="eager"></iframe></main>
  <script>
    const pages = ${JSON.stringify(payload)};
    const labels = ${JSON.stringify(Object.fromEntries(diagrams.map(([id, label]) => [id, label])))};
    const frame = document.getElementById('diagram');
    function show(id) {
      if (!Object.hasOwn(pages, id)) return;
      const bytes = Uint8Array.from(atob(pages[id]), c => c.charCodeAt(0));
      frame.srcdoc = new TextDecoder().decode(bytes);
      frame.title = 'Sơ đồ Archify: ' + labels[id];
      document.querySelectorAll('[role=tab]').forEach(tab => {
        tab.setAttribute('aria-selected', String(tab.dataset.diagram === id));
        tab.tabIndex = tab.dataset.diagram === id ? 0 : -1;
      });
      if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
    }
    document.querySelector('[role=tablist]').addEventListener('click', event => {
      const tab = event.target.closest('[data-diagram]');
      if (tab) show(tab.dataset.diagram);
    });
    document.querySelector('[role=tablist]').addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const tabs = [...document.querySelectorAll('[role=tab]')];
      const current = tabs.findIndex(tab => tab.getAttribute('aria-selected') === 'true');
      const next = tabs[(current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      show(next.dataset.diagram);
      next.focus();
    });
    addEventListener('hashchange', () => show(location.hash.slice(1)));
    show(Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'architecture');
    if (new URLSearchParams(location.search).has('selftest')) {
      (async () => {
        const results = [];
        for (const id of Object.keys(pages)) {
          const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
          show(id);
          await loaded;
          const doc = frame.contentDocument;
          results.push(id + ':' + (doc?.querySelector('svg') && doc.title ? 'PASS' : 'FAIL'));
        }
        const result = document.createElement('output');
        result.id = 'selftest-result';
        result.textContent = results.join(',');
        document.body.append(result);
      })();
    }
  </script>
</body>
</html>`;

writeFileSync('.archify/ecommerce-diagrams.html', html);
console.log(`Bundled ${diagrams.length} diagrams into .archify/ecommerce-diagrams.html (${Buffer.byteLength(html)} bytes)`);
