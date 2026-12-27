// node tests/facts.mjs
// 앞에서 겪은 일과 뒤의 글이 부딪치지 않는지 짝마다 확인한다.
// tests/facts.json 한 줄은 이런 뜻이다. after 이야기를 겪고(pick 이 있으면 그 보기를 고르고) 나서 then 이야기가 올 때
//   not      이 말이 나오면 틀린다
//   blocked  그 이야기는 아예 오지 않아야 한다
//   affair   앞의 일이 벌어진 큰일이 아직 끝나지 않았을 때
//   area     그 동네에 사는 집에서만
//   truth    그 큰일의 속사정이 이것일 때만
// 새로 찾은 짝은 고친 뒤에 여기에 한 줄 적는다. 그러면 다시 어긋나지 않는다.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { engine as e } from './engine.mjs'

const pairs = JSON.parse(readFileSync(new URL('./facts.json', import.meta.url), 'utf8'))
const windowOf = (x) => {
  if (x.at) {
    const at = [x.at].flat().map((a) => (typeof a === 'string' ? e.turnOf(a) : a))
    return [Math.min(...at), Math.max(...at)]
  }
  return x.from ? [e.turnOf(x.from), e.turnOf(x.to || '고3-12')] : [26, 80]
}
// 앞의 일을 겪은 집. 이야기에 위험이 있어 결과가 갈려도 고른 보기는 그대로 적어 둔다.
function home(first, pick, turn, i, elder) {
  const s = e.startFamily({ name: ['시우', '하린'][i % 2], girl: i % 2, mom: (i >> 1) % 2, diff: i % 3, area: (i * 5) % 11 }, 700 + i)
  // 둘째를 키우는 집에만 오는 이야기가 있다.
  if (elder) s.elder = { kind: 'second', name: '지훈', girl: 0 }
  s.turn = turn
  s.week = i % 4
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
const wrong = []
for (const { after, pick, then, not, blocked, affair, area, truth } of pairs) {
  const a = e.storyOf(after),
    b = e.storyOf(then)
  if (!a || !b) {
    wrong.push(`${after} 또는 ${then} 이/가 없다. 이야기를 지웠으면 facts.json 에서도 지운다`)
    continue
  }
  const [a0, a1] = windowOf(a),
    [b0, b1] = windowOf(b)
  for (let i = 0; i < 12; i++) {
    // 앞의 일은 뒤의 글이 나올 수 있는 때 바로 앞에 겪은 것으로 한다. 몇 달만 남는 일도 그래야 걸린다.
    const from = Math.min(Math.max(24, a0, Math.min(b0 - 1, 71)), Math.max(24, a1)),
      turn = Math.min(from + ((i * 5) % 12), Math.max(from, Math.min(a1, b1 - 1, 71))),
      s = home(a, pick, turn, i, /^n-/.test(after) || /^n-/.test(then))
    if (area != null) s.area = area
    if (truth) s.truths = { ...s.truths, [e.affairIdOf(b.id)]: truth }
    if (affair) s.affair = { id: affair, heat: 50, from: turn * 4, steps: [], used: [] }
    if (after !== then) s.turn = Math.min(Math.max(turn + 1, b0), Math.max(b1, turn + 1))
    if (blocked) {
      if (e.fits(s, b) && (!b.if || b.if(s)) && (!b.crisis || b.crisis(s)) && e.affairs[e.affairIdOf(b.id)]?.when?.(s) !== false) wrong.push(`${after} 의 보기 ${pick} 뒤에 ${then} 이/가 왔다 (${turn}달 → ${s.turn}달)`)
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
for (const w of wrong) console.log('  ' + w)
assert.equal(wrong.length, 0, `어긋난 짝 ${wrong.length}개`)
console.log(`앞뒤 짝 ${pairs.length}개와 고른 보기를 묻는 이야기 ${asked.size}편이 맞는다`)
