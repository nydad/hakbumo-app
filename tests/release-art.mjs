// 그림 회귀 검사. node tests/release-art.mjs. 별도 저장이나 네트워크는 필요 없다.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { createContext, runInContext } from 'node:vm'
import { engine as e } from './engine.mjs'
import { codeOf, root } from '../build/web.mjs'

for (const name of ['moments6', 'moments7', 'moments8', 'moments9', 'moments10', 'moments11', 'moments12', 'moments13', 'teachers2']) {
  assert(existsSync(join(root, 'assets', name + '.webp')), name)
  assert(codeOf('artlist.js').includes(`'${name}'`), name)
}
const trips = {
  // 첫 장면, 보기 순서대로 세 결과. 화면에 섞여 나와도 보기의 고유 번호는 바뀌지 않는다.
  wave: ['moments6:1', 'moments7:1', 'beach', 'regions:8'],
  rain: ['moments6:2', 'moments6:9', 'moments7:2', 'moments7:3'],
  room: ['moments6:3', 'moments6:4', 'moments7:4', 'moments6:3'],
  phone: ['moments6:5', 'moments6:5', 'beach', 'regions:8'],
  book: ['moments6:6', 'moments7:5', 'moments7:6', 'moments7:5'],
  last: ['moments6:7', 'moments6:7', 'moments6:7', 'moments7:7'],
  two: ['moments6:8', 'moments7:8', 'regions:8', 'moments7:9'],
}
const copy = (s) => JSON.parse(JSON.stringify(s))
// 사건과 답장의 실제 문구가 달라져도 그림이 엉뚱한 갈래로 옮겨 가지 않도록 한다.
const room = createContext({})
runInContext(codeOf('casting.js'), room)
const picture = ({ place, text, then }, has = () => true) =>
  room.casting.placeOf({ place, text: then || text }, { month: 7, turn: 52, now: 1, seed: 1 }, has)
const melon = e.storyOf('i-watermelon').pick[0]
assert.equal(picture(melon), 'moments12:3')
assert.notEqual(picture({ ...melon, ...melon.risk }), 'moments12:3', '속이 허연 수박')
assert.equal(picture(e.storyOf('a-recorder')), 'moments12:4')
assert.equal(picture(e.storyOf('d-omr').pick[1]), 'moments12:5')
assert.equal(picture(e.storyOf('a-newyear').pick.find((p) => p.then.includes('통장을 두 손으로'))), 'moments12:6')
assert.equal(picture(e.storyOf('a-recorder'), () => false), 'door')
const messages = JSON.stringify(e.buzzTalks)
for (const n of [1, 2, 7, 8, 9]) assert(messages.includes('"moments12:' + n + '"'), '톡 사진 ' + n)
// 'paper'를 쓰는 모든 장면이 채점한 시험지는 아니다.
for (const [id, n] of Object.entries({
  'w-skip-card': 1, 'w-susi-form': 1, 'w-accused-result': 1, 'l-library-apply': 2,
  's-idphoto': 4, 's-eggplant': 5, 'w-three-bus': 7,
})) {
  const story = e.storyOf(id)
  assert.equal(picture(story), 'moments13:' + n, id)
  assert.equal(picture(story, () => false), 'paper', id + ' 그림을 받기 전')
}
for (const [line, n] of [['병원비와 안경값', 3], ['용돈 얘기를 종이에 써 놨다', 6], ['달력을 폈다', 8], ['준비물 목록에 붓만 여덟 가지다', 9]]) {
  assert.equal(picture({ place: 'paper', text: line }), 'moments13:' + n)
}
assert.equal(picture(e.storyOf('b-blank')), 'paper')
assert.equal(picture(e.storyOf('g-lang-fee')), 'moments4:3')
assert.match(e.storyOf('s-idphoto').pick[0].say, /3만 원/)
assert.match(e.storyOf('s-idphoto').pick[0].fx, /현금-3\b/)
const testHome = (turn, girl, mom) => {
  const s = e.makeFamily({ girl, mom, name: '하린', diff: 1 }, 71)
  s.turn = turn
  s.board = e.planBoard(s, 'balance')
  e.issueMonth(s)
  s.holiday = { kind: 4, turn, text: '출발', title: e.vacationTypes[4].title }
  return s
}
let cases = 0
const seen = new Set()
for (const [name, cells] of Object.entries(trips)) {
  const id = 'w-trip-' + name
  const event = e.storyOf(id)
  assert.equal(event.place, cells[0], id)
  seen.add(event.place)
  for (const girl of [0, 1]) for (const mom of [0, 1]) for (let choice = 0; choice < 3; choice++) {
    const key = [id, girl, mom, choice].join('/')
    const s = testHome((({ wave: 3, last: 8, book: 7 })[name] ?? 5) * 12 + 5, girl, mom)
    if (name === 'two') s.flags.separate = true
    s.queue = [{ kind: 'story', id, week: s.week }]
    const outcome = e.choose(s, s.queue[0], choice)
    assert(outcome, key)
    const target = cells[choice + 1]
    assert.equal(outcome.place, target, key)
    assert.equal(s.album.at(-1).place, target, key)
    assert.equal(s.holiday.tripScene.id, id, key)
    assert.equal(s.holiday.tripScene.pick, choice, key)
    assert.equal(s.holiday.tripScene.place, target, key)
    assert.notEqual(s.holiday.text, '출발', key)
    assert.doesNotMatch(s.holiday.text, /[{}]/, key)
    const again = copy(s)
    const saved = e.endHoliday(again)
    assert.equal(saved.place, target, key)
    const early = name === 'rain' && choice === 2
    assert.equal(saved.title, early ? '가족 여행 1박 2일' : '가족 여행 2박 3일', key)
    assert.equal(again.album.at(-1).title, '여름방학: ' + saved.title, key)
    assert.equal(again.album.at(-1).place, target, key)
    assert.equal(again.album.at(-1).who, saved.who, key)
    if (name === 'two') assert.equal(again.album.at(-1).who, 'me', key)
    const len = again.album.length
    e.endHoliday(again)
    assert.equal(again.album.length, len, key)
    // 비 때문에 하루 일찍 온 집은 우리 동네에서 찍는다.
    if (name === 'rain') {
      s.holiday.text = '이번 여름에는 할 말이 없대.'
      assert.equal(e.playDays.summerPlace(s), early ? 'playground' : 'moments6:2', key)
    }
    if (name === 'room') assert.equal(e.playDays.summerPlace(s), choice === 0 ? 'moments6:4' : 'moments6:3', key)
    seen.add(target)
    cases++
  }
}
for (const sheet of [6, 7]) for (let i = 1; i <= 9; i++) assert(seen.has(`moments${sheet}:${i}`))
for (const separate of [true, false]) {
  const s = testHome(65, 1, 0)
  s.flags.separate = separate
  assert.equal(e.endHoliday(s).place, separate ? 'regions:8' : e.vacationTypes[4].place)
}
// 여행 도중 저장, 사진첩에 넣은 뒤 저장, 이듬해에 연 사진. 옛 제목만 고치고 방값을 또 돌려주지 않는다.
for (const shoot of [true, false]) {
  const s = testHome(41, 0, 1)
  s.queue = [{ kind: 'story', id: 'w-trip-rain', week: s.week }]
  e.choose(s, s.queue[0], 2)
  const full = '가족 여행 2박 3일', short = '가족 여행 1박 2일'
  s.holiday.title = full
  const bill = s.현금
  assert.equal(e.mendSave(copy(s)).holiday.title, short)
  if (shoot) e.playDays.autoDay(s, 'summer')
  else e.endHoliday(s)
  const photo = s.album.at(-1)
  assert.equal(photo.place, shoot ? 'playground' : 'moments7:3')
  s.keepsakes.push({ ...photo, grade: 3 })
  s.album.push({ ...photo, turn: 53, place: 'moments6:9', body: '우리 셋이 비옷 입고 나간 날.' })
  s.holiday = null
  s.turn = 65
  const again = e.mendSave(copy(s))
  for (const list of [again.album, again.log, again.keepsakes])
    assert.equal(list.find((x) => x.turn === 41 && x.title.startsWith('여름방학: ')).title, '여름방학: ' + short)
  if (shoot) assert.equal(again.snaps.at(-1).title, short)
  assert.equal(again.album.at(-1).title, '여름방학: ' + full)
  assert.equal(again.현금, bill)
  assert.equal(again.album.length, s.album.length)
  assert.deepEqual(copy(e.mendSave(copy(again)).album), copy(again.album))
}
console.log(`통과 · 여름 7편 × 보기 3 × 모녀·모자·부녀·부자 = ${cases}가지, 18컷, 하루 일찍 온 여행과 옛 사진첩`)
