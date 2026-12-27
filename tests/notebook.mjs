// node tests/notebook.mjs
// 네 집을 초5부터 재수까지 키우며 수첩의 모든 갈피와 메뉴에서 여는 창을 다 펴 본다.
// 열리는지만 보지 않는다. 적힌 말이 그때 그 집과 맞는지, 숫자끼리 맞는지까지 본다.
//     --out 폴더   본 글을 집마다 한 파일로 남긴다. 사람이 읽어 볼 때 쓴다
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { launch, serve } from './browser.mjs'
import { stop } from './kit.mjs'

const at = process.argv.indexOf('--out'),
  out = at > 0 && resolve(process.argv[at + 1])
if (out) mkdirSync(out, { recursive: true })
const album = JSON.parse(readFileSync(new URL('web-album.json', import.meta.url), 'utf8')).map((r, i) => ({ ...r, runId: 'n' + i }))
// 씨앗, 이름, 딸, 엄마, 맡긴 부모, 재수하는 방법(3은 기숙 학원), 화면
const homes = [
  [7, '지우', 1, 1, 'study', 3, [390, 780]],
  [14, '하람', 0, 0, 'easy', 0, [320, 568]],
  [3, '하람', 0, 1, 'balance', 1, [390, 664]],
  [22, '지우', 1, 0, 'like', 2, [820, 1100]],
]
const turns = [25, 33, 38, 47, 54, 63, 70, 78, 82, 86, 94, 101, 108, 113, 116, 117, 118, 119, 120, 124, 127, 129, 131]

// 페이지 안에서 한 집을 키우며 달마다 떠 둔다.
function raise([seed, name, girl, mom, way, mode], turns, album) {
  put(archiveKey, album)
  const z = startFamily({ name, girl, mom }, seed),
    policy = autoPolicy(way)
  window.homes = {}
  const live = () => {
    for (let n = 0; n < 60000 && !z.end; n++) {
      const item = current(z)
      if (turns.includes(z.turn) && z.week >= 2) homes[z.turn] ||= structuredClone(z)
      if (!item) weekTick(z)
      else if (item.kind === 'end') return
      else autoItem(z, item, policy)
    }
  }
  live()
  if (z.turn < 120) {
    delete z.end
    startRetake(z, mode)
    issueMonth(z)
    live()
  }
  return Object.keys(homes).map(Number)
}

// 한 달의 집을 놓고 창을 하나씩 편다. [이름, 글, 넘친 것] 들과 그 집의 형편을 돌려준다.
function look(turn) {
  s = structuredClone(homes[turn])
  view = 'game'
  const seen = []
  const grab = (name) => {
    const pop = $('pop')
    if (!pop.open) return
    for (const d of pop.querySelectorAll('details')) d.open = true
    const wall = pop.getBoundingClientRect(),
      spilt = []
    for (const n of pop.querySelectorAll('*')) {
      if (n.children.length || n.closest('.fp-wide, .albumTabs')) continue
      const r = n.getBoundingClientRect()
      if (r.width && (r.right > wall.right + 1 || r.left < wall.left - 1)) spilt.push(n.textContent.trim().slice(0, 30))
    }
    seen.push([name, pop.innerText.replace(/\n+/g, ' / '), spilt])
  }
  const press = (q) => document.querySelector(q)?.click()
  for (const tab of ['아이', '우리 집', '물건', '기록', '학교']) {
    if ($('pop').open) press(`[data-fp="tab:${tab}"]`)
    else notebook(tab)
    grab(tab)
    const inner = [...document.querySelectorAll('.fp-page [data-fp^="part:"], .fp-page [data-fp^="grade:"]')].map((n) => n.dataset.fp)
    for (const q of inner) {
      press(`[data-fp="tab:${tab}"]`)
      const title = document.querySelector(`.fp-page [data-fp="${q}"] b`)?.textContent
      press(`.fp-page [data-fp="${q}"]`)
      grab(tab + ' > ' + title)
    }
  }
  const sheets = {
    메뉴: menuView, '하는 법': help, '저장해 두기': bookmarks, '저장 꺼내기': () => keepsafe.sheet(), 문자: () => buzzbox.open(), 사진첩: () => snapDay.book(),
    배치표: fridgeSheet, '가고 싶은 고등학교': aimSheet, '대학 통장': () => s.fund && fundSheet(), '자동 플레이': autoSheet, 앨범: albumView, '의견 보내기': tellMaker, '앱 정보': () => appInfo.open(),
  }
  for (const [name, open] of Object.entries(sheets)) {
    if ($('pop').open) $('pop').close()
    open()
    grab(name)
  }
  $('pop').close()
  const away = s.repeatMode === 3 && year(s) === 10 && !s.sat
  return { when: stamp(s), seen, sat: !!s.sat, cash: s.현금, fund: s.fund && !s.fund.closed && s.fund.each, away, college: s.registered == null ? '' : colleges[s.registered].title }
}

const number = (v) => +v.replace('−', '-').replace(/[,만+]/g, '')
// 글 하나에서 틀린 것을 찾는다.
function wrongs(name, text, h) {
  const bad = [],
    has = (re, why) => re.test(text) && bad.push(`${why}: ${text.match(re)[0]}`)
  // 이사는 닫아 두었다(locations.js 의 movingOpen).
  has(/이사 알아보기/, '닫은 이사가 열려 있다')
  has(/.{0,12}(undefined|NaN|\[object|Infinity|\{[가-힣]+\}|이\/가|을\/를|은\/는).{0,12}/, '깨진 글')
  has(/.{0,8}\d+ 번이에요/, '숫자와 ‘번’을 띄어 적었다')
  has(/날에서 .{0,8}/, '‘날에서’')
  has(/\d+년 \d+달/, '‘몇 년 몇 달’')
  has(/A가 \d개/, '‘A가 몇 개’')
  if (h.sat) has(/수능 날 운|수능까지 며칠|가방에 약부터|“배 아파|아침마다 화장실에/, '수능이 끝났는데')
  // 기록에는 기숙 학원에 있던 가을의 일이 그달 이름과 함께 남아 있다.
  if (!h.away && !name.startsWith('기록 > ')) has(/끊을게\.”|일요일 전화가/, '집에 있는데')
  if (h.away) has(/집에 같이 오는 친구|주말마다 약속/, '기숙 학원에 있는데')
  if (h.fund && h.cash < 0) has(/다달이 \d+만 원씩 넣고 있어요/, '통장이 마이너스인데')
  if (name === '학교 > 3월부터 다닐 대학' && !text.includes(h.college)) bad.push('다닐 대학이 다르다')
  // 살림 표의 줄을 더하면 맨 아랫줄이 나온다.
  const bill = text.split('보통 한 달 살림 / ')[1]?.split(' / ‹')[0],
    sums = bill && /우리 집 > /.test(name) ? [...bill.matchAll(/ \/ ([+−]?[\d,]+만)(?= \/|$)/g)].map((m) => number(m[1])) : []
  if (sums.length > 2 && sums.slice(0, -1).reduce((a, b) => a + b) !== sums.at(-1)) bad.push(`살림 합이 다르다: ${sums.join(' ')}`)
  // 지난 열두 달은 앞달과 뺀 값이 옆 칸의 숫자다.
  // 재수를 정한 집은 졸업하는 2월의 줄이 없어서, 바로 앞달이 있을 때만 견준다.
  const months = [...text.matchAll(/(\d+)월\t[\d,]+만\t([+−]?[\d,]+만)\t([−\d,]+만)/g)].map((m) => [number(m[2]), number(m[3]), +m[1]])
  months.forEach(([moved, cash, m], i) => months[i + 1] && months[i + 1][2] % 12 === m - 1 && Math.abs(cash - months[i + 1][1] - moved) > 1 && bad.push(`통장이 안 맞는다: ${cash} − ${months[i + 1][1]} ≠ ${moved}`))
  // 넓은 화면은 한 갈피에 다 펴져 있어서 다른 물음표까지 세어진다.
  const known = / > /.test(name) && text.match(/열 가지 가운데 (\d+)가지를 알아냈어요/)
  if (known && +known[1] + (text.match(/\?/g) || []).length !== 10) bad.push(`알아낸 성향 수가 다르다: ${known[1]}`)
  return bad
}

const browser = await launch(),
  site = await serve(),
  found = new Map()
let windows = 0
await Promise.all(
  homes.map(async (home) => {
    const [width, height] = home.at(-1),
      page = await browser.newPage({ viewport: { width, height }, isMobile: width < 800, hasTouch: true }),
      told = [],
      add = (why, where) => found.set(why, [...(found.get(why) || []), where])
    page.on('pageerror', (e) => add('오류: ' + e.message.slice(0, 160), home[1]))
    await page.goto(site.url)
    await page.waitForFunction(() => view === 'start')
    const months = await page.evaluate(`(${raise})(${JSON.stringify(home)}, ${JSON.stringify(turns)}, ${JSON.stringify(album)})`)
    for (const turn of turns) if (!months.includes(turn)) add('그달까지 못 갔다', `${home[1]} ${turn}`)
    for (const turn of months) {
      const h = await page.evaluate(`(${look})(${turn})`)
      if (h.college && width <= 810 && !h.seen.some(([name]) => name === '학교 > 3월부터 다닐 대학')) add('붙은 대학이 수첩에 없다', h.when)
      for (const [name, text, spilt] of h.seen) {
        windows++
        told.push(`== ${h.when} ${name}: ${text}`)
        for (const why of [...wrongs(name, text, h), ...spilt.map((t) => `옆으로 넘쳤다: ${t}`)]) add(why, `${home[1]}(${home[0]}) ${h.when} ${name}`)
      }
    }
    if (out) writeFileSync(join(out, `${home[1]}-${home[0]}.txt`), told.join('\n'))
    await page.close()
  }),
)
await browser.close()
site.close()
for (const [why, where] of found) console.log(`✕ ${why} · ${where.length}번, 처음 ${where[0]}`)
if (found.size) stop(`수첩과 메뉴: ${found.size}가지가 틀렸다`)
console.log(`수첩과 메뉴: 네 집의 창 ${windows}개를 펴 봤고 다 맞다`)
