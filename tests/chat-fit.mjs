// 톡이 달력과 집안일에 맞춰 오는지 본다. 고치기 전에는 일곱 가지가 모두 걸린다.
//   node tests/chat-fit.mjs
import assert from 'node:assert/strict'
import { engine as e } from './engine.mjs'
import { suite } from './kit.mjs'
const { test, finish } = suite('톡이 오는 때')
const home = (turn, week, more = {}, flags = {}) => {
  const s = e.makeFamily({ name: '유나', girl: 1, mom: 1 }, 17)
  Object.assign(s, { turn, week, buzz: [], 신뢰: 70, 친구: 55, queue: [], role: 'work', board: ['academy:0', 'hobby:3', 'rest', 'rest', 'rest', 'family', 'rest'] }, more)
  Object.assign(s.flags, flags)
  return s
}
const fits = (s, id) => e.buzz.fits(s, e.buzz.talkOf(id))
test('어버이날 톡은 8일이 든 둘째 주에만 온다', () => {
  assert.deepEqual([0, 1, 2, 3].map((w) => fits(home(74, w, {}, { phone: true }), 'carnation')), [false, true, false, false])
})
test('내 생일 선물은 생일이 지난 달에 오지 않는다', () => {
  const came = (id, year) => [5, 6, 7, 8].filter((m) => fits(home(year * 12 + m - 3, 1, {}, { phone: true }), id))
  assert(Math.max(...came('parcel', 5)) <= Math.max(...came('birthday', 7)))
})
test('반에서 혼자 남은 아이는 애들과 어울리는 톡을 안 보낸다', () => {
  for (const id of ['left', 'newkid', 'party', 'team', 'accused']) for (const heat of [30, 60])
    for (const talk of ['senddraft', 'endside', 'buswindow', 'samebus'])
      assert(!fits(home(66, 1, { affair: { id, heat, from: 0, last: 264 } }, { phone: true }), talk), id + ' ' + talk)
  assert(fits(home(66, 1, {}, { phone: true }), 'senddraft'))
})
test('팔에 깁스를 하고 끝까지 뛰었다고 하지 않는다', () => {
  const relay = e.buzz.talkOf('relay')
  assert(e.affairMutes({ ...home(30, 1), affair: { id: 'cast', heat: 30 } }).some((m) => m.test(relay.lines.flat().join(' '))))
})
test('재수하는 해 방학에는 교복 입은 아이들을 식당에서 보지 않는다', () => {
  assert.deepEqual([5, 7, 8, 9].map((m) => fits(home(117 + m, 1, { repeatMode: 1 }), 'lunchbreak')), [true, false, false, true])
})
test('폰이 없는 중1도 남의 폰으로 보내는 톡이 있다', () => {
  const own = e.buzzTalks.filter((t) => t.st.includes(1) && ['sleepover', 'classtee', 'window', 'heartache', 'ramen', 'parcel'].includes(t.id))
  assert(own.every((t) => t.phone === 'all' && t.from))
  assert(fits(home(49, 1), 'classtee') && fits(home(49, 1), 'sleepover'))
})
test('앞의 아이 때 본 철 지난 얘기는 먼저 오지 않는다', () => {
  let same = 0
  for (let seed = 1; seed <= 40; seed++) {
    const s = e.makeFamily({ name: '유나', girl: 1, mom: 1 }, seed)
    Object.assign(s, { turn: 115, week: 0, buzz: [], buzzAt: 0, 신뢰: 70, queue: [], role: 'work' })
    Object.assign(s.flags, { phone: true, met: ['buzz:october'] })
    same += e.buzz.week(s)?.id === 'october'
  }
  assert(same < 10, '마흔 집 가운데 ' + same + '집에 10월 마중이 또 왔다')
})
finish()
