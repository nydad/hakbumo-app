// node tests/pairs.mjs
// 앞에서 겪은 일과 뒤의 글이 부딪치지 않는지 짝마다 확인한다.
// tests/pairs.json 한 줄은 이런 뜻이다. after 이야기를 겪고(pick 이 있으면 그 보기를 고르고) 나서 then 이야기가 올 때
//   not      이 말이 나오면 틀린다
//   blocked  그 이야기는 아예 오지 않아야 한다
//   affair   앞의 일이 벌어진 큰일이 아직 끝나지 않았을 때
//   later    뒤의 일이 그만큼 달이 지난 뒤에만 올 때
//   unless   이것(휴대폰)이 있는 집에는 그대로 온다
//   area     그 동네에 사는 집에서만
//   truth    그 큰일의 속사정이 이것일 때만
// 새로 찾은 짝은 고친 뒤에 여기에 한 줄 적는다. 그러면 다시 어긋나지 않는다.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { engine as e } from './engine.mjs'

const pairs = JSON.parse(readFileSync(new URL('./pairs.json', import.meta.url), 'utf8'))
const windowOf = (x) => {
  if (x.at) {
    const at = [x.at].flat().map((a) => (typeof a === 'string' ? e.turnOf(a) : a))
    return [Math.min(...at), Math.max(...at)]
  }
  return x.from ? [e.turnOf(x.from), e.turnOf(x.to || '고3-12')] : [26, 80]
}
// 앞의 일을 겪은 집. 이야기에 위험이 있어 결과가 갈려도 고른 보기는 그대로 적어 둔다.
function home(first, pick, turn, i, elder) {
  const s = e.startFamily({ name: ['시우', '하린'][i % 2], girl: i % 2, mom: (i >> 1) % 2, diff: i % 3, area: (i * 7) % 15 }, 700 + i)
  // 둘째를 키우는 집에만 오는 이야기가 있다.
  if (elder) s.elder = { kind: 'second', name: '지훈', girl: 0 }
  s.turn = turn
  s.week = i % 4
  // 돈이 모자라 못 고르는 보기가 없게 한다.
  s.현금 = 12000
  // 정말로 그 보기를 고른다. 차가 생기거나 할머니가 오시는 것처럼 집에 남는 일도 같이 남는다.
  try {
    const item = { kind: 'story', id: first.id, week: s.week }
    s.queue = [item]
    e.openStory(s, item)
    e.choose(s, item, pick ?? 0)
  } catch {}
  s.queue = []
  s.due = []
  for (const id of [first.id, first.as].filter(Boolean)) {
    s.seen[id] = turn
    s.count[id] = 1
    s.storyAnswers = { ...s.storyAnswers, [id]: { turn, i: pick ?? 0 } }
  }
  return s
}
// 이 집에서 이 이야기를 열었을 때 읽을 수 있는 글. 꼴이 여럿이면 다 본다.
function pagesOf(s, x, keep) {
  const say = (v) => {
    try {
      const t = typeof v === 'function' ? v(s) : v
      return Array.isArray(t) ? t.map(say).join(' ') : t && typeof t === 'object' ? '' : String(t ?? '')
    } catch {
      return ''
    }
  }
  const faces = keep != null ? [keep] : [0, ...(x.faces || []).flatMap((f, i) => (!f.if || f.if(s) ? [i + 1] : []))]
  return faces.map((n) => {
    const f = e.faceStory(x, n)
    return [f.title, f.text, ...(typeof f.lines === 'function' ? [f.lines] : (f.lines || []).flat()), ...(f.pick || []).flatMap((p) => [p.say, p.then, p.risk?.then, p.miss?.then, p.slip?.then])].map(say).join('\n')
  }).join('\n')
}
const beatOf = (b) => e.affairs[e.affairIdOf(b.id)]?.beats?.find((x) => x.id === b.id)
const comes = (s, b) => e.fits(s, b) && !e.affairHushes(s, b) && !e.affairSkips(s, b) && (beatOf(b)?.if?.(s, s.affair || { id: e.affairIdOf(b.id), heat: 50, from: s.turn * 4, step: 0, steps: [], used: [] }) ?? true) && (!b.if || b.if(s)) && (!b.crisis || b.crisis(s)) && e.affairs[e.affairIdOf(b.id)]?.when?.(s) !== false
// 앞의 일만 빼고 똑같은 집
const plainHome = (s, i, second) => {
  const free = e.startFamily({ name: s.family.name, girl: s.family.girl, mom: s.family.mom, diff: s.family.diff, area: s.area }, 700 + i)
  return Object.assign(free, { turn: s.turn, week: s.week, elder: second ? s.elder : null, queue: [], due: [] })
}
const tired = { seen: { 'h-lock': 30 }, 신뢰: 30, 스트레스: 75, 체력: 28, 피로: 75, 부부: 30, 자율: 30, tended: { work: 0, near: 0, info: 0, care: 0 }, role: 'care' },
  fine = { 신뢰: 65, 스트레스: 20, 체력: 80, 피로: 20, 부부: 70, 자율: 65, 수학: 75, 현금: 9000, pace: 'academy', tended: { work: 0, near: 0, info: 0, care: 0 }, role: 'info' }
// 휴대폰이나 학원처럼 이야기가 오려면 있어야 하는 것을 갖춘 집
const extras = [
  ['그대로', (s) => s],
  ['휴대폰', (s) => ({ ...s, flags: { ...s.flags, phone: true } })],
  ['힘든 집', (s) => ({ ...s, flags: { ...s.flags, phone: true }, ...tired, seen: { ...tired.seen, ...s.seen }, count: { ...s.count, 'h-lock': 1 }, streak: { ...s.streak, ...Object.fromEntries(Object.keys(s.streak).map((k) => [k, k === 'good' ? 0 : 40])) } })],
  ['잘되는 집', (s) => ({ ...s, flags: { ...s.flags, phone: true }, ...fine, streak: { ...s.streak, good: 40 } })],
]
const proved = new Map()
const wrong = []
for (const row of pairs) {
  const { after, pick, then, not, blocked, affair, area, truth, unless, later = 1 } = row, before = wrong.length
  const a = e.storyOf(after),
    b = e.storyOf(then)
  if (!a || !b) {
    wrong.push(`${after} 또는 ${then} 이/가 없다. 이야기를 지웠으면 pairs.json 에서도 지운다`)
    continue
  }
  const [a0, a1] = windowOf(a),
    [b0, b1] = windowOf(b)
  // 열두 집을 보고, 막힌 짝인데 그 이야기가 올 집을 못 찾았으면 더 찾아본다.
  for (let i = 0; i < 12 || (blocked && !proved.has(row) && i < 90); i++) {
    // 앞의 일은 뒤의 글이 나올 수 있는 때 바로 앞에 겪은 것으로 한다. 몇 달만 남는 일도 그래야 걸린다.
    const from = Math.min(Math.max(24, a0, Math.min(b0 - 1, 71)), Math.max(24, a1)),
      turn = Math.min(from + ((i * 5) % 12), Math.max(from, Math.min(a1, b1 - 1, 71))),
      s = home(a, pick, turn, i, /^n-/.test(after) || /^n-/.test(then))
    if (area != null) s.area = area
    if (truth) s.truths = { ...s.truths, [e.affairIdOf(b.id)]: truth }
    if (affair) s.affair = { id: affair, heat: 50, from: turn * 4, steps: [], used: [] }
    if (after !== then) s.turn = Math.min(Math.max(turn + later, b0), Math.max(b1, turn + later))
    if (blocked) {
      // 앞의 일이 없었으면 올 수 있는 집인지 먼저 본다. 처음부터 못 오는 집에서는 막힌 것인지 알 수 없다.
      for (const [name, extra] of extras) {
        if (unless === 'phone' && name !== '그대로') continue
        const free = extra({ ...plainHome(s, i, /^n-/.test(then)), truths: s.truths }), here = extra(s, true)
        if (!comes(free, b)) continue
        ;(proved.get(row) || proved.set(row, new Set()).get(row)).add(name)
        if (comes(here, b)) wrong.push(`${after} 의 보기 ${pick} 뒤에 ${then} 이/가 왔다 (${turn}달 → ${s.turn}달)`)
      }
      if (wrong.length === before) continue
    } else if (pagesOf(s, b).includes(not)) wrong.push(`${after} 의 보기 ${pick} 뒤에 온 ${then} 에 ‘${not}’`)
    else continue
    break
  }
}
// 뒤의 글이 앞에서 고른 보기를 물어보려면(pastChoice) 그 이야기가 고른 것을 적어 두어야 한다.
// 제목이나 보기가 집마다 바뀌는 이야기는 keepAnswer 를 달아야 적힌다.
const { readdirSync } = await import('node:fs')
const dirs = ['engine', 'story'].map((d) => new URL(`../game/${d}/`, import.meta.url)),
  asked = new Set()
for (const dir of dirs)
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.js') || name === 'lastyear.js') continue
    for (const m of readFileSync(new URL(name, dir), 'utf8').matchAll(/pastChoice\(s, '([\w-]+)'\)/g)) asked.add(m[1])
  }
for (const id of asked) {
  const x = e.storyOf(id)
  if (!x) wrong.push(`pastChoice 로 묻는 ${id} 이/가 없다`)
  else if (!x.keepAnswer && (typeof x.title !== 'string' || x.pick.every((p) => typeof p.say !== 'string'))) wrong.push(`${id} 에 keepAnswer 가 없어서 무엇을 골랐는지 뒤에서 모른다`)
}
// 다시 키우는 집에는 앞에서 글자까지 읽은 이야기보다 못 읽은 이야기나 새 꼴이 먼저 온다(calendar.js 의 freshTales).
{
  const all = [...e.storyBook().all.values()],
    [plain, other] = all.filter((x) => !x.faces && !x.crisis),
    faced = all.find((x) => x.faces?.length && x.faces.every((f) => !f.if)),
    s = { flags: { met: [plain.id, faced.id] } },
    left = (...rows) => e.freshTales(s, rows).map((x) => x.id)
  assert.deepEqual(left(plain, other), [other.id], '앞에서 읽은 이야기가 남았다')
  assert.deepEqual(left(plain, faced), [faced.id], '새 꼴이 남은 이야기를 읽은 것으로 쳤다')
  assert.deepEqual(left(plain), [plain.id], '다 읽은 집에 아무것도 안 준다')
}
// 고비와 계절 고민도 앞의 아이 때 못 본 모습이 남아 있으면 그것이 온다.
{
  for (const b of e.crises.filter((x) => !x.as && e.crises.some((f) => f.as === x.id)))
    for (let i = 0; i < 8; i++) {
      const s = e.startFamily({ name: '시우', girl: i & 1, mom: (i >> 1) & 1, diff: 1 }, 70 + i)
      Object.assign(s, { turn: 40 + i * 5, 부부: 16, 현금: 100 })
      s.flags.phone = true
      const first = e.crisisFace(s, b)
      s.flags.met = [first.id]
      const others = e.crises.some((f) => (f.as === b.id || f === b) && f !== first && (f === b || ((!f.if || f.if(s)) && !e.classMisses(s, f) && !e.highMisses(s, f))))
      if (others && e.crisisFace(s, b) === first) wrong.push(`앞에서 읽은 고비 ${first.id} 이/가 또 온다`)
    }
  let asks = 0
  for (let i = 0; i < 60; i++) {
    const s = e.startFamily({ name: '시우', diff: 1 }, 300 + i)
    Object.assign(s, { turn: 27 + (i % 16) * 3, 현금: 50 })
    const first = e.forks.now(s)
    if (!first) continue
    s.flags.met = ['fork:' + first.id]
    if (e.forks.now(s).id !== first.id) asks++
  }
  assert(asks > 40, `다시 키울 때 다른 고민이 온 철이 ${asks}번뿐이다`)
}
// 남해와 홍천 집은 단독 주택이다. 아파트에서만 있는 말이 나오면 틀린다. 괄호 안은 회사나 병원, 마트의 승강기라 맞는 이야기다.
const flats = /아랫집|윗집|위층|분리수거장|관리실|엘리베이터/,
  elsewhere = ['b-pimple', 's-parking', 'h-work-2', 'hx-paper-2', 'w-rival-hurt-you', 'z2-red-mate']
for (const x of e.storyBook().all.values()) {
  const [from, to] = windowOf(x),
    owner = e.affairs[e.affairIdOf(x.id)]
  if (elsewhere.includes(x.id) || to < 26) continue
  for (let i = 0; i < 8; i++) {
    const s = e.startFamily({ name: '시우', girl: i % 2, mom: (i >> 1) % 2, diff: 1, area: [5, 14][i >> 2] }, 50 + i)
    s.flags.phone = true
    let open = false
    for (s.turn = Math.max(26, from); s.turn <= Math.min(119, to); s.turn++) if (!x.if || x.if(s)) { open = true; break }
    if (!open || owner?.when?.(s) === false || /!countryside\(s\)/.test(String(x.crisis || ''))) continue
    const bad = pagesOf(s, x).split('\n').find((t) => flats.test(t))
    if (bad) { wrong.push(`${e.towns[s.area][0]} 집에 온 ${x.id} 에 ‘${bad.slice(0, 60)}’`); break }
  }
}
// 앞의 일이 없어도 이 표의 집에는 안 오는 짝은 막힌 것인지 알 수 없다. later 나 area 를 적어 올 수 있는 집으로 맞춘다.
const blind = pairs.filter((r) => r.blocked && !proved.has(r))
for (const r of blind) console.log('  확인 못 함 ' + r.after + ' ' + (r.pick ?? '') + ' → ' + r.then)
for (const w of wrong) console.log('  ' + w)
assert.equal(blind.length, 0, `막혔는지 확인하지 못한 짝 ${blind.length}개`)
assert.equal(wrong.length, 0, `어긋난 짝 ${wrong.length}개`)
console.log(`앞뒤 짝 ${pairs.length}개와 고른 보기를 묻는 이야기 ${asked.size}편이 맞는다`)
