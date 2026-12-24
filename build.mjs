// Builds index.html from content.json as static HTML, so links work even if scripts are off.
// To update the site, edit content.json only, then: node build.mjs && node check.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const { updated, groups, courses, archive } = JSON.parse(readFileSync(new URL('./content.json', import.meta.url), 'utf8'));
// Address of the Google Apps Script (sync/Code.gs) that shares the watched list between family phones. Empty = no sync.
const SYNC_URL = process.env.SYNC_URL ?? '';
const zhDate = d => { const [y, m, k] = d.split('-').map(Number); return `${y}年${m}月${k}日`; };
const wan = n => !n || n < 10000 ? '' : `${Math.floor(n / 10000).toLocaleString('en-US')}萬次睇過`;

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const yt = id => `https://www.youtube.com/watch?v=${id}`;
const map = q => `https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(q)}`;
const play = `<svg class="pl" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><path d="M19 14.5v19l16-9.5z"/></svg>`;

// "up" is the YouTube upload date: 2026-12-19, 2026-12 or 2026; a leading ~ means approximate.
const upText = up => { const [y, m] = up.replace('~', '').split('-').map(Number); return `${up[0] === '~' ? '約' : ''}${y}年${m ? m + '月' : ''}上載`; };
const newTag = up => /\d{4}-\d\d-\d\d$/.test(up) ? `<span class="new" data-up="${up.replace('~', '')}" hidden>New</span>` : '';

const card = ({ id, t, by, len, views, up }, cls = '') => `
<div class="vw ${cls}" data-id="${id}"><a class="v" href="${yt(id)}" target="_blank" rel="noopener">
<span class="th"><img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="" loading="lazy" onerror="this.remove()">${play}</span>
<span class="tx">${newTag(up)}<b>${esc(t)}</b><span>${esc(by)}</span><span>${[len, wan(views)].filter(Boolean).join('・')}</span><span>${upText(up)}</span></span></a>
<button class="tick" type="button" aria-pressed="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="4"/><path d="M7 12.5l3.5 3.5L17.5 8.5"/></svg><span>睇過</span></button></div>`;

const first = groups[0].v[0];
// The newest batch (added after launch) is shown on top, then moves into its topic at the next update.
const all = groups.flatMap(g => g.v);
const newest = all.filter(v => !v.base).map(v => v.added).sort().at(-1);
const fresh = v => !v.base && v.added === newest;
const freshHtml = newest ? `
<section class="grp"><h3>最新加入</h3><div class="vs">${all.filter(fresh).map(v => card(v)).join('')}</div></section>` : '';
const videoHtml = groups.map(g => {
  const list = g.v.filter(v => v !== first && !fresh(v));
  return list.length ? `
<section class="grp"><h3>${esc(g.h)}</h3>${g.n ? `<p class="note">${esc(g.n)}</p>` : ''}
<div class="vs">${list.map(v => card(v)).join('')}</div></section>` : '';
}).join('');

// Videos taken off the list stay here, so people can still find the ones they marked as watched.
const archiveHtml = archive.length ? `
<section class="grp" hidden><h3>以前嘅片</h3><div class="vs">${archive.map(v => card(v, 'arch')).join('')}</div></section>` : '';

const icon = {
  tick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm6.4 14.6 8-8.4-1.8-1.7-6.2 6.5-3-3-1.8 1.8z"/></svg>',
  tel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.4 11.4 0 0 0 .57 3.6 1 1 0 0 1-.25 1z"/></svg>',
  map: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
  web: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h6v2H7v10h10v-4h2v6H5zM13 4h7v7h-2V7.4l-7.3 7.3-1.4-1.4L16.6 6H13z"/></svg>',
};
const btn = (k, label, href, cls = '') => `<a class="btn ${cls}" href="${href}"${k === 'tel' ? '' : ' target="_blank" rel="noopener"'}>${icon[k]}<span>${label}</span></a>`;
const row = (a, b) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`;
const money = m => `<div class="mo"><h4>要畀幾多錢</h4>${m.map(([a, b, big]) => `<p${big ? ' class="tot"' : ''}><span>${esc(a)}</span><b>${esc(b)}</b></p>`).join('')}</div>`;
const course = c => `
<article class="c"><p class="st${c.off ? ' off' : ''}" ${c.open ? `data-open="${c.open}" data-end="${c.end}" data-now="${c.now}"` : ''}>${esc(c.st)}</p>
<h3>${esc(c.t).replace(/（(.*)）/, '<span class="by">$1</span>')}</h3>${c.psychology === false ? '<p class="rel">相關課程，唔係心理學班</p>' : ''}<p>${esc(c.d)}</p>
<dl>${c.rows.map(r => row(...r)).join('')}</dl>
${money(c.m)}
<div class="bs">${c.b.map(x => btn(x.k, esc(x.label).replace('|', '<br>'), esc(x.href), x.main ? 'main' : '')).join('')}</div></article>`;

const html = `<!DOCTYPE html>
<html lang="zh-HK"><head><meta charset="utf-8">
<title>心理學輕鬆學</title>
<meta name="claude:search" content="A large-print Cantonese website for learning psychology on a phone. It lists free YouTube videos by topic, explains how to cast them to a TV, and shows courses online and near Hung Hom, Hong Kong, only confirmed ones, each with what to pay up front and the final cost. Yellow and aubergine, with very big buttons. A psychology resource hub or learning directory.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+HK:wght@400;700;900&display=swap" rel="stylesheet">
<style>
/* One light palette on purpose: strongest contrast for reading. Yellow leads, aubergine supports, red marks what to press. */
:root{color-scheme:light;--y:#ffc93c;--ink:#2b1238;--red:#c4261d;--soft:#f4edf7;--line:#cdbfd6;--w:#fff}
html{font-size:19px;scroll-padding-top:12px;-webkit-text-size-adjust:100%}
html[data-size="2"]{font-size:23px}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--w);color:var(--ink);font:400 1rem/1.6 "Noto Sans HK","PingFang HK","Microsoft JhengHei",sans-serif;overflow-x:clip;padding-bottom:5.2rem}
h1,h2,h3,p,dl,dd,ol{margin:0}h1,h2,h3{line-height:1.25;font-weight:900;text-wrap:balance}
h2{font-size:1.9rem}h3{font-size:1.3rem}
a{color:inherit}a:focus-visible,button:focus-visible{outline:4px solid var(--red);outline-offset:3px}
.band{padding:2.2rem max(5vw,16px)}.in{max-width:1080px;margin:auto}
.btn{display:flex;align-items:center;justify-content:center;gap:.55rem;min-height:3.4rem;padding:.6rem .9rem;border:3px solid var(--ink);border-radius:14px;background:var(--w);font-weight:700;font-size:1.05rem;line-height:1.3;text-decoration:none;text-align:center}
.btn svg{width:1.5rem;height:1.5rem;fill:currentColor;flex:none}.btn.main{background:var(--red);border-color:var(--red);color:#fff}.btn:active{background:var(--ink);border-color:var(--ink);color:#fff}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style></head><body>

<style>
.top{background:var(--y);padding-block:1.1rem 0;overflow:hidden}
.top .in{display:grid;gap:.9rem}
.size{justify-self:end;font-family:inherit;font-size:1.05rem;font-weight:700;color:var(--ink);background:var(--w);border:3px solid var(--ink);border-radius:999px;min-height:3rem;padding:0 1.1rem;cursor:pointer}
h1{font-size:clamp(2.3rem,12vw,3.6rem);line-height:1.1}
.top p{font-size:1.15rem;font-weight:700}
.go{display:grid;gap:.6rem}.go .btn{justify-content:flex-start;font-size:1.2rem;min-height:3.7rem;padding-inline:1.1rem}
.go .btn small{font-size:.95rem;font-weight:400;margin-left:auto}
.art{display:block;width:100%;max-width:520px;margin:0 auto -4px;overflow:visible}
@media(min-width:760px){.top .in{grid-template-columns:1fr 1fr;align-items:end}.size{grid-column:1/-1}.txt{padding-bottom:2.4rem}}
.txt{display:grid;gap:.9rem}
</style>
<header class="band top"><div class="in">
<button class="size" id="size" type="button" aria-pressed="false">字體放大</button>
<div class="txt"><h1>心理學<br>輕鬆學</h1><p>廣東話影片，加埋課程資料</p>
<nav class="go" aria-label="主要內容">
<a class="btn main" href="#video">${icon.web.replace(/<path.*\/>/, '<path d="M7 4v16l13-8z"/>')}<span>睇影片</span><small>免費</small></a>
<a class="btn" href="#courses"><span>有得報嘅課程</span></a>
<a class="btn" href="#tv"><span>點樣喺電視睇</span></a></nav></div>
<svg class="art" viewBox="0 0 520 330" role="img" aria-label="手機將心理學影片投放去電視">
<ellipse cx="260" cy="322" rx="900" ry="34" fill="#e8a81c"/>
<path d="M168 286l-22 38h20l26-38zM352 286l22 38h-20l-26-38z" fill="#2b1238"/>
<rect x="84" y="34" width="352" height="256" rx="30" fill="#2b1238"/><rect x="104" y="54" width="312" height="216" rx="16" fill="#c4261d"/>
<path d="M104 200c80-40 210 24 312-30v84a16 16 0 0 1-16 16H120a16 16 0 0 1-16-16z" fill="#a51c15"/>
<path d="M214 270v-36c-22-14-36-36-36-64 0-46 36-82 84-82 46 0 78 32 80 74l20 34c3 6 0 10-6 11l-14 2v22c0 12-8 18-20 18h-22v21z" fill="#fff"/>
<path d="M300 270v-21h22c12 0 20-6 20-18v-22l14-2c6-1 9-5 6-11l-20-34c-1-20-9-38-22-51 10 50-6 100-62 126-10 5-24 7-44 1v32z" fill="#e6d9ec"/>
<g fill="none" stroke="#2b1238" stroke-width="9" stroke-linecap="round"><path d="M262 166a14 14 0 1 1-14-14 28 28 0 0 1 28 28 28 28 0 0 1-28 28 42 42 0 0 1-42-42 42 42 0 0 1 42-42 56 56 0 0 1 52 36"/></g>
<rect x="104" y="54" width="312" height="216" rx="16" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="3"/>
<g fill="none" stroke="#2b1238" stroke-width="8" stroke-linecap="round"><path d="M448 214a26 26 0 0 0-22-26M466 206a46 46 0 0 0-40-40"/></g>
<g transform="rotate(8 470 268)"><rect x="436" y="224" width="58" height="100" rx="11" fill="#fff" stroke="#2b1238" stroke-width="6"/><path d="M456 256v32l24-16z" fill="#c4261d"/></g>
</svg></div></header>

<style>
.vs{display:grid;gap:.8rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,21rem),1fr))}
.vw{border:2px solid var(--line);border-radius:16px;background:var(--w);overflow:hidden;display:flex;flex-direction:column}
.v{display:grid;grid-template-columns:minmax(0,36%) 1fr;gap:.8rem;align-items:center;padding:.6rem;text-decoration:none;flex:1}
.tick{font:inherit;font-weight:700;font-size:1.1rem;color:var(--ink);background:var(--soft);border:0;border-top:2px solid var(--line);min-height:3.3rem;display:flex;align-items:center;justify-content:center;gap:.6rem;cursor:pointer;width:100%}.tick[hidden]{display:none}
.tick svg{width:1.7rem;height:1.7rem;fill:var(--w);stroke:var(--ink);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;flex:none}.tick path{fill:none;opacity:0}.done .tick path{opacity:1}.done .tick rect{fill:var(--y)}
.op .tick{background:var(--y)}.tick:active{background:var(--ink);color:#fff}
.new{justify-self:start;background:var(--red);color:#fff!important;font-weight:900;border-radius:6px;padding:.05rem .55rem}.new[hidden]{display:none}
.vw.done,.wh,.arch:not(.done){display:none}
[data-view=watched] .vw,[data-view=watched] .nw,[data-view=watched] .top,[data-view=watched] #tv,[data-view=watched] #courses,[data-view=watched] footer{display:none}[data-view=watched] .wh{display:grid;gap:.9rem;max-width:34rem}[data-view=watched] .vw.done{display:flex}
.sy{margin-top:.9rem;font-weight:700;background:var(--soft);border-radius:10px;padding:.5rem .9rem;justify-self:start;width:fit-content;max-width:100%}.sy[hidden]{display:none}
.two{display:grid;gap:.7rem;margin-top:1rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr))}.nw p+p{margin-top:.3rem}
.toast{position:fixed;inset:auto 0 4.3rem;margin:auto;width:min(94vw,32rem);background:var(--ink);color:#fff;border:3px solid var(--y);border-radius:16px;padding:.7rem .7rem .7rem 1.1rem;display:flex;align-items:center;justify-content:space-between;gap:.8rem;z-index:6;font-weight:700}.toast[hidden]{display:none}
.toast button{font:inherit;font-weight:900;background:var(--y);color:var(--ink);border:0;border-radius:10px;min-height:3rem;padding:0 1.2rem;cursor:pointer;flex:none}
.v:active{background:var(--y)}
.th{position:relative;display:block;aspect-ratio:16/11;background:var(--ink);border-radius:10px;overflow:hidden}
.th img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pl{position:absolute;inset:0;margin:auto;width:2.7rem;height:2.7rem}.pl circle{fill:var(--red);stroke:#fff;stroke-width:3}.pl path{fill:#fff}
.tx{display:grid;gap:.15rem}.tx b{font-size:1.15rem;line-height:1.35}.tx span{font-size:.9rem;line-height:1.4}.big{background:var(--y);border-color:var(--y);max-width:34rem}.big .v{grid-template-columns:1fr;padding:.9rem}.big .th{aspect-ratio:16/8}.big .pl{width:4.6rem;height:4.6rem}.big b{font-size:1.45rem}.big .tx span{font-size:1rem}.big .tick{background:var(--w)}.big.op .tick{background:var(--w)}
.grp{margin-top:2.1rem}.grp h3{margin-bottom:.7rem;font-size:1.45rem}.note{margin:-.3rem 0 .7rem}
.ch{display:grid;gap:.7rem;margin-top:.8rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr))}
</style>
<main>
<section class="band" id="video"><div class="in">
<div class="nw"><h2>免費影片</h2><p>最近更新：${zhDate(updated)}</p><p>撳一下就會去 YouTube 播。睇完撳「睇過」，條片就會收起。</p>
<div class="two"><a class="btn" href="#watched">${icon.tick}<span>睇過嘅片（<span data-n>0</span>條）</span></a><a class="btn" href="#tv">點樣喺電視睇</a></div></div>
<div class="wh"><h2>睇過嘅片</h2><p id="none">暫時未有。睇完片，撳片下面嘅「睇過」，就會喺呢度搵返。</p><p id="some">想放返第一版，就撳片下面嘅「放返第一版」。</p>
<a class="btn main" href="#video">返去第一版</a></div>
<p class="sy" id="sy" role="status" hidden></p>
<p id="alldone" class="nw" hidden>全部睇晒喇！新片會陸續加入。</p>
<section class="grp"><h3>由呢條開始睇</h3>${card(first, 'big')}</section>
${freshHtml}${videoHtml}${archiveHtml}
<section class="grp nw"><h3>想繼續睇或者淨係聽</h3><div class="ch">
${btn('web', '「五分鐘心理學」全部影片', 'https://www.youtube.com/playlist?list=PLNSENJvwfwVLeDcEPmXmkbPdDbZYeOMbg')}
${btn('web', '樹洞香港 YouTube 頻道', 'https://www.youtube.com/@TreeholeHK')}
${btn('web', '「8分鐘一本書」頻道', 'https://www.youtube.com/@8minbook')}
${btn('web', '「五分鐘心理學」Podcast', 'https://podcasts.apple.com/hk/podcast/id1491146223')}
</div></section></div></section>

<style>
#tv{background:var(--ink);color:#fff}#tv ol{list-style:none;padding:0;display:grid;gap:.8rem;margin:1.2rem 0;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));counter-reset:s}
#tv li{counter-increment:s;display:grid;grid-template-columns:3rem 1fr;gap:.8rem;align-items:center;font-size:1.1rem;line-height:1.45}
#tv li::before{content:counter(s);display:grid;place-items:center;width:3rem;height:3rem;border-radius:50%;background:var(--y);color:var(--ink);font-weight:900;font-size:1.5rem}
#tv li svg{width:2.1rem;height:2.1rem;vertical-align:middle;fill:none;stroke:var(--y);stroke-width:2;stroke-linecap:round}
</style>
<section class="band" id="tv"><div class="in"><h2>喺電視睇影片</h2>
<ol><li><span>手機同電視用同一個 Wi-Fi</span></li><li><span>喺手機撳開影片</span></li>
<li><span>撳影片上面呢個掣 <svg viewBox="0 0 24 24" aria-label="投放掣" role="img"><path d="M3 8V5h18v14h-7M3 12a7 7 0 0 1 7 7M3 16a3 3 0 0 1 3 3"/></svg></span></li><li><span>揀你部電視個名，就會喺電視播</span></li></ol>
<p>見唔到個掣？喺電視開 YouTube，搜尋「樹洞香港」都得。</p></div></section>

<style>
.cs{display:grid;gap:1.1rem;margin-top:1.2rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr))}
.c{background:var(--w);border:3px solid var(--ink);border-radius:18px;padding:1.1rem;display:flex;flex-direction:column;gap:.7rem}
.st{align-self:start;background:var(--y);font-weight:700;border-radius:8px;padding:.25rem .7rem}.st.off{background:var(--soft)}
.c dl{border-top:2px solid var(--line)}.c dl div{display:grid;grid-template-columns:3.2rem 1fr;gap:.6rem;padding:.55rem 0;border-bottom:2px solid var(--line)}
dt{font-weight:700}dd strong{font-size:1.5rem;line-height:1.1;color:var(--red)}
.by{display:block;font-size:1.05rem;font-weight:700;margin-top:.2rem}.bs{display:grid;gap:.6rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));margin-top:auto}.bs .main{grid-column:1/-1;font-size:1.2rem}
.rel{align-self:start;border:2px solid var(--ink);border-radius:8px;padding:.1rem .6rem;font-weight:700}
.mo{background:var(--soft);border-radius:12px;padding:.8rem .9rem}.mo h4{margin:0 0 .3rem;font-size:1.1rem}.mo p{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:.6rem;padding:.35rem 0}.mo b{text-align:right}
.mo .tot{border-top:3px solid var(--ink);margin-top:.3rem;padding-top:.6rem;align-items:center;font-weight:700}.mo .tot b{font-size:1.7rem;line-height:1.1;color:var(--red);font-weight:900}
</style>
<section class="band" id="courses"><div class="in"><h2>有得報嘅課程</h2>
<p>全部有齊日期、時間同價錢。</p>
<div class="cs">${courses.map(course).join('')}</div></div></section>
</main>

<style>
footer{background:var(--y)}footer p+p{margin-top:.6rem}
.bar{position:fixed;inset:auto 0 0;background:var(--ink);display:grid;grid-template-columns:repeat(4,1fr);z-index:5}
.bar a{display:grid;place-items:center;min-height:4rem;color:#fff;font-weight:700;font-size:min(1.05rem,4.9vw);text-decoration:none;border-left:1px solid #5b4569;text-align:center;line-height:1.25}
.bar a:first-child{border:0}.bar a:active{background:var(--red)}
</style>
<footer class="band"><div class="in"><p><b>課程資料喺${zhDate(updated)}核對。</b>報名前打電話問多一次日期、價錢同名額。</p><p>影片同圖片屬於各頻道所有。睇過次數係大約數字。</p></div></footer>
<nav class="bar" aria-label="快速選單"><a href="#video">影片</a><a href="#tv">睇電視</a><a href="#courses">課程</a><a href="#watched"><span>睇過<br><span data-n>0</span>條</span></a></nav>
<div class="toast" id="toast" role="status" hidden><span></span><button type="button" id="undo">還原</button></div>

<script>{
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const root=document.documentElement,size=document.getElementById('size');
const setSize=on=>{on?root.dataset.size='2':delete root.dataset.size;size.textContent=on?'字體縮返細':'字體放大';size.setAttribute('aria-pressed',on)};
setSize(store.get('psy-size')==='2');
size.addEventListener('click',()=>{const on=root.dataset.size!=='2';setSize(on);store.set('psy-size',on?'2':'1')});
const list=k=>{try{return JSON.parse(store.get(k))||[]}catch{return[]}};
let opened=list('psy-seen'),done=list('psy-done'),last=null,timer;
const cards=[...document.querySelectorAll('.vw')],toast=document.getElementById('toast');
const draw=()=>{
  const watched=root.dataset.view==='watched';
  cards.forEach(c=>{const on=done.includes(c.dataset.id);c.classList.toggle('done',on);c.classList.toggle('op',!on&&opened.includes(c.dataset.id));
    const b=c.querySelector('.tick');b.hidden=false;b.setAttribute('aria-pressed',on);b.lastElementChild.textContent=on?'放返第一版':'睇過'});
  document.querySelectorAll('.grp').forEach(g=>{const own=[...g.querySelectorAll('.vw')];if(own.length)g.hidden=!own.some(c=>watched?c.classList.contains('done'):!c.matches('.done,.arch'))});
  const n=cards.filter(c=>c.classList.contains('done')).length;
  document.querySelectorAll('[data-n]').forEach(e=>e.textContent=n);
  document.getElementById('none').hidden=n>0;document.getElementById('some').hidden=n===0;
  document.getElementById('alldone').hidden=cards.some(c=>!c.matches('.done,.arch'));
};
const keepDone=()=>{store.set('psy-done',JSON.stringify(done));draw()};
const setDone=(id,on)=>{done=done.filter(x=>x!==id);if(on)done.push(id);keepDone();if(fam){wait[id]=on?1:0;store.set('psy-wait',JSON.stringify(wait));sync()}};
/* Family link: #f=KEY turns on sharing of the watched list. The key is not in this page; the ordinary link never syncs. */
const SYNC=${JSON.stringify(SYNC_URL)};
const hash=()=>{const p=location.hash.slice(1).split('&'),f=p.find(x=>x.startsWith('f='));return{key:f&&/^f=[\\w-]{12,64}$/.test(f)?f.slice(2):'',to:p.find(x=>x&&!x.startsWith('f='))||''}};
const linkKey=hash().key;if(linkKey)store.set('psy-fam',linkKey);
const fam=SYNC?linkKey||store.get('psy-fam')||'':'';
const sy=document.getElementById('sy'),tell=t=>{sy.textContent=t;sy.hidden=!t};
let wait={},busy=false,again=false,retry;try{wait=JSON.parse(store.get('psy-wait'))||{}}catch{}
const sync=async()=>{
  if(!fam)return;if(busy){again=true;return}
  busy=true;clearTimeout(retry);const sent={...wait};
  try{
    const res=await fetch(SYNC,{method:'POST',body:JSON.stringify({k:fam,set:sent}),keepalive:true,signal:AbortSignal.timeout?.(20000)}),j=await res.json();
    if(!j.ok)throw new Error(j.why);
    for(const id in sent)if(wait[id]===sent[id])delete wait[id];
    store.set('psy-wait',JSON.stringify(wait));store.set('psy-joined',fam);
    const all=new Set(j.done);for(const id in wait)wait[id]?all.add(id):all.delete(id);
    done=[...all];keepDone();tell('「睇過」已同屋企人同步');
  }catch(e){
    const bad=e.message==='key';tell(bad?'呢條屋企人專用 link 用唔到，暫時只記喺呢部手機':'暫時同步唔到，會自動再試');
    if(!bad)retry=setTimeout(sync,30000);
  }
  busy=false;if(again){again=false;sync()}
};
const say=(id,on)=>{last=[id,!on];toast.firstElementChild.textContent=on?'已收起，放入「睇過」':'已放返第一版';toast.hidden=false;clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,8000)};
cards.forEach(c=>{const id=c.dataset.id;
  c.querySelector('.v').addEventListener('click',()=>{if(!opened.includes(id)){opened.push(id);store.set('psy-seen',JSON.stringify(opened))}draw()});
  c.querySelector('.tick').addEventListener('click',()=>{const on=!done.includes(id);setDone(id,on);say(id,on)})});
document.getElementById('undo').addEventListener('click',()=>{if(last)setDone(...last);toast.hidden=true});
const route=()=>{const{to}=hash(),w=to==='watched';w?root.dataset.view='watched':delete root.dataset.view;draw();
  if(w)scrollTo(0,0);else if(to)document.getElementById(to)?.scrollIntoView()};
/* Keep the key in the address while moving around, so adding the page to the Home Screen keeps it too. */
if(linkKey)document.querySelectorAll('a[href^="#"]').forEach(a=>{a.href='#f='+linkKey+'&'+a.hash.slice(1);a.addEventListener('click',()=>{if(a.hash===location.hash)route()})});
addEventListener('hashchange',()=>{const k=hash().key;k&&k!==linkKey?location.reload():route()});if(hash().to==='watched'||(linkKey&&hash().to))route();else draw();
if(fam){if(store.get('psy-joined')!==fam)done.forEach(id=>wait[id]??=1);sync();
  addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})}
document.querySelectorAll('.new').forEach(e=>e.hidden=Date.now()-Date.parse(e.dataset.up+'T00:00:00+08:00')>30*864e5);
const now=Date.now();
document.querySelectorAll('.st[data-open]').forEach(s=>{if(now>=Date.parse(s.dataset.end)){s.textContent='呢期應該已截止，打電話問下一期';s.classList.add('off')}else if(now>=Date.parse(s.dataset.open))s.textContent=s.dataset.now});
}</script>
</body></html>`;
writeFileSync(new URL('./index.html', import.meta.url), html);
console.log(`built: ${all.length} videos, ${courses.length} courses`);
