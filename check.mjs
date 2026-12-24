// Guard rails for every update. Exit code 1 = do not publish.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const d = JSON.parse(read('./content.json')), html = read('./index.html');
const bad = [], need = (ok, msg) => ok || bad.push(msg);
const today = new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10); // Hong Kong date
const vids = d.groups.flatMap(g => g.v), ids = vids.map(v => v.id);

need(d.updated <= today, 'updated date is in the future');
need(new Set(ids).size === ids.length, 'duplicate video');
for (const v of vids) {
  need(/^[\w-]{11}$/.test(v.id), `bad video id ${v.id}`);
  need(v.t && v.by && /^\d{4}-\d\d-\d\d$/.test(v.added), `video ${v.id} is missing title, channel or date`);
  need(html.includes(`watch?v=${v.id}`), `video ${v.id} is not on the page: run build.mjs`);
  if (!v.base) need(v.views >= 10000, `video ${v.id} has under 10,000 views or none recorded`);
}
for (const v of [...vids, ...d.archive, ...d.candidates]) need(/^~?\d{4}(-\d\d(-\d\d)?)?$/.test(v.up || ''), `video ${v.id} needs "up", the YouTube upload date (~ in front if approximate)`);
need(!d.archive.some(v => ids.includes(v.id)), 'a video is both listed and archived');
for (const g of d.groups) need(g.v.length <= 10, `group ${g.h} has more than 10 videos`);
for (const c of d.courses) {
  need(c.t && c.rows?.length && c.m?.length && c.b?.length, `course ${c.t} is incomplete`);
  need(Number.isFinite(c.self), `course ${c.t} has no final cost`);
  need(c.self < 1000 || c.exception, `course ${c.t} costs HK$1,000 or more after subsidy`);
  need(c.rows.some(([k]) => k === '日期') && c.rows.some(([k]) => k === '時間') && c.rows.some(([k]) => k === '地點'), `course ${c.t} needs 日期, 時間, 地點`);
  if (c.end) need(Date.parse(c.end) > Date.now(), `course ${c.t} is closed: remove it`);
  for (const b of c.b) need(/^(https:|tel:)/.test(b.href), `course ${c.t} has a bad link`);
}
need(!/阿媽|媽媽|護士|退休|碼頭圍|69 ?歲/.test(html + read('./content.json')), 'personal background found');
need(html.includes('name="robots" content="noindex"'), 'noindex is missing');
const sync = html.match(/const SYNC="([^"]*)"/)?.[1];
need(sync === '' || /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(sync ?? 'none'), 'sync address is wrong: rebuild without SYNC_URL set');
need(!/#f=[\w-]{12,}/.test(html + read('./content.json') + read('./README.md') + read('./sync/Code.gs')), 'the family key must never be in this public repository');
need(html.length > 20000 && html.trim().endsWith('</html>'), 'page looks broken');

try { // compare with what is live now
  const old = JSON.parse(execSync('git show origin/main:content.json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  const was = new Set(old.groups.flatMap(g => g.v).map(v => v.id));
  need(ids.filter(i => !was.has(i)).length <= 3, 'more than 3 new videos in one update');
  const kept = new Set([...d.archive.map(v => v.id), ...(d.dead || [])]);
  for (const i of was) need(ids.includes(i) || kept.has(i), `video ${i} was removed: move it to "archive", or put its id in "dead" if YouTube no longer has it`);
  need([...was].filter(i => !ids.includes(i)).length <= 3, 'more than 3 videos removed in one update');
} catch {}

if (bad.length) { console.error('CHECK FAILED\n- ' + bad.join('\n- ')); process.exit(1); }
console.log(`ok: ${vids.length} videos, ${d.courses.length} courses, ${d.candidates.length} candidates left`);
