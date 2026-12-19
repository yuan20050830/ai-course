// 原一景的 AI 课 · GitHub Pages 一键上线脚本
// 用法（PowerShell / bash 均可，token 不要写进任何文件）：
//   GH_TOKEN=github_pat_xxx node tools/deploy-github.mjs
// 可选环境变量：
//   GH_USER   你的 GitHub 用户名（不填则从 token 自动取）
//   GH_REPO   仓库名，默认 ai-course
// 脚本做的事：
//   1) 校验 token，确认账号
//   2) 没有仓库就建一个 public 仓库（已有则复用）
//   3) 以 GitHub Pages 地址重建站点（canonical / sitemap / OG 全部切到 github.io，不带 sharecode）
//   4) git 初始化并推送 main
//   5) 开启 Pages（branch: main, path: /），等待构建并做一次线上校验
// 说明：token 只放在本次进程的环境变量里，不落盘、不打印；push 用临时 git 配置传认证头，不写进 .git/config。

import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const SITE_DIR = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || ''
const REPO = process.env.GH_REPO || 'ai-course'
const API = 'https://api.github.com'

if (!TOKEN) {
  console.error('缺少 GH_TOKEN（GitHub Personal Access Token）。用法：GH_TOKEN=xxx node tools/deploy-github.mjs')
  process.exit(1)
}

const sleep = ms => new Promise(r => setTimeout(r, ms))
const redact = s => String(s).replaceAll(TOKEN, '***')

async function api(method, url, body) {
  const res = await fetch(url.startsWith('http') ? url : API + url, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'yuanyijing-ai-course-deploy',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let json = null
  try { json = text ? JSON.parse(text) : null } catch {}
  return { status: res.status, ok: res.ok, json, text }
}

// 认证头的另一种写法：走环境变量，避免出现在命令行参数里
const AUTH_B64 = Buffer.from(`x-access-token:${TOKEN}`).toString('base64')
const GIT_AUTH_ENV = {
  GIT_CONFIG_COUNT: '1',
  GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader',
  GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${AUTH_B64}`,
}

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { cwd: SITE_DIR, encoding: 'utf8', ...opts })
  if (r.status !== 0) {
    throw new Error(`${cmd} ${args.join(' ')} 失败（exit ${r.status}）\n${redact(r.stderr || '')}\n${redact(r.stdout || '')}`)
  }
  return (r.stdout || '').trim()
}
function tryRun(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { cwd: SITE_DIR, encoding: 'utf8', ...opts })
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() }
}

const log = (...a) => console.log(...a)

// 1) 账号
const me = await api('GET', '/user')
if (!me.ok) {
  console.error('token 校验失败：', me.status, me.json?.message || me.text)
  process.exit(1)
}
const login = me.json.login
if (process.env.GH_USER && process.env.GH_USER.toLowerCase() !== login.toLowerCase()) {
  console.error(`GH_USER=${process.env.GH_USER} 与 token 所属账号 ${login} 不一致，请检查`)
  process.exit(1)
}
log(`[1/6] 账号：${login}`)

// 2) 仓库
let repoRes = await api('GET', `/repos/${login}/${REPO}`)
if (repoRes.status === 404) {
  const created = await api('POST', '/user/repos', {
    name: REPO,
    description: '原一景的 AI 课：99 集 AI 入门动画课 + 20 节 AI 工作流实战课 + 番外《什么是 Skill》，免费在线看',
    homepage: `https://${login}.github.io/${REPO}/`,
    private: false,
    has_issues: true,
    has_projects: false,
    has_wiki: false,
    auto_init: false,
  })
  if (!created.ok) {
    console.error('建仓库失败：', created.status, created.json?.message || created.text, JSON.stringify(created.json?.errors || ''))
    process.exit(1)
  }
  repoRes = created
  log(`[2/6] 已新建仓库 ${login}/${REPO}（public）`)
} else if (repoRes.ok) {
  log(`[2/6] 复用已有仓库 ${login}/${REPO}`)
  if (repoRes.json?.private) log('     注意：仓库当前是 private，GitHub Pages 公开访问需要 public（Settings → General → Danger Zone 改可见性）')
} else {
  console.error('查询仓库失败：', repoRes.status, repoRes.json?.message || repoRes.text)
  process.exit(1)
}

const BASE = `https://${login}.github.io/${REPO}/`

// 3) 用 GitHub Pages 地址重建
log(`[3/6] 重建站点，SITE_BASE=${BASE}，SHARE_CODE 为空`)
const build = spawnSync(process.execPath, ['tools/build-site.mjs'], {
  cwd: SITE_DIR,
  stdio: 'inherit',
  env: { ...process.env, SITE_BASE: BASE, SHARE_CODE: '' },
})
if (build.status !== 0) { console.error('构建失败'); process.exit(1) }
const idx = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8')
if (!idx.includes(`<link rel="canonical" href="${BASE}">`)) { console.error('构建结果 canonical 不对，停'); process.exit(1) }
if (idx.includes('sharecode=')) { console.error('构建结果里仍有 sharecode，停'); process.exit(1) }
for (const [rel, url] of [['labs.html', BASE + 'labs.html'], ['skills.html', BASE + 'skills.html']]) {
  const t = fs.readFileSync(path.join(SITE_DIR, rel), 'utf8')
  if (!t.includes(`<link rel="canonical" href="${url}">`)) { console.error(`构建结果 ${rel} canonical 不对，停`); process.exit(1) }
  if (t.includes('sharecode=')) { console.error(`构建结果 ${rel} 里仍有 sharecode，停`); process.exit(1) }
}
if (!fs.existsSync(path.join(SITE_DIR, '.nojekyll'))) fs.writeFileSync(path.join(SITE_DIR, '.nojekyll'), '')

// 4) git 提交
log('[4/6] git 本地提交')
const gitDir = path.join(SITE_DIR, '.git')
if (!fs.existsSync(gitDir)) {
  run('git', ['init', '-b', 'main'])
} else {
  const cur = tryRun('git', ['rev-parse', '--abbrev-ref', 'HEAD'])
  if (cur.ok && cur.out !== 'main') run('git', ['checkout', '-B', 'main'])
}
run('git', ['config', 'user.name', '原一景'])
run('git', ['config', 'user.email', `${login}@users.noreply.github.com`])
run('git', ['config', 'core.autocrlf', 'false'])
run('git', ['config', 'core.quotepath', 'false'])
const remoteUrl = `https://github.com/${login}/${REPO}.git`
const hasOrigin = tryRun('git', ['remote', 'get-url', 'origin']).ok
if (hasOrigin) run('git', ['remote', 'set-url', 'origin', remoteUrl])
else run('git', ['remote', 'add', 'origin', remoteUrl])

run('git', ['add', '-A'])
const dirty = tryRun('git', ['status', '--porcelain']).out
if (dirty) {
  run('git', ['commit', '-m', 'deploy: 原一景的 AI 课 静态站（GitHub Pages）'])
  log(`     已提交 ${dirty.split('\n').length} 个文件变更`)
} else {
  log('     工作区无新变更')
}

// 5) 推送
log('[5/6] 推送到 GitHub（约 187MB，首次可能要几分钟）')
const gEnv = { ...process.env, ...GIT_AUTH_ENV }
const fetched = tryRun('git', ['fetch', 'origin', 'main'], { env: gEnv })
if (fetched.ok) {
  tryRun('git', ['merge', '--ff-only', 'origin/main'], { env: gEnv })
}
let pushed = tryRun('git', ['push', '-u', 'origin', 'main'], { env: gEnv })
if (!pushed.ok) {
  log('     首次 push 未成功，尝试 rebase 远端后再推：' + redact(pushed.err.split('\n').slice(-3).join(' ')))
  const rb = tryRun('git', ['pull', '--rebase', 'origin', 'main'], { env: gEnv })
  if (rb.ok) pushed = tryRun('git', ['push', '-u', 'origin', 'main'], { env: gEnv })
}
if (!pushed.ok) {
  console.error('推送失败：', redact(pushed.err || pushed.out))
  process.exit(1)
}
log('     已推送 main')

// 6) 开启 Pages
log('[6/6] 开启 GitHub Pages 并等待构建')
let pages = await api('GET', `/repos/${login}/${REPO}/pages`)
if (pages.status === 404) {
  const created = await api('POST', `/repos/${login}/${REPO}/pages`, { source: { branch: 'main', path: '/' } })
  if (!created.ok) {
    console.error('开启 Pages 失败：', created.status, created.json?.message || created.text, JSON.stringify(created.json?.errors || ''))
    console.error('（若提示权限不足，请在仓库 Settings → Pages → Build and deployment 选 Deploy from a branch: main / (root) 手动点 Save，然后告诉我）')
    process.exit(1)
  }
  pages = created
  log('     已开启 Pages（main / root）')
} else if (pages.ok) {
  if (pages.json?.source?.branch !== 'main' || pages.json?.source?.path !== '/') {
    const patched = await api('PUT', `/repos/${login}/${REPO}/pages`, { source: { branch: 'main', path: '/' } })
    if (patched.ok) log('     已把 Pages 源改为 main / root')
    else log('     Pages 源不是 main/root，且自动修改失败：' + (patched.json?.message || patched.status))
  } else {
    log('     Pages 已开启（main / root）')
  }
}

let built = false
for (let i = 0; i < 40; i++) {
  const b = await api('GET', `/repos/${login}/${REPO}/pages/builds/latest`)
  const st = b.json?.status || `http${b.status}`
  if (i === 0 || i % 4 === 0) log(`     Pages 构建状态：${st}`)
  if (st === 'built') { built = true; break }
  if (st === 'errored') { console.error('Pages 构建报错：', b.json?.error?.message || ''); break }
  await sleep(8000)
}

// 线上校验：给 Pages 一点生效时间
let online = false
for (let i = 0; i < 20; i++) {
  try {
    const r = await fetch(BASE + '?deploy=' + Date.now(), { redirect: 'follow' })
    const html = await r.text()
    if (r.ok && html.includes(`<link rel="canonical" href="${BASE}">`)) { online = true; break }
  } catch {}
  await sleep(6000)
}

console.log('\n================ 上线结果 ================')
console.log('仓库：', `https://github.com/${login}/${REPO}`)
console.log('站点：', BASE)
console.log('Pages 构建：', built ? 'built' : '未确认（可能仍在构建，1–3 分钟后刷新）')
console.log('线上校验：', online ? '通过（首页 200 且 canonical 正确）' : '暂未通过（稍后手动刷新）')
if (!online) process.exitCode = 2
