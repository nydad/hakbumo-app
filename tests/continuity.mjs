// 서로 다른 사건이 만나는 지점. 실제 보기를 고르고 저장을 다시 연 다음 뒷장면을 읽는다.
// node tests/continuity.mjs
import assert from 'node:assert/strict'
import { engine as e } from './engine.mjs'

const family = (seed = 71, girl = 1, mom = 1) => e.makeFamily({ girl, mom, name: girl ? '하린' : '시우', diff: 1 }, seed)
const resume = (s) => e.moments.mend(e.mendSave(JSON.parse(JSON.stringify(s))))
function scene(s, turn, id, i, week = 0) {
  s.turn = turn
  s.week = week
  s.board = e.planBoard(s, 'balance')
  const item = { id, kind: 'story', week }
  s.queue = [item]
  const view = e.openStory(s, item)
  assert(view?.text && !/[{}]/.test(view.text), id)
  if (i == null) return view
  const answer = view.picks.find((p) => p.i === i)
  assert(answer && !answer.why, id + ' ' + i)
  const result = e.choose(s, item, answer.i)
  assert(result && !/[{}]/.test(result.then), id + ' ' + answer.say)
  return { ...view, result }
}

// 공책만 본 날에는 아직 누구 숙제를 누가 썼는지 짝꿍이나 선생님한테 듣지 못했다.
for (const steps of [0, 1, 2, 4]) for (const i of [0, 1, 2]) {
  const s = family(112 + i, i % 2, steps % 2)
  if (steps) s.yarn = { id: 'desk', how: [] }
  for (let k = 1; k <= steps; k++) scene(s, 29 + k, 'z2-desk-' + k, i)
  const { text } = scene(resume(s), 85, 's-swap', i)
  assert.equal(text.includes('짝꿍 숙제'), steps >= 2, text)
  assert.equal(text.includes('이번엔'), steps >= 2, text)
  assert.match(text, /한국사/)
}
console.log('통과 · 친구 공책을 처음 본 집과 예전 일을 한 장면씩 다르게 겪은 집 12가지')

// 7월에 여행을 정하고 8월에 실제로 고른 행동이 9월 물건에 남아야 한다.
function souvenirs(s) {
  const again = resume(s)
  again.turn = 30
  again.week = 0
  again.hush = 0
  again.queue = []
  const next = e.homeThings.line(again)
  return next?.thing?.id === 'shells' ? next.thing.got : ''
}
for (const i of [0, 1, 2]) {
  const s = family()
  s.holiday = { kind: 4, turn: 29, text: '여행', title: '여름 여행' }
  s.holidayHistory = [{ kind: 4, turn: 28 }]
  scene(s, 29, 'w-trip-rain', i, 1)
  e.endHoliday(s)
  assert.equal(!!souvenirs(s), i === 0, '비 오는 날 ' + i)
  // 어느 보기를 골랐는지 알 수 없는 예전 저장
  delete s.holidayHistory[0].shore
  assert.equal(souvenirs(s), '')
}
{
  const s = family()
  s.holiday = { kind: 4, turn: 29, text: '여행', title: '여름 여행' }
  s.holidayHistory = [{ kind: 4, turn: 28 }]
  s.flags.separate = true
  scene(s, 29, 'w-trip-two', 1, 1)
  delete s.flags.separate
  e.endHoliday(s)
  assert.equal(s.album.at(-1).who, 'me', '여행을 마치고 다시 같이 살아도 사진에는 둘')
  const got = souvenirs(s)
  assert.match(got, /조개껍데기/)
  assert.doesNotMatch(got, /셋이/)
}
console.log('통과 · 비 온 여행 3가지와 예전 저장, 둘이 간 여행의 사진과 기념품')
