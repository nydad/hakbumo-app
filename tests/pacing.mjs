// node tests/pacing.mjs [방식마다 가족 수=6] [--weeks]
// 수치나 달력을 바꾸지 않고 첫날부터 졸업까지 보낸다. 큰 선택이 아닌 사진과 통지표도 화면에 멈추면 한 번으로 센다.
import assert from 'node:assert/strict'
import { engine as e, familyOf, leaveSchool, policyOf } from './engine.mjs'
import { countArg } from './kit.mjs'

const per = countArg(6),
  seen = new Set(),
  ties = new Set(),
  series = new Set(),
  modes = ['골고루', '읽는 공부', '아이 말대로']
let stories = 0, linked = 0, weeks = 0, busy = 0, peak = 0, homes = 0, callbacks = 0
for (const [j, way] of modes.entries()) {
  for (let i = 0; i < per; i++) {
    const n = j * per + i,
      { options, seed } = familyOf(n),
      s = e.startFamily(options, seed + 1337),
      policy = policyOf(way),
      stops = new Map(),
      arcs = []
    for (let guard = 0; guard < 1800; guard++) {
      const item = e.current(s)
      if (item?.kind === 'end') break
      if (!item) {
        e.weekTick(s)
        continue
      }
      const story = item.kind === 'story' && e.storyOf(item.id)
      if (story) {
        stories++
        if (!story.crisis) seen.add(item.id)
        if (item.id.startsWith('ho-back-')) {
          const source = item.id === 'ho-back-support' ? 'a-support' : item.id.replace('ho-back-', 'ho-')
          assert(s.seen[source] != null && item.from?.say, item.id)
          assert(!arcs.includes(item.id) && !e.passOf(s, item), item.id)
          series.add(item.id)
          arcs.push(item.id)
        }
      }
      if (!e.passOf(s, item)) {
        if (story && item.from?.say) linked++
        const at = e.weekNo(s)
        if (!stops.has(at)) stops.set(at, [])
        stops.get(at).push(item.id || item.kind)
      }
      e.autoItem(s, item, policy)
    }
    assert(e.current(s)?.kind === 'end' && leaveSchool(s, n) && s.end, way + ' ' + s.seed)
    ties.add(s.end.tie)
    if (arcs.length) homes++
    if (s.flags.first?.told?.includes('spring')) callbacks++
    for (const [week, list] of stops) {
      weeks++
      if (list.length >= 3) busy++
      if (list.length > peak) peak = list.length
      if (list.length >= 4 && process.argv.includes('--weeks')) console.log(way, s.seed, week, list.join(' → '))
    }
  }
}
const runs = per * modes.length
console.log(`${runs}판 · 위기 외 이야기 ${seen.size}종 · 결말 ${ties.size}종`)
console.log(`한 판 평균 이야기 ${(stories / runs).toFixed(2)}편 · 전 선택을 보여 주며 멈춘 이야기 ${(linked / runs).toFixed(2)}편`)
console.log(`멈춘 주 ${weeks}주 · 3번 이상 ${busy}주 · 한 주 최대 ${peak}번`)
console.log(`첫 봄 뒷이야기 ${series.size}종 · 만난 집 ${homes} · 고등학생 때 다시 떠올린 집 ${callbacks}`)
