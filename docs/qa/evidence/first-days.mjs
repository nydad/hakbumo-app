// node docs/qa/evidence/first-days.mjs
// 저장된 두 시점의 첫 플레이를 같은 분류로 다시 센다. 새 코드를 직접 플레이하는 검사는 tests/replay.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { topics, subject } from '../../../tests/replay-home.mjs'
import { consecutiveQuestions, sameQuestions } from '../../../tests/parent-questions.mjs'

const file = new URL('./first-days.jsonl', import.meta.url)
const records = readFileSync(file, 'utf8').trim().split('\n').map((s) => JSON.parse(s))
assert.equal(records.length, 192)
assert.equal(new Set(records.map((v) => v.seed)).size, 192)
const sceneOf = new Map()

function compare(homes, index) {
  const rows = homes.map((home) => {
    const { events: raw, lines, spring } = home[index]
    const direct = raw.split(' ')
    assert.equal(direct.length, lines.length)
    assert.ok(spring > 0 && spring < direct.length)
    const series = new Map()
    for (const [i, id] of direct.entries()) {
      assert(Number.isSafeInteger(lines[i]) && lines[i] > 0)
      if (!sceneOf.has(lines[i])) sceneOf.set(lines[i], id)
      assert.equal(sceneOf.get(lines[i]), id, '같은 대화 번호에 서로 다른 사건이 있다')
      const label = subject(id)
      if (!series.has(label)) series.set(label, [])
      series.get(label).push(lines[i])
    }
    const arcs = [...series.values()].filter((x) => x.length >= 4).map((v) => v.join('/'))
    const events = direct.slice(0, 10)
    const subjects = topics({ direct })
    assert.equal(events.length, 10)
    assert.equal(subjects.length, 10)
    return { events, subjects, direct, lines, arcs, spring: direct.slice(0, spring) }
  })
  const overlap = (a, b) => new Set(a.filter((id) => b.includes(id))).size
  let pairs = 0, events = 0, subjects = 0, questions = 0, few = 0, runs = 0
  const totals = [0, 0, 0]
  // 두 번씩 읽은 장면을 두 번 센다. 한쪽에만 두 번 나오면 한 번 겹친다.
  function shared(left, right) {
    const rest = right.slice()
    for (const id of left) {
      const n = rest.indexOf(id)
      if (n >= 0) rest.splice(n, 1)
    }
    return right.length - rest.length
  }
  let full = 0, same = 0, arcs = 0, spring = 0
  for (const [i, a] of rows.entries()) {
    for (const b of rows.slice(i + 1)) {
      const x = overlap(a.events, b.events), y = overlap(a.subjects, b.subjects)
      const z = sameQuestions(a.subjects, b.subjects)
      if (x >= 5) events++
      if (y >= 5) subjects++
      if (z >= 5) questions++
      if (sameQuestions(a.subjects.slice(0, 5), b.subjects.slice(0, 5)) >= 3) few++
      if (consecutiveQuestions(a.subjects, b.subjects) >= 3) runs++
      pairs++
      full += shared(a.direct, b.direct)
      same += shared(a.lines, b.lines)
      arcs += Number(overlap(a.arcs, b.arcs) > 0)
      spring += shared(a.spring, b.spring)
      totals[0] += x
      totals[1] += y
      totals[2] += z
    }
  }
  assert.equal(pairs, 4560)
  return {
    '첫 사건 종류': new Set(rows.map((r) => r.events[0])).size,
    '첫 석 달에 겹친 장면 평균': (spring / pairs).toFixed(2),
    '초5·6 장면 평균': (rows.reduce((sum, r) => sum + r.direct.length, 0) / rows.length).toFixed(2),
    '두 해에 겹친 장면 평균': (full / pairs).toFixed(2), '그중 대화 일치': (same / pairs).toFixed(2),
    '네 장 이상 한 줄기 대화 일치': arcs,
    '쌍': pairs, '장면 5개 이상': events, '소재 5개 이상': subjects, '고민 5개 이상': questions,
    '첫 다섯 중 같은 고민 셋 이상': few, '같은 순서로 셋 이상': runs,
    '평균 장면·소재·고민': totals.map((n) => (n / pairs).toFixed(2)).join(' / '),
  }
}
for (const kid of ['하린', '시우']) {
  const homes = records.filter((r) => r.child === kid)
  assert.equal(homes.length, 96)
  for (const [i, row] of homes.entries()) assert.equal(row.no, i + 1)
  console.log(kid)
  for (const version of ['82a4253', '57cbea3']) console.log(version, compare(homes, version))
}
