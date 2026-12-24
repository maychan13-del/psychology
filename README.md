# 心理學輕鬆學

https://maychan13-del.github.io/psychology/

- `content.json`：所有影片同課程。更新網站只需要改呢個檔案。
- `build.mjs`：用 `content.json` 砌出 `index.html`。
- `check.mjs`：檢查內容，唔通過就唔好發佈。

更新：`node build.mjs && node check.mjs`

## 影片欄位

- `up`：YouTube 上載日期，例如 `2026-12-19`、`2026-12`、`2026`；約數就喺前面加 `~`。由 `candidates` 搬片去 `groups` 要連 `up` 一齊搬。新搵嘅片，盡量寫埋日子：上載少過30日會自動出「New」。
- `added`：加入網站嘅日期。
- 要拎走一條片，就將佢由 `groups` 搬去 `archive`，唔好直接刪。咁樣睇過嘅人仲搵得返。YouTube 已經冇咗嘅片，先至只留 id 喺 `dead`。

## 「睇過」同步

- 普通 link：記錄只存喺自己部手機（localStorage `psy-done`），唔會上載。
- 專用 link（網址尾有 `#f=密碼`）：記錄會經 `sync/Code.gs` 寫入擁有者自己嘅 Google Sheet，只有影片編號同有冇睇過。密碼淨係放喺嗰個 Sheet，**唔可以寫入呢個 repo**。
- `build.mjs` 入面嘅 `SYNC_URL` 係 Google Apps Script 網址，平時更新唔好郁佢。留空就係未開同步。

## 內容規則

- 影片：同心理學直接有關，淺白，廣東話為主。最少1萬次觀看，優先揀3萬次以上。
- 課程：真正教心理學，免費，或者扣除資助後自己出少過 $1,000。喺九龍或者網上。日期、時間、價錢未確實嘅唔放。
- 每個課程要寫明先付幾多、要完成乜、攞返幾多、實際自己出幾多。
- 網頁唔寫任何人嘅個人資料。
