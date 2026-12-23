// 景盖 AI 课 · 静态站点生成器 v2
// 用法：node tools/build-site.mjs          （生成 index.html + lessons/*.html + sitemap.xml + llms.txt）
// 数据源：assets/data.js?v=20261223（99 集入门课）+ ../动画工程/课程/L01..L20.json（工作流实战课）
// 说明：SITE_BASE 是发布域名；还没定发布地址时先用占位，定了改这一行重跑即可。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE_DIR = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const PROJ_DIR = path.resolve(SITE_DIR, '..')
const SITE_BASE = (process.env.SITE_BASE || 'https://yuanyijing-ai.app.workbuddy.host/').replace(/\/?$/, '/')
const SHARE_CODE = process.env.SHARE_CODE !== undefined ? process.env.SHARE_CODE : 'RNBKYE6H6Y'   // SHARE_CODE='' 表示不加 ?sharecode=
const SHARE_Q = SHARE_CODE ? `?sharecode=${SHARE_CODE}` : ''
const TODAY = '2026-12-19'

/* ---------------- 数据 ---------------- */
const raw = fs.readFileSync(path.join(SITE_DIR, 'assets/data.js?v=20261223'), 'utf8')
const C = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1))
if (C.episodes.length !== 99) throw new Error('入门课应为 99 集，实际 ' + C.episodes.length)

const STAGES = [
  { no: '01', name: '认识 AI', glyph: '认', desc: '看懂 AI 的本事和边界：它为什么像，又为什么不可靠', from: 1, to: 10 },
  { no: '02', name: '使用 AI', glyph: '用', desc: '选一个顺手的工具，问出第一句有用的话', from: 11, to: 20 },
  { no: '03', name: '提示词', glyph: '词', desc: '把一件活拆成它听得懂的话，一步步写清楚', from: 21, to: 32 },
  { no: '04', name: '日常应用', glyph: '常', desc: '求职、写作、表格、行程——每天用得上的活', from: 33, to: 60 },
  { no: '05', name: '自媒体', glyph: '媒', desc: '做号第一步、标题、开头三秒、发完怎么复盘', from: 61, to: 65 },
  { no: '06', name: '知识库', glyph: '库', desc: '把资料变成能问得出来的东西，还能每月复盘', from: 66, to: 74 },
  { no: '07', name: '自动化', glyph: '动', desc: '哪些活值得交给它自己跑、怎么设、怎么不出岔子', from: 75, to: 85 },
  { no: '08', name: '智能体', glyph: '体', desc: '给它工具、划边界，让它把整件事办完', from: 86, to: 96 },
  { no: '09', name: '编程开发', glyph: '码', desc: '不会写代码，也能说清要它写什么、怎么问报错', from: 97, to: 99 },
]
const pad2 = n => String(n).padStart(2, '0')
const stageOf = num => STAGES.find(s => num >= s.from && num <= s.to)
const eps = C.episodes.map(e => ({ ...e, num: +e.id, stage: stageOf(+e.id) }))

// 长课 20 节
const MOD_DESC = {
  '打通工作流': '先把活拆开：五步交付法、四问一复述、分步验收、三查一签',
  '职场高频交付': '方案、汇报、周报、纪要、调研报告、表格与数据',
  '从活到产品': '盘点、交付物、定价、接单话术、交付与验收',
  '开始变现': '获客、案例、边界、复购与提价、一个月复盘',
}
const longs = []
for (let i = 1; i <= 20; i++) {
  const id = 'L' + pad2(i)
  const j = JSON.parse(fs.readFileSync(path.join(PROJ_DIR, '动画工程/课程', id + '.json'), 'utf8'))
  const sc = mode => j.scenes.find(s => s.mode === mode)
  const end = sc('end'), tpl = sc('template'), hw = sc('homework'), host = sc('host')
  const modFull = j.meta.module // 例：模块一 · 打通工作流
  const [modNo, modName] = modFull.split('·').map(s => s.trim())
  longs.push({
    id, num: i, no: j.meta.no, title: j.meta.title, module: modFull, modNo, modName,
    dur: j.total, core: end.args[1], next: end.args[2],
    cardTitle: tpl.args[0], cardRows: tpl.args.slice(1).map(s => s.replace(/^[①②③④⑤⑥⑦⑧⑨⑩]\s*/, '')),
    hw: hw.args.slice(1), hostBig: host.args[1],
    lines: j.shots.map(s => ({ t: s.t, text: s.line })),
  })
}
// 番外篇（L21 → lessons/X01.html）
let extraLong = null
{
  const fp = path.join(PROJ_DIR, '动画工程/课程', 'L21.json')
  if (fs.existsSync(fp)) {
    const j = JSON.parse(fs.readFileSync(fp, 'utf8'))
    const sc = mode => j.scenes.find(s => s.mode === mode)
    const end = sc('end'), tpl = sc('template'), hw = sc('homework'), host = sc('host')
    const [modNo, modName] = j.meta.module.split('·').map(s => s.trim())
    extraLong = {
      id: 'L21', pageId: 'X01', num: 21, no: j.meta.no, title: j.meta.title, module: j.meta.module, modNo, modName,
      dur: j.total, core: end.args[1], next: end.args[2],
      cardTitle: tpl.args[0], cardRows: tpl.args.slice(1).map(s => s.replace(/^[①②③④⑤⑥⑦⑧⑨⑩]\s*/, '')),
      hw: hw.args.slice(1), hostBig: host.args[1],
      lines: j.shots.map(s => ({ t: s.t, text: s.line })),
    }
  }
}
const MODULES = []
for (const L of longs) {
  let m = MODULES.find(x => x.modNo === L.modNo)
  if (!m) { m = { modNo: L.modNo, name: L.modName, items: [] }; MODULES.push(m) }
  m.items.push(L)
}
const TOTAL_SEC = eps.reduce((a, e) => a + e.duration, 0) + longs.reduce((a, l) => a + l.dur, 0)
const LONG_SEC = longs.reduce((a, l) => a + l.dur, 0)

/* ---------------- 工具 ---------------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const clock = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') }
const cnDur = s => { s = Math.round(s); const m = Math.floor(s / 60), r = s % 60; return m ? `${m} 分 ${r} 秒` : `${r} 秒` }
const min1 = s => (s / 60).toFixed(1).replace(/\.0$/, '') + ' 分钟'
const isoDur = s => { s = Math.round(s); return 'PT' + Math.floor(s / 60) + 'M' + (s % 60) + 'S' }
const write = (rel, html) => { const p = path.join(SITE_DIR, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, html); }

/* ---------------- 公共片段 ---------------- */
const HEAD_JS = `<script>document.documentElement.classList.add('js')</script>`
const ANALYTICS = `<script async src="https://cdn.jsdelivr.net/npm/@tencent-ai/workbuddy-analytics@latest/lib/analytics.global.js"></script>`
const INSIGHTS = `<script async src="https://qianji-insights.app.workbuddy.host/track.js?sharecode=DE6VBHSFU4" data-site="course"></script>`
const FAVICON = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%232f6fd0'/%3E%3Ctext x='32' y='45' font-size='36' font-weight='700' text-anchor='middle' fill='%23fff' font-family='sans-serif'%3E景%3C/text%3E%3C/svg%3E`
const ARROW = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`
const PLAY = `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>`

function logo(href, small) {
  return `<a class="brand" href="${href}"><span class="brand-logo" aria-hidden="true">景</span><span>景盖 AI 课${small ? `<small>${small}</small>` : ''}</span></a>`
}

/* ---------------- 首页 ---------------- */
const stageCards = STAGES.map((s, i) => {
  const items = eps.filter(e => e.stage === s)
  const ids = items.map(e => e.id).join(',')
  return `<a class="stage-card" href="lessons/${items[0].id}.html" data-stage-ids="${ids}" data-reveal style="--d:${(i % 3) * 70}ms">
  <div class="sc-top"><span class="sc-no">阶段 ${s.no}</span><span class="sc-glyph" aria-hidden="true">${s.glyph}</span></div>
  <div class="sc-name">${esc(s.name)}</div>
  <div class="sc-desc">${esc(s.desc)}</div>
  <div class="sc-foot"><div><div class="sc-range">第 ${s.from}–${s.to} 集 · ${items.length} 课</div><div class="sc-prog">已看 0/${items.length}</div></div><div class="ring" data-ring><b>0%</b></div></div>
</a>`
}).join('\n')

const modCards = MODULES.map((m, i) => {
  const dur = m.items.reduce((a, x) => a + x.dur, 0)
  return `<a class="mod-card" href="lessons/${m.items[0].id}.html" data-reveal style="--d:${i * 70}ms">
  <span class="m-k">${m.modNo}</span>
  <h3>${esc(m.name)}</h3>
  <p>${esc(MOD_DESC[m.name] || '')}</p>
  <div class="m-meta">${m.items.length} 节 · ${(dur / 60).toFixed(1)} 分钟 →</div>
</a>`
}).join('\n')

const longItems = longs.map(L => {
  return `<a class="long-item" data-id="${L.id}" href="lessons/${L.id}.html">
  <span class="li-no">${pad2(L.num)}</span>
  <div class="li-main"><div class="li-title">${esc(L.title)}</div><div class="li-meta">${esc(L.modNo)} · ${esc(L.modName)} · 方法卡：${esc(L.cardTitle)}</div></div>
  <span class="li-dur">${(L.dur / 60).toFixed(1)} 分</span><span class="li-arr" aria-hidden="true">→</span>
</a>`
}).join('\n')

const chips = `<button class="chip on" data-filter="all">全部<span>99</span></button>` +
  STAGES.map(s => `<button class="chip" data-filter="${s.no}">${esc(s.name)}<span>${s.to - s.from + 1}</span></button>`).join('')

const epCards = eps.map((e, i) => {
  return `<a class="ep-card" data-id="${e.id}" data-stage="${e.stage.no}" data-label="第 ${e.num} 课" href="lessons/${e.id}.html" data-reveal style="--d:${(i % 4) * 60}ms">
  <div class="ep-cover"><img src="assets/covers/${e.id}.jpg?v=20261223" alt="第 ${e.num} 课封面：${esc(e.subject)}" loading="lazy" width="640" height="360"><span class="ep-badge">第 ${e.num} 课</span><span class="ep-state" aria-label="已看完">✓</span></div>
  <div class="ep-body"><div class="ep-subj">${esc(e.subject)}</div><div class="ep-core">${esc(e.core)}</div>
  <div class="ep-foot"><span class="st">${esc(e.stage.name)}</span><span>${clock(e.duration)}</span></div></div>
</a>`
}).join('\n')

const searchIndex = [
  ...eps.map(e => ({ t: `第 ${e.num} 课 · ${e.subject}`, d: `${e.core} ${(e.points || []).join(' ')} ${e.short || ''} ${e.stage.name}`, u: `lessons/${e.id}.html`, k: '入门' })),
  ...longs.map(L => ({ t: `${L.no} · ${L.title}`, d: `${L.core} ${L.modName} ${L.cardTitle}`, u: `lessons/${L.id}.html`, k: '实战' })),
]

const totalMin = Math.round(TOTAL_SEC / 60)
const homeJson = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': SITE_BASE + '#website', name: '景盖 AI 课', url: SITE_BASE, inLanguage: 'zh-CN', description: '免费 AI 动画课：99 集 AI 入门课 + 20 节 AI 工作流实战课，共 119 节。' },
    { '@type': 'Course', '@id': SITE_BASE + '#intro', name: '景盖 AI 入门课（99 集）', description: '从认识 AI 到编程开发的 99 集免费动画课', provider: { '@type': 'Person', name: '景盖' }, isAccessibleForFree: true, inLanguage: 'zh-CN', url: SITE_BASE + '#intro', hasPart: eps.slice(0, 3).map(e => ({ '@type': 'VideoObject', name: `第 ${e.num} 课 · ${e.subject}`, url: `${SITE_BASE}lessons/${e.id}.html` })) },
    { '@type': 'Course', '@id': SITE_BASE + '#long', name: 'AI 工作流实战课（20 节）', description: '从职场工作流到变现副业的 20 节长视频系统课', provider: { '@type': 'Person', name: '景盖' }, isAccessibleForFree: true, inLanguage: 'zh-CN', url: SITE_BASE + '#long', hasPart: longs.slice(0, 3).map(L => ({ '@type': 'VideoObject', name: `${L.no} · ${L.title}`, url: `${SITE_BASE}lessons/${L.id}.html` })) },
  ],
})

const indexHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>景盖 AI 课 · 119 节免费 AI 动画课（入门 99 集 + 工作流实战 20 节）</title>
<meta name="description" content="景盖 AI 课：99 集 AI 入门动画课 + 20 节 AI 工作流实战课，共 119 节免费观看。从认识 AI、提示词，到自动化、智能体，再到把活交出去、变成钱。每集附练习卡或方法卡，无付费墙。">
<meta name="theme-color" content="#f4f8fd">
<link rel="canonical" href="${SITE_BASE}">
<meta property="og:title" content="景盖 AI 课 · 119 节免费 AI 动画课">
<meta property="og:description" content="99 集入门 + 20 节实战：从认识 AI，到能交活、能变现。">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE_BASE}">
<meta property="og:image" content="${SITE_BASE}assets/covers/01.jpg?v=20261223">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${FAVICON}">
<link rel="stylesheet" href="assets/site/site.css">
<script type="application/ld+json">${homeJson}</script>
${ANALYTICS}
${INSIGHTS}
${HEAD_JS}
</head>
<body class="page-home">

<header class="topbar">
  <div class="wrap topbar-inner">
    ${logo('#')}
    <nav class="nav" aria-label="主导航">
      <a href="#route">学习路线</a>
      <a href="#intro">入门课 99 集</a>
      <a href="#long">工作流实战</a>
      <a href="skills.html" data-qj-event="go_skills" data-qj-label="home_nav">千技技能包</a>
      <a href="labs.html#/labs">互动实验</a>
    </nav>
    <div class="top-actions">
      <div class="search">
        <label class="sr-only" for="q">搜索课程</label>
        <input id="q" type="search" placeholder="搜课程、关键词" autocomplete="off" spellcheck="false">
        <div class="search-results" id="searchResults" role="listbox" aria-label="搜索结果"></div>
      </div>
    </div>
  </div>
</header>

<main>
  <section class="hero">
    <div class="hero-bg" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <span class="eyebrow"><b>免费</b>· 无付费墙 · 共 119 节 · 每集 1 分半到 8 分钟</span>
        <h1>从零开始，<br>把 AI <span class="hl">学成能交活的手艺</span></h1>
        <p class="lead">两门课：<b>99 集入门动画课</b>讲清 AI 是什么、怎么问、怎么让它干真活；<b>20 节工作流实战课</b>带你把活拆开、交出去、再变成钱。每集一张练习卡或方法卡，看完就能上手。</p>
        <div class="cta-row">
          <a class="btn primary" data-resume="intro" href="lessons/01.html">开始第 1 课 <span class="arr">→</span></a>
          <a class="btn ghost" href="#long">看工作流实战课 ${ARROW}</a>
        </div>
        <div class="stats">
          <div class="stat"><b><span data-count="119">119</span><small>节</small></b><span>99 集入门 + 20 节实战</span></div>
          <div class="stat"><b><span data-count="${totalMin}">${totalMin}</span><small>分钟</small></b><span>约 ${(TOTAL_SEC / 3600).toFixed(1)} 小时</span></div>
          <div class="stat"><b><span data-count="13">13</span><small>段</small></b><span>9 个入门阶段 + 4 个实战模块</span></div>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="blob"></div>
        <div class="player-card">
          <div class="pc-cover"><img src="assets/covers/01.jpg?v=20261223" alt=""><span class="pc-play">${PLAY}</span></div>
          <div class="pc-bar"><b>第 1 课 · AI 到底是什么？</b><span>1 分 31 秒 · 认识 AI · AI 合成配音</span><div class="pc-line"><i></i></div></div>
        </div>
        <div class="float-chip c1"><span class="dot"></span>已看完 <b data-total-progress>0</b> / 99 集</div>
        <div class="float-chip c2"><span class="dot"></span>20 节实战课 · 附方法卡</div>
        <div class="float-chip c3"><span class="dot"></span>每集可单独分享</div>
      </div>
    </div>
  </section>

  <section class="section" id="route">
    <div class="wrap">
      <div class="sec-head" data-reveal>
        <div><span class="kicker">Learning path</span><h2>先看路，再出发</h2><p class="sec-sub">九个阶段，从认识 AI 一路走到编程开发。每段多少集、学到哪了，都在卡上。</p></div>
        <a class="sec-link" href="#intro">看全部 99 集 <span class="arr">→</span></a>
      </div>
      <div class="stage-grid">
${stageCards}
      </div>
    </div>
  </section>

  <section class="section" id="long">
    <div class="wrap">
      <div class="sec-head" data-reveal>
        <div><span class="kicker">实战课 · 20 节 · ${Math.round(LONG_SEC / 60)} 分钟</span><h2>从会问，到能交活、能变现</h2><p class="sec-sub">《AI 工作流实战课》：四个模块 20 节长课。每节一张可以抄走的方法卡，外加一段完整演示和一道当天能做的作业。</p></div>
        <a class="sec-link" href="lessons/L01.html">进入第 1 节 <span class="arr">→</span></a>
      </div>
      <div class="mod-grid">
${modCards}
      </div>
      <div class="long-cols">
${longItems}
      </div>
    </div>
  </section>

  <section class="section" id="intro">
    <div class="wrap">
      <div class="sec-head" data-reveal>
        <div><span class="kicker">入门课 · 99 集 · 约 ${Math.round(eps.reduce((a, e) => a + e.duration, 0) / 60)} 分钟</span><h2>一集一件小事，从 0 走到能上手</h2><p class="sec-sub">每集 1 分半左右，讲清一件关于 AI 的小事，配一张练习卡。点封面进去就能看。</p></div>
        <span class="sec-sub" data-filter-info>当前显示 99 集</span>
      </div>
      <div class="chips" role="tablist" aria-label="按阶段筛选">${chips}</div>
      <div class="ep-grid">
${epCards}
      </div>
      <div class="empty-note">这个阶段暂时没有课程。</div>
    </div>
  </section>

  <section class="section tight" id="labs">
    <div class="wrap">
      <div class="band" data-reveal>
        <div><h3>边看边动手：2 个互动实验</h3><p>把「许愿」改写成交代活儿；从一堆回答里挑出有出处的那条。两分钟做完，对应第 3、4 课。</p></div>
        <div class="lab-row"><a class="btn yellow sm" href="labs.html#/labs/prompt">实验一：改写提示词</a><a class="btn ghost sm" href="labs.html#/labs/source">实验二：找有出处的回答</a></div>
      </div>
    </div>
  </section>
  <section class="section tight" id="qianji">
    <div class="wrap">
      <div class="band qianji" data-reveal>
        <div><h3>想要现成的 1000 个 AI 技能？</h3><p>千技技能包：1 个总技能 + 14 个生活场景包，让 AI 知道什么时候该用哪一条。一次买断，开卖后前 7 天创始价 ¥19.9，之后标准价 ¥39.9；开卖后可在购买页一键付款，也欢迎先进免费群了解。</p></div>
        <div class="lab-row"><a class="btn primary sm" href="skills.html" data-qj-event="buy_click" data-qj-label="home_band">看看千技技能包</a><a class="btn ghost sm" href="lessons/X01.html" data-qj-event="go_x01" data-qj-label="home_band">先看番外：什么是 Skill</a></div>
      </div>
    </div>
  </section>
</main>

<footer class="site-footer">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        <div class="foot-brand"><span class="brand-logo" aria-hidden="true" style="width:28px;height:28px;border-radius:9px;font-size:15px">景</span>景盖 AI 课</div>
        <p class="foot-note">两门免费动画课：99 集 AI 入门课 + 20 节 AI 工作流实战课。课程免费观看，不设付费墙；学习进度与练习内容只保存在你的浏览器本地。</p>
      </div>
      <div class="foot-col"><h4>课程</h4><a href="lessons/01.html">入门课 · 第 1 课</a><a href="lessons/L01.html">实战课 · 第 1 节</a><a href="#route">学习路线</a></div>
      <div class="foot-col"><h4>更多</h4><a href="skills.html">千技技能包</a><a href="labs.html#/labs">互动实验</a><a href="llms.txt">llms.txt</a><a href="sitemap.xml">站点地图</a></div>
    </div>
    <div class="foot-legal">片中旁白为 AI 合成配音（Breeze TTS 2）。播放器与动画渲染代码参考自 zarockfat/zhanggungun-ai-course（MIT），页面、内容与讲师形象为原创。案例均为教学示意。</div>
  </div>
</footer>

<script>window.SEARCH_INDEX=${JSON.stringify(searchIndex)};</script>
<script src="assets/site/site.js" defer></script>
</body>
</html>`

/* ---------------- 单集页（入门课） ---------------- */
function introPage(e, prev, next, siblings) {
  const st = e.stage
  const desc = `${e.core}。${(e.points || []).join('；')}。景盖 AI 入门课第 ${e.num} 集，${cnDur(e.duration)}，附讲稿全文与练习卡。`
  const json = JSON.stringify({
    '@context': 'https://schema.org', '@graph': [
      { '@type': 'VideoObject', name: `第 ${e.num} 课 · ${e.subject}`, description: desc, thumbnailUrl: [`${SITE_BASE}assets/covers/${e.id}.jpg?v=20261223`], uploadDate: '2026-12-16T08:00:00+08:00', duration: isoDur(e.duration), url: `${SITE_BASE}lessons/${e.id}.html`, embedUrl: `${SITE_BASE}lessons/${e.id}.html`, inLanguage: 'zh-CN', isFamilyFriendly: true, publisher: { '@type': 'Person', name: '景盖' }, partOfSeries: { '@type': 'Course', name: '景盖 AI 入门课', url: SITE_BASE + '#intro' } },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '景盖 AI 课', item: SITE_BASE }, { '@type': 'ListItem', position: 2, name: `第 ${e.num} 课 · ${e.subject}`, item: `${SITE_BASE}lessons/${e.id}.html` }] },
    ],
  })
  const points = (e.points || []).map((p, i) => `<div class="pt"><b>${i + 1}</b><span>${esc(p)}</span></div>`).join('')
  const lines = e.lines.map(l => `<div class="tl" data-t="${l.t}"><span class="tt">${clock(l.t)}</span><span>${esc(l.text)}</span></div>`).join('\n')
  const chaps = (e.chapters || []).map(c => `<button type="button" data-t="${c.t}"><span>${esc(c.label)}</span><span>${clock(c.t)}</span></button>`).join('')
  const checks = (e.practice.checklist || []).map((c, i) => `<label class="chk-item"><input type="checkbox" data-i="${i}"><span>${esc(c)}</span></label>`).join('\n')
  const prevLink = prev ? `<a class="nav-card" href="${prev.id}.html"><small>← 上一集</small><b>第 ${prev.num} 课 · ${esc(prev.subject)}</b></a>` : `<span class="nav-card blank"></span>`
  const nextLink = next ? `<a class="nav-card next" href="${next.id}.html"><small>下一集 →</small><b>第 ${next.num} 课 · ${esc(next.subject)}</b></a>` : `<span class="nav-card blank"></span>`
  const sideLinks = siblings.map(s => `<a class="${s.id === e.id ? 'cur' : ''}" href="${s.id}.html">第 ${s.num} 课 · ${esc(s.subject)}<span>${clock(s.duration)}</span></a>`).join('')
  const sideNext = next ? `<a class="side-card side-next" href="${next.id}.html"><h4>下一集</h4><div class="sn-cover"><img src="../assets/covers/${next.id}.jpg?v=20261223" alt="" loading="lazy"></div><b>第 ${next.num} 课 · ${esc(next.subject)}</b><span>${esc(next.core)} →</span></a>` : ''
  const stickyPrev = prev ? `<a href="${prev.id}.html">← 上一集</a>` : `<a class="dis">← 上一集</a>`
  const stickyNext = next ? `<a class="primary" href="${next.id}.html">下一集 →</a>` : `<a class="dis">已是最后一课</a>`

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>第 ${e.num} 课 · ${esc(e.subject)}｜景盖 AI 课</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE_BASE}lessons/${e.id}.html">
<meta property="og:title" content="第 ${e.num} 课 · ${esc(e.subject)}｜景盖 AI 课">
<meta property="og:description" content="${esc(e.core)} · ${esc(desc)}">
<meta property="og:type" content="video.episode">
<meta property="og:url" content="${SITE_BASE}lessons/${e.id}.html">
<meta property="og:image" content="${SITE_BASE}assets/covers/${e.id}.jpg?v=20261223">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${FAVICON}">
<link rel="stylesheet" href="../assets/site/site.css">
<script type="application/ld+json">${json}</script>
${ANALYTICS}
${INSIGHTS}
${HEAD_JS}
</head>
<body class="page-lesson">

<header class="topbar">
  <div class="wrap topbar-inner">
    ${logo('../index.html')}
    <nav class="nav" aria-label="主导航">
      <a href="../index.html#route">学习路线</a>
      <a class="on" href="../index.html#intro">入门课 99 集</a>
      <a href="../index.html#long">工作流实战</a>
      <a href="../skills.html">千技技能包</a>
      <a href="../labs.html#/labs">互动实验</a>
    <div class="top-actions"><a class="btn ghost sm" href="../index.html#intro">全部课程</a></div>
  </div>
</header>

<main class="lwrap">
  <nav class="crumb" aria-label="面包屑"><a href="../index.html">景盖 AI 课</a><span>/</span><a href="../index.html#intro">入门课</a><span>/</span><b>第 ${e.num} 课 · ${esc(st.name)}</b></nav>
  <div class="lhead">
    <span class="l-k">入门课 · ${esc(st.name)} · 阶段 ${st.no}</span>
    <h1>第 ${e.num} 课 · ${esc(e.subject)}</h1>
    <div class="meta-row"><span>${cnDur(e.duration)}</span><i></i><span>${e.linesCount} 句台词</span><i></i><span>${e.chars} 字</span><i></i><span>AI 合成配音</span></div>
  </div>

  <div class="player-box">
    <video id="video" controls playsinline preload="metadata" poster="../assets/covers/${e.id}.jpg?v=20261223">
      <source src="../assets/video/${e.id}.mp4?v=20261223" type="video/mp4">
      你的浏览器不支持视频播放，<a href="../assets/video/${e.id}.mp4?v=20261223">点这里下载视频</a>。
    </video>
  </div>

  <div class="tool-row">
    <button class="tool-btn" id="markDone" type="button" aria-pressed="false">标记为已看完</button>
    ${next ? `<a class="tool-btn blue" href="${next.id}.html">下一集 →</a>` : ''}
    <span class="tool-spacer"></span>
    <a class="tool-btn" href="../index.html#route">看学习路线</a>
  </div>

  <div class="lgrid">
    <div>
      <section class="panel">
        <div class="panel-h"><h2>这一集讲什么</h2></div>
        <div><span class="quote">${esc(e.core)}</span></div>
        <div class="points">${points}</div>
      </section>

      <section class="panel">
        <div class="panel-h"><h2>台词全文</h2><span class="ph-note" data-tip>点一句，视频跳到那一句</span></div>
        <div class="transcript" id="transcript">
${lines}
        </div>
      </section>

      <section class="panel">
        <div class="panel-h"><h2>练习卡 · ${esc(e.practice.title || '换你试一次')}</h2><span class="ph-note">打勾自动存在本机</span></div>
        <p class="prac-task">${esc(e.practice.task)}</p>
        <p class="prac-ph">${esc(e.practice.placeholder || '')}</p>
        <div class="chk-list">
${checks}
        </div>
      </section>

      <div class="nav-cards">
        ${prevLink}
        ${nextLink}
      </div>
    </div>

    <aside class="side">
      <div class="side-card">
        <h4>本集章节 · 点击跳转</h4>
        <div class="chaps">${chaps}</div>
      </div>
      ${sideNext}
      <div class="side-card side-links">
        <h4>${esc(st.name)} · 同阶段其他课</h4>
        ${sideLinks}
      </div>
    </aside>
  </div>
</main>

<div class="sticky-next">${stickyPrev}${stickyNext}</div>

<footer class="site-footer">
  <div class="wrap foot-note">景盖 AI 课 · 入门课第 ${e.num} 集。片中旁白为 AI 合成配音；播放器与动画渲染代码参考自 zarockfat/zhanggungun-ai-course（MIT，保留署名）。案例为教学示意。学习进度只保存在你的浏览器本地。</div>
</footer>

<script>window.__LESSON={id:${JSON.stringify(e.id)},kind:'intro'};</script>
<script src="../assets/site/site.js" defer></script>
</body>
</html>`
}

/* ---------------- 单集页（长课） ---------------- */
function longPage(L, prev, next, sibs) {
  const desc = `${L.core}。${L.no}，${L.modNo} · ${L.modName}，${min1(L.dur)}，附方法卡「${L.cardTitle}」与完整讲稿。`
  const json = JSON.stringify({
    '@context': 'https://schema.org', '@graph': [
      { '@type': 'VideoObject', name: `${L.no} · ${L.title}`, description: desc, thumbnailUrl: [`${SITE_BASE}assets/long/covers/${L.id}.jpg?v=20261223`], uploadDate: '2026-12-18T12:00:00+08:00', duration: isoDur(L.dur), url: `${SITE_BASE}lessons/${L.id}.html`, embedUrl: `${SITE_BASE}lessons/${L.id}.html`, inLanguage: 'zh-CN', isFamilyFriendly: true, publisher: { '@type': 'Person', name: '景盖' }, partOfSeries: { '@type': 'Course', name: 'AI 工作流实战课', url: SITE_BASE + '#long' } },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '景盖 AI 课', item: SITE_BASE }, { '@type': 'ListItem', position: 2, name: 'AI 工作流实战课', item: SITE_BASE + '#long' }, { '@type': 'ListItem', position: 3, name: `${L.no} · ${L.title}`, item: `${SITE_BASE}lessons/${L.id}.html` }] },
    ],
  })
  const copyText = `${L.cardTitle}\n` + L.cardRows.map((r, i) => `${i + 1}. ${r}`).join('\n')
  const rows = L.cardRows.map((r, i) => `<div class="m-row"><i>${i + 1}</i><span>${esc(r)}</span></div>`).join('\n')
  const lines = L.lines.map(l => `<div class="tl" data-t="${l.t}"><span class="tt">${clock(l.t)}</span><span>${esc(l.text)}</span></div>`).join('\n')
  const checks = L.hw.map((c, i) => `<label class="chk-item"><input type="checkbox" data-i="${i}"><span>${esc(c)}</span></label>`).join('\n')
  const prevLink = prev ? `<a class="nav-card" href="${prev.id}.html"><small>← 上一节</small><b>${esc(prev.no)} · ${esc(prev.title)}</b></a>` : `<span class="nav-card blank"></span>`
  const nextLink = next ? `<a class="nav-card next" href="${next.id}.html"><small>下一节 →</small><b>${esc(next.no)} · ${esc(next.title)}</b></a>` : `<span class="nav-card blank"></span>`
  const sideLinks = sibs.map(s => `<a class="${s.id === L.id ? 'cur' : ''}" href="${s.id}.html">${esc(s.no)} · ${esc(s.title)}<span>${(s.dur / 60).toFixed(1)} 分</span></a>`).join('')
  const sideNext = next ? `<a class="side-card side-next" href="${next.id}.html"><h4>下一节</h4><div class="sn-cover"><img src="../assets/long/covers/${next.id}.jpg?v=20261223" alt="" loading="lazy"></div><b>${esc(next.no)} · ${esc(next.title)}</b><span>${esc(next.core)} →</span></a>` : ''
  const stickyPrev = prev ? `<a href="${prev.id}.html">← 上一节</a>` : `<a class="dis">← 上一节</a>`
  const stickyNext = next ? `<a class="primary" href="${next.id}.html">下一节 →</a>` : `<a class="dis">已是最后一节</a>`

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(L.no)} · ${esc(L.title)}｜AI 工作流实战课｜景盖 AI 课</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE_BASE}lessons/${L.id}.html">
<meta property="og:title" content="${esc(L.no)} · ${esc(L.title)}｜AI 工作流实战课">
<meta property="og:description" content="${esc(L.core)} · ${esc(L.modNo)} · ${esc(L.modName)}">
<meta property="og:type" content="video.episode">
<meta property="og:url" content="${SITE_BASE}lessons/${L.id}.html">
<meta property="og:image" content="${SITE_BASE}assets/long/covers/${L.id}.jpg?v=20261223">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${FAVICON}">
<link rel="stylesheet" href="../assets/site/site.css">
<script type="application/ld+json">${json}</script>
${ANALYTICS}
${INSIGHTS}
${HEAD_JS}
</head>
<body class="page-lesson">

<header class="topbar">
  <div class="wrap topbar-inner">
    ${logo('../index.html')}
    <nav class="nav" aria-label="主导航">
      <a href="../index.html#route">学习路线</a>
      <a href="../index.html#intro">入门课 99 集</a>
      <a class="on" href="../index.html#long">工作流实战</a>
      <a href="../skills.html">千技技能包</a>
      <a href="../labs.html#/labs">互动实验</a>
    <div class="top-actions"><a class="btn ghost sm" href="../index.html#long">全部 20 节</a></div>
  </div>
</header>

<main class="lwrap">
  <nav class="crumb" aria-label="面包屑"><a href="../index.html">景盖 AI 课</a><span>/</span><a href="../index.html#long">工作流实战课</a><span>/</span><b>${esc(L.no)} · ${esc(L.modName)}</b></nav>
  <div class="lhead">
    <span class="l-k longk">实战课 · ${esc(L.modNo)} · ${esc(L.modName)}</span>
    <h1>${esc(L.no)} · ${esc(L.title)}</h1>
    <div class="meta-row"><span>${min1(L.dur)}</span><i></i><span>${L.lines.length} 句</span><i></i><span>方法卡：${esc(L.cardTitle)}</span><i></i><span>AI 合成配音</span></div>
  </div>

  <div class="player-box">
    <video id="video" controls playsinline preload="metadata" poster="../assets/long/covers/${L.id}.jpg?v=20261223">
      <source src="../assets/long/video/${L.id}.mp4?v=20261223" type="video/mp4">
      你的浏览器不支持视频播放，<a href="../assets/long/video/${L.id}.mp4?v=20261223">点这里下载视频</a>。
    </video>
  </div>

  <div class="tool-row">
    <button class="tool-btn" id="markDone" type="button" aria-pressed="false">标记为已学完</button>
    ${next ? `<a class="tool-btn blue" href="${next.id}.html">下一节 →</a>` : ''}
    <span class="tool-spacer"></span>
    <a class="tool-btn" href="../index.html#long">看全部 20 节</a>
  </div>

  <div class="lgrid">
    <div>
      <section class="panel">
        <div class="panel-h"><h2>这一节解决什么</h2><span class="ph-note">${esc(L.modNo)} · ${esc(L.modName)}</span></div>
        <div><span class="quote">${esc(L.core)}</span></div>
        <p class="prac-ph" style="margin-top:16px">${esc(L.next)}</p>
      </section>

      <section class="panel">
        <div class="panel-h"><h2>本节方法卡</h2><span class="ph-note">可以直接抄进备忘录</span></div>
        <div class="method-card">
          <div class="mc-top"><h3>${esc(L.cardTitle)}</h3><button class="copy-btn" type="button" data-copy="${esc(copyText)}">复制方法卡</button></div>
          <div class="m-rows">
${rows}
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-h"><h2>讲稿全文</h2><span class="ph-note" data-tip>点一句，视频跳到那一句</span></div>
        <div class="transcript" id="transcript" style="max-height:460px">
${lines}
        </div>
      </section>

      <section class="panel">
        <div class="panel-h"><h2>今晚作业</h2><span class="ph-note">打勾自动存在本机</span></div>
        <div class="chk-list">
${checks}
        </div>
      </section>

      <div class="nav-cards">
        ${prevLink}
        ${nextLink}
      </div>
      <a class="soft-cta" href="../skills.html" data-qj-event="buy_click" data-qj-label="lesson_soft_cta"><div><b>想要现成的 1000 个 AI 技能？</b><span>千技技能包：1 个总技能 + 14 个生活场景包；一次买断，开卖后前 7 天创始价 ¥19.9，之后标准价 ¥39.9。开卖后可在线一键付款，也欢迎先进免费群了解。</span></div><em>去看看 →</em></a>
    </div>

    <aside class="side">
      <div class="side-card">
        <h4>${esc(L.modNo)} · ${esc(L.modName)}</h4>
        <div class="side-links">
${sideLinks}
        </div>
      </div>
      ${sideNext}
      <div class="side-card side-links">
        <h4>另一门课</h4>
        <a href="../index.html#intro">AI 入门课 · 99 集<span>2 小时 41 分</span></a>
        <a href="../index.html#route">看完整学习路线<span>9 阶段 + 4 模块</span></a>
      </div>
    </aside>
  </div>
</main>

<div class="sticky-next">${stickyPrev}${stickyNext}</div>

<footer class="site-footer">
  <div class="wrap foot-note">景盖 AI 课 · AI 工作流实战课 ${esc(L.no)}。片中旁白为 AI 合成配音；播放器与动画渲染代码参考自 zarockfat/zhanggungun-ai-course（MIT，保留署名）。案例与话术为教学示意。学习进度只保存在你的浏览器本地。</div>
</footer>

<script>window.__LESSON={id:${JSON.stringify(L.id)},kind:'long'};</script>
<script src="../assets/site/site.js" defer></script>
</body>
</html>`
}

/* ---------------- 写入 ---------------- */
write('index.html', indexHtml)

eps.forEach((e, i) => {
  const prev = eps[i - 1] || null, next = eps[i + 1] || null
  const siblings = eps.filter(x => x.stage === e.stage)
  write(`lessons/${e.id}.html`, introPage(e, prev, next, siblings))
})
longs.forEach((L, i) => {
  const prev = longs[i - 1] || null, next = longs[i + 1] || null
  const sibs = longs.filter(x => x.modNo === L.modNo)
  write(`lessons/${L.id}.html`, longPage(L, prev, next, sibs))
})
if (extraLong) {
  let h = longPage(extraLong, null, null, [])
  h = h.split('lessons/L21.html').join('lessons/X01.html')
  h = h.replace('<title>番外 ·', '<title>番外篇 ·')
  const legacyNote = `<div class="panel" style="margin:14px 0 0;border-color:#f0d9b5;background:#fffaf2"><div style="font-size:13px;line-height:1.8;color:#6b5a3e"><b>口径更新说明：</b>本集《什么是 Skill》录制于早期，片中对千技价格、群与交付方式的口头说明已过时，请按现行规则：一次买断，当前版本长期可用；只要千技还在销售，持续做兼容性维护与内容补充，已购用户免费拿千技后续更新。开卖后前 7×24 小时创始价 ¥19.9，到点恢复标准价 ¥39.9，不延期；开卖并开放线上付款后，可在千技站购买页点「立即付款」进入 10 分钟专属付款页微信扫码，核对到账后付款页显示兑换码；未开放时可先免费加入「景盖AI交流群」了解或私聊景盖人工购买（人工时段每天约 60–90 分钟，两个固定时段，不承诺秒回）。以 <a href="../skills.html" style="color:#2f6fd0">《千技技能包》说明页</a> 为准。</div></div>`
  h = h.replace('  <div class="player-box">', legacyNote + '  <div class="player-box">', 1)
  h = h.replace('它是一次买断的，永久有效，后续更新免费；还建了一个学习交流群，付款之后可以进。', '（口径已更新：一次买断，当前版本长期可用；销售期间持续维护与补充更新，已购用户免费拿千技后续更新；现设免费的「景盖AI交流群」与只对买家开放的「千技共学群」，详见上方说明。）')
  write('lessons/X01.html', h)
}

/* ---------------- sitemap / llms.txt ---------------- */
const urls = [
  { loc: SITE_BASE, pri: '1.0' },
  ...eps.map(e => ({ loc: `${SITE_BASE}lessons/${e.id}.html`, pri: '0.8' })),
  ...longs.map(L => ({ loc: `${SITE_BASE}lessons/${L.id}.html`, pri: '0.8' })),
  { loc: `${SITE_BASE}labs.html`, pri: '0.4' },
  { loc: `${SITE_BASE}skills.html`, pri: '0.6' },
  ...(extraLong ? [{ loc: `${SITE_BASE}lessons/X01.html`, pri: '0.6' }] : []),
]
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u.loc}</loc><lastmod>${TODAY}</lastmod><priority>${u.pri}</priority></url>`).join('\n')}\n</urlset>\n`)

let llms = `# 景盖 AI 课\n> 免费 AI 动画课：99 集 AI 入门课 + 20 节 AI 工作流实战课，共 119 节，约 ${Math.round(TOTAL_SEC / 60)} 分钟。从认识 AI 到编程开发，再到职场工作流与变现；每集附练习卡或方法卡。全部免费、无付费墙。\n\n- [课程首页](${SITE_BASE})\n- [站点地图](${SITE_BASE}sitemap.xml)\n\n## 入门课 · 99 集（每集约 1 分半，配练习卡）\n`
for (const s of STAGES) {
  llms += `\n### 阶段 ${s.no} · ${s.name}（第 ${s.from}–${s.to} 集，${s.to - s.from + 1} 课）\n${s.desc}。\n\n`
  for (const e of eps.filter(x => x.stage === s)) llms += `- [第 ${e.num} 课 ${e.subject}](${SITE_BASE}lessons/${e.id}.html) — ${e.core}\n`
}
llms += `\n## AI 工作流实战课 · 20 节（每节 5–8 分钟，配方法卡）\n`
for (const m of MODULES) {
  llms += `\n### ${m.modNo} · ${m.name}\n${MOD_DESC[m.name] || ''}\n\n`
  for (const L of m.items) llms += `- [${L.no} ${L.title}](${SITE_BASE}lessons/${L.id}.html) — ${L.core}（方法卡：${L.cardTitle}，${min1(L.dur)}）\n`
}
if (extraLong) llms += `\n## 番外篇\n- [番外 · ${extraLong.title}](${SITE_BASE}lessons/X01.html) — ${extraLong.core}（${min1(extraLong.dur)}，长课模板）\n`
llms += `\n## 千技技能包（一次买断 · 开卖后可在线一键付款）\n${SITE_BASE}skills.html\n- 1 个总技能（SKILL.md，14 个场景的路由表）+ 14 个生活场景包（做饭/健身/睡眠/看病/出行/买东西/家务/猫狗植物/育儿/穿搭/钱/学习求职/日程/社交）+ 1000 条技能索引（逐条筛选、按 14 个生活场景归类与编排）。\n- 一次买断：开卖后前 7×24 小时创始价 ¥19.9，到点恢复标准价 ¥39.9，不延期；开卖前为预告状态。\n- 购买方式：开卖并开放线上付款时，在千技站购买页 https://qianji-skills.app.workbuddy.host/buy.html?sharecode=RC3MYSG763 点「立即付款」进入 10 分钟专属付款页，微信扫指定金额经营收款码；核对到账后付款页显示兑换码（自动核对未就绪或繁忙时转人工：每天约 60–90 分钟、两个固定时段，不承诺秒回）。未开放时可先免费加入「景盖AI交流群」了解或私聊景盖人工购买。\n`
write('llms.txt', llms)

/* ---------------- 给绝对 URL 统一补 ?sharecode=（幂等：先剥旧码再补） ---------------- */
{
  const baseEsc = SITE_BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const baseRe = new RegExp(baseEsc + '([A-Za-z0-9_\\-./]*)(?=[\\s"\'<>)\\]])', 'g')
  const siteShareRe = new RegExp(baseEsc + '([A-Za-z0-9_\\-./]*)\\?sharecode=[A-Za-z0-9]+', 'g')
  const stripShare = (t) => t.replace(siteShareRe, (m, p) => SITE_BASE + p)
  const addShare = (text) => {
    const clean = stripShare(text)
    if (!SHARE_Q) return clean
    return clean.replace(baseRe, (m, p) => SITE_BASE + p + SHARE_Q)
  }
  // 手写页 labs/skills 的 canonical 和 og:url 也要跟随当前发布地址（不能写死 WorkBuddy 域名）
  const fixHead = (rel, url) => {
    const fp = path.join(SITE_DIR, rel)
    let t = fs.readFileSync(fp, 'utf8')
    t = t.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`)
    t = t.replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`)
    fs.writeFileSync(fp, t)
  }
  fixHead('labs.html', SITE_BASE + 'labs.html')
  fixHead('skills.html', SITE_BASE + 'skills.html')
  const files = ['index.html', 'skills.html', 'sitemap.xml', 'llms.txt', ...eps.map(e => `lessons/${e.id}.html`), ...longs.map(L => `lessons/${L.id}.html`), ...(extraLong ? ['lessons/X01.html'] : [])]
  // 站内相对链接/资源也补 sharecode（仅 WorkBuddy 目标；GitHub 版 SHARE_CODE='' 时不做）
  const addShareRel = (text) => {
    return text.replace(/(\b(?:href|src|poster)=["'])([^"']+)(["'])/g, (m, a, u, c) => {
      if (!u || /^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|\/\/|#)/.test(u)) return m
      let hash = ''
      const hi = u.indexOf('#')
      if (hi >= 0) { hash = u.slice(hi); u = u.slice(0, hi) }
      if (!u) return m
      const qi = u.indexOf('?')
      const basePath = qi >= 0 ? u.slice(0, qi) : u
      let query = qi >= 0 ? u.slice(qi + 1) : ''
      if (!SHARE_Q) {
        if (!query) return m
        const parts = query.split('&').filter(p => p && p.split('=')[0] !== 'sharecode')
        return a + basePath + (parts.length ? '?' + parts.join('&') : '') + hash + c
      }
      if (/(?:^|&)sharecode=/.test(query)) return m
      return a + basePath + '?' + (query ? query + '&' : '') + SHARE_Q.slice(1) + hash + c
    })
  }
  for (const rel of files) {
    const fp = path.join(SITE_DIR, rel)
    let t = addShare(fs.readFileSync(fp, 'utf8'))
    if (/\.html$/.test(rel)) t = addShareRel(t)
    fs.writeFileSync(fp, t)
  }
  // labs.html 是手写页：把旧 github.io 占位换成线上地址（addShare 会去重码）
  const lab = path.join(SITE_DIR, 'labs.html')
  let labText = fs.readFileSync(lab, 'utf8').split('https://yuan-yijing.github.io/ai-course/labs.html').join(SITE_BASE + 'labs.html')
  fs.writeFileSync(lab, addShareRel(addShare(labText)))
  console.log('sharecode 已附加：' + (SHARE_Q || '（无）'))
}

console.log(`生成完成：index.html + ${eps.length} 集入门页 + ${longs.length} 节长课页 + sitemap(${urls.length}) + llms.txt`)
console.log(`总时长 ${Math.round(TOTAL_SEC / 60)} 分钟（${(TOTAL_SEC / 3600).toFixed(1)} 小时）；SITE_BASE=${SITE_BASE}`)
