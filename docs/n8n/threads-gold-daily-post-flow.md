# Đặc tả n8n Flow: Tự động đăng bản tin Vàng lên Threads

> Tài liệu này dành cho **agent n8n** (hoặc người dựng flow) làm theo từng bước.
> Mục tiêu: mỗi sáng lấy **giờ chốt + giá đóng cửa vàng của phiên hôm trước** từ web nguồn,
> kết hợp **tin tức mạnh trong tuần**, dùng AI **dự đoán xu hướng**, rồi **đăng bài tiếng Việt lên Threads**.

---

## 0. Tóm tắt nhanh

| Mục | Giá trị |
|---|---|
| Tài sản | Vàng: XAU/USD (thế giới) + SJC (trong nước) |
| Tần suất | 1 lần/ngày, 08:00 giờ Việt Nam, Thứ 2 → Thứ 7 |
| Ngôn ngữ bài đăng | Tiếng Việt |
| Giới hạn Threads | ≤ 500 ký tự / bài, tối đa 250 bài / 24h |
| Đầu ra | 1 bài Threads (văn bản) + 1 dòng log |
| Chế độ an toàn | `AUTO_POST=false` → gửi bản nháp qua Telegram để duyệt trước khi đăng |

### Sơ đồ luồng

```
[Schedule 08:00]
      │
      ▼
[Set Config] ──► [Check trùng (Data Table/Sheet)] ──(đã đăng hôm nay)──► STOP
      │
      ├──► [HTTP: Web nguồn (SOURCE_URL)] ──► [Code: Parse giá + giờ chốt]
      ├──► [HTTP: XAU/USD lịch sử 30 ngày] ──► [Code: Tính chỉ báo]
      └──► [RSS x N: Tin tức 7 ngày]       ──► [Code: Lọc + chấm điểm tin]
                         │
                         ▼
                  [Merge: gộp dữ liệu]
                         │
                         ▼
          [AI Agent: phân tích + dự đoán + viết bài]
                         │
                         ▼
          [Code: Validate (độ dài, số liệu, disclaimer)]
                         │
              ┌──────────┴───────────┐
       AUTO_POST=false          AUTO_POST=true
              │                      │
   [Telegram: gửi nháp + nút]        │
   [Wait for approval]               │
              └──────────┬───────────┘
                         ▼
     [HTTP: Threads tạo container] ─► [Wait 30s] ─► [HTTP: Threads publish]
                         │
                         ▼
             [Log vào Data Table/Sheet] ─► [Telegram: báo đã đăng + link]

[Error Trigger workflow] ─► [Telegram: báo lỗi]
```

---

## 1. Chuẩn bị (Credentials & Biến môi trường)

### 1.1 Credentials cần tạo trong n8n

| Tên credential | Loại | Dùng cho |
|---|---|---|
| `Threads Token` | Header/Query Auth hoặc lưu trong biến | Gọi Threads Graph API |
| `Gold API` | HTTP Query Auth (`apikey`) | API giá XAU/USD (ví dụ Twelve Data) |
| `OpenAI` / `Anthropic` | Credential sẵn của n8n | AI Agent |
| `Telegram Bot` | Telegram API | Duyệt bài + báo lỗi |
| `Google Sheets` (tùy chọn) | OAuth2 | Log + chống trùng (hoặc dùng n8n Data Table) |

### 1.2 Biến môi trường / node `Set Config`

Đặt tất cả cấu hình vào **một node Set** đầu flow (tên `Config`) để dễ sửa:

```json
{
  "SOURCE_URL": "<<URL web nguồn của bạn — ví dụ trang giá vàng SJC>>",
  "SOURCE_TYPE": "html",
  "XAU_API_URL": "https://api.twelvedata.com/time_series",
  "XAU_SYMBOL": "XAU/USD",
  "HISTORY_DAYS": 30,
  "THREADS_USER_ID": "<<threads user id>>",
  "THREADS_API_BASE": "https://graph.threads.net/v1.0",
  "TIMEZONE": "Asia/Ho_Chi_Minh",
  "AUTO_POST": false,
  "TELEGRAM_CHAT_ID": "<<chat id của bạn>>",
  "MAX_CHARS": 500,
  "HASHTAGS": "#giavang #XAUUSD #SJC",
  "DISCLAIMER": "Không phải lời khuyên đầu tư."
}
```

> ⚠️ **Không** hard-code access token trong node Set. Lưu token trong Credential hoặc biến môi trường `$env.THREADS_ACCESS_TOKEN`.

### 1.3 Lấy Threads API access token

1. Tạo App tại `developers.facebook.com` → thêm use case **Threads API**.
2. Xin quyền: `threads_basic`, `threads_content_publish`.
3. Thêm tài khoản Threads của bạn làm **Threads Tester**, rồi chấp nhận lời mời trong app Threads (Settings → Account → Website permissions).
4. Lấy short-lived token → đổi sang **long-lived token (60 ngày)**:
   ```
   GET https://graph.threads.net/access_token
       ?grant_type=th_exchange_token
       &client_secret=<APP_SECRET>
       &access_token=<SHORT_LIVED_TOKEN>
   ```
5. Lấy `THREADS_USER_ID`:
   ```
   GET https://graph.threads.net/v1.0/me?fields=id,username&access_token=<TOKEN>
   ```
6. **Làm mới token** (xem mục 9, workflow phụ chạy 50 ngày/lần):
   ```
   GET https://graph.threads.net/refresh_access_token
       ?grant_type=th_refresh_token
       &access_token=<LONG_LIVED_TOKEN>
   ```

---

## 2. Node 1 — Schedule Trigger

- **Node:** `Schedule Trigger`
- **Mode:** Cron
- **Cron:** `0 8 * * 1-6` (08:00, Thứ 2 → Thứ 7)
- **Timezone của workflow:** `Asia/Ho_Chi_Minh` (Workflow Settings → Timezone)

**Lý do chọn giờ:** thị trường vàng thế giới chốt phiên lúc 17:00 giờ New York (≈ 04:00–05:00 giờ VN). Đến 08:00 sáng, nến ngày hôm trước đã đóng hẳn và SJC đã cập nhật giá đầu ngày.

> Thứ 2: "phiên hôm trước" = **phiên Thứ 6**, vì cuối tuần thị trường đóng cửa. Code ở Node 5 tự xử lý bằng cách lấy **nến ngày gần nhất đã đóng**.

---

## 3. Node 2 — Kiểm tra đã đăng hôm nay chưa (chống trùng)

- **Node:** `Data Table` (n8n ≥ 1.11x) hoặc `Google Sheets → Lookup`
- **Bảng:** `threads_gold_log`, gồm các cột:

| cột | kiểu | mô tả |
|---|---|---|
| `run_date` | string `YYYY-MM-DD` | ngày chạy (giờ VN), **khóa duy nhất** |
| `session_date` | string | ngày phiên lấy giá |
| `close_xau` | number | giá đóng cửa XAU/USD |
| `sjc_buy` / `sjc_sell` | number | giá SJC |
| `direction` | string | `TANG` / `GIAM` / `DI_NGANG` |
| `confidence` | number | 0–100 |
| `post_text` | string | nội dung đã đăng |
| `threads_post_id` | string | id bài sau khi publish |
| `status` | string | `posted` / `draft` / `rejected` / `error` |
| `created_at` | string ISO | thời điểm ghi log |

- **Điều kiện:** tìm `run_date = {{ $now.setZone('Asia/Ho_Chi_Minh').toFormat('yyyy-MM-dd') }}`
- **IF node:** nếu đã có dòng với `status = posted` → **dừng** (nhánh No Operation).

---

## 4. Node 3 — Lấy dữ liệu từ web nguồn (SOURCE_URL)

- **Node:** `HTTP Request`
- **Method:** GET
- **URL:** `{{ $('Config').item.json.SOURCE_URL }}`
- **Headers:**
  - `User-Agent: Mozilla/5.0 (compatible; n8n-gold-bot/1.0)`
  - `Accept-Language: vi-VN,vi;q=0.9`
- **Response format:** `Text` nếu web trả HTML, `JSON` nếu là API
- **Options:** Timeout 20000 ms · Retry on fail: 3 lần, cách nhau 5000 ms

### 4.1 Parse HTML → Node `HTML` (Extract HTML Content)

Nếu nguồn là HTML, thêm node **HTML → Extract HTML Content** với các CSS selector (agent cần **mở trang nguồn, Inspect và điền selector đúng**):

| Key | CSS Selector (ví dụ – phải sửa theo web thật) | Return |
|---|---|---|
| `sjc_buy_raw` | `table.gold-table tr:nth-child(1) td.buy` | Text |
| `sjc_sell_raw` | `table.gold-table tr:nth-child(1) td.sell` | Text |
| `updated_at_raw` | `.update-time` | Text |

### 4.2 Node `Code` — chuẩn hóa dữ liệu nguồn

```javascript
// Chuẩn hóa số kiểu "84.500.000" hoặc "84,500" -> 84500000 / 84500
function toNumber(s) {
  if (s === undefined || s === null) return null;
  const cleaned = String(s).replace(/[^\d.,-]/g, '').replace(/[.,](?=\d{3}(\D|$))/g, '');
  const n = Number(cleaned.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

const d = $input.first().json;
const sjcBuy = toNumber(d.sjc_buy_raw);
const sjcSell = toNumber(d.sjc_sell_raw);

if (!sjcBuy || !sjcSell) {
  throw new Error(`Không parse được giá SJC từ nguồn. Raw: ${JSON.stringify(d)}`);
}

return [{
  json: {
    source: 'web',
    sjc_buy: sjcBuy,
    sjc_sell: sjcSell,
    sjc_spread: sjcSell - sjcBuy,
    source_updated_at: (d.updated_at_raw || '').trim(),
  }
}];
```

> Nếu web nguồn chặn bot hoặc render bằng JavaScript (HTML trả về không có giá), dùng một trong các cách:
> (a) tìm endpoint JSON trong tab Network của DevTools rồi gọi thẳng;
> (b) dùng dịch vụ render như Browserless hoặc ScrapingBee;
> (c) đổi sang nguồn khác.

---

## 5. Node 4 + 5 — Lấy giá XAU/USD lịch sử & tính chỉ báo

### 5.1 Node 4 `HTTP Request` — giá XAU/USD

Ví dụ dùng **Twelve Data** (có gói free; có thể thay bằng API khác có nến ngày):

- **Method:** GET
- **URL:** `{{ $('Config').item.json.XAU_API_URL }}`
- **Query params:**
  - `symbol` = `XAU/USD`
  - `interval` = `1day`
  - `outputsize` = `{{ $('Config').item.json.HISTORY_DAYS }}`
  - `timezone` = `America/New_York`
  - `apikey` = (lấy từ credential)
- **Response mẫu:**
  ```json
  {
    "meta": { "symbol": "XAU/USD", "interval": "1day" },
    "values": [
      { "datetime": "2026-12-21", "open": "2650.1", "high": "2671.4", "low": "2641.0", "close": "2668.3" }
    ],
    "status": "ok"
  }
  ```
  `values[0]` là nến **mới nhất**.

### 5.2 Node 5 `Code` — chọn phiên hôm trước + tính chỉ báo

```javascript
const res = $input.first().json;
if (res.status !== 'ok' || !Array.isArray(res.values) || res.values.length < 15) {
  throw new Error('API XAU/USD trả dữ liệu không hợp lệ: ' + JSON.stringify(res).slice(0, 300));
}

// Sắp xếp cũ -> mới
const candles = res.values
  .map(v => ({ date: v.datetime, open: +v.open, high: +v.high, low: +v.low, close: +v.close }))
  .sort((a, b) => a.date.localeCompare(b.date));

// Bỏ nến của ngày hiện tại (theo giờ New York) nếu nó chưa đóng
const nyToday = DateTime.now().setZone('America/New_York').toFormat('yyyy-MM-dd');
const closed = candles.filter(c => c.date < nyToday);

const last = closed[closed.length - 1];      // phiên hôm trước
const prev = closed[closed.length - 2];
const closes = closed.map(c => c.close);

const sma = (arr, n) => arr.slice(-n).reduce((s, x) => s + x, 0) / n;
function rsi(arr, n = 14) {
  let gain = 0, loss = 0;
  for (let i = arr.length - n; i < arr.length; i++) {
    const diff = arr[i] - arr[i - 1];
    if (diff >= 0) gain += diff; else loss -= diff;
  }
  if (loss === 0) return 100;
  const rs = (gain / n) / (loss / n);
  return 100 - 100 / (1 + rs);
}

// Hiệu suất tuần: so với phiên đóng cửa cuối của tuần trước
const weekAgo = closed[Math.max(0, closed.length - 6)];

const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

return [{
  json: {
    session_date: last.date,
    close_time: '17:00 New York (≈ 05:00 giờ VN)',
    xau_open: last.open,
    xau_high: last.high,
    xau_low: last.low,
    xau_close: last.close,
    xau_change: round(last.close - prev.close),
    xau_change_pct: round((last.close - prev.close) / prev.close * 100),
    week_change_pct: round((last.close - weekAgo.close) / weekAgo.close * 100),
    sma5: round(sma(closes, 5)),
    sma20: round(sma(closes, Math.min(20, closes.length))),
    rsi14: round(rsi(closes, 14), 1),
    high_10d: Math.max(...closed.slice(-10).map(c => c.high)),
    low_10d: Math.min(...closed.slice(-10).map(c => c.low)),
    last_5_closes: closed.slice(-5).map(c => ({ date: c.date, close: c.close })),
  }
}];
```

> **Lý do cần tính chỉ báo bằng code:** AI chỉ được **diễn giải** các con số đã tính sẵn, không tự bịa số. Cách này giảm hallucination rất nhiều.

---

## 6. Node 6 + 7 — Lấy & lọc tin tức mạnh trong tuần

### 6.1 Node 6 — `RSS Read` (tạo nhiều node song song hoặc dùng Split + Loop)

Danh sách feed đề xuất (agent cần kiểm tra feed còn hoạt động trước khi dùng):

| Nguồn | URL feed |
|---|---|
| Google News – vàng (EN) | `https://news.google.com/rss/search?q=gold+price+OR+Fed+OR+inflation+when:7d&hl=en-US&gl=US&ceid=US:en` |
| Google News – giá vàng (VI) | `https://news.google.com/rss/search?q=gi%C3%A1+v%C3%A0ng+when:7d&hl=vi&gl=VN&ceid=VN:vi` |
| FXStreet – Gold | `https://www.fxstreet.com/rss/news` (lọc theo từ khóa) |
| Kitco / Investing (nếu có RSS) | thêm khi xác minh được |

Sau các node RSS, thêm node **Merge (Append)** để gộp tất cả.

### 6.2 Node 7 `Code` — lọc 7 ngày, bỏ trùng, chấm điểm "độ mạnh"

```javascript
const now = DateTime.now();
const items = $input.all().map(i => i.json);

// Từ khóa và trọng số tác động lên giá vàng
const KEYWORDS = [
  [/\bfed\b|fomc|powell|lãi suất|interest rate|rate cut|rate hike/i, 5],
  [/\bcpi\b|inflation|lạm phát|\bpce\b/i, 4],
  [/nonfarm|\bnfp\b|jobs report|unemployment|việc làm/i, 4],
  [/war|chiến tranh|conflict|geopolit|sanction|trừng phạt|tariff|thuế quan/i, 4],
  [/central bank.*(buy|purchas)|ngân hàng trung ương.*mua|pboc|reserve/i, 4],
  [/dollar|\bdxy\b|usd|đô la/i, 3],
  [/treasury|yield|lợi suất|trái phiếu/i, 3],
  [/record high|all-time high|kỷ lục|đỉnh/i, 3],
  [/sjc|ngân hàng nhà nước|nhnn|đấu thầu vàng/i, 3],
  [/gold|xau|vàng/i, 1],
];

const seen = new Set();
const cleaned = [];

for (const it of items) {
  const title = (it.title || '').trim();
  const pub = it.isoDate || it.pubDate;
  if (!title || !pub) continue;

  const dt = DateTime.fromJSDate(new Date(pub));
  if (!dt.isValid || now.diff(dt, 'days').days > 7) continue;

  // Bỏ trùng theo tiêu đề đã chuẩn hóa (cắt phần " - Tên báo")
  const key = title.toLowerCase().replace(/\s+-\s+[^-]+$/, '').replace(/[^\p{L}\p{N} ]/gu, '').slice(0, 80);
  if (seen.has(key)) continue;
  seen.add(key);

  const text = `${title} ${it.contentSnippet || ''}`;
  let score = 0;
  for (const [re, w] of KEYWORDS) if (re.test(text)) score += w;
  if (score < 4) continue;                 // bỏ tin yếu

  // Tin mới hơn được cộng điểm
  const ageDays = now.diff(dt, 'days').days;
  score += Math.max(0, 3 - ageDays);

  cleaned.push({
    title,
    link: it.link,
    source: (title.match(/\s-\s([^-]+)$/) || [])[1] || '',
    published: dt.setZone('Asia/Ho_Chi_Minh').toFormat('dd/MM HH:mm'),
    snippet: (it.contentSnippet || '').slice(0, 300),
    score: Math.round(score * 10) / 10,
  });
}

cleaned.sort((a, b) => b.score - a.score);
const top = cleaned.slice(0, 8);   // gửi 8 tin cho AI, AI chọn ra 2–3 tin

return [{ json: { news_count: cleaned.length, top_news: top } }];
```

---

## 7. Node 8 — Merge dữ liệu

- **Node:** `Merge` → Mode **Combine** → **Combine by Position** (hoặc dùng 1 node `Code` để gộp)
- Đầu vào: kết quả Node 4.2 (SJC), Node 5.2 (XAU), Node 7.2 (news)
- Đầu ra mong muốn — **object `market_context`**:

```json
{
  "run_date": "2026-12-22",
  "session_date": "2026-12-21",
  "close_time": "17:00 New York (≈ 05:00 giờ VN)",
  "xau_close": 2668.3,
  "xau_change": 18.2,
  "xau_change_pct": 0.69,
  "week_change_pct": 1.85,
  "xau_high": 2671.4,
  "xau_low": 2641.0,
  "sma5": 2655.1,
  "sma20": 2630.7,
  "rsi14": 61.2,
  "high_10d": 2690.0,
  "low_10d": 2601.5,
  "sjc_buy": 84500000,
  "sjc_sell": 86500000,
  "sjc_spread": 2000000,
  "source_updated_at": "08:00 22/12/2026",
  "top_news": [ { "title": "...", "source": "...", "published": "...", "score": 9 } ]
}
```

Node `Code` gộp gợi ý:

```javascript
const sjc  = $('Normalize Source').first().json;
const xau  = $('Calc Indicators').first().json;
const news = $('Score News').first().json;
const runDate = DateTime.now().setZone('Asia/Ho_Chi_Minh').toFormat('yyyy-MM-dd');
return [{ json: { run_date: runDate, ...xau, ...sjc, ...news } }];
```

---

## 8. Node 9 — AI Agent: phân tích, dự đoán, viết bài

- **Node:** `AI Agent` (hoặc `Basic LLM Chain`) + **Chat Model** (OpenAI GPT-4.1/4o, Claude Sonnet…)
- **Temperature:** 0.4
- **Bật** `Require Specific Output Format` → gắn **Structured Output Parser** với schema ở 8.3
- **Không cần tools** (mọi dữ liệu đã có sẵn trong input)

### 8.1 System prompt

```text
Bạn là chuyên viên phân tích thị trường vàng, viết bản tin ngắn cho Threads bằng tiếng Việt.

NGUYÊN TẮC BẮT BUỘC:
1. CHỈ dùng số liệu có trong dữ liệu đầu vào. Tuyệt đối không bịa giá, ngày, tin tức hay nguồn.
2. Dự đoán xu hướng cho phiên hôm nay / vài phiên tới dựa trên:
   - Giá đóng cửa so với SMA5 và SMA20 (trên cả hai = thiên tăng, dưới cả hai = thiên giảm)
   - RSI14 (>70 quá mua, <30 quá bán, 45–55 trung tính)
   - Thay đổi trong ngày và trong tuần
   - Tác động của tin tức: Fed nới lỏng / lạm phát cao / căng thẳng địa chính trị / NHTW mua vàng
     → hỗ trợ giá vàng; USD mạnh / lợi suất tăng / Fed diều hâu → gây áp lực lên vàng.
3. Direction chỉ nhận một trong ba giá trị: TANG, GIAM, DI_NGANG. Confidence 0–100, KHÔNG vượt quá 75.
4. Đưa ra vùng hỗ trợ / kháng cự dựa trên low_10d, high_10d, sma20 (làm tròn đến đơn vị USD).
5. Chọn tối đa 3 tin MẠNH NHẤT, tóm tắt mỗi tin ≤ 12 từ.
6. Giọng văn: ngắn gọn, khách quan, dễ đọc, có 2–4 emoji phù hợp. Không giật tít, không hứa hẹn lợi nhuận.
7. post_text phải ≤ 480 ký tự (tính cả emoji, hashtag và xuống dòng), và PHẢI kết thúc bằng dòng
   "⚠️ Không phải lời khuyên đầu tư." theo sau là hashtag.
8. Giá SJC định dạng "triệu đồng/lượng" với 1 chữ số thập phân (84500000 → 84,5 tr).
   Giá XAU định dạng có dấu phẩy ngăn cách hàng nghìn và 1 chữ số thập phân (2,668.3 USD).
```

### 8.2 User prompt (expression)

```text
Dữ liệu thị trường (JSON):
{{ JSON.stringify($json, null, 2) }}

Hashtag dùng ở cuối bài: {{ $('Config').item.json.HASHTAGS }}

Hãy trả về JSON đúng schema. Mẫu bố cục post_text (được phép điều chỉnh câu chữ):

🟡 VÀNG {{ngày dd/MM}} | Chốt phiên {{session_date dd/MM}}
XAU/USD: {{close}} ({{+/-change_pct}}%) · Tuần: {{week_change_pct}}%
SJC: {{mua}} – {{bán}} tr/lượng

📈 Dự báo: {{TĂNG/GIẢM/ĐI NGANG}} ({{confidence}}%)
Hỗ trợ {{S}} · Kháng cự {{R}}

📰 Tin đáng chú ý:
• ...
• ...

⚠️ Không phải lời khuyên đầu tư.
#giavang #XAUUSD #SJC
```

### 8.3 Structured Output Parser — JSON Schema

```json
{
  "type": "object",
  "required": ["direction", "confidence", "support", "resistance", "reasoning", "key_news", "post_text"],
  "properties": {
    "direction":  { "type": "string", "enum": ["TANG", "GIAM", "DI_NGANG"] },
    "confidence": { "type": "number", "minimum": 0, "maximum": 75 },
    "support":    { "type": "number" },
    "resistance": { "type": "number" },
    "reasoning":  { "type": "string", "description": "2-4 câu lý do, dùng nội bộ để log, không đăng" },
    "key_news": {
      "type": "array", "maxItems": 3,
      "items": {
        "type": "object",
        "required": ["summary", "impact"],
        "properties": {
          "summary": { "type": "string" },
          "impact":  { "type": "string", "enum": ["TICH_CUC", "TIEU_CUC", "TRUNG_TINH"] }
        }
      }
    },
    "post_text": { "type": "string", "maxLength": 500 }
  }
}
```

---

## 9. Node 10 — Validate bài viết (Code)

Mục đích: chặn bài sai số liệu hoặc quá dài trước khi đăng.

```javascript
const ai  = $input.first().json.output ?? $input.first().json;
const ctx = $('Merge Context').first().json;
const cfg = $('Config').first().json;
const errors = [];

let text = (ai.post_text || '').trim();

// 1. Độ dài (Threads tính theo ký tự; emoji có thể chiếm 2 code unit)
const len = [...text].length;
if (len > cfg.MAX_CHARS) errors.push(`Quá dài: ${len} ký tự`);

// 2. Bắt buộc có disclaimer
if (!text.includes('Không phải lời khuyên đầu tư')) {
  text += `\n\n⚠️ ${cfg.DISCLAIMER}`;
}

// 3. Giá đóng cửa XAU trong bài phải khớp dữ liệu (cho phép lệch do làm tròn)
const nums = (text.match(/\d{1,3}(?:[.,]\d{3})*(?:[.,]\d+)?/g) || [])
  .map(s => Number(s.replace(/,/g, '')))
  .filter(n => n > 1000 && n < 10000);
if (!nums.some(n => Math.abs(n - ctx.xau_close) <= 1)) {
  errors.push(`Không tìm thấy giá đóng cửa ${ctx.xau_close} trong bài`);
}

// 4. Hỗ trợ < giá < kháng cự (nới lỏng ±3%)
if (!(ai.support < ai.resistance)) errors.push('Support >= Resistance');
if (ai.support < ctx.xau_close * 0.9 || ai.resistance > ctx.xau_close * 1.1) {
  errors.push('Vùng hỗ trợ/kháng cự bất hợp lý (lệch >10%)');
}

return [{
  json: {
    ...ai,
    post_text: text,
    char_count: [...text].length,
    valid: errors.length === 0,
    errors,
    ctx,
  }
}];
```

- **IF `valid = false`:** quay lại AI Agent **tối đa 1 lần** (gửi kèm `errors` trong prompt: "Sửa các lỗi sau: ..."). Nếu vẫn lỗi → gửi Telegram báo lỗi, ghi log `status=error`, **không đăng**.
- Cách làm vòng retry: dùng một node `Set` đếm `attempt`, rồi IF `attempt < 2` thì nối ngược về AI Agent.

---

## 10. Node 11 — Duyệt bài (tùy chọn, khuyến nghị bật lúc mới chạy)

**IF `{{ $('Config').item.json.AUTO_POST }}` = false:**

1. **Telegram → Send Message (and Wait for Response)**, kiểu `Approval`
   - Chat ID: `TELEGRAM_CHAT_ID`
   - Text:
     ```
     📝 Bản nháp Threads ({{ $json.char_count }} ký tự)
     Dự báo: {{ $json.direction }} – {{ $json.confidence }}%
     Lý do: {{ $json.reasoning }}
     ─────────
     {{ $json.post_text }}
     ```
   - Nút: ✅ Đăng / ❌ Bỏ
   - Wait timeout: 120 phút. Hết giờ mà chưa có phản hồi → coi như **Bỏ**.
2. Nếu ❌ hoặc hết giờ → log `status=rejected` → dừng.

**IF `AUTO_POST = true`:** đi thẳng đến bước đăng bài.

---

## 11. Node 12–14 — Đăng lên Threads

### 11.1 Node 12 `HTTP Request` — tạo media container

- **Method:** POST
- **URL:** `{{ $('Config').item.json.THREADS_API_BASE }}/{{ $('Config').item.json.THREADS_USER_ID }}/threads`
- **Body (Form-URLEncoded hoặc Query):**
  | key | value |
  |---|---|
  | `media_type` | `TEXT` |
  | `text` | `{{ $json.post_text }}` |
  | `access_token` | `{{ $env.THREADS_ACCESS_TOKEN }}` |
- **Response:** `{ "id": "<creation_id>" }`
- Retry on fail: 2 lần, cách nhau 10 giây

### 11.2 Node 13 `Wait`

- **Thời gian:** 30 giây. Meta khuyến nghị chờ container xử lý xong trước khi publish.

### 11.3 Node 14 `HTTP Request` — publish

- **Method:** POST
- **URL:** `{{ $('Config').item.json.THREADS_API_BASE }}/{{ $('Config').item.json.THREADS_USER_ID }}/threads_publish`
- **Body:**
  | key | value |
  |---|---|
  | `creation_id` | `{{ $('Threads Create').item.json.id }}` |
  | `access_token` | `{{ $env.THREADS_ACCESS_TOKEN }}` |
- **Response:** `{ "id": "<threads_post_id>" }`

### 11.4 (Tùy chọn) Lấy permalink

```
GET {{THREADS_API_BASE}}/{{threads_post_id}}?fields=permalink&access_token=...
```

### 11.5 Mã lỗi thường gặp

| Lỗi | Nguyên nhân | Xử lý |
|---|---|---|
| `190 OAuthException` | Token hết hạn hoặc sai | Chạy workflow refresh token (mục 13) |
| `10 / 200 Permission` | Thiếu quyền `threads_content_publish` | Cấp lại quyền cho App |
| `24` | Container chưa sẵn sàng | Tăng thời gian Wait lên 60 giây rồi thử lại |
| `4 / 17 rate limit` | Vượt giới hạn gọi API | Dừng, báo Telegram |
| Text > 500 ký tự | Bài quá dài | Validate ở Node 10 |

---

## 12. Node 15–16 — Log & thông báo

- **Node 15 `Data Table / Google Sheets → Upsert`** vào `threads_gold_log` theo khóa `run_date`, ghi đủ các cột ở mục 3 với `status=posted`.
- **Node 16 `Telegram`**: `✅ Đã đăng Threads: {{permalink}}`

---

## 13. Workflow phụ

### 13.1 Error Workflow — `Gold Threads – Error Handler`

- **Trigger:** `Error Trigger`
- **Telegram message:**
  ```
  ❌ Flow vàng Threads lỗi
  Node: {{ $json.execution.lastNodeExecuted }}
  Lỗi: {{ $json.execution.error.message }}
  Link: {{ $json.execution.url }}
  ```
- Trong **Workflow Settings** của flow chính → chọn workflow này làm *Error Workflow*.

### 13.2 Refresh Threads token — `Threads Token Refresh`

- **Schedule:** ngày 1 mỗi tháng (`0 3 1 * *`). Chu kỳ này nằm trong thời hạn 60 ngày của token.
- **HTTP GET** `https://graph.threads.net/refresh_access_token?grant_type=th_refresh_token&access_token={{current}}`
- Lưu `access_token` mới vào nơi lưu trữ an toàn: n8n Variables, Credential (qua n8n API) hoặc Data Table bảo mật. Sau đó gửi Telegram báo token mới hết hạn sau `expires_in` giây.
- Nếu lưu token trong Data Table: các node Threads đọc token từ bảng đó thay vì đọc `$env`.

---

## 14. Quy tắc nội dung & tuân thủ

1. Luôn có câu **"Không phải lời khuyên đầu tư."**
2. Không dùng các cụm như "chắc chắn", "cam kết", "lãi X%", "mua ngay".
3. Ghi rõ **thời điểm chốt giá** và nguồn chung (ví dụ "Nguồn: SJC, dữ liệu thị trường quốc tế").
4. Không chép nguyên văn tin tức; chỉ tóm tắt bằng lời của mình.
5. Tuân thủ điều khoản sử dụng (ToS) và `robots.txt` của web nguồn. Chỉ gọi 1 lần/ngày.

---

## 15. Checklist kiểm thử cho agent

- [ ] Chạy thủ công Node 3–4.2: ra đúng `sjc_buy`, `sjc_sell` so với trang web.
- [ ] Node 5.2: `session_date` là **phiên hôm trước** (chạy Thứ 2 thì ra phiên Thứ 6).
- [ ] Node 7.2: có ≥ 3 tin, không trùng, đều trong vòng 7 ngày.
- [ ] AI trả JSON đúng schema; `post_text` ≤ 500 ký tự.
- [ ] Validate bắt được lỗi khi cố tình sửa giá trong bài thành số sai.
- [ ] `AUTO_POST=false`: nhận bản nháp trên Telegram; bấm ❌ thì không đăng.
- [ ] Đăng thử lên tài khoản Threads test → bài hiển thị đúng xuống dòng và emoji.
- [ ] Chạy lại lần 2 trong cùng ngày → flow dừng ở bước chống trùng.
- [ ] Ngắt mạng hoặc dùng token sai → Error Workflow gửi Telegram.
- [ ] Chạy ổn định 3–5 ngày ở chế độ duyệt tay rồi mới bật `AUTO_POST=true`.

---

## 16. Ví dụ bài đăng đầu ra

```
🟡 VÀNG 22/12 | Chốt phiên 21/12
XAU/USD: 2,668.3 USD (+0.69%) · Tuần: +1.85%
SJC: 84,5 – 86,5 tr/lượng

📈 Dự báo: TĂNG nhẹ (62%)
Giá trên SMA5 & SMA20, RSI 61 còn dư địa.
Hỗ trợ 2,630 · Kháng cự 2,690

📰 Tin đáng chú ý:
• Fed phát tín hiệu giảm lãi suất 2027
• USD suy yếu sau dữ liệu PCE
• NHTW châu Á tiếp tục mua vàng

⚠️ Không phải lời khuyên đầu tư.
#giavang #XAUUSD #SJC
```

---

## 17. Việc agent cần hỏi lại chủ flow (nếu chưa có)

1. **URL web nguồn chính xác** và các phần tử cần lấy (giá mua/bán, giờ cập nhật).
2. API giá XAU/USD muốn dùng (Twelve Data / GoldAPI / khác) và API key.
3. Tài khoản Threads dùng để đăng và Telegram chat ID để duyệt bài.
4. Có muốn đăng kèm ảnh (biểu đồ) không? Nếu có: `media_type=IMAGE` + `image_url` công khai, có thể tạo ảnh bằng QuickChart.
