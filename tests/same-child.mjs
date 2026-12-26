// node tests/same-child.mjs
// 같은 아이를 첫 봄부터 화면에 있는 여섯 방식으로 각각 키운다.
// tests/endings.mjs의 ‘서로 다른 집에서 모든 결말을 볼 수 있나’와는 별개로,
// 한 아이에게도 선택에 따라 다른 가족 결말이 오는지 확인한다.
import assert from 'node:assert/strict'
import { engine as e, familyOf } from './engine.mjs'
import { flaws } from './kit.mjs'

const families = 12
const endings = new Map(), ways = new Map(), variations = []
const add = (map, k) => map.set(k, (map.get(k) || 0) + 1)
const summary = (map) => [...map].map(([k, n]) => e.endings[k][0] + ' ' + n).join(' · ')
function play(n, key) {
  const { options, seed } = familyOf(n), s = e.startFamily(options, seed), policy = e.autoPolicy(key)
  for (let guard = 0; guard < 3500 && !s.end; guard++) {
    const item = e.current(s)
    if (item) e.autoItem(s, item, policy)
    else e.weekTick(s)
  }
  const r = s.end, where = seed + ' ' + key
  assert(r && e.endings[r.tie], where)
  const album = e.moments.mendEnd(JSON.parse(JSON.stringify(r)))
  for (const field of ['tie', 'chosen', 'scene', 'choices', 'choiceNote', 'since', 'why', 'ten']) assert.deepEqual(album[field], r[field], where + ' ' + field)
  for (const line of [r.chosen, r.scene, r.since, r.why, r.duo, r.ten.kid, r.ten.me, r.ten.last, ...r.letter.lines]) {
    if (line) assert.deepEqual(flaws(line), [], where + ' ' + line)
  }
  if (r.tie === 'couple') {
    const months = s.history.filter((h) => !h.auto && h.role === 'us' && h.turn < s.turn).length
    assert(months > 0 && r.choiceNote.endsWith(' · ' + months + '개월'), where + ' ' + r.choiceNote)
  }
  const bills = e.homeLater.bills(s)
  if (bills && !bills.walks && s.looseEnds?.debt == null) {
    assert.notEqual(r.tie, 'couple', where)
    assert.doesNotMatch(r.ten.me, /시외버스/, where)
  }
  return r
}

for (let n = 0; n < families; n++) {
  const ties = new Set()
  for (const { key, name } of e.autoWays) {
    const r = play(n, key)
    add(endings, r.tie)
    if (!ways.has(name)) ways.set(name, new Map())
    add(ways.get(name), r.tie)
    ties.add(r.tie)
  }
  variations.push(ties.size)
}
const total = families * e.autoWays.length
console.log(total + '판 · 가족 결말 ' + endings.size + '종 · 같은 아이에게 온 결말 수 ' + variations.join(', '))
console.log(summary(endings))
for (const [name, counts] of ways) console.log(name, summary(counts))
assert(Math.max(...endings.values()) < total / 2, '한 결말이 절반 이상이다')
assert(variations.every((n) => n > 1), '여섯 번 다르게 길러도 가족 결말이 같은 아이가 있다')
