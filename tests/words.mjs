// 화면에 나갈 수 있는 글을 전부 실제 이름으로 읽어 본다.
//   node tests/words.mjs            받침 있는 이름과 없는 이름, 딸과 아들, 엄마와 아빠를 섞은 여덟 집으로 읽는다
//   node tests/words.mjs --part 1/4   넷으로 나눠 그 몫만 읽는다. 넷을 다 돌려야 한 번 읽은 것이다
//   node tests/words.mjs --show 12  읽은 글을 무작위로 골라 보여 준다
// 이름표나 '이/가' 가 그대로 남는 곳, 받침에 따라 틀리는 조사, undefined 와 NaN 을 찾는다.
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { codeOf, gameFiles, root } from '../build/web.mjs'
import { engine as e, policyOf, sayMissing, ways } from './engine.mjs'
import { flaws, ledger } from './kit.mjs'
import { familyLives, ready } from './graduates.mjs'
import { storyHome } from './story-homes.mjs'

// 두 집은 둘째를 키운다. 그래야 stories-n.js 와 feed-n.js 의 글도 읽는다.
const homes = [
  { name: '서윤', girl: 1, mom: 1 },
  { name: '지우', girl: 1, mom: 0 },
  { name: '도현', girl: 0, mom: 1 },
  { name: '재이', girl: 0, mom: 0 },
  { name: '한결', girl: 0, mom: 1, elder: { kind: 'second', name: '수아', girl: 1, mom: 1, tie: 'home', far: false, college: '한국대', hired: false, job: '', area: 2, style: '밀기', natures: {}, temper: {} } },
  { name: '솔', girl: 1, mom: 0, elder: { kind: 'second', name: '준', girl: 0, mom: 0, tie: 'home', far: true, college: '', hired: true, job: '회사원', area: 4, style: '', natures: {}, temper: {} } },
  { name: 'Jay', girl: 0, mom: 0 },
  { name: 'Lynn', girl: 1, mom: 1 },
]
const asked = process.argv.includes('--part') ? process.argv[process.argv.indexOf('--part') + 1] : '1/1',
  [part, parts] = String(asked).split('/').map(Number)
if (!/^\d+\/\d+$/.test(asked) || part < 1 || part > parts) {
  console.log('--part 는 1/4 처럼 적는다: ' + asked)
  process.exit(2)
}
// 글을 하나씩 돌아가며 맡는다. 결말과 상장은 다 모아 보고 빠진 것을 찾으므로 마지막 몫에서 한꺼번에 읽는다.
let unit = 0
const mine = () => unit++ % parts === part - 1,
  last = part === parts
const faults = ledger(),
  ends = new Set(),
  papers = new Set(),
  shown = []
let texts = 0

// 여덟 집이 사는 동네. 동네가 늘어도 읽는 집은 바뀌지 않게 적어 둔다. 나머지 동네는 아래 corners 에서 옮겨 가며 본다.
const livesIn = [0, 3, 6, 9, 1, 4, 7, 10]
// 가족마다 방식을 달리해 끝까지 굴리고, 세 달마다 상태를 떠 둔다. 조건이 붙은 글은 맞는 상태를 골라 읽는다.
const shots = homes.map((home, h) => {
  const list = [],
    way = Object.keys(ways)[h % Object.keys(ways).length],
    s = e.startFamily({ ...home, diff: h % 3, area: livesIn[h] }, 4100 + h * 613)
  const keep = () => list.push(structuredClone(s))
  keep()
  for (let turn = 27; turn <= 117; turn += 3) {
    e.fastForward(s, turn, policyOf(way))
    keep()
  }
  e.fastForward(s, 119, policyOf(way))
  e.startRetake(s, h % 4)
  e.issueMonth(s)
  for (let turn = 120; turn <= 129; turn += 3) {
    e.fastForward(s, turn, policyOf(way))
    keep()
  }
  return list
})
// 살다가 드물게 닿는 형편. 동네를 바꾸거나 한 군데를 끝까지 몰아 본다.
const crammed = ['academy:1', 'academy:2', 'tutor:0', 'academy:1', 'academy:4', 'tutor:1', 'academy:3']
const corners = [
  ...e.towns.map((_, area) => ({ area })),
  { 피로: 94, 스트레스: 90, 체력: 12, board: crammed },
  { 신뢰: 12, 다른신뢰: 12, 스트레스: 88 },
  { 부부: 12, 예민: 92, 배우자: 12 },
  { 현금: -900, debt: 2600, board: crammed },
  { 열정: 8, 성실: 12, 집중: 12, board: Array(7).fill('rest') },
  { 친구: 8, 자율: 12 },
  { 현금: 9000, 신뢰: 95, 부부: 95, 열정: 95, 자율: 95, 친구: 95 },
  { board: Array(7).fill('online:1') },
]
// 상태 하나를 빨리 베낀다. 지나간 기록의 줄은 아무도 고치지 않으므로 목록만 새로 만든다.
const oldRows = new Set(['history', 'record', 'log', 'album', 'marksLog', 'academic', 'mock', 'trials', 'keepsakes'])
const deep = (v) => (Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : v)
function fresh(s) {
  const z = {}
  for (const k of Object.keys(s)) z[k] = oldRows.has(k) && Array.isArray(s[k]) ? s[k].slice() : deep(s[k])
  return z
}
// 그 달에 가장 가까운 상태. 조건이 있으면 조건에 맞는 것을 먼저 찾는다.
// 그래도 없으면 조건에 적힌 깃발과 앞선 이야기를 겪은 것으로 치고, 집과 형편을 바꿔 가며 찾는다.
const nearOf = new Map()
function nearest(list, turn) {
  if (!nearOf.has(list)) nearOf.set(list, new Map())
  const known = nearOf.get(list)
  if (!known.has(turn)) known.set(turn, [...list].sort((a, b) => Math.abs(a.turn - turn) - Math.abs(b.turn - turn)).map((shot) => ({ shot, seen: { ...shot, turn } })))
  return known.get(turn)
}
function stateFor(list, turn, test, source = test) {
  const near = nearest(list, turn)
  if (!test) return { ...near[0].seen }
  for (const { seen } of near) if (safe(() => test(seen))) return { ...seen }
  for (const at of near.slice(0, 6)) {
    at.corners ||= corners.map((corner) => ({ ...at.seen, ...corner }))
    const s = at.corners.find((z) => safe(() => test(z)))
    if (s) return { ...s }
  }
  const said = (pattern, value) => Object.fromEntries([...String(source).matchAll(pattern)].filter(([, not]) => !not).map(([, , name]) => [name, value]))
  const flags = { moved: turn - 4, ...said(/(!?)on\(s, '([\w가-힣]+)'\)/g, 999) },
    before = said(/(!?)s\.seen\['([\w-]+)'\]/g, turn - 9)
  for (const { shot } of near.slice(0, 6))
    for (let i = 0; i < 48; i++) {
      const s = { ...shot, ...(i % 3 ? corners[(i * 5) % corners.length] : {}), turn, seed: shot.seed + i }
      s.flags = { ...shot.flags, ...flags }
      s.seen = { ...shot.seen, ...before }
      s.interests = [0, 1, 2, 3].map((k) => (k === i % 4 ? 9 : 1))
      s.streak = Object.fromEntries(Object.keys(shot.streak).map((k) => [k, 14]))
      s.registered = i % 2 ? 3 : null
      s.week = (i >> 1) % 4
      // 재수하는 네 가지 방법을 돌아가며 본다.
      if (turn >= 120) s.repeatMode = i % 4
      s.role = ['near', 'work', 'info', 'us'][(i >> 2) % 4]
      if (safe(() => test(s))) return s
    }
  return { ...near[0].seen, forced: true }
}
function safe(work) {
  try {
    return work()
  } catch {
    return false
  }
}

const bare = {
  이: '이/가', 가: '이/가', 은: '은/는', 는: '은/는', 을: '을/를', 를: '을/를', 과: '과/와', 와: '과/와',
  이랑: '이랑/랑', 랑: '이랑/랑', 으로: '으로/로', 로: '으로/로', 이에요: '이에요/예요', 예요: '이에요/예요',
  이다: '이다/다', 이야: '이야/야', 야: '아/야', 아: '아/야',
}
const barePattern = new RegExp('\\{([가-힣]+)\\}(' + Object.keys(bare).sort((a, b) => b.length - a.length).join('|') + ')(?![가-힣/])', 'g')
// 소스에 적힌 글에서 이름표 바로 뒤의 조사가 이 집 이름에도 맞는지
function particleFlaws(s, raw, extra) {
  const found = []
  for (const [whole, tag, tail] of raw.matchAll(barePattern)) {
    const word = extra?.[tag] ?? e.nameTags[tag]?.(s)
    if (word == null) continue
    // tell() 이 알아서 바로잡는 조사도 있다. 실제로 나온 글을 보고 가린다.
    const said = e.tell(s, whole, extra),
      right = word + e.particle(word, bare[tail])
    if (said !== right) found.push(`'${whole}' 은 이름에 따라 '${said}' 이 된다. '${bare[tail]}' 로 적는다`)
  }
  const twice = /\{(아이|이름|친구|친구이름|그애|그애이름|이웃|이웃이름)\}이(가|는|를|와|랑|도|만|한테|의|네)(?![가-힣/])/.exec(raw)
  if (twice) found.push(`'${twice[0]}' 는 이름에 따라 '이' 가 겹치거나 남는다`)
  // 부를 때는 ‘하린아’다. {아이}아/야 로 적으면 ‘하린이야’가 된다.
  const called = /\{(아이|친구|그애|이웃|단짝|셋째|첫째)\}아\/야/.exec(raw)
  if (called) found.push(`'${called[0]}' 는 '{이름}아/야' 처럼 부르는 이름으로 적는다`)
  return found
}
function read(where, s, text, extra = null) {
  let raw, line
  try {
    raw = typeof text === 'function' ? text(s) : text
    line = e.tell(s, raw, extra)
  } catch (error) {
    return faults.add(`${where}: 글을 만들다 오류 ${error.message}`, s.name)
  }
  texts++
  if (raw == null) return faults.add(`${where}: 글이 없다 (${raw})`, s.name)
  for (const flaw of [...flaws(line), ...particleFlaws(s, String(raw), extra)]) faults.add(`${where}: ${flaw}`, `${s.name} “${line.slice(0, 70)}”`)
  if (texts % 37 === 0) shown.push(line)
}
// 엔진이 이미 이름을 넣어 돌려준 글
function readDone(where, s, text) {
  texts++
  for (const flaw of flaws(text)) faults.add(`${where}: ${flaw}`, `${s.name} “${String(text).slice(0, 70)}”`)
}

// 1. 이야기와 위기. 실제 함수로 펼치고, 선택지를 하나씩 다 골라 본다.
const book = e.storyBook()
const unmet = []
let specialStories = 0, specialHomes = 0, specialChoices = 0
// 큰일의 이야기는 속사정에 따라 글이 갈린다. 그 이야기가 어느 큰일의 것인지, 큰일이 끝난 뒤에 오는 것인지 안다.
const affairIn = new Map()
for (const [id, a] of Object.entries(e.affairs)) for (const story of e.pagesOfAffair(a)) affairIn.set(story, id)
function turnsOf(story) {
  if (story.at) return [story.at].flat().map(e.turnOf)
  if (story.from) {
    const a = e.turnOf(story.from),
      b = e.turnOf(story.to)
    return [a, Math.floor((a + b) / 2), b]
  }
  return story.crisis ? [30, 55, 90, 110] : [30, 60, 90, 112, 117]
}
for (const raw of book.all.values()) {
  if (!mine()) continue
  const story = raw
  const turns = turnsOf(story),
    // () => false 는 엔진이 때를 보아 직접 부르는 고비다.
    test = [story.crisis, story.if].find((f) => f && !/=> false$/.test(String(f)))
  let met = !test
  function readStory(s, h, special = false, n = 0) {
    // 집마다 다른 일로 시작하는 이야기(base.js 의 faceStory)는 꼴을 정해 놓고 하나씩 읽는다.
    const story = e.faceStory(raw, n)
    if (raw.faces) s.faced = { ...s.faced, [raw.id]: n }
    const big = affairIn.get(story.id),
      kinds = Object.keys(e.affairs[big]?.truths || {})
    if (kinds.length) s.truths = { ...s.truths, [big]: kinds[h % kinds.length] }
    const where = (part) => `${story.id}${n ? ' 꼴 ' + n : ''} ${part}`
    // 이름표 뒤 조사는 이름을 넣기 전 글에서만 보인다.
    for (const [part, text] of [
      ['제목', story.title],
      ['글', story.text],
      ...story.pick.flatMap((p, i) => [
        [`선택 ${i + 1}`, p.say],
        ...(p.then != null || !p.by ? [[`선택 ${i + 1} 결과`, p.then]] : []),
        ...(p.nightLine ? [[`선택 ${i + 1} 몇 년 뒤 등록 이야기`, p.nightLine]] : []),
        ...(p.risk ? [[`선택 ${i + 1} 탈`, p.risk.then]] : []),
        ...(p.miss ? [[`선택 ${i + 1} 안 맞는 아이`, p.miss.then]] : []),
        ...Object.entries(p.by || {}).flatMap(([k, b]) => (k === s.truths?.[big] ? [[`선택 ${i + 1} 결과(${k})`, b.then], [`선택 ${i + 1} 탈(${k})`, b.risk?.then]].filter((x) => x[1] != null) : [])),
        ...(p.clue ? [[`선택 ${i + 1} 알게 된 것`, typeof p.clue === 'object' ? p.clue[s.truths?.[big]] : p.clue]] : []),
      ]),
    ])
      read(where(part), s, text)
    let view
    try {
      view = e.openStory(s, { kind: 'story', id: story.id, week: 0, from: { title: '앞선 일', say: '그때 고른 말', turn: s.turn - 1 } })
    } catch (error) {
      return faults.add(`${story.id}: 여는 중 오류 ${error.message}`, s.name)
    }
    for (const line of view.lines.flat()) if (typeof line !== 'number') readDone(where('줄'), s, line)
    view.picks.forEach((p) => {
      for (const t of [p.why, p.board, ...p.chips.map((c) => c.label)]) if (t) readDone(where(`선택 ${p.i + 1} 설명`), s, t)
      if (p.why) return
      const z = fresh(s),
        item = { kind: 'story', id: story.id, week: 0 }
      z.queue = [item]
      try {
        const r = e.choose(z, item, p.i)
        if (!r) return faults.add(`${story.id} 선택 ${p.i + 1}: 고를 수 있다더니 받아 주지 않는다`, s.name)
        if (special) specialChoices++
        for (const t of [r.say, r.then, r.clue?.text, r.learned?.text, ...r.board]) if (t) readDone(where(`선택 ${p.i + 1} 뒤`), s, t)
      } catch (error) {
        faults.add(`${story.id} 선택 ${p.i + 1}: 고르는 중 오류 ${error.message}`, s.name)
      }
    })
  }
  homes.forEach((_, h) => {
    const s = stateFor(shots[h], turns[h % turns.length], test)
    if (!s.forced) met = true
    readStory(s, h)
    for (const [i, f] of (story.faces || []).entries()) {
      const z = stateFor(shots[h], turns[h % turns.length], test)
      if (f.if && !f.if(z)) continue
      readStory(z, h, false, i + 1)
      const own = e.faceStory(story, i + 1).worn
      for (const [k, r] of own.after.entries()) for (const x of [r, r?.slip]) if (x) read(`${story.id} 꼴 ${i + 1} 그 뒤 ${k + 1}`, z, x.t)
      for (const [part, x] of [['다시 겪는 집', own.again], ['아이가 나서는 보기', own.gift]]) for (const t of [x?.say, x?.then]) if (t) read(`${story.id} 꼴 ${i + 1} ${part}`, z, String(t).replaceAll('{지난번에}', '지난번에'))
    }
  })
  // 앞의 여덟 집 검사를 다 유지하고, 해당 조건에 맞는 가족이 한 집도 없으면 더 읽는다.
  if (!met) {
    for (const [h, list] of shots.entries()) {
      const s = storyHome(story, list[0], turns[h % turns.length])
      if (!s || !test(s)) continue
      met = true
      specialHomes++
      readStory(s, h, true)
    }
    if (met) specialStories++
  }
  if (!met) unmet.push(story.id)
}

// 2. 흐르는 줄. 과목 줄은 여섯 과목을 다 넣어 본다.
const optional = (name) => e[name]
for (const [i, row] of (optional('feedLines') || []).entries())
  if (mine()) homes.forEach((_, h) => {
    const turn = [30, 55, 90, 124][row.st ? row.st[h % row.st.length] : h % 4],
      m = row.months ? row.months[h % row.months.length] : 0,
      inMonth = m ? Math.floor(turn / 12) * 12 + ((m + 9) % 12) : turn
    const s = stateFor(shots[h], inMonth, row.if && ((z) => row.if(z)), row.if)
    read(`feed ${i + 1}번째(${row.act})`, s, row.t, { 과목: e.subjectName(row.sub ?? h % 6) })
  })

// 3. 계절 대화와 끼어들기는 조건에 맞는 상태로, 나머지 표는 통째로 훑는다. 칸 이름이 바뀌거나 표가 늘어도 빠지지 않는다.
const each = (where, text, options = {}) =>
  mine() && homes.forEach((_, h) => {
    const turn = options.turn?.(h) ?? 24 + ((h * 13) % 90)
    read(where, stateFor(shots[h], turn, options.if && ((z) => options.if(z, options.report)), options.if), text, options.extra)
  })
const stageTurn = (st) => (h) => [30, 55, 90, 124][st ? st[h % st.length] : h % 4]
const quarter = { 피로: 0, 스트레스: 0, 신뢰: 0, 의욕: 0, 부부: 0, 현금: 0, 과목합: 3 }
for (const [kind, list] of Object.entries(optional('seasonTalk') || {}))
  for (const [i, row] of [list].flat().entries())
    each(`seasonTalk.${kind} ${i + 1}번째`, row.t ?? row, { turn: stageTurn(row.st), if: row.if, report: quarter })
for (const n of optional('nudges') || [])
  for (const [part, text] of [['이름', n.name], ['설명', n.hint], ...[n.then].flat().map((t) => ['결과', t]), ...[n.risk?.then ?? []].flat().map((t) => ['탈', t])])
    if (text != null) each(`nudges ${n.id} ${part}`, text, { if: n.if })
for (const [mark, pair] of Object.entries(e.learnedLines)) for (const line of pair) each(`learnedLines.${mark}`, '{아이}은/는 ' + line)
// 배치표의 칸 이름은 줄을 내보낼 때 들어간다.
for (const [way, sets] of Object.entries(optional('lampLines') || {}))
  for (const [i, [line]] of sets.entries()) each(`lampLines.${way} ${i + 1}번째`, line, { extra: { 칸: '서울', 선: '2.0등급', 우리: '2.3등급' } })
// 아이가 거는 약속. 시험과 과목과 점수는 그때 채운다.
for (const [i, line] of (optional('betLines') || []).entries())
  for (const [과목, 시험] of [['국어', '중간고사'], ['수학', '기말고사'], ['영어', '1학기 기말']]) each(`betLines.${i}`, line, { extra: { 과목, 시험, 점: 72 } })
// 몇 달 가는 큰일의 글. 그 일이 벌어지는 달의 집에서, 조건이 붙은 줄은 맞는 형편을 찾아 읽는다.
const bigTurns = (id) => {
  const list = e.affairTurns(shots[0][0], id)
  if (!list.length) faults.add(`affairs.${id}: 시작할 수 있는 달이 없다`, '')
  return list.length ? list : [60]
}
// 속사정마다, 그 일이 올 수 있는 여러 달에서 읽는다.
const eachBig = (where, id, from, text, test, more = {}) =>
  mine() && homes.forEach((_, h) => {
    const truths = Object.keys(e.affairs[id].truths || {})
    const affair = (z) => ({ ...z, truths: { ...z.truths, ...(truths.length ? { [id]: truths[h % truths.length] } : {}) }, lastAffair: id, affair: { id, from: z.turn * 4 - 6, last: z.turn * 4 - 2, heat: more.heat ?? 60, peak: 70, step: 1 }, ...more.state?.(z) })
    const s = affair(stateFor(shots[h], from[(h * 7) % from.length] + (more.late || 0) + (h % 4), test && ((z) => test(affair(z))), test))
    read(where, s, text)
    if (more.done) for (const line of more.done(s)) if (line) readDone(where + ' 화면', s, line)
  })
for (const [id, def] of Object.entries(e.affairs)) {
  const from = bigTurns(id),
    at = `affairs.${id}`,
    heats = { hot: 80, mid: 45, ease: 15 }
  const plain = [['name', def.name], ['aid', def.aid], ['why', def.why], ['stage', def.stage], ...(def.photo || []).map((t, i) => ['photo.' + i, t]), ...['good', 'bad'].map((how) => ['letter.' + how, def.letter?.[how]])]
  for (const [part, text] of plain) if (text != null) eachBig(`${at}.${part}`, id, from, text)
  // 화면이 엔진에게 받아 가는 이름표와 계절 화면의 첫 글, 말풍선
  for (const [phase, heat] of Object.entries(heats)) {
    const show = (s) => [e.affairNote(s).name, e.affairNote(s).aid, e.affairSays(s, 'child'), e.affairSays(s, 'me'), e.affairSays(s, 'partner'), ...['season', 'photo', 'stage'].map((where) => e.affairTalk(s, where)), ...e.troublesOf(s).flatMap((x) => [x.name, x.tip])]
    for (const [i, text] of [def.say?.[phase]].flat().entries()) if (text) eachBig(`${at}.say.${phase}.${i}`, id, from, text, null, { heat, done: i ? null : show })
    for (const [i, text] of [def.season?.[phase] || []].flat().entries()) eachBig(`${at}.season.${phase}.${i}`, id, from, text, null, { heat })
  }
  // 터지기 전에는 큰일이 아직 없다. 조짐과 물어봤을 때의 대답을 읽는다.
  const before = { state: (z) => ({ affair: null, omen: { id, from: z.turn * 4 - 3, until: z.turn * 4 + 2, used: [0], asked: 0 } }) }
  for (const [i, r] of (def.signs || []).entries()) eachBig(`${at}.signs.${i}`, id, from, r.t, r.if, before)
  for (const [how, text] of [...Object.entries(def.ask || {}).map(([k, t]) => ['ask.' + k, t]), ['hint', def.hint]]) if (text) eachBig(`${at}.${how}`, id, from, text, null, before)
  for (const [i, r] of (def.lines || []).entries()) eachBig(`${at}.lines.${i}`, id, from, r.t, r.if, { heat: heats[r.when || 'mid'] })
  const ended = (how) => ({ late: 5, state: (z) => ({ affair: null, affairEnd: z.turn * 4 - 3, ...(how === 'bad' ? { scar: { id, from: z.turn - 1, until: z.turn + 11 } } : {}) }) })
  for (const how of ['good', 'bad'])
    for (const [i, r] of (def.wake?.[how] || []).entries()) eachBig(`${at}.wake.${how}.${i}`, id, from, r.t, r.if, ended(how))
  for (const [i, text] of (def.scar || []).entries()) eachBig(`${at}.scar.${i}`, id, from, text, null, { ...ended('bad'), done: (s) => e.troublesOf(s).flatMap((x) => [x.name, x.tip]) })
}
// 고른 일이 몇 주 뒤에 돌아오는 줄
for (const [id, rows] of Object.entries(e.afterBook)) {
  // 교복 맞추는 날의 뒷이야기는 이야기가 아니라 해마다 하는 일(yeardays.js)에서 온다. 중학교 내내 나온다.
  // 짝이 맡은 집안일(favor)은 계절이 열릴 때 backthen.js 가 넣는다. 첫 계절 다음부터 나온다.
  // 이번 계절에만 고른 카드(onlys.js). 카드에 적힌 글과 두 줄과 끝의 한마디를, 그 카드가 나올 수 있는 달에 모두 읽는다.
  const only = e.onceDirs.find((c) => c.flow === rows)
  if (only) {
    const months = Array.from({ length: only.span[1] - only.span[0] + 1 }, (_, i) => only.span[0] + i).filter((t) => t % 3 === 0),
      said = ['name', 'line', 'good', 'bad', 'child', 'last', 'missed', 'why', 'bill'].map((part) => [part, only[part]])
    for (const [part, text] of [...said, ...rows.flatMap((r, i) => [r, ...(r.forms || [])].map((x, n) => [`${i + 1}번째 줄${n ? ' 꼴 ' + n : ''}`, x.t]))])
      if (text != null) each(`onceDirs ${only.key} ${part}`, text, { turn: (h) => months[(h * 5) % months.length], if: only.if })
    continue
  }
  // 이번 계절의 고민(seasonasks.js). 고민과 보기는 그 계절에, 포기한 것이 돌아오는 줄은 다음 계절에 읽는다. 고3 가을 것은 그 안에 돌아온다.
  const fork = id.startsWith('only-fork-') && e.forks.book.find((f) => 'only-fork-' + f.id === id)
  if (fork) {
    const at = fork.at || [30, 54, 78, 99],
      later = at.map((t) => (t >= 114 ? t + 1 : t + 3))
    for (const [n, text] of [fork.ask, ...(e.forks.askForms[fork.id] || [])].entries()) each(`고민 ${fork.id}${n ? ' 다른 글 ' + n : ''}`, text, { turn: (h) => at[h % at.length] })
    for (const [i, p] of fork.picks.entries()) for (const text of p.slice(0, 3)) each(`고민 ${fork.id} ${i + 1}번`, text, { turn: (h) => at[h % at.length] })
    for (const [i, r] of rows.entries()) for (const [n, x] of [r, ...(r.forms || [])].entries()) each(`고민 ${fork.id} ${i + 1}번 뒷일${n ? ' 꼴 ' + n : ''}`, x.t, { turn: (h) => later[h % later.length] })
    continue
  }
  const parent = id.startsWith('only-parent-') && e.parentDays.book[id.slice('only-parent-'.length)]
  if (parent) {
    for (const [text, only] of [...[parent.name, parent.say, parent.line, ...parent.reply.map((r) => r.t)].map((t) => [t]), ...rows.map((r) => [r.t, r.if])])
      each(`부모가 따로 한 일 ${parent.key}`, text, { turn: (h) => [24, 45, 57, 75, 99, 113, 120][h % 7], if: only })
    continue
  }
  const story = e.storyOf(id),
    // late 는 몇 달이나 몇 해 뒤에 끝이 나는 일이다(backthen.js)
    apart = { uniform: [36, 34], favor: [27, 87], late: [60, 59] }[id]
  if (!story && !apart) {
    faults.add(`afterBook ${id}: 그런 이야기가 없다`, '')
    continue
  }
  const turns = story ? turnsOf(story) : Array.from({ length: apart[1] }, (_, i) => apart[0] + i)
  for (const [i, row] of rows.entries())
    for (const [part, r] of [['', row], [' 틀어진 뒤', row?.slip], [' 아이 반응이 달랐던 뒤', row?.miss && { ...row, ...row.miss }], ...(row?.forms || []).map((f, n) => [` 꼴 ${n + 1}`, { if: row.if, ...f }])]) if (r) each(`afterBook ${id} ${i + 1}번 보기${part}`, r.t, { turn: (h) => turns[h % turns.length], if: r.if })
}
// 내리막의 내레이션에는 지금 수치와 지난번에 적은 수치가 들어간다. 받침이 있는 수와 없는 수를 다 넣어 본다.
const falls = [[47, 42], [44, 40], [41, 38], [36, 33], [30, 27], [17, 14]]
for (const [id, slide] of Object.entries(optional('slides') || {})) {
  for (const [kind, node] of Object.entries(slide))
    for (const [path, text] of lines({ [kind]: node }, `slides.${id}`)) for (const [앞값, 값] of falls) each(path, text, { extra: { 값, 앞값, 남은: 7 } })
  for (const kind of ['start', 'held', 'more', 'hold', 'over', 'deep', 'low', 'apart']) {
    if (kind === 'apart' && id !== 'couple') continue
    for (const r of slide[kind] || []) if (typeof r.t === 'function' || r.if) each(`slides.${id}.${kind}`, r.t, { if: r.if })
    // 엔진이 고른 그대로. 글이 함수여도 차례를 다 돌려 본다.
    for (let n = 1; n <= 12; n++)
      if (mine()) homes.forEach((_, h) => {
        const [was, value] = falls[(n + h) % falls.length],
          s = { ...stateFor(shots[h], 30 + ((h * 13) % 80)), [slide.key]: value }
        s.count = { ...s.count, ['slide/' + id + kind]: n }
        try {
          readDone(`slides.${id}.${kind}Why`, s, e.slideSaid(s, { id, kind, n, was }).why)
        } catch (error) {
          faults.add(`slides.${id}.${kind}Why: 글을 만들다 오류 ${error.message}`, s.name)
        }
      })
  }
}
for (const text of [optional('clingWhy') || []].flat()) each('clingWhy', text, { turn: () => 66 })
for (const text of optional('ruleAgain') || []) each('ruleAgain', text, { extra: { 약속: '밤 열한 시에 불 끄고 자기' } })
for (const text of optional('grewPlain') || []) for (const 과목 of ['국어', '사회']) each('grewPlain', text, { extra: { 과목 } })
for (const [i, r] of (optional('clingLines') || []).entries()) each(`clingLines.${i}`, r.t, { turn: (h) => 62 + h * 3, if: r.if })
const done = new Set(['ruleAgain', 'grewPlain', 'clingWhy', 'edgeNotes', 'slides', 'affairs', 'afterBook', 'clingLines', 'affairStories', 'betLines', 'feedLines', 'homeLines', 'lampLines', 'crises', 'seasonTalk', 'nudges', 'learnedLines', ...Object.keys(e).filter((name) => /^stories[A-Z]$/.test(name))])
function* lines(node, path, seen = new Set()) {
  if (typeof node === 'string') {
    if (/[가-힣]/.test(node)) yield [path, node]
  } else if (node && typeof node === 'object' && !seen.has(node)) {
    seen.add(node)
    for (const [key, value] of Object.entries(node)) yield* lines(value, path + '.' + key, seen)
  }
}
// 엔진이 줄을 내보낼 때 채우는 이름표. 정말 채우는지는 바로 아래에서 엔진을 시켜 본다.
const filled = { giftLines: { 언제: '중1', 번: '208' }, thingList: { 붙은학교: '물빛외고', 떨어진학교: '노을예고' },
  examNewsLines: { 시험: '중간고사', 평균: 81, 지난: 77, 차: 4, 오른: '수학', 오른점: 84, 오른차: 9, 내린: '국어', 내린점: 70, 내린차: 7, 최고: '사회', 최고점: 91, 최저: '국어', 최저점: 70 },
  rungSays: { 전: '수도권', 칸으로: '‘서울’로', 까닭: '수학 실력이 또래보다 빨리 늘어서' },
  // 누구일까 놀이는 헷갈리는 아이의 이름을 그 판에서 정해 채운다(play-love.js 의 say).
  crushPlay: { 가: '이안', 나머지: '도윤', 짚은애: '이안' },
  // 결말의 ‘우리 집은 요즘’은 간 대학과 내 다른 부모님을 그 집 것으로 채운다(homelater.js 의 page 안 say).
  homeLater: { 대학: '한국대', 내다른부모: '아빠' },
  // 많이 지친 사람을 알리는 화면(flow.js 의 careSheet)과 몸이 돌아온 주의 덧말(course.js 의 healLine)
  careTalk: { 수: 5 }, careNumber: { 값: 28 }, careWays: { 요일: '화', 수업: '과학 학원', 취미: '그림' }, healWords: { 앞값: 28, 값: 52 } }
done.add('againPicks')
for (const name of Object.keys(e).filter((name) => !done.has(name) && typeof e[name] === 'object'))
  for (const [path, text] of lines(e[name], name)) each(path, text, { extra: filled[name] })
// 두 번째 겪는 집의 보기. 이어지지 않은 집, 둘째를 키우는 집, 그 아이가 부모가 된 집에서 저마다 읽는다.
{
  const plainRead = globalThis.read,
    books = Object.fromEntries(Object.keys(e.againPicks).map((id) => [id, [[1, 0, 0, '']]]))
  globalThis.read = (key, def) => (key === 'hakbumo-picks' ? books : def)
  for (const kind of ['', 'second', 'next'])
    for (const [id, row] of Object.entries(e.againPicks)) {
      if (!mine()) continue
      const story = e.storyOf(id)
      if (!story) {
        faults.add(`againPicks ${id}: 그런 이야기가 없다`, '')
        continue
      }
      const turns = turnsOf(story)
      let met = false
      homes.forEach((_, h) => {
        const s = { ...stateFor(shots[h], turns[h % turns.length], row.if && ((z) => row.if(z, { i: 0 })), row.if), round: 2, elder: kind ? { ...homes[4].elder, kind, round: 1 } : null }
        s.seen = { ...s.seen, [id]: undefined }
        const p = e.recall.picks(s, story, 'me').find((p) => p.again)
        if (!p) return
        met = true
        for (const [part, text] of [['보기', p.say], ['결과', p.then], ['탈', p.risk?.then]]) if (text != null) read(`againPicks.${id} ${kind} ${part}`, s, text)
      })
      if (!met) faults.add(`againPicks ${id} ${kind}: 새 보기가 어느 집에도 안 나온다`, '')
    }
  globalThis.read = plainRead
}
// 몸에 붙은 힘의 마지막 가을 줄과 고등학교에서 온 종이. 이름표를 엔진이 채운다.
homes.forEach((_, h) => {
  if (!mine()) return
  const s = structuredClone(shots[h].findLast((shot) => shot.turn < 114))
  for (const { key, hobby } of globalThis.gifts.rows(s))
    for (const turn of [114, 115, 116]) {
      const z = { ...s, turn, sat: null, hush: 0, affair: null, gifts: { [key]: 'a' }, giftSeen: {}, history: s.history.map((row) => ({ ...row, board: Array(7).fill('hobby:' + hobby) })) }
      const line = globalThis.gifts.echo(z)
      if (line) readDone(`giftLines.${key}.last 화면`, z, line.text)
    }
  for (const [key, won] of Object.keys(e.highs).flatMap((k) => [[k, true], [k, false]])) {
    const z = { ...structuredClone(s), turn: 69, week: 0, omen: null, affair: null, hush: 0, things: [], thingAt: null, high: { ...s.high, sent: { [key]: { open: 69, in: won } } } },
      got = e.homeThings.line(z)
    if (got) for (const text of [got.text, got.thing?.got]) if (text) readDone('thingList 고등학교 ' + (won ? '합격' : '불합격'), z, text)
  }
})

// 4. 계절 화면과 가계부. 실제로 여는 순간의 상태로 만든다.
shots.forEach((list) =>
  list.forEach((shot) => {
    if (!mine()) return
    const s = structuredClone(shot),
      where = `계절 화면 ${e.stamp(s)}`
    try {
      const view = e.openSeason(s)
      for (const t of [view.label, view.open, view.wish.text, view.report?.text, view.report?.fit?.text]) if (t) readDone(where, s, t)
      for (const d of view.dirs) for (const t of d.warns) readDone(where + ' 경고', s, t)
      for (const [name] of view.money.rows) read('가계부', s, name)
      for (const dir of Object.keys(e.childDirs)) {
        const z = fresh(s),
          r = e.setSeason(z, { dir, role: Object.keys(e.meRoles)[z.turn % 4] })
        readDone(where + ' 아이 대답', s, r.child)
        readDone(where + ' 부부 대답', s, r.partner)
      }
      for (const h of e.holidayChoices(s)) for (const t of [h.title, h.hint, h.why, ...h.chips.map((c) => c.label)]) if (t) read('방학 고르기', s, t)
    } catch (error) {
      faults.add(`${where}: 오류 ${error.message}`, String(error.stack).split('\n')[1]?.trim())
    }
  }),
)

// 5. 졸업한 뒤의 글. 여러 집을 여러 형편과 여러 대학으로 끝맺고, 큰일을 겪은 집과 살아온 방식도 바꿔 본다.
const lives = [
  { seen: { 'h-runaway': 90 }, 신뢰: 66, 다른신뢰: 66 },
  { seen: { 'h-collapse': 90 }, 신뢰: 64, 다른신뢰: 64 },
  { flags: { separate: 999 } },
  { debt: 2400, 신뢰: 72, 다른신뢰: 72, 부부: 66 },
  { 신뢰: 88, 다른신뢰: 40, 부부: 40 },
  { 신뢰: 40, 다른신뢰: 80 },
  { 신뢰: 58, 다른신뢰: 58, 성실: 80, 자율: 80, style: { 규칙: 1, 맡기기: 8 } },
  { 신뢰: 60, 다른신뢰: 60, 부부: 86, 성실: 40, style: { 함께: 9 } },
  { 신뢰: 78, 다른신뢰: 78, 부부: 60, 자율: 90, style: { 규칙: 2, 맡기기: 8 } },
  { 신뢰: 80, 다른신뢰: 80, 부부: 88, 자율: 40, style: { 맡기기: 6, 쉬게: 6 } },
  { 신뢰: 84, 다른신뢰: 80, 부부: 60, 자율: 40, style: { 함께: 9, 묻기: 4 } },
]
function readEnding(s, expected) {
  try {
    const book = e.epilogue(s, s.registered)
    if (expected && expected !== book.tie) faults.add('결말: ' + expected + ' 대신 ' + book.tie, s.name)
    ends.add(book.tie)
    for (const a of book.awards) papers.add(a.id)
    for (const [path, text] of lines(book, '결말')) readDone(path.replace(/\.\d+/g, ''), s, text)
  } catch (error) {
    faults.add(`결말: 오류 ${error.message}`, `${s.name} ${String(error.stack).split('\n')[1]?.trim()}`)
  }
}
// 진행 중 만날 일이 드문 결말도 빼지 않는다. 편지와 전화, 십 년 뒤에 이름을 넣어 여덟 집 모두 읽는다.
for (const options of last ? homes : []) {
  for (const { s, tie } of familyLives(options)) readEnding(s, tie)
  const parents = ready({}, { offers: [3], registered: 3 }, options)
  for (const row of parents.history) if (row.turn % 2 === 0) row.role = 'us'
  readEnding(parents, 'couple')
  // 아이와는 가까운데 부부끼리는 말을 안 하는 집
  readEnding(ready({ bond: 5 }, { offers: [3], registered: 3 }, options), 'sameroof')
  // 한 번 크게 지쳤지만 사이가 좋은 집. 표본 집에서 우연히 나오기를 기다리지 않는다.
  const slept = ready({}, { offers: [3], registered: 3 }, options)
  slept.seen['h-burnout'] = 104
  readEnding(slept, 'breath')
  // 사이는 무난한데 힘든 말을 안 하는 아이의 집
  const still = ready({ trust: 58, other: 58 }, { offers: [3], registered: 3 }, options)
  still.temper.candor = false
  readEnding(still, 'quiet')
  // 같은 사이라도 할 말은 하는 아이는 멀지도 가깝지도 않게 따로 산다.
  const plain = ready({ trust: 58, other: 58 }, { offers: [3], registered: 3 }, options)
  plain.temper.candor = true
  readEnding(plain, 'separate')
  const child = e.makeFamily(options, 12)
  for (const [id, rows] of Object.entries(e.afterYears.replies))
    for (const [i, text] of rows.entries()) read('십 년 뒤 ' + id + ' ' + (i + 1), child, text)
  for (const [id, rows] of Object.entries(e.afterYears.extraReplies))
    for (const [key, text] of Object.entries(rows)) read('십 년 뒤 ' + id + ' ' + key, child, text)
  readEnding(ready({}, { registered: 3, offers: [3], 자율: 55 }, options), 'home')
}
for (const [h, list] of last ? shots.entries() : []) {
  const grown = [list.findLast((shot) => shot.turn <= 119), list.at(-1)]
  for (const [i, c] of [...lives, ...corners, ...e.colleges.map(() => ({}))].entries()) {
    // 셋에 하나는 재수까지 마친 집이다.
    const again = i % 3 === 2,
      shot = structuredClone(grown[+again]),
      s = { ...shot, ...c, seen: { ...shot.seen, ...c.seen }, flags: { ...shot.flags, ...c.flags }, turn: again ? 131 : 119 },
      id = (i * 5 + h * 7) % (e.colleges.length + 3)
    // 서른여섯 곳에 하나씩 보내고, 가끔은 아무 데도 붙지 않는다.
    s.registered = e.colleges[id] ? id : null
    s.offers = e.colleges[id] ? [id] : []
    // 못 붙은 집 가운데 둘에 하나는 전문대로 간다. 학과 열여섯 개를 돌아가며 보도록 관심을 바꾼다.
    if (s.registered == null && i % 2) {
      s.interests = [0, 1, 2, 3].map((k) => (k === (i + h) % 4 ? 9 : k))
      s.junior = e.juniorPlaces(s)[(i + h) % 3]
    }
    // 마지막 몇 달만 나빠서는 결말이 바뀌지 않으니 살아온 기록도 함께 바꾼다.
    const kept = { 신뢰: 'trust', 다른신뢰: 'other', 스트레스: 'stress', 부부: 'bond', 성실: 'diligence', 열정: 'drive', 피로: 'tired' }
    for (const [key, name] of Object.entries(kept)) if (c[key] != null) for (const row of s.record) row[name] = c[key]
    readEnding(s)
  }
}
// 상장은 한 집에 세 장뿐이라, 장마다 받을 만한 집을 만들어 마흔 장을 다 읽는다.
{
  const base = { style: {}, known: {}, count: {}, holidayHistory: [], repeatMode: 0, 현금: 3000, 신뢰: 65, 부부: 65, 예민: 30, 체력: 60 },
    months = (row) => ({ history: Array.from({ length: 95 }, (_, i) => ({ turn: 24 + i, driver: -1, withMe: 0, cash: 100, role: '', board: Array(7).fill('self:1'), ...row })) }),
    stages = (grade) => ({ flags: { stages: Array.from({ length: 9 }, () => ({ grade })) } }),
    trust = (n) => ({ record: Array.from({ length: 95 }, (_, i) => ({ turn: 24 + i, trust: 65, other: 65, stress: 30, bond: 65, drive: 60, diligence: 60, tired: 30, ...n })) })
  const crises = Object.fromEntries([...book.all.values()].filter((v) => v.crisis).map((v) => [v.id, 9]))
  const reasons = [
    ...'웃기 묻기 기다리기 함께 규칙 돈 아끼기 정보 맡기기 밀기 쉬게 나서기'.split(' ').map((key) => ({ style: { [key]: 40 } })),
    months({ withMe: 9 }),
    { costs: { 학비: 90000 } },
    { 현금: 30000 },
    months({ cash: -9 }),
    ...['work', 'info', 'us'].map((role) => months({ role })),
    months({ board: Array(7).fill('family') }),
    months({ board: Array(7).fill('rest') }),
    months({ board: crammed }),
    months({}),
    { known: Object.fromEntries(Array.from({ length: 40 }, (_, i) => ['버릇' + i, 1])) },
    { holidayHistory: Array.from({ length: 9 }, () => ({ kind: 4 })) },
    stages('fail'),
    stages('win'),
    { count: crises },
    trust({ trust: 20 }),
    { 신뢰: 95 },
    { 신뢰: 20 },
    trust({ bond: 20 }),
    { 부부: 95 },
    { 예민: 90 },
    { 체력: 10 },
    { residences: [{ area: 0 }, { area: 3 }, { area: 7 }, { area: 9 }, { area: 2 }] },
    { repeatMode: 2 },
    ...Array(6).fill({}),
  ]
  for (const [i, why] of last ? reasons.entries() : [])
    for (const h of [i % 8, (i + 3) % 8]) {
      const shot = shots[h].at(-1),
        plain = { ...months({ board: ['rest', 'rest', 'rest', 'self:1', 'rest', 'rest', 'rest'] }), ...trust({}), residences: [{ area: 0 }] },
        // 돈으로 받는 상이 다른 상을 가리지 않게 학원비는 비워 둔다.
        s = { ...structuredClone(shot), ...base, ...plain, costs: { ...shot.costs, 학비: 0 }, ...why, flags: { ...shot.flags, stages: [], ...why.flags }, seed: shot.seed + i, turn: 119 }
      for (const a of e.awardsOf(s)) {
        papers.add(a.id)
        readDone('상장 ' + a.id, s, a.name)
        readDone('상장 ' + a.id, s, a.text)
      }
    }
}
// 6. 화면 파일에 바로 적힌 글. 이름표 뒤에 조사를 하나만 적으면 이름에 따라 틀린다.
const sources = gameFiles()
for (const file of sources)
  for (const [i, line] of codeOf(file).split('\n').entries())
    if (!/^\s*\/\//.test(line)) homes.slice(0, 4).forEach((_, h) => particleFlaws(shots[h][0], line).forEach((flaw) => faults.add(`${file}:${i + 1} ${flaw}`, homes[h].name)))

sayMissing()
console.log(`\n${parts > 1 ? `${parts}몫 가운데 ${part}번째 · ` : ''}글 ${texts.toLocaleString('ko-KR')}번을 여덟 집 이름으로 읽었다 · 이야기 ${book.all.size}개 · 흐르는 줄 ${(optional('feedLines') || []).length}줄 · 결말 ${ends.size}가지 · 상장 ${papers.size}/${e.awardShelf().all}장`)
const unseen = Object.keys(e.endings).filter((tie) => last && !ends.has(tie))
if (unseen.length) faults.add('읽지 못한 결말', unseen.join(' '))
const unread = e.awardShelf().names.filter((a) => last && !papers.has(a.id))
if (unread.length) faults.add('읽지 못한 상장', unread.map((a) => a.id).join(' '))
console.log(`학교와 앞선 사건을 따로 마련해 조건을 확인한 이야기 ${specialStories}개 · ${specialHomes}가지 상황 · 선택 ${specialChoices}개`)
if (unmet.length) faults.add('조건에 맞는 상태를 만나지 못해 글만 읽은 이야기', unmet.join(' '))
const showAt = process.argv.indexOf('--show')
if (showAt >= 0) {
  const n = Number(process.argv[showAt + 1]) || 12
  console.log('')
  for (let i = 0; i < n && shown.length; i++) console.log('  ' + shown.splice(Math.floor(Math.random() * shown.length), 1)[0])
}
if (faults.size) {
  console.log(`\n찾은 문제 ${faults.size}가지`)
  faults.print(60)
  process.exitCode = 1
} else console.log('문제를 찾지 못했다.')
