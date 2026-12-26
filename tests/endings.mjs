// node tests/endings.mjs          보통 플레이 18판 (pacing.mjs와 같은 집)
// node tests/endings.mjs --long   여섯 방식 126판 + 한 가지를 꾸준히 고르는 집 72판
// 결말을 주입하지 않는다. 첫날부터 졸업까지 보낸 뒤 그 집이 실제로 보았던 보기와 대조한다.
import assert from 'node:assert/strict'
import { engine as e, familyOf, leaveSchool, policyOf } from './engine.mjs'
import { flaws } from './kit.mjs'

const long = process.argv.includes('--long')
const ways = ['골고루', '읽는 공부', '아이 말대로', '공부', '다 시키기', '방치']
const focus = {
  운동: ['함께'],
  경청: ['묻기', '함께', '기다리기'],
  절약: ['아끼기', '함께'],
}
function plan(s, goal, ordinary) {
  const c = ordinary(s)
  if (goal === '운동') {
    const board = [...e.planBoard(s, c.dir)]
    board[Math.max(0, board.findIndex((k) => k.startsWith('hobby:')))] = 'hobby:3'
    return { ...c, board }
  }
  if (goal === '경청') return { dir: s.wishDir === 'study' ? 'balance' : s.wishDir, role: s.turn % 12 === 9 ? 'us' : 'near' }
  return { dir: s.turn < 51 ? 'balance' : 'save', role: s.turn >= 51 && s.현금 < 300 ? 'work' : c.role }
}
const seen = new Map(), byWay = new Map()
let games = 0, scenes = 0, exact = 0, echoes = 0
function play(n, way) {
  const { options, seed } = familyOf(n)
  if (way === '절약') options.diff = 2
  const wanted = focus[way],
    s = e.startFamily(options, seed + (wanted ? 234 : 1337)),
    policy = policyOf(wanted ? '골고루' : way),
    { pick, season } = policy,
    log = []
  if (wanted) policy.season = (s) => plan(s, way, season)
  policy.pick = (s, v) => {
    const preferred = wanted?.map((mark) => v.picks.find((p) => p.mark === mark && !p.why)).find(Boolean)
    const i = preferred?.i ?? pick(s, v)
    const chosen = v.picks.find((p) => p.i === i)
    assert(chosen && !chosen.why, v.id)
    log.push({ id: v.id, t: s.turn, title: v.title, say: chosen.say })
    return chosen.i
  }
  for (let guard = 0; guard < 1800; guard++) {
    const item = e.current(s)
    if (item?.kind === 'end') break
    if (item) e.autoItem(s, item, policy)
    else e.weekTick(s)
  }
  const where = way + ' ' + s.seed
  assert.equal(e.current(s)?.kind, 'end', where)
  const actual = (r) => log.some((v) => v.t === r.t && v.title === r.title && v.say === r.say && (!r.id || v.id === r.id))
  for (const r of [...(s.familyDays || []), ...(s.familyScenes || [])]) assert(actual(r), where + ' ' + r.id)
  const saved = e.moments.mend(e.mendSave(JSON.parse(JSON.stringify(s))))
  assert(leaveSchool(s, n) && leaveSchool(saved, n), where)
  const { tie, choices, choiceNote, ten } = s.end
  for (const key of ['tie', 'choices', 'choiceNote', 'scene', 'ten']) assert.deepEqual(s.end[key], saved.end[key], where + ' ' + key)
  assert(choices.length >= 1 && choices.length <= 3, where)
  for (const [i, r] of choices.entries()) {
    assert(!i || r.t > choices[i - 1].t, where)
    if (actual(r)) exact++
    else assert(s.history.some((h) => h.turn === r.t && !h.auto), where + ' ' + r.say)
    scenes++
  }
  if (ten.echo) {
    assert(actual(ten.echo), where + ' ' + ten.echo.say)
    assert(!choices.some((r) => r.t === ten.echo.t && r.title === ten.echo.title), where)
    echoes++
  }
  const lines = [s.end.scene, s.end.why, s.end.call[1], ...s.end.letter.lines, ten.kid, ten.echo?.text, choiceNote, ...choices.flatMap((r) => [r.title, r.say])]
  for (const line of lines.filter(Boolean)) assert.deepEqual(flaws(line), [], where + ' ' + line)
  seen.set(tie, (seen.get(tie) || 0) + 1)
  if (!byWay.has(way)) byWay.set(way, new Map())
  const row = byWay.get(way)
  row.set(tie, (row.get(tie) || 0) + 1)
  games++
}
const summary = () => console.log(games + '판 · 가족 결말 ' + seen.size + '종 · 선택 ' + scenes + '개(대사와 행동 ' + exact + '개) · 십 년 뒤 회상 ' + echoes + '판')
for (let n = 0; n < 18; n++) play(n, ways[Math.floor(n / 6)])
summary()
if (long) {
  for (let n = 18; n < 126; n++) play(n, ways[(n - 18) % ways.length])
  summary()
  for (let i = 0; i < 24; i++) for (const goal of Object.keys(focus)) play(i + 6, goal)
  summary()
}
for (const [way, counts] of byWay) console.log(way, [...counts].map(([tie, n]) => e.endings[tie][0] + ' ' + n).join(' · '))
const missing = Object.keys(e.endings).filter((k) => !seen.has(k))
if (missing.length) console.log('이번에 만나지 못한 결말', missing.map((k) => e.endings[k][0]).join(' · '))
