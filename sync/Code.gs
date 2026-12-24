/**
 * 心理學輕鬆學：同步「睇過」記錄
 * 只會讀寫呢一個 Google Sheet，只記低影片編號同有冇睇過。
 * @OnlyCurrentDoc
 */
function doGet() {
  return reply_({ ok: true, name: 'psychology-sync' });
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents) || {}; } catch (err) { return reply_({ ok: false, why: 'bad' }); }

  const book = SpreadsheetApp.getActiveSpreadsheet();
  const key = book.getSheetByName('設定').getRange('B1').getDisplayValue().trim();
  if (key.length < 12 || body.k !== key) return reply_({ ok: false, why: 'key' });

  const set = Object.entries(body.set || {}).filter(([id]) => /^[\w-]{11}$/.test(id)).slice(0, 200);
  const sheet = book.getSheetByName('睇過記錄');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const last = sheet.getLastRow();
    const rows = last > 1 ? sheet.getRange(2, 1, last - 1, 2).getValues() : [];
    const at = {};
    rows.forEach((r, i) => { at[String(r[0])] = i; });
    set.forEach(([id, on]) => {
      const seen = on === 1;
      if (id in at) {
        if (rows[at[id]][1] === seen) return;
        rows[at[id]][1] = seen;
      } else {
        if (!seen || rows.length >= 1000) return;
        at[id] = rows.length;
        rows.push([id, seen]);
      }
      sheet.getRange(at[id] + 2, 1, 1, 4).setValues([[id, seen, new Date(), 'https://youtu.be/' + id]]);
    });
    SpreadsheetApp.flush();
    return reply_({ ok: true, done: rows.filter(r => r[1] === true).map(r => String(r[0])) });
  } finally {
    lock.releaseLock();
  }
}

function reply_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
