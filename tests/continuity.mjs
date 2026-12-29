// 서로 다른 사건이 만나는 지점. 실제 보기를 고르고 저장을 다시 연 다음 뒷장면을 읽는다.
// node tests/continuity.mjs
import assert from 'node:assert/strict'
import { engine as e } from './engine.mjs'

const family = (seed = 71, girl = 1, mom = 1) => e.makeFamily({ girl, mom, name: girl ? '하린' : '시우', diff: 1 }, seed)
// 여러 꼴로 오는 이야기(base.js 의 faceStory)에서 처음 꼴의 글을 볼 때 쓴다. 다른 꼴은 rules.mjs 가 본다.
const firstFace = (s, ...ids) => ((s.faced = { ...s.faced, ...Object.fromEntries(ids.map((id) => [id, 0])) }), s)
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
  assert(result && !/[{}]|undefined|NaN|\[object Object\]/.test(result.then), id + ' ' + answer.say)
  return { ...view, result }
}

// 반 대표를 피하려고 볼펜을 떨어뜨린 날. 친구와의 약속은 놓쳤어도 아이에게 말없이 기다려 준 날로 세지 않는다.
{
  const make = () => e.makeFamily({ name: '우진', mom: 1, girl: 1, diff: 1, area: 2 }, 49731505 + 197 * 42793)
  for (const knows of [true, false]) for (const i of [0, 1]) {
    const s = make()
    const mark = i ? '기다리기' : '나서기'
    s.known = knows ? { [mark]: e.likes(s, mark) } : {}
    const before = { ...s.known }
    const day = scene(s, 24, 'a-chonghoe', i, 1)
    assert(!day.picks.some((p) => p.like || p.hidden || p.stale))
    assert(!day.result.learned)
    assert.deepEqual(s.known, before)
    assert.equal(s.style[mark], 1)
    assert(!s.lately.includes(mark))
    const delta = Object.fromEntries(day.result.moved)
    assert(i ? delta.친구 < 0 && delta.친구 >= -4 : delta.친구 > 0)
    assert(!delta.신뢰 && !delta.스트레스 && !delta.열정)
    const saved = resume(s)
    if (i) {
      assert.match(day.result.then, /볼펜.*떡볶이/)
      const gate = scene(saved, 25, 'a-green', 0, 1)
      assert.match(gate.text, /총회 때 볼펜/)
      assert.match(gate.result.then, /떡볶이.*이번엔 떨어뜨리지 말고/)
    } else {
      assert.doesNotMatch(scene(saved, 25, 'a-green', null, 1).text, /볼펜/)
      assert.match(scene(saved, 26, 'a-chongmu', 2).text, /총무/)
    }
  }

  // 이웃·담임과 나눈 말, 배우자에게 한 부탁을 아이에게 한 것으로 읽기 쉬운 보기들.
  const apart = {
    'a-chongmu': [2], 'a-guitar': [1], 'a-wrong-chat': [2], 'a-ramen': [1], 'a-sleep': [1],
    'b-heart': [1], 'f-knee': [0], 'f-healthy': [0], 'f-paper': [1], 'w-skip-couple': [2],
    'w-moms-open': [1], 'w-moms-post': [2], 'w-moms-hurt-one': [0], 'w-moms-hurt-two': [2],
    'w-voice-open': [0], 'w-floor-hurt-them': [0, 1, 2],
  }
  for (const active of [true, false]) {
    const s = make()
    for (const key of Object.keys(s.temper)) s.temper[key] = active
    for (const [id, picks] of Object.entries(apart)) for (const i of picks) {
      const story = e.storyOf(id), p = story.pick[i]
      assert(!e.childCares(s, story, p) && !e.halfWay(s, story, p), id + ' ' + i)
    }
  }
}
console.log('반 대표와 볼펜, 놓친 떡볶이 모임과 어른들 사이의 일을 아이의 성향과 구분했다')

// 김밥으로 저녁을 때우던 주. 수업은 다섯 번이어도 학원에는 한 번만 다닐 수 있다.
{
  const id = 'h-full', story = e.storyOf(id)
  const home = (seed, board) => Object.assign(family(seed), { turn: 17, week: 0, seasonAt: 15, board })
  const mixed = ['academy:1', 'tutor:2', 'tutor:1', 'tutor:3', 'tutor:4', 'rest', 'rest']
  const starts = new Set()
  for (const seed of [69, 70, 71]) {
    const s = home(seed, [...mixed])
    assert(story.crisis(s))
    const text = e.tell(s, story.text)
    starts.add(text)
    assert.match(text, /과외까지 합치면 저녁 수업이 일주일에 다섯 번/)
    assert.match(text, /김밥/)
    s.board = Array(6).fill('academy:1').concat('rest')
    assert.match(e.tell(s, story.text), /학원에만 일주일에 여섯 번/)
    s.turn = 86
    s.board[0] = 'live:2'
    assert.match(e.tell(s, story.text), /현장 강의까지 합치면 저녁 수업이 일주일에 여섯 번/)
    s.board = Array(7).fill('tutor:1')
    assert(!story.crisis(s))
  }
  assert.equal(starts.size, 3)
  // 첫 주에 같은 아이를 두고 세 대답을 비교한다. 글에 적은 효과는 게임에 들어올 때 커진다.
  const school = ['academy:2', 'academy:1', 'academy:0', 'academy:4', 'academy:3', 'rest', 'family']
  for (const seed of [69, 70, 71]) {
    const endings = [0, 1, 2].map((i) => {
      const s = Object.assign(home(seed, [...school]), { turn: 39, seasonAt: 36, 성실: 64, 피로: 66, 스트레스: 55 })
      const item = { id, kind: 'story', week: 0 }
      s.queue = [item]
      const preview = e.openStory(s, item).picks.find((p) => p.i === i)
      if (i) assert.match(preview.thought, i === 1 ? /줄이지 않고/ : /오늘만/)
      const r = e.choose(s, item, i)
      assert.equal(s.성실 - 64, preview.chips.find((c) => c.key === '성실').n)
      assert.deepEqual([...s.board], i ? school : school.with(4, 'rest'))
      if (i === 2) {
        assert.equal(r.light, 'night')
        assert(s.피로 < 66 && s.스트레스 < 55)
      }
      return s.성실
    })
    const [quit, plan, homeToday] = endings
    assert(quit < homeToday && homeToday >= 61 && homeToday < 64, endings.join('/'))
    assert(plan > 64 && plan <= 71)
  }
  // 별거 중이고 아직 폰이 없는 집에서, 같은 보기를 다시 고른 뒤에도 저녁과 알림의 주인이 맞는다.
  for (const i of [1, 2]) {
    let s = home(71, [...school])
    s.flags.separate = true
    const first = scene(s, 26, id, i)
    assert.doesNotMatch(first.result.then, /셋이|세 식구/)
    s = resume(s)
    s.turn = 56
    assert(!e.hasCell(s))
    const again = scene(s, 56, id, i)
    assert.match(again.result.then, i === 1 ? /내 휴대폰.*저녁 먹으라는 건/ : /소파.*계란 내 거/)
    assert.doesNotMatch(again.result.then, /셋이|세 식구|남편|아내/)
  }
  function later(i, fatigue, autonomy, stop = false) {
    const s = home(71, [...mixed]), item = { id, kind: 'story', week: 0 }
    s.queue = [item]
    e.openStory(s, item)
    e.choose(s, item, i)
    if (!i) assert(!s.board.includes('academy:1'))
    const a = resume(s)
    if (stop) a.board = Array(7).fill('rest')
    Object.assign(a, { 자율: autonomy, 피로: fatigue, 스트레스: 28, week: a.after.find(x => x.id === id).at % 4 })
    const r = e.afterLine(a)
    assert.equal(e.afterLine(a), null)
    return r.text
  }
  assert.match(later(0, 38, 62), /국을 끓였더니/)
  assert.match(later(1, 42, 72), /노란색.*저녁.*밥그릇/)
  assert.match(later(1, 70, 51), /화살표/)
  assert.match(later(1, 70, 51, true), /밥그릇/)
  assert.match(later(2, 70, 51), /안전띠/)
  assert.match(later(2, 70, 51, true), /그날 학원 안 가고.*만세/)
  assert.match(later(2, 41, 51), /그날 학원 안 가고.*차 돌릴까 봐/)
  console.log('통과 · 김밥 먹는 세 저녁과 학원·과외·현장 강의, 아이가 시간표에 그려 넣은 저녁과 학원을 그만둔 집')
}

// 초5 때 같은 숙제가 밀려도 꺼내는 말은 달라진다. 붙는 상장에는 같은 여든네 장이 남는다.
{
  const worksheets = new Set(), pants = new Set(), notebooks = new Set()
  for (const bits of [0, 1, 2, 3]) {
    const s = family(77)
    s.temper.detail = !!(bits & 1)
    s.temper.reason = !!(bits & 1)
    s.temper.candor = !!(bits & 2)
    const page = scene(s, 24, 'a-worksheet')
    assert.match(page.text, /여든네 장/)
    const copybook = scene(s, 35, 'z2-desk-1').text
    assert.doesNotMatch(copybook, /짝꿍|괴롭히/)
    worksheets.add(page.text)
    notebooks.add(copybook)
    pants.add(scene(s, 54, 'b-pants').text)
  }
  assert.deepEqual([worksheets.size, notebooks.size, pants.size], [3, 2, 2])
  for (const [flag, action] of [['kidsRide', /한 번 더/], ['kidsOut', /이번엔 나랑/], ['kidsHouse', /이불집/], ['', /어린이날/]]) {
    const s = family()
    if (flag) s.flags[flag] = true
    const a = scene(s, 118, 'v-box', 2)
    assert.match(a.result.say, action)
    assert.match(a.result.say, /놀이공원/)
    assert.match(a.result.then, /놀이공원/)
    assert.equal(a.result.then.includes('이불집'), flag === 'kidsHouse')
  }
}
// 매트리스에 숨긴 건 사실이지만 누가 어떻게 꺼냈는지, 그다음 날 왜 말이 줄었는지는 바로 앞의 선택으로 정한다.
{
  let cases = 0
  for (const side of [0, 1]) for (const i of [0, 1, 2]) for (const j of [0, 1, 2]) for (const action of [0, 1, 2]) {
    let s = family(192 + i, j % 2, action % 2)
    s.turn = 89
    s.crux = { id: 'report', step: 1, from: e.weekNo(s), at: e.weekNo(s), how: [], score: 0, k: 1, side }
    scene(s, 89, 'hx-report-1', i)
    s = resume(s)
    const page = scene(s, 90, 'hx-report-2', j)
    assert.match(page.text, [/기다렸더니/, /또 전화할까 봐/, /우리 반만 늦게/][i])
    assert.match(page.text, /매트리스 밑에서 구겨진 점수표를 꺼냈다/)
    assert.match(page.text, side ? /학원/ : /할머니/)
    s = resume(s)
    const next = scene(s, 90, 'hx-report-3', action, 2)
    assert.match(next.text, [/따진 날부터/, /밤에 얘기하자고/, /선생님 문자/][j])
    assert.match(next.text, /내 눈앞에서.*쓰레기통에 던졌다/)
    assert.doesNotMatch(next.text, /쓰레기통에서.*나왔다|회사에서 열한 시/)
    assert.deepEqual(s.crux.how, [i, j, action])
    cases++
  }
  const old = family()
  old.crux = { id: 'report', step: 2, side: 0 }
  assert.doesNotMatch(scene(old, 90, 'hx-report-2').text, /기다렸더니|또 전화할까 봐|우리 반만 늦게/)
  assert.doesNotMatch(scene(old, 90, 'hx-report-3').text, /따진 날부터|밤에 얘기하자고|선생님 문자/)
  console.log('통과 · 학습지와 남의 공책, 교복 바지, 어린이날 네 가지와 점수표를 내민 앞뒤 ' + cases + '가지, 답이 없는 저장')
}

// 마이너스를 메운 날. 부모가 샀거나 못 산 과자와 아이의 이자, 내다 판 배달 가방을 구별한다.
{
  let n = 0
  for (const shop of [0, 1, 2]) for (const delivery of [0, 1, 2]) for (const answer of [0, 1, 2]) {
    const s = firstFace(family(510 + n, shop % 2, answer % 2), 'z2-red-mart', 'z2-red-mate')
    s.현금 = -75
    const day = scene(s, 35, 'z2-red-mart', shop)
    assert.equal(day.result.then.includes('차용증'), shop === 2)
    assert.equal(s.현금, -75 + [-1, 25, 0][shop])
    const before = s.현금
    const ride = scene(s, 44, 'z2-red-mate', delivery)
    assert.equal(ride.result.then.includes('중고'), delivery === 2)
    assert.equal(s.현금 - before, [0, 30, 20][delivery])
    assert.match(ride.result.then, [/찌개/, /다섯 번 나가 30만 원/, /20만 원/][delivery])
    assert.doesNotMatch(ride.text + ride.result.then, /헬멧/)
    for (const old of [false, true]) {
      const z = resume(s)
      if (old) delete z.storyAnswers
      else {
        z.log = []
        z.album = []
      }
      assert.equal(e.pastChoice(z, 'z2-red-mart'), shop)
      assert.equal(e.pastChoice(z, 'z2-red-mate'), delivery)
      const late = scene(resume(z), 53, 'h-rider')
      assert.match(late.text, [/찌개/, /조수석/, /중고로 판/][delivery])
      z.현금 = 50
      if (delivery === 1) z.flags.moved = 48
      const back = scene(z, 59, 'z2-black', answer)
      assert.match(back.text, [/두부랑 같이 산/, /마트에 두고 온/, /3만 원은 봉투째/][shop])
      assert.equal(back.result.then.includes('차용증'), shop === 2)
      assert.equal(back.result.then.includes('배달 가방'), delivery === 2 && answer === 2)
      assert.equal(z.현금, answer === 0 ? 46 : 50)
      if (answer === 0) {
        assert.equal(back.result.then.includes('이 동네'), delivery === 1)
        assert.match(back.result.then, [/내 거 먼저/, /그날 도로 갖다 놓은/, /이자까지/][shop])
      }
      n++
    }
  }
  for (const i of [0, 1, 2]) {
    let s = family(32 + i)
    s.현금 = -40
    scene(s, 48, 'z2-red-fee', i)
    s = resume(s)
    s.현금 = 16
    assert.match(scene(s, 63, 'z2-black').text, [/문제집 살 때/, /가계부 썼는데/, /다 맞은 시험지/][i])
    delete s.storyAnswers
    s.log = []
    s.album = []
    assert.match(scene(s, 63, 'z2-black').text, /안내문에 숫자/)
    s.seen['z2-red-mate'] = 50
    s.seen['z2-red-mart'] = 59
    const old = scene(s, 63, 'z2-black', i)
    assert.doesNotMatch(old.text + old.result.then, /중고|차용증|두부|한 봉지|조수석/)
    assert.doesNotMatch(scene(s, 64, 'h-rider').text, /찌개|조수석|중고로 판/)
  }
  console.log('통과 · 장바구니와 차용증, 야간 배달, 비상금을 고른 앞뒤 ' + n + '가지와 학원비, 답이 없는 저장')
}

// 적금에 말을 적은 날과 16개월 뒤 같은 통장. 묻고 난 뒤의 이름 칸, 되돌려 보낸 2만 원을 기억한다.
{
  let n = 0
  for (const who of [0, 1]) for (const answer of [0, 1, 2]) for (const later of [0, 1]) {
    const s = family(630 + n, 1 - who, who)
    s.현금 = 180
    const early = scene(s, 101, 'o-savings', answer)
    assert.match(early.result.then, [/회도먹자/, /별말을 안 적는다/, /받지마/][answer])
    assert.equal(s.현금, answer === 1 ? 180 : 178)
    for (const old of [false, true]) {
      const z = resume(s)
      if (old) delete z.storyAnswers
      else {
        z.log = []
        z.album = []
      }
      z.sat = { total: 250 }
      const train = scene(z, 117, 'o-savings-trip', later)
      const words = train.text + train.result.then
      assert.equal(train.text.includes('회도먹자'), answer === 0)
      assert.equal(train.text.includes('이름만 찍혀'), answer === 1)
      assert.equal(train.text.includes('받지마'), answer === 2)
      assert.doesNotMatch(words, /오늘은못넣음|이름 칸마다 말/)
      if (later === 0) assert.match(train.result.then, [/탕은네개로/, /맨 끝은 통장 말고/, /10분 부자/][answer])
      else assert.equal(train.result.then.includes('2만 원 다시 보낸'), answer === 2)
      assert.equal(z.현금, s.현금 - [22, 31][later])
      n++
    }
  }
  const empty = family()
  empty.seen['o-savings'] = 102
  for (const i of [0, 1]) {
    const v = scene(resume(empty), 118, 'o-savings-trip', i)
    assert.doesNotMatch(v.text + v.result.then, /탕은네개로|언제출발해|받지마|10분 부자|2만 원 다시/)
  }
  console.log('통과 · 여행 적금에 쓴 글과 답, 16개월 뒤의 기차와 방 ' + n + '가지, 답이 사라진 옛 저장')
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
  assert.equal(e.endHoliday(s).who, 'me', '화해한 뒤에도 여름 장면에는 둘')
  assert.equal(s.album.at(-1).who, 'me', '여행을 마치고 다시 같이 살아도 사진에는 둘')
  const got = souvenirs(s)
  assert.match(got, /조개껍데기/)
  assert.doesNotMatch(got, /셋이/)
}
console.log('통과 · 비 온 여행 3가지와 예전 저장, 둘이 간 여행의 사진과 기념품')

// 따로 사는 집도 고1·고2가 되면 집, 도서관, 특강 중 하나를 고른다.
for (const turn of [88, 100]) for (const cash of [0, 55, 5100]) {
  const s = Object.assign(family(), { turn, week: 3, 현금: cash })
  s.flags.separate = true
  const offers = e.holidayChoices(s)
  assert.deepEqual(offers.map((h) => h.i).sort(), [0, 2, 6])
  assert(offers.some((h) => !h.why))
}
// 친구를 피해 도서관만 다닌 해는 다음 해 수영 얘기의 전제가 되지 않는다.
{
  const s = Object.assign(family(7), { turn: 28, week: 3, 현금: 640, affair: { id: 'left', step: 1, how: [0] } })
  assert.equal(e.holidayChoices(s).find((x) => x.i === 6).title, '동네 도서관')
  assert.equal(e.takeHoliday(s, 6).title, '동네 도서관')
  s.affair = null
  s.turn++
  assert.doesNotMatch(e.endHoliday(s).text, /수영/)
  const next = resume(s)
  next.turn = 40
  assert(e.takeHoliday(next, 6))
  assert.match(next.holiday.text, /오전엔 만화책/)
  assert.doesNotMatch(next.holiday.text, /발 안 닿는/)
}

// 초6의 6월 주말과 방학 활동은 따로 고른다. 학원을 안 보낸다고 약속한 여름도 저장을 거친다.
{
  const beforeBreak = e.forks.book.find((r) => r.id === 'trip6')
  assert.match(beforeBreak.ask, /방학 전/)
  const weeks = /토요일|방학 전 주말/
  for (const i of [0, 1, 2]) {
    const pick = beforeBreak.picks[i]
    assert.match(pick[0], weeks)
    const s = family(2)
    s.turn = 39
    s.현금 = 980
    s.board = ['self:1', 'rest']
    e.forks.take(s, beforeBreak, { i, name: pick[0], fx: pick[5] })
    const july = resume(s)
    july.turn = 40
    assert.equal(july.현금, 980 - [70, 20, 0][i])
    assert(e.takeHoliday(july, 4))
    assert.equal(july.현금, 980 - [70, 20, 0][i] - 110)
    scene(july, 41, 'w-trip-rain', 2, 1)
    e.endHoliday(july)
    const fall = resume(july)
    const back = fall.after.find((r) => r.id === 'only-fork-trip6')
    fall.turn = Math.floor(back.at / 4)
    fall.week = back.at % 4
    const cash = fall.현금
    const line = e.afterLine(fall, (x) => x.id === back.id)
    assert.match(line.text, [/사진.*앨범|초여름 여행.*사진/, /여름 특강/, /동네 지도/][i])
    assert.equal(cash - fall.현금, i ? 0 : 8)
    assert.doesNotMatch(line.text, /학원 얘기만|외식은 한 번도/)
  }

  let blocked = 0, later = 0
  for (let seed = 1; seed <= 32; seed++) {
    const s = family(seed, seed % 2, seed % 3 ? 1 : 0)
    s.turn = 39
    s.현금 = 980
    s.board = e.planBoard(s, 'study')
    s.since = { ...e.snapshot(s), turn: 36 }
    const card = e.onceOffers(s).find((c) => c.key === 'lastsummer')
    if (!card) continue
    e.setSeason(s, { once: card.key, dir: card.base })
    const z = resume(s)
    z.turn = 40
    z.week = 3
    assert.equal(z.once.lastsummer, 39)
    const course = (h) => h.i === 2 && !h.why
    if (e.holidayChoices({ ...z, once: {} }).some(course)) blocked++
    assert.equal(e.takeHoliday(z, 2), null)
    for (const separate of [false, true]) {
      z.flags.separate = separate
      const offers = e.holidayChoices(z)
      assert.equal(new Set(offers.map((h) => h.i)).size, 3)
      assert(!offers.some((h) => h.i === 2 || (separate && h.i === 4)))
    }
    delete z.flags.separate
    z.turn = 52
    if (e.holidayChoices(z).some(course)) later++
  }
  assert(blocked && later)

  for (const turn of [29, 41]) for (let seed = 1; seed <= 16; seed++) {
    const s = family(seed)
    s.turn = turn
    s.현금 = 980
    const first = e.tripTale(s)
    s.flags.met = [first]
    const next = e.tripTale(s)
    assert.notEqual(next, first)
    s.flags.met.push(next)
    const third = e.tripTale(s)
    assert.deepEqual([first, next, third].sort(), ['w-trip-rain', 'w-trip-room', 'w-trip-wave'])
    s.seen[third] = turn - 12
    assert.notEqual(e.tripTale(s), third)
    s.seen = {}
    s.현금 = 149
    s.flags.met = []
    assert.equal(e.tripTale(s), 'w-trip-room')
    s.flags.met = ['w-trip-rain', 'w-trip-wave']
    assert.equal(e.tripTale(s), 'w-trip-room')
    // 같은 기기에서 다음 집도 잔액이 적다고 매번 주차장 보이는 방으로 보내지 않는다.
    s.flags.met = ['w-trip-room']
    const free = e.tripTale(s)
    assert(['w-trip-wave', 'w-trip-rain'].includes(free))
    assert(e.storyOf(free).pick.every((p) => !/현금-/.test(p.fx)))
    s.flags.separate = true
    assert.equal(e.tripTale(s), 'w-trip-two')
  }
  console.log('통과 · 방학 전 토요일과 실제 여행, 가을에 돌아온 지출, 학원 없는 여름과 다음 집 여행')
}

// 학교 '달력'과 이 아이가 실제로 교실에 있는 날은 다를 수 있다.
for (const [turn, week, atSchool] of [[52, 2, true], [52, 3, false], [53, 2, false], [53, 3, true], [58, 0, false], [59, 1, true], [59, 2, false], [120, 1, false]]) {
  const s = Object.assign(family(), { turn, week })
  assert.equal(e.schoolToday(s), atSchool, turn + '/' + week)
  for (const id of ['lostumbrella', 'tomato']) assert.equal(e.homeThings.byId(id).come.if(s), atSchool, id)
  for (const text of ['학교에 가면서 휴대폰만 챙겼다.', '수학 시간에 칠판 앞에 나왔다.']) assert.equal(e.amiss(s, text), !atSchool, text)
}
{
  const s = Object.assign(family(), { turn: 58, week: 2, gifts: { run: 'a', read: 'b' } })
  assert(!globalThis.gifts.line(s)?.gift?.nick)
  assert.equal(globalThis.gifts.nick(s), '')
  s.turn = 60
  const name = globalThis.gifts.line(s)?.gift?.nick
  assert(name)
  assert.equal(globalThis.gifts.nick(resume(s)), name)
  assert(!globalThis.gifts.line(s)?.gift?.nick)
  s.turn = 102
  s.crux = { id: 'quit', step: 4 }
  assert(!e.schoolToday(s))
  delete s.crux
  assert(e.schoolToday(s))
  s.turn = 119
  s.week = 0
  s.seen['e-graduation'] = s.turn
  assert(!e.schoolToday(s))
}
{
  const s = family()
  s.turn = 91
  s.crux = { id: 'report', how: [0], side: 1, step: 2 }
  const report = e.storyOf('hx-report-2')
  s.board = ['self:0', 'family']
  assert.doesNotMatch(report.text(s), /저번에도|또 하나|더 다니/)
  s.board.push('academy:2')
  assert.match(report.text(s), /또 하나/)
  const { text, result } = scene(resume(s), 94, 'hx-report-scar', 0)
  assert.doesNotMatch(text + result.then, /학교에 갔|올랐네|급식|제육 나왔/)
}
console.log('통과 · 방학과 개학, 등교 거부와 졸업, 별명이 붙는 때, 학원 유무에 따른 점수표 대화')

// 여름에 아이와 약속한 원서 수를 9월 예고, 세탁기에서 나온 종이, 실제로 낼 수 있는 장수와 맞춘다.
for (const [decision, count] of [[0, 4], [1, 6]]) {
  let s = family()
  e.fastForward(s, 111)
  s.affair = null
  delete s.affairs.susi
  s.truths = { ...s.truths, susi: 'fear' }
  scene(s, 111, 'w-susi-open', 1)
  scene(s, 113, 'w-susi-bad', decision)
  s = resume(s)
  Object.assign(s, { turn: 114, week: 0, queue: [{ kind: 'apply', week: 2 }], picks: [] })
  assert.equal(e.seniorYear.letters(s), count)
  const notice = e.soonLines.days.find((v) => v.id === 'y9-9')
  const words = typeof notice.t === 'function' ? notice.t(s) : notice.t
  assert.match(words, count === 4 ? /네 장/ : /여섯 장/)
  for (const i of [0, 1, 2]) {
    const { text, result } = scene(resume(s), 114, 'd-laundry', i)
    if (count === 4) {
      assert.match(text, /네 곳/)
      assert.doesNotMatch(text + result.then, /여섯|다섯 줄/)
    } else assert.match(text, /여섯 곳/)
  }
  for (const way of e.autoWays) {
    const { ids } = e.autoOther(s, s.queue[0], way.key)
    assert(ids.length <= count, way.key)
    ids.forEach((id, i) => assert(!e.canApply(s, id, ids.slice(0, i)), way.key))
  }
  s.turn = 126
  assert.equal(e.seniorYear.letters(s), 6, '재수한 해')
}
console.log('통과 · 아이가 부탁한 네 장과 부모가 정한 여섯 장, 9월 대화와 원서, 재수한 해')

// 같은 16집에 성적표만 달리 넣는다. 문제가 어려워진 것과 등급이 떨어진 것을 구별한다.
{
  const exam = (turn, score, band) => ({ turn, rows: Array.from({ length: 5 }, () => ({ score, band })) })
  let low = 0
  for (const [score, band] of [[94, 1], [63, 4]]) for (let seed = 40; seed < 56; seed++) {
    const s = e.makeFamily({}, seed)
    Object.assign(s, { turn: 102, week: 0, queue: [], cruxPlan: [{ y: 8, id: 'quit', from: 102, to: 103 }] })
    s.marksLog = [exam(97, 99, 1), exam(100, score, band)]
    assert(e.crux.start(s))
    const mind = e.crux.side(s, 'quit')
    const { text } = scene(s, 102, 'hx-quit-2')
    if (band === 1) {
      assert.equal(mind, 0)
      assert.doesNotMatch(text, /망했어|이 성적을 달고/)
    } else if (mind) low++
    // 이야기가 시작된 뒤에는 새 시험을 봐도 아이가 그만두려던 이유가 바뀌지 않는다.
    s.marksLog.push(exam(103, band === 1 ? 63 : 94, band === 1 ? 4 : 1))
    s.turn = 103
    assert.equal(e.crux.side(resume(s), 'quit'), mind)
  }
  assert(low > 0)
  assert(!e.crux.slump({ marksLog: [] }))
  assert(!e.crux.slump({ marksLog: [exam(100, 74, null)] }))
}
console.log('통과 · 원점수만 내려간 전 과목 1등급, 등급 하락, 성적표 없는 집과 저장 후 속마음')

// 같은 사기여도 아이가 보낸 돈, 친구들과 모은 돈, 부모 통장에서 나간 돈이 다르다.
{
  const wait = e.affairs.scam.lines.find((r) => String(r.t).includes('사람이 답을 했나'))
  const allowance = e.affairs.scam.lines.find((r) => String(r.t).includes('용돈을 줬더니'))
  let count = 0
  for (const truth of ['card', 'pool', 'more']) for (const first of [0, 1, 2]) for (const rest of [0, 1, 2]) for (const again of [0, 1, 2]) {
    const s = family(71 + first, rest % 2, again % 2)
    s.truths = { scam: truth }
    const cash = s.현금
    scene(s, 46, 'w-scam-open', first)
    const lost = truth === 'card' ? 5 : 0
    assert.equal(s.현금, cash - lost, '처음 이체한 통장 ' + truth + first)
    scene(s, 46, 'w-scam-rest', rest, 2)
    assert.equal(allowance.if(s), rest !== 2)
    assert(wait.if(s))
    const before = s.현금
    scene(s, 47, 'w-scam-again', again)
    assert.equal(s.현금, before - (again === 2 ? 2 : 0))
    const saved = resume(s)
    assert(!wait.if(saved))
    assert(allowance.if(saved))
    for (const end of ['good', 'bad']) {
      const z = resume(saved)
      const { text } = scene(z, 47, 'w-scam-' + end, 0, 3)
      assert.equal(text.includes('더 보낸 이만 원'), again === 2, text)
      if (truth === 'card' && end === 'bad') {
        assert.doesNotMatch(text, /크게 싸운/)
        assert.equal(text.includes('수업료'), first === 2, text)
        assert.equal(text.includes('다그친'), first === 1, text)
      }
      if (end === 'bad') assert.equal(saved.현금 - z.현금, { card: 0, pool: 15, more: 14 }[truth], '집안일로 갚을 금액 ' + truth)
    }
    if (truth === 'card' && first === 2 && again === 2) {
      for (const row of saved.affair.says) {
        delete row.i
        if (row.id === 'w-scam-again') row.say = '만오천 원이니까 속는 셈 치고 보낸다'
      }
      const old = scene(resume(saved), 47, 'w-scam-bad')
      assert.match(old.text, /수업료.*만오천 원/)
      delete saved.affair.says
      assert.doesNotMatch(scene(saved, 47, 'w-scam-bad').text, /싸운|다그친|수업료|더 보낸/)
    }
    count++
  }
  console.log('통과 · 사기 사건의 세 가지 사정과 선택 ' + count + '가지, 통장, 두 결말, 예전 저장')
}

// 절교한 날 부모가 챙긴 종이만 지갑에서 나온다. 입학을 희망한 것만으로 접수했다고 쓸 수 없다.
for (const i of [0, 1]) {
  const s = Object.assign(family(), { turn: 112, goal: { id: 0 } })
  s.crux = { id: 'pair', step: 6, from: 440, at: 447, how: [0, 1, 1, 1, 2], k: 1, end: 'lost' }
  const scar = scene(resume(s), 112, 'hx-pair-scar', i)
  assert.match(scar.text, /나눠 정한 건 소용없었다/)
  scene(s, 112, 'hx-pair-lost', i)
  const z = resume(s)
  e.crux.tick(z)
  z.week = 1
  assert(e.crux.line(z)?.text)
  z.turn++
  const next = e.crux.line(z)?.text || ''
  assert.equal(next.includes('지갑'), i === 0, next)
  z.cruxes.pair.end = 'scar'
  assert.doesNotMatch(e.crux.echo(z, false), /같은 과 쓴|졸업식 날에야/)
}
console.log('통과 · 단짝과 멀어진 날의 종이 두 갈래와 졸업 편지')

// 9월까지 이어진 단짝의 원서. 부모가 허락했는지, 자격이 있었는지, 실제로 냈는지는 다른 사실이다.
{
  const base = family()
  e.fastForward(base, 114)
  Object.assign(base, { turn: 114, week: 0, queue: [], recommendations: [], conversations: [], picks: [], regular: [], registered: null, offers: [], outcomes: [] })
  for (const key of ['autumnWish', 'dreamSide', 'dreamWinter', 'homeOnly', 'recGone']) delete base.flags[key]
  const free = e.colleges.find((c) => !c.special && !c.recommended && c.kind === '종합' && e.hasInterview(c) && !e.canApply(base, c.id, []))
  const other = e.colleges.find((c) => !c.special && !c.recommended && c.school !== free.school && !e.canApply(base, c.id, []))
  const rec = e.colleges.find((c) => c.recommended && !e.highBars(base, c))
  for (const [end, fortune] of [['good', false], ['scar', true]]) {
    const s = resume(base)
    s.cruxes = { pair: { end, turn: 112 } }
    s.goal = { id: free.id, turn: 85 }
    if (fortune) s.seen['d-fortune'] = 109
    const paper = scene(s, 114, 'd-laundry', 1)
    assert(paper.text.includes(free.title), paper.text)
    assert.match(paper.text, /같이 쓰기로 한/)
    assert(s.flags.autumnWish.shown)
    const z = resume(s)
    z.week = 2
    assert.equal(e.childCard(z, false).id, free.id)
    assert(e.seniorYear.desk(z).some((t) => t.includes(free.title)))
    const ask = { kind: 'apply', week: 2 }
    for (const way of e.autoWays) assert(e.autoOther(z, ask, way.key).ids.includes(free.id), way.key)
    const no = resume(z)
    no.conversations = [{ regular: false, id: free.id, year: 9, promise: false, turnedDown: true }]
    for (const way of e.autoWays) assert(!e.autoOther(no, ask, way.key).ids.includes(free.id), way.key)
    assert(!e.teacherPicks(no, []).includes(free.id))
    assert.match(e.seniorYear.desk(no).join(' '), /빼기로 했어요/)
    for (const [entries, promised] of [[[free.id], true], [[other.id], false], [[], true], [[], false]]) {
      const t = resume(z)
      const before = t.broken
      if (promised) e.discussApplication(t, false, true)
      t.picks = entries
      const line = e.resolveApplicationTalk(t, false, entries)
      assert(line.includes(free.title), line)
      const sent = entries.includes(free.id)
      assert.equal(t.broken - before, Number(promised && !sent))
      assert.equal(e.resolveApplicationTalk(t, false, []), '')
      const u = resume(t)
      assert.equal(u.cruxes.pair.fall.sent, sent)
      const lost = scene(u, 119, 'q2-dream-lost')
      assert.equal(lost.text.includes('떨어진'), sent, lost.text)
      assert(!lost.text.includes('학교 추천'), lost.text)
      if (sent) {
        u.flags.forgone = free.id
        assert.doesNotMatch(scene(u, 119, 'q2-dream-lost').text, /떨어진/)
      }
    }
    // 이미 다른 종이를 읽은 옛 저장은 그 아이의 말을 덮어쓰지 않는다.
    z.flags.autumnWish = { turn: 114, id: other.id }
    assert.equal(e.childCard(z, false).id, other.id)
    z.turn = 126
    assert(!e.seniorYear.pairGoal(z))
    assert.equal(e.resolveApplicationTalk(z, false, []), '')
  }
  for (const [c, reason, why, words] of [[rec, '', 'rec', /추천/], [rec, 'quit', 'absentRec', /결석.*추천/], [free, 'quit', 'away', /결석/], [free, 'paper', 'interview', /면접/]]) {
    const s = resume(base)
    s.goal = { id: c.id }
    s.cruxes = { pair: { end: 'good', turn: 112 } }
    if (reason) s.cruxes[reason] = { end: 'lost', turn: 103 }
    Object.assign(s, { 성실: 64, 신뢰: 59 })
    assert.notEqual(e.childCard(s, false)?.id, c.id)
    assert.match(e.seniorYear.desk(s).find((t) => t.includes(c.title)), words)
    assert.match(e.resolveApplicationTalk(s, false, []), /못 냈다고/)
    assert.equal(s.cruxes.pair.fall.why, why)
    Object.assign(s, { 성실: 65, 신뢰: 60, recommendations: [c.school] })
    if (why !== 'absentRec') assert.equal(e.canApply(s, c.id, []), '')
    const { text } = scene(resume(s), 119, 'q2-dream-lost')
    assert.match(text, words)
    assert.doesNotMatch(text, /떨어진/)
  }
  const spring = resume(base)
  spring.seen['d-fortune'] = 109
  const paper = scene(spring, 114, 'd-laundry', 0)
  assert(paper.text.includes(e.childCard(resume(spring), false).title))
  assert.match(paper.text, /점까지/)
  // 봄에 본 점과 상관없이 9월 접수 뒤에도 아이가 말했던 학과를 기억한다.
  const id = e.childCard(spring, false).id
  const backup = e.colleges.find((c) => c.id !== id && !e.canApply(spring, c.id, []))
  for (const sent of [true, false]) {
    const z = resume(spring)
    z.picks = [sent ? id : backup.id]
    e.resolveApplicationTalk(z, false, z.picks)
    z.queue = []
    z.hush = 0
    for (z.week = 2; z.week <= 3; z.week++) {
      const text = e.otherLines(z, [], false).map((l) => l.text).join(' ')
      assert.doesNotMatch(text, /고고학과|해양학과|수의학과|무대미술과/, paper.text + ' → ' + text)
      if (sent) assert.doesNotMatch(text, /낸 원서에 .*없었다|올해는 그 과를 안 뽑/, text)
    }
  }
}
console.log('통과 · 단짝과 정한 과, 봄에 본 점, 원서와 겨울 회상, 지원이 막힌 네 가지 사정')

// 고2에 석 달 동안 먼저 말을 걸지 않던 아이가 고3 9월에도 그러는 것은 아니다.
{
  const s = Object.assign(family(), { turn: 114, cruxes: { paper: { end: 'lost', turn: 102 }, quit: { end: 'lost', turn: 87 } } })
  for (const trust of [59, 60, 61]) for (const steady of [64, 65, 66]) {
    Object.assign(s, { 신뢰: trust, 성실: steady })
    const text = e.seniorYear.desk(s).join(' ')
    assert.match(text, /학교 추천/)
    assert.doesNotMatch(text, /세 달|말을 안|두 학기|넘어야/)
    assert.equal(text.includes('면접'), trust < 60, text)
    assert.equal(text.includes('꾸준함'), steady < 65, text)
  }
}
console.log('통과 · 대화가 돌아온 뒤 원서 책상과 지원 조건 경계값 아홉 가지')

// 고3 때 등록한 자리를 포기하고 재수해 다른 전공에 간 집. 학과 번호 0도 기록에서 빠지면 안 된다.
{
  const s = family(42)
  e.fastForward(s, 119)
  const c = e.colleges.find((v) => v.school === '인왕대' && v.major === '경영학'),
    next = e.colleges.find((v) => v.major === '약학과')
  Object.assign(s, { goal: { id: c.id, turn: 85 }, admission: '수시', registered: c.id, picks: [0, c.id],
    regular: [], submissions: [], offers: [c.id], outcomes: [{ id: c.id, win: true }, { id: 0, win: false, call: true }], conversations: [], queue: [] })
  delete s.seen['q2-dream-lost']
  delete s.seen['q2-dream-won']
  s.seen['q2-dream-go'] = 118
  s.seen['u-dream-bus'] = 112
  for (const mode of [0, 1, 2, 3]) {
    const t = resume(s)
    e.startRetake(t, mode)
    const z = resume(t)
    assert.equal(z.registered, null)
    assert.equal(e.papersOf(z, 9).registered, c.id)
    assert(e.papersOf(z, 9).sent.has(0))
    assert(!e.papersOf(z, 9).offers.has(0), '예비 번호 전화가 예정돼도 아직 합격한 게 아니다')
    Object.assign(z, { turn: 131, registered: next.id, offers: [next.id], regular: [next.id], admission: '정시' })
    const story = e.epilogue(z, next.id)
    assert.match(story.chosen, /인왕대 경영학.*등록까지 했다가 재수/)
    assert.doesNotMatch(story.chosen + story.body, /못 간 거|그 과는 떨어|원서에는 그 과 대신/)
    assert.match(e.applicationEcho(z, c.id), /입학하던 날/)
    // 예전 저장에는 전년도 발표표와 실제로 본 합격 장면만 남아 있다.
    delete z.lastPapers
    assert.match(e.applicationEcho(resume(z), next.id), /등록까지 했다가 재수/)
    delete z.seen['q2-dream-go']
    assert.match(e.applicationEcho(z, next.id), /붙고도/)
    z.lastOutcomes = [{ id: c.id, win: false }]
    z.seen['q2-dream-lost'] = 118
    z.offers = [next.id, c.id]
    assert.match(e.applicationEcho(z, next.id), /재수해서.*붙었잖아/)
    assert.match(e.applicationEcho(z, c.id), /한 해 더 해서 붙었/)
  }
  const empty = resume(s)
  e.startRetake(empty, 0)
  empty.turn = 131
  const none = e.epilogue(empty, -1)
  assert.doesNotMatch(none.title + none.description, /못 붙었다|모두 떨어졌다/)
  empty.submissions = [{ turn: 114, group: '작년 수시', applications: [{ id: c.id }] }, { turn: 126, group: '올해 수시', applications: [] }]
  assert(!e.papersOf(empty).picks.size)
  assert(e.papersOf(empty, 9).picks.has(c.id))
}
console.log('통과 · 고3 등록과 재수 네 가지, 지망 변경과 다시 합격한 집, 예비 전화와 예전 저장')

// 정시 가·나·다군. 지원하겠다고 다시 적은 한 장과 지우개로 지운 한 장을 구분한다.
{
  const base = family(11)
  e.fastForward(base, 118)
  base.sat ??= e.csat(base)
  const c = e.colleges.find((x) => x.recommended && !x.special && e.suits(base, x))
  Object.assign(base, { turn: 118, goal: { id: c.id, turn: 85 }, recommendations: [], conversations: [], picks: [], regular: [], registered: null, offers: [], outcomes: [], queue: [], submissions: [] })
  for (const key of ['dreamWinter', 'dreamErased', 'dreamSide', 'sideId', 'autumnWish', 'recGone', 'forgone']) delete base.flags[key]
  for (const answer of [0, 1, 2]) {
    const s = resume(base)
    const winter = scene(s, 118, 'u-dream-winter', answer)
    assert.match(winter.text, /한 장도 내지 않았다/)
    assert.doesNotMatch(winter.text, /떨어졌다/)
    const z = resume(s)
    z.queue = [{ kind: 'regular', week: 0 }]
    assert.equal(e.childCard(z, true)?.id === c.id, answer !== 1)
    for (const way of e.autoWays) {
      const { ids } = e.autoOther(z, z.queue[0], way.key)
      assert(e.validRegular(z, ids), way.key)
      assert.equal(ids.includes(c.id), answer !== 1, way.key)
    }
    z.turn = 119
    z.admission = '정시'
    z.regular = [c.id]
    z.offers = [c.id]
    z.registered = c.id
    assert.match(e.seniorYear.echo(z, c.id), /원서를 안 냈/)
    z.picks.push(c.id)
    assert.match(e.seniorYear.echo(z, c.id), /한 번 떨어졌/)
    z.flags.forgone = c.id
    assert.match(e.seniorYear.echo(z, c.id), /시험 날이 겹쳐/)
    z.admission = '추가모집'
    assert.doesNotMatch(e.seniorYear.echo(z, c.id), /원래 가려던 과는 아니/)
  }
  const side = resume(base)
  const alt = e.seniorYear.sister(side)
  assert(alt)
  const page = scene(side, 112, 'u-dream-way', 0)
  assert(page.text.includes(alt.title))
  const next = resume(side)
  next.turn = 114
  assert.equal(next.flags.sideId, alt.id)
  assert.equal(e.childCard(next, false).id, alt.id)
  for (const way of e.autoWays) assert(e.autoOther(next, { kind: 'apply' }, way.key).ids.includes(alt.id))
}
console.log('통과 · 추천 없는 수시 한 장, 정시를 앞둔 세 선택과 세 군, 원서를 안 낸 날과 시험이 겹친 날')

// 배우자의 빚이 큰일 목록에서 내려간 뒤에도 아이에게 드는 돈을 누가 내기로 했는지 잊지 않는다.
for (const first of [0, 1]) {
  const s = family(982, first, 1 - first)
  Object.assign(s, { 현금: 350, truths: { debt: 'coin' } })
  s.seen['w-debt'] = 95
  assert.match(scene(resume(s), 96, 'w-debt-again').text, /두 달도 안/)
  assert.doesNotMatch(scene(resume(s), 98, 'w-debt-again').text, /두 달도 안/)
  // 빚을 다 갚을 때까지 매달 같이 볼지는 다음 편까지 이어진다. 같은 집에서도 양쪽을 다 고를 수 있다.
  const good = Object.assign(family(40), { turn: 103, truths: { debt: 'coin' } })
  assert.equal(e.shownOnly(good, e.storyOf('w-debt-good')), -1)
  scene(good, 103, 'w-debt-good', first)
  assert.equal(scene(resume(good), 106, 'w-debt-letter').text.includes('보여 주지 않아도'), first === 0)
  scene(s, 103, 'w-debt-bad', first)
  const old = resume(s)
  delete old.storyAnswers
  assert.equal(e.pastChoice(old, 'w-debt-bad'), first)
  s.log = []
  s.album = []
  for (const next of [0, 1, 2]) {
    const z = resume(s)
    const before = z.현금
    const { text, result } = scene(z, 107, 'w-debt-half', next)
    assert.equal(text.includes('내가 다 내겠다고'), first === 1, text)
    assert.equal(text.includes('반씩 냈다'), first === 0, text)
    assert.equal(before - z.현금, next === 0 ? 28 : 14)
    assert.equal(e.pastChoice(resume(z), 'w-debt-half'), next)
    if (next === 1) assert.match(result.then, /준비물값.*등록금/)
  }
  old.log = []
  old.album = []
  assert.equal(e.pastChoice(old, 'w-debt-bad'), -1)
  assert.doesNotMatch(scene(old, 107, 'w-debt-half').text, /내가 다 내겠다고|반씩 냈다|누가 낼지/)
}
console.log('통과 · 각자 쓰는 생활비와 체험학습비 여섯 갈래, 배우자와 통장을 보는 약속과 일지가 남은 옛 집')

// 빚으로 지출을 가른 뒤의 결말. 함께 쓰는 통장 하나나 사건 전의 산책만으로 화해를 꾸미지 않는다.
{
  const s = Object.assign(family(803), {
    turn: 119, 신뢰: 82, 다른신뢰: 83, 부부: 86, 스트레스: 24, 현금: 2000, 자율: 65,
    registered: 3, affairs: { debt: 'bad' }, style: { 맡기기: 9, 웃기: 8, 쉬게: 8, 함께: 9, 기다리기: 6 },
    history: Array.from({ length: 96 }, (_, i) => ({ turn: i + 24, dir: 'balance', role: i < 72 ? 'us' : 'near', board: [], cash: 2000 })),
  })
  s.seen['w-debt-bad'] = 96
  s.seen['w-debt-half'] = 99
  const m = e.endingMetrics(s)
  for (const i of [0, 1, 2]) {
    s.storyAnswers = { 'w-debt-bad': { i: 1, turn: 96 }, 'w-debt-half': { i, turn: 99 } }
    const z = resume(s)
    assert.notEqual(e.relationshipEnding(z, m, 3), 'couple')
    assert.doesNotMatch(e.homeLater.afterBills(z, m, 'home'), /산책/)
    assert.doesNotMatch(e.paths.tenYears(z, m, 'home').me, /시외버스/)
    for (const row of z.history.slice(-9)) row.role = 'us'
    const together = e.homeLater.afterBills(z, m, 'couple')
    assert.match(together, /산책/)
    assert.match(e.paths.tenYears(z, m, 'home').me, /시외버스/)
    assert.match(together, [/28만 원/, /준비물값/, /안내문/][i])
    assert.equal(e.homeLater.afterBills(z, m, 'twohomes'), '')
    assert.equal(e.homeLater.afterBills(z, m, 'sameroof'), '')
    z.부부 = 22
    assert.doesNotMatch(e.paths.tenYears(z, m, 'home').me, /시외버스/)
    assert.notEqual(e.relationshipEnding(z, m, 3), 'couple')
    assert.doesNotMatch(e.homeLater.afterBills(z, m, 'home'), /산책/)
  }
  const wake = e.affairs.debt.wake.bad.at(-1)
  for (const i of [0, 1, 2]) {
    s.storyAnswers['w-debt-half'].i = i
    const line = e.sceneLine(s, 'wake', wake).text
    assert.equal(line.includes('두 번 받아도'), i === 1, line)
    assert.equal(line.includes('휴지'), i !== 1, line)
  }
}
console.log('통과 · 돈을 나눈 뒤 함께한 계절과 생활비 세 갈래, 다시 가까워진 집과 따로 지내는 집')

// 대회에 나가고, 설명회로 가고, 혼자 새벽에 뛰고, 아이와 같이 뛴 네 경우.
for (const mode of [0, 1, 2, 3]) {
  const s = family(906)
  scene(s, 56, 'r-run', mode % 2)
  if (mode === 3) s.history = Array.from({ length: 24 }, (_, n) => ({ turn: 60 + n, board: ['hobby:3', 'hobby:3', 'rest', 'rest', 'rest', 'rest', 'rest'] }))
  const { result } = scene(s, 86, 'r-race', mode === 3 ? 1 : mode)
  if (mode === 3) assert.match(result.then, /둘이 메달/)
  if (mode === 2) assert.match(result.then, /메달은 없고/)
  const z = resume(s)
  z.turn = 92
  z.hush = 0
  const medal = () => e.feedLine(z, 'life', { only: (r) => String(r.t).includes('대회에서 받은 메달') })
  assert.equal(e.pastChoice(z, 'r-race'), mode === 3 ? -1 : mode)
  assert.equal(!!medal(), mode === 0)
  const body = (far) => e.paths.tenYears(z, {}, far ? 'distance' : 'home', far).body
  for (const far of [true, false]) {
    assert.doesNotMatch(body(far), /혈압약/)
    if (mode === 2) {
      assert.match(body(far), /10\.02km/)
      assert.doesNotMatch(body(far), /메달|결승선/)
    }
  }
  delete z.storyAnswers
  z.log = []
  z.album = []
  z.feed = {}
  z.feedSaid = {}
  assert(!medal())
  assert.doesNotMatch(body(true), /메달|결승선|10\.02/)
}
console.log('통과 · 대회와 설명회, 새벽에 혼자 뛴 날과 아이와 완주한 날의 메달')

// 상담실에서 일주일만 더 달라고 했을 때, 복도의 아이는 이전에 부모가 한 일을 기억한다.
for (const first of [0, 1, 2]) for (const side of [0, 1]) {
  let s = family(324 + first, first % 2, side)
  s.turn = 102
  s.crux = { id: 'paper', step: 1, from: e.weekNo(s), at: e.weekNo(s), how: [], score: 0, k: 1, side }
  const start = scene(s, 102, 'hx-paper-1', first)
  assert.match(start.result.then, [/이어폰/, /밑줄/, /통화/][first])
  s = resume(s)
  const both = scene(resume(s), 102, 'hx-paper-2', 2, 1)
  assert.match(both.result.then, /학과별로 권하는 과목.*여기까지가 내 거/)
  const { text, result } = scene(s, 102, 'hx-paper-2', 1, 1)
  assert.match(text, /고쳐 낸 희망서/)
  assert.match(text, side ? /후회한다며/ : /끝까지 들어/)
  assert.deepEqual([/취직/, /열한 권/, /전화/].map((r) => r.test(result.then)), [0, 1, 2].map((i) => first === i))
  assert.match(scene(resume(s), 102, 'hx-paper-3', 0, 2).text, /일주일만 더/)
}
console.log('통과 · 희망서를 바꾼 뒤 부모가 한 일과 상담실 밖 대답 여섯 가지')

// 같은 진로 희망서에 대해 상담하는 동안 흥미가 바뀐다. 분리수거 날의 책은 다음 장면과 편지까지 추적한다.
for (const end of ['good', 'scar', 'lost']) for (const books of [0, 1, 2]) for (const reply of [0, 1]) {
  let s = family(330 + books, books % 2, reply)
  const right = (books + reply) % 2, warm = end === 'good'
  s.turn = 102
  s.interests = [1, 2, 50, 4]
  s.신뢰 = warm ? 88 : 55
  s.crux = { id: 'paper', step: 1, from: e.weekNo(s), at: e.weekNo(s), how: [], score: 0, k: 1, side: right }
  assert.match(scene(s, 102, 'hx-paper-1', warm ? 1 : 2).text, /동물자원학과/)
  s.interests = [80, 1, 2, 3]
  assert.match(scene(s, 102, 'hx-paper-2', warm ? 1 : 0, 2).text, /약학과/)
  assert.match(scene(s, 103, 'hx-paper-3', books).text, /동물자원학과/)
  s = resume(s)
  assert.match(scene(s, 103, 'hx-paper-4', warm ? 1 : 0, 2).text, /약학과/)
  scene(s, 104, 'hx-paper-5', end === 'lost' ? 1 - right : right)
  assert.equal(s.crux.end, end)
  s = resume(s)
  const { text, result } = scene(s, 104, 'hx-paper-' + end, reply, 2)
  const z = resume(s), letter = e.crux.echo(z, false)
  assert.equal(z.cruxes.paper.major, '동물자원학과')
  assert.doesNotMatch(text + result.then, /사학과|경영학과/)
  if (end === 'good') {
    assert.match(result.then, reply ? /희망서를 새로 썼다/ : /마침표를 찍은/)
    assert.equal(text.includes('공책'), books === 2, text)
    assert.equal(letter.includes('책 열한 권'), books !== 2, letter)
    assert.equal(letter.includes('라면'), reply === 1, letter)
    assert.equal(letter.includes('뒷장'), reply === 0, letter)
    if (books === 2) assert.doesNotMatch(text + result.then, /책 열한 권|책을 찾아서/)
    delete z.cruxes.paper.how
    delete z.cruxes.paper.reply
    assert.doesNotMatch(e.crux.echo(z, false), /공책|열한 권|라면|뒷장/)
  }
  if (end === 'scar' && reply === 0) assert.match(result.then, [/밑줄/, /책등/, /도서관/][books])
  if (end === 'lost') {
    assert.equal(letter.includes('쪽지'), !!reply, letter)
    assert.equal(letter.includes('잘 자라고'), !reply, letter)
  }
}
console.log('통과 · 진로 칸의 두 학과와 책 열한 권, 마감 날 대화와 쪽지, 저장 뒤 편지 18가지')

// 같은 버튼을 눌러도 아이가 받아들이지 않은 날은 몇 주 뒤의 말과 그림도 달라야 한다.
// 성향을 바꾸는 대신 실제 집들에서 두 반응을 모두 찾아, 그날 고르고 저장해 본다.
{
  const homes = Array.from({ length: 48 }, (_, i) => family(31045 + i * 709, i & 1, (i >> 1) & 1))
  const later = { 'v-cake-visit': 58, 'v-days-end': 41, 'v-carpool-ear': 86, 'v-floor': 88, 'v-early-bed': 95, 'v-cold-voice': 93, 'v-lastroom': 118 }
  const examples = {
    's-spelling1': [/맞춤법 확인/, /쪽지가 안 붙는다/], 's-order0': [/벌써 치킨/, /입 모양/],
    'u-dayoff0': [/하루 쉰/, /점심때/], 'u-report2': [/제목/, /혼자 써서/],
    'v-carpool-ear1': [/두 상자/, /딱 하나/], 'v-cold-voice2': [/못 본/, /또 금요일/],
    'w-trip-phone0': [/노래/, /파도/], 'w-love-night0': [/다섯 번/, /대답 못 해/],
  }
  let cases = 0
  for (const [id, book] of Object.entries(e.afterBook)) for (const [i, row] of book.entries()) {
    const story = e.storyOf(id)
    const p = story?.pick[i]
    if (!p?.miss || !row) continue
    assert(row.miss || typeof row.t === 'function', id + ' · 한쪽의 뒷이야기가 없다')
    for (const missed of [true, false]) {
      const label = id + ' ' + i + ' ' + missed
      const s = structuredClone(homes.find((v) => (e.likes(v, p.mark) < 0) === missed))
      assert(s, label)
      s.현금 = 2000
      if (examples[id + i]) firstFace(s, id)
      const turn = later[id] ?? e.turnOf(story.at || story.from)
      if (id.startsWith('l-') || id.startsWith('w-love-')) s.heart = { id: 'eraser', state: 'dating' }
      const { result } = scene(s, turn, id, i)
      const back = resume(s)
      const picked = back.after?.find((x) => x.id === id && x.i === i)
      assert(picked, label + ' · ' + result.say)
      assert.equal(picked.missed, missed, label)
      // 다른 꼴로 온 날(base.js 의 faceStory)에는 그 꼴에 적힌 줄이 온다.
      const own = e.faceTale(back, story).worn?.after?.[i] ?? row
      const t = own.miss && missed ? own.miss.t : own.t
      const r = e.afterRow(back, picked)
      assert.equal(r.t, t, label)
      // 예전 저장도 당시 성향과 보기가 남아 있으면 복원한다.
      const old = { ...picked }
      delete old.missed
      assert.equal(e.afterRow(back, old).t, t, label)
      // 달력에서 해당 장소와 인물로 한 번만 돌려준다.
      // 학교에 가는 날에만 맞는 줄은 방학이 끝난 뒤에 나온다.
      let now = Math.max(picked.at, id === 'l-eraser-exam' ? 116 * 4 + 3 : 0)
      const day = (n) => Object.assign(back, { turn: Math.floor(n / 4), week: n % 4 })
      for (day(now); e.classMisses(back, r) && now < picked.at + 8; ) day(++now)
      back.hush = 0
      back.affair = null
      const line = e.afterLine(back)
      assert(line, label + ' · ' + now)
      assert.equal(line.pick, result.say, label)
      assert.equal(line.place, r.place, label)
      assert.equal(line.who, r.who, label)
      assert.doesNotMatch(line.text, /[{}]|undefined|NaN/, label)
      const check = examples[id + i]
      if (check) assert.match(line.text, check[Number(missed)], label)
      assert.equal(e.afterLine(back), null, label)
      cases++
    }
  }
  assert(cases >= 112)
  console.log('통과 · 한 보기에서 갈린 두 결과와 저장 후 뒷이야기 ' + cases + '가지')
}

// 젤리로 전화를 빌리던 날의 말이 중학교 입학 때 남는다. 사 주겠다는 약속을 지어내지 않는다.
{
  const next = (s) => scene(resume(s), 48, 'b-firstphone')
  for (const mom of [0, 1]) for (const girl of [0, 1]) {
    const s = family(1852 + mom * 11 + girl, girl, mom)
    const brandNew = next(s)
    assert.doesNotMatch(brandNew.title + brandNew.text + brandNew.picks.find((p) => p.i === 0).say, /약속|사 준다며|젤리/)
    const borrowed = structuredClone(s)
    e.putFlags(borrowed, e.againPicks['a-phone'].flag)
    assert.match(next(borrowed).text, /급한 거야/)
    assert.doesNotMatch(next(borrowed).title + next(borrowed).picks.find((p) => p.i === 0).say, /약속|사 준다며/)
    // 폰 얘기가 나온 까닭은 집마다 다르다. 중학교에 가서도 그 집이 겪은 까닭을 말한다.
    for (const [n, why] of [[1, '비 오는 날'], [2, '회사로 전화하던']]) {
      const wet = structuredClone(s)
      wet.faced = { 'a-phone': n }
      scene(wet, 28, 'a-phone', 1)
      assert(next(wet).text.includes(why) && !next(wet).text.includes('젤리'), next(wet).text)
    }
    s.faced = { 'a-phone': 0 }
    s.flags.newSchool = 27
    s.turn = 28
    const before = e.tell(s, '{친구}')
    const { result } = scene(s, 28, 'a-phone', 1)
    assert.match(result.say, /중학교 가면 사 줄게/)
    s.turn = 34
    e.partNow(s)
    assert.notEqual(before, e.tell(s, '{친구}'))
    const v = next(s)
    assert(v.text.includes(before + '한테 젤리'))
    assert.match(v.title, /사 준다며/)
    assert.match(v.picks.find((p) => p.i === 0).say, /약속대로/)
    assert.match(scene(resume(s), 48, 'b-firstphone', 1).result.then, /처음엔 중학교/)
  }
  const s = family(2044)
  s.area = 0
  const fridge = e.storyOf('s-spelling'), door = e.storyOf('a-recorder')
  assert.equal(e.turnOf(door.from), 25)
  for (const [one, two] of [[fridge, door], [door, fridge]]) {
    s.seen = { [one.id]: 28 }
    for (s.turn = 28; s.turn < 32; s.turn++) assert.equal(two.if(s), s.turn === 31)
  }
  console.log('통과 · 휴대폰을 약속한 집과 빌려 쓴 집, 처음 묻는 집, 단짝이 두 번 바뀐 집, 쪽지 간격')
}

// 5월 사진과 중학교 배정. 그때 누가 있었고 실제로 뭘 했는지 여름, 입학, 고3 겨울까지 확인한다.
{
  const wakes = new Set(), responses = new Set()
  for (let k = 0; k < 48; k++) {
    const s = firstFace(family(7493 * k + 53, k % 2, (k >> 1) % 2), 'v-lastday')
    for (const i of [0, 1, 2]) {
      const z = structuredClone(s)
      const { text, result } = scene(z, 38, 'v-lastday', i)
      wakes.add(e.storyOf('v-lastday').text(z))
      assert.match(text, /일곱 시/)
      responses.add(result.then)
      const home = resume(z)
      const a = home.after.find((x) => x.id === 'v-lastday')
      home.turn = Math.floor(a.at / 4)
      home.week = a.at % 4
      const line = e.afterLine(home)
      assert.equal(line.pick, result.say)
      assert.match(line.text, [/놀이공원 표/, /네 컷 사진/, /비밀번호/][i])
      const assign = scene(home, 46, 'a-assign')
      if (i === 1) assert.match(assign.text, /네 컷 사진/)
      const box = scene(home, 118, 'v-box')
      assert.match(box.text, [/입장권/, /네 컷 사진/, /비밀번호/][i])
    }
  }
  assert.equal(wakes.size, 8)
  assert(responses.size > 6)
  for (const cut of [false, true]) {
    const s = family(119)
    if (cut) s.affair = { id: 'cut', heat: 30, turns: [], truth: 'held', clues: [] }
    const { text, result } = scene(s, 38, 'v-lastday', 1)
    const name = e.buddyName(s)
    assert.equal(result.say.includes('유치원'), cut)
    assert.equal(text.includes('이름을 지우고'), cut)
    if (cut) assert.doesNotMatch(result.say + result.then, new RegExp(name))
    const z = resume(s)
    z.affair = null
    z.turn = 39
    e.partNow(z)
    const other = e.buddyName(z)
    assert.notEqual(name, other)
    const line = e.afterLine(z)
    assert(line && !line.text.includes(other) && !line.pick.includes(other))
    assert.equal(line.text.includes('유치원'), cut)
    assert.equal(line.pick, result.say)
    assert.doesNotMatch(scene(z, 46, 'a-assign').text, /네 컷 사진/)
    assert.equal(scene(z, 118, 'v-box').text.includes('유치원'), cut)
  }
  console.log('통과 · 어린이날 아침 여덟 가지, 48집의 세 선택, 절교 전후 사진과 고3 겨울 상자')
}
{
  const read = globalThis.read
  try {
    for (const answer of [0, 1, 2]) for (const moved of [true, false]) {
      const s = family(3900 + answer)
      s.round = answer === 2 ? 2 : 1
      globalThis.read = (key, fallback) => key === e.recall.picksKey ? { 'a-assign': [[1, 0, 0, '']] } : fallback
      const first = scene(s, 46, 'a-assign', answer)
      assert(s.due.some((d) => d.id === 'a-bus'))
      const z = resume(s)
      if (moved) z.flags.newSchool = 47
      const next = scene(z, 48, 'a-bus')
      assert.match(next.text, moved ? /이사 오고/ : [/벨/, /교육청/, /일곱 시 반/][answer])
      if (moved) assert.doesNotMatch(next.title + next.text, /네 정거장|벨|교육청|일곱 시 반/)
      const book = { origin: { name: z.name, family: z.family }, diaryDates: e.recall.datesOf(z), diaryWays: e.recall.dayWays(z) }
      const day = (r) => e.recall.days(r).find((x) => x.key === 'day/a-assign').text
      assert.match(day(book), [/벨/, /교육청/, /일곱 시 반/][answer], first.result.say)
      assert.doesNotMatch(day({ ...book, diaryWays: null }), /버스를 혼자 타 본 적|소리를 질렀/)
    }
  } finally {
    if (read) globalThis.read = read
    else delete globalThis.read
  }
  console.log('통과 · 배정 후 버스 연습·교육청 전화·지난 집의 보기, 이사 여부와 졸업 일기')
}

// 같은 학교라도 부모가 한 일과 아이 눈에 비친 버릇이 다르다. 한 해 사이 부모 역할을 바꿔도 내용은 이어진다.
{
  const kept = new Set()
  const read = globalThis.read
  try {
    for (let seed = 1; seed <= 100; seed++) {
      const home = family(seed, seed % 2, seed % 3 === 0 ? 0 : 1)
      home.role = 'near'
      const intro = scene(home, 25, 'a-open')
      const name = intro.text.match(/별명은 (.+?)\./)?.[1]
      assert(name && !/[{}]/.test(name), intro.text)
      if (kept.has(name)) continue
      kept.add(name)
      const replies = new Set()
      for (const i of [0, 1, 2, 3]) {
        const s = resume(home)
        s.round = i === 3 ? 2 : 1
        globalThis.read = (key, fallback) => i === 3 && key === e.recall.picksKey ? { 'a-open': [[1, 0, 0, '']] } : fallback
        const answer = scene(s, 25, 'a-open', i === 3 ? 2 : i)
        if (i === 3) assert(answer.result.then.includes(name), answer.result.then)
        assert(s.due.some((d) => d.id === 'a-open-again'))
        const z = resume(s)
        z.role = name === '잠깐만' ? 'info' : 'work'
        const next = scene(z, 36, 'a-open-again')
        assert(next.text.includes('‘' + name + '’'), next.text)
        replies.add(next.text)
      }
      assert.equal(replies.size, 4, name)
    }
    assert.equal(kept.size, 4)
    const old = family()
    old.seen['a-open'] = 25
    old.flags.waited = true
    assert.match(scene(old, 36, 'a-open-again').text, /잠깐만.*응응/)
  } finally {
    if (read) globalThis.read = read
    else delete globalThis.read
  }
  console.log('통과 · 공개수업 때 아이가 붙여 준 별명 넷과 어른의 대응 넷, 다음 공개수업과 예전 저장')
}

// 아이가 처음 짚어 주는 친구는 실제 사진 뒤에 이름이 있어야 한다. 초5의 선택은 고3 단체 대화로 간다.
{
  const features = [
    ['수영', '수영'], ['앙코르', '춤'], ['수요일', '학원'], ['개미', '과학'],
    ['옷핀', '세탁소'], ['동생들', '동생 셋'], ['딸기', '뷔페'], ['연필깎이', '드라이버'],
    ['뛰어왔나', '지각'], ['지우개', '지우개'],
  ]
  const found = new Set(), quizzes = new Set(), arrows = new Set()
  const hints = [/밥그릇/, /시작 종/, /제발 맑음/, /개미/, /잠옷 단추/, /동그라미/, /딸기/, /수리 끝/, /시곗바늘/, /볼펜/]
  const cues = {
    coach: /공수 교대/, shop: /도장/, radio: /아셨습니까/, diner: /짝꿍 엄마/,
    record: /오 초 안에/, beetle: /무당벌레/, comic: /내 눈/, rich: /문제는 내가/,
  }
  for (let seed = 1; seed <= 180; seed++) {
    const s = family(seed, seed % 2, seed % 5 ? 1 : 0)
    // 반 사진을 들고 온 집(처음 꼴)만 본다. 다른 자리에서 넷을 알게 된 집은 rules.mjs 가 본다.
    s.faced = { 'r-class': 0 }
    const view = scene(s, 30, 'r-class')
    const feature = features.find(([mark]) => view.text.includes(mark))
    assert(feature && view.lines.some((line) => line.includes(feature[1])), view.text + ' / ' + view.lines)
    const child = e.firstSpring.key(s)
    // 이름을 맞힌 뒤 아이가 건넨 말과 사진 속 그 친구의 토요일까지 본다.
    if (!quizzes.has(child)) {
      const quiz = scene(resume(s), 30, 'r-class', 0).result.then
      assert.match(quiz, cues[child])
      quizzes.add(child)
    }
    if (s.temper.detail && !arrows.has(feature)) {
      const fridge = scene(resume(s), 30, 'r-class', 2)
      assert.match(fridge.result.then, hints[features.indexOf(feature)])
      arrows.add(feature)
    }
    if (found.has(feature)) continue
    found.add(feature)
    for (const i of [0, 1, 2]) {
      const z = resume(s)
      const picked = scene(z, 30, 'r-class', i)
      if (i === 1) {
        const name = view.lines.find((line) => line.includes(feature[1])).split(':')[0]
        assert(picked.result.then.includes(name), name + ' / ' + picked.result.then)
        assert.match(picked.result.then, /피자 세 판/)
        if (feature[0] === '수요일') assert.match(picked.result.then, /오늘만 수업이 하나 취소/)
      }
      const album = {
        origin: z, tie: 'extraChair',
        ten: { kid: e.tell(z, e.afterYears.keepsake(z, 'extraChair')) },
        choices: [{ title: picked.title, say: e.storyOf('r-class').pick[i].say }],
      }
      assert.equal(e.afterYears.replyDay(album), album.choices[0])
      if (!i) {
        assert.match(album.ten.kid, /옆에 앉은 사람/)
        album.ten.kid = album.ten.kid.replace('옆에 앉은 사람과 눈이 마주쳤다.', '이번에는 나도 자신 있었다.')
        assert.equal(e.afterYears.replyDay(album), album.choices[0])
        album.choices[0].say = '다른 대답'
        assert.equal(e.afterYears.replyDay(album), undefined)
      }
      const after = scene(resume(z), 118, 'r-four')
      assert.match(after.text, [/이름 다 맞힌/, /피자 세 판/, /냉장고/][i], picked.result.say)
      assert(!/[{}]|undefined/.test(JSON.stringify(after.lines)))
    }
  }
  assert.equal(found.size, features.length)
  assert.equal(quizzes.size, 8)
  assert.equal(arrows.size, 10)
  for (const [i, detail, competitive, candor] of [[0, 1, 0, 0], [1, 0, 1, 0], [2, 0, 0, 1], [3, 0, 0, 0]]) {
    const s = family()
    Object.assign(s.temper, { detail, competitive, candor })
    s.faced = { 'r-class': 0 }
    assert.match(scene(s, 30, 'r-class', 2).result.then, [/화살표/, /내일 시험/, /두 명만/, /얼굴 봐도/][i])
  }
  assert.doesNotMatch(scene(family(), 118, 'r-four').text, /이름 다 맞힌|피자 세 판|냉장고/)
  console.log('통과 · 반 사진 속 친구 열 명과 고3 단체 대화로 이어지는 선택 세 가지씩')
}

// 야간 대학원을 미룬 날과 몇 주 뒤의 저녁. 지금 다니는 수업, 그때 낸 돈과 통장에 남은 돈을 나눠 읽는다.
{
  const id = 'm-grad'
  const cases = [
    ['family', -1, 0, /몇 년 더/],
    ['tutor:1', -1, 0, /몇 년 더/],
    ['academy:2', -1, 0, /학원비/],
    ['family', -1, 90, /대학 통장/],
    ['family', 0, 90, /택시.*식탁/],
    ['family', 1, 90, /영상 통화/],
    ['family', 2, 0, /몇 년 더/],
    ['기숙사', 1, 0, /몇 년 더/],
  ]
  for (const [plan, rice, savings, reason] of cases) for (const i of [0, 1, 2]) for (const again of [false, true]) {
    const s = family()
    if (rice !== -1) scene(s, 26, 'ho-w-rice', rice)
    const z = firstFace(resume(s), id)
    const dorm = plan === '기숙사'
    if (dorm) z.school = '새벽별과학고'
    if (again) z.flags.met = [id]
    z.turn = dorm ? 87 : 39
    z.week = 0
    z.현금 = 3200
    z.대학통장 = savings
    z.board = [dorm ? 'family' : plan]
    const item = { id, kind: 'story', week: 0 }
    z.queue = [item]
    const view = e.openStory(z, item)
    assert.match(view.text, /750만 원.*630만 원/)
    const result = e.choose(z, item, i)
    assert.equal(3200 - z.현금, [1380, 750, 0][i])
    assert.match(result.then, [/1,380만 원/, /750만 원/, reason][i])
    assert.equal(result.then.includes('학원비'), i === 2 && plan === 'academy:2')
    if (i === 0) assert.match(result.then, dorm ? /기숙사/ : rice === 1 ? /영상 통화/ : /내년 등록금/)
    if (i !== 2) continue
    for (const cash of [749, 750, 1379, 1380, 4536]) {
      const home = resume(z)
      const after = home.after.find((x) => x.id === id)
      home.turn = Math.floor(after.at / 4)
      home.week = after.at % 4
      home.현금 = cash
      const line = e.afterLine(home, (x) => x.id === id)
      assert.equal(line?.pick, result.say)
      const expected = cash < 750 ? /등록금도 아직 모자란다/ : cash < 1380 ? /첫 학기 등록금은 낼 수/ : dorm ? /기숙사/ : again ? /휴대폰/ : /일 년 치 등록금/
      assert.match(line.text, expected)
      assert(!/[{}]|undefined/.test(result.then + line.text))
    }
  }
  console.log('통과 · 대학원 세 선택과 실제 수업, 밥을 먹은 날, 기숙사, 저장을 다시 연 날의 잔액 다섯 가지')
}

// 절교는 단짝의 속사정, 부모가 직접 본 일과 전해 들은 일, 아이가 꺼낸 말이 각각 달라진다.
{
  let count = 0
  const openings = new Set()
  const marks = {
    band: [/실팔찌/, /손목/, /팔찌/, /팔찌/],
    sign: [/손등/, /주먹/, /손등/, /손등/],
    phone: [/폰/, /폰/, /폰/, /폰/],
    half: [/아이스크림/, /아이스크림/, /아이스크림/, /아이스크림/],
  }
  for (const truth of ['held', 'tease', 'relay']) for (const first of [0, 1, 2]) for (const follow of [0, 1, 2]) for (const letter of [0, 1, 2]) {
    const s = family(71 + count, 1, count % 2)
    const second = count % 4
    s.temper = { ...s.temper, detail: second === 0, competitive: second === 1 }
    if (second === 2) s.flags.phone = true
    s.truths = { cut: truth }
    const opening = scene(s, 28, 'w-cut-open', first)
    const key = s.flags.cutKeepsake
    openings.add(key)
    const pattern = marks[key]
    assert(pattern, String(key))
    assert.match(opening.text, pattern[0])
    const u = resume(s)
    const next = scene(u, 29, first === 2 ? 'w-cut-mom' : 'w-cut-mart', follow)
    if (first !== 2) assert.match(next.text, first === 0 ? /옆에만 있어/ : /놀지 말라며/)
    else assert.doesNotMatch(next.result.then, /또 싸웠어/)
    assert.match(scene(u, 29, 'w-trip-rain', undefined, 1).text, pattern[1])
    const z = resume(u)
    const writing = scene(z, 29, 'w-cut-note', letter, 2)
    assert.match(writing.text, first === 2
      ? [/엘리베이터/, /말하지 말랬잖아/, /전화하지 말고/][follow]
      : [/장난이래|다 들었어|아니라고/, /지나갔잖아/, /악수/][follow])
    const sent = letter === 1 || (letter === 0 && truth !== 'tease')
    assert.equal(!!z.flags.cutSent, sent)
    for (const last of [0, 1, 2]) {
      const w = resume(z)
      scene(w, 30, sent ? 'w-cut-answer' : 'w-cut-move', last)
      for (const end of ['good', 'bad']) {
        const again = resume(w)
        const view = scene(again, 31, 'w-cut-' + end, 0)
        const word = e.endWords.of(again, 'cut', end).text
        assert.equal(word.includes('번호'), end === 'good' && key === 'phone')
        if (end === 'good' && key !== 'phone') assert.match(word, pattern[0])
        assert.match(view.text, pattern[end === 'good' ? 2 : 3])
        if (end === 'good') {
          assert.equal(view.text.includes('못 가게'), sent && last === 2)
          if (truth === 'relay') assert.equal(view.text.includes('놀이터에서 전화'), sent && last === 0)
          if (truth === 'tease') assert.equal(view.text.includes('네 목소리 따라'), !sent)
        } else if (truth === 'tease') {
          assert.equal(view.text.includes('끝내 미안하다는 말을 못'), !sent)
        } else if (truth === 'relay') {
          assert.equal(view.text.includes('답까지 받고도'), sent && last === 2)
        }
      }
      count++
    }
  }
  assert.equal(openings.size, 4)
  const old = family()
  old.affair = { id: 'cut', heat: 60, from: 112 }
  assert.doesNotMatch(scene(old, 29, 'w-trip-rain').text, /팔찌|주먹|아이스크림|걔한테/)
  assert.doesNotMatch(scene(old, 30, 'w-cut-bad').text, /팔찌|주먹|아이스크림|폰/)
  assert.doesNotMatch(e.endWords.of(old, 'cut', 'good').text, /번호|팔찌|손등|아이스크림/)
  assert.doesNotMatch(e.diaryPages.cut.good, /걔가 장난이라고/)
  assert.doesNotMatch(e.diaryPages.cut.bad, /폰|문자/)
  assert.doesNotMatch(scene(family(), 28, 'w-cut-own', 0).result.then, /문자|톡/)
  console.log('통과 · 절교하던 날의 네 가지 모습, 부모 대응과 편지 ' + count + '가지, 화해·멀어짐과 예전 저장')
}

// 부모가 고른 휴가가 같아도, 서로 다른 아이와 지낸 금요일과 한 해 뒤 꺼내 온 물건이 달라야 한다.
{
  const days = new Map()
  for (let seed = 1; seed < 90; seed++) {
    const s = family(seed, seed % 2, seed % 3 === 1 ? 1 : 0)
    const open = scene(s, 25, 'ho-w-reasons')
    if (days.has(open.title)) continue
    const memory = []
    for (const index of [0, 1, 2]) {
      const z = resume(s)
      const result = scene(z, 25, 'ho-w-reasons', index).result
      assert(z.due.some((d) => d.id === 'ho-back-w-reasons'))
      const saved = resume(z)
      saved.turn = 26
      saved.week = 1
      const line = e.afterLine(saved)
      assert(line && line.pick === result.say, result.say)
      const held = resume(saved)
      delete held.flags.springPick
      const next = scene(held, 37, 'ho-back-w-reasons')
      if (index === 0) {
        const [day, after, year] = {
          list: [/영화/, /여섯째/, /영화/], menu: [/밥솥|밥부터/, /김밥/, /김밥/],
          show: [/인형/, /초대장/, /인형/], clock: [/시간표/, /시간표/, /시간표/],
        }[z.flags.freeFriday]
        assert.match(result.then, day)
        assert.match(line.text, after)
        assert.match(next.text, year)
        memory.push(result.then, line.text, next.text)
      } else {
        assert.match(next.text, index === 1 ? /반차/ : /창밖 사진/)
        assert.doesNotMatch(next.text, /낮 영화|맨 앞자리|밥을 안쳤|온종일 놀았던/)
      }
    }
    days.set(open.title, memory)
  }
  for (let i = 0; i < 3; i++) assert.equal(new Set(Array.from(days.values(), (r) => r[i])).size, 4)
  const old = family()
  old.flags.springPick = 0
  assert.match(scene(old, 37, 'ho-back-w-reasons').text, /영화/)
  delete old.flags.springPick
  assert.doesNotMatch(scene(old, 37, 'ho-back-w-reasons').text, /영화|반차|창밖/)
  console.log('통과 · 학교가 쉬는 날 아이의 부탁 넷, 집에 남은 사람과 한 달 뒤, 이듬해의 초대')
}

// 간식을 사 준 사실과 앞으로 안 사겠다고 약속한 것은 다르다. 키우는 고양이도 잊으면 안 된다.
{
  const scenes = new Set()
  for (let seed = 1; seed < 90; seed++) {
    const s = family(seed, seed % 2, seed % 3 === 0 ? 0 : 1)
    const open = scene(s, 25, 'ho-r-treat')
    if (scenes.has(open.title)) continue
    scenes.add(open.title)
    for (const i of [0, 1, 2]) {
      const z = resume(s)
      const { result } = scene(z, 25, 'ho-r-treat', i)
      const saved = resume(z)
      const pick = scene(saved, 27, 's-gacha')
      assert.match(pick.text, /애들 간식/)
      assert.doesNotMatch(pick.text, /안 사 준다더니|열쇠고리라도/)
      const back = scene(saved, 31, 'ho-back-r-treat')
      const who = { seat: /컵라면/, change: /자기 과자/, coupon: /쿠폰/, last: /울던/ }[z.flags.snackFriend]
      assert.match(back.text, [/꽈배기/, /피자/, who][i], result.then)
    }
  }
  assert.equal(scenes.size, 4)
  for (const i of [0, 1, 2]) {
    const s = family()
    scene(s, 25, 'ho-r-treat', 2)
    scene(s, 27, 'a-cat', i)
    const next = scene(resume(s), 28, 's-gacha')
    assert.equal(next.text.includes('우리 집 진짜'), i === 0)
    if (i === 0) assert.match(next.text, /기계에 그려진 회색 고양이 열쇠고리/)
    assert.doesNotMatch(next.text, /열쇠고리라도/)
  }
  assert.doesNotMatch(scene(family(), 24, 's-gacha').text, /우리 집 진짜|간식/)
  console.log('통과 · 간식 사 준 날 네 가지와 빈손으로 가는 날, 약속과 고양이 입양 여부')
}

// 톡으로 받은 부탁에 맞게 화상 통화를 한다. 다른 날에는 그날 부모가 해 준 일만 돌아온다.
{
  const calls = new Set()
  for (let seed = 1; seed < 80; seed++) {
    const s = family(seed, seed % 2, seed % 3 ? 0 : 1)
    const open = scene(s, 25, 'ho-w-rice')
    assert.equal(open.form, 'chat')
    assert.equal(open.lines.length, 4)
    const chat = open.lines.flat().join(' ')
    assert(!/[{}]|undefined/.test(chat))
    assert.equal(open.lines[1][0], '나')
    const [question, response] = [[/수저/, /숟가락/], [/밥솥/, /밥 먹자/], [/손등/, /카메라에 손/], [/몇 분/, /타이머/]].find(([q]) => q.test(chat))
    if (calls.has(question.source)) continue
    calls.add(question.source)
    for (const i of [0, 1, 2]) {
      const z = resume(s)
      const { result } = scene(z, 25, 'ho-w-rice', i)
      assert.match(result.then, [/진밥/, response, /열 시/][i])
      const memory = scene(resume(z), 33, 'ho-back-w-rice')
      assert.match(memory.text, [/진밥/, /영상 통화/, /열 시/][i])
      if (i !== 1) assert.doesNotMatch(memory.text, /영상 통화/)
    }
  }
  assert.equal(calls.size, 4)
  console.log('통과 · 태블릿으로 온 톡 네 편, 저녁 약속 셋과 다음 식탁')
}

// 비밀을 털어놓는 아이가 겪은 일과 어른을 대하는 태도가 다음 학기에도 이어진다.
{
  const first = [
    ['ho-w-reasons', 2, /창밖 사진/, [/창문/, /커튼/, /코를/]],
    ['ho-w-rice', 2, /밥그릇에 이름/, [/다리야/, /범인이/, /이불/]],
    ['ho-w-reasons', 0, /깜깜한/, [/거실 불/, /작은 전등/, /화장실/]],
    ['ho-w-rice', 1, /달리기/, [/열림 단추/, /층수/, /횡단보도/]],
    [null, 0, /인사 연습/, [/대답/, /인사/, /전화/]],
  ]
  for (const [k, [id, p, word, reactions]] of first.entries()) for (let i = 0; i < 3; i++) {
    let s = family(771 + k, i % 2, k % 2)
    if (id) scene(s, 25, id, p)
    s = resume(s)
    Object.assign(s.temper, { competitive: k === 3, social: k === 2 })
    const one = scene(s, 33, 'h-secret', i)
    assert.equal(one.result.place, ['living', 'room', 'room', 'door', 'door'][k])
    assert.equal(one.result.who, i === 1 ? 'family' : 'me')
    assert(!one.result.learned && !one.picks.some((p) => p.like || p.hidden))
    const changes = Object.fromEntries(one.result.moved)
    if (i === 1) {
      assert(changes.신뢰 < 0 && !changes.다른신뢰)
    } else {
      assert(!changes.부부 && !changes.성실 && !changes.피로)
      assert(changes.신뢰 > 0 && changes.스트레스 < 0)
    }
    assert.match(one.text, word)
    assert.doesNotMatch(one.text, /저번에도|이번엔 진짜|차례야/)
    assert.match(one.result.then, reactions[i])
    s = resume(s)
    const next = scene(s, 69, 'h-secret', (i + 1) % 3)
    assert.equal(next.result.place, 'kitchen')
    assert.match(next.text, [/저번에도/, /이번엔 진짜/, /차례야/][i])
    assert.match(next.text, /운동장/)
    const teen = scene(resume(s), 105, 'h-secret', i)
    assert.equal(teen.result.place, 'kitchenNight')
    assert.match(teen.text, [/저번에도/, /이번엔 진짜/, /차례야/][(i + 1) % 3])
    assert.doesNotMatch(teen.text + teen.result.then, /지어낸|지금 회사|시험 시간/)
    const again = scene(resume(s), 126, 'h-secret', i)
    assert.doesNotMatch(again.text + again.result.then, /점수가 왜|못 봤|망했/)
  }
  const s = family()
  Object.assign(s, { 신뢰: 90, turn: 30 })
  s.streak.good = 5
  const fits = e.storyOf('h-secret').crisis
  assert(fits(s))
  s.flags.separate = true
  assert(!fits(s))
  delete s.flags.separate
  Object.assign(s, { turn: 124, repeatMode: 3 })
  assert(!fits(s))
}
console.log('통과 · 아이가 털어놓은 비밀 다섯 가지와 지난 약속, 중학교·고등학교·재수 때의 말')

// 부모가 냉장고의 하트를 옮겼으면 처음 붙인 칸이 아니라 지금의 일곱 칸을 읽는다.
{
  const kids = new Set()
  for (let seed = 1; seed < 200 && kids.size < 8; seed++) {
    const s = family(seed, seed % 2, seed % 3 === 0 ? 0 : 1)
    const view = scene(s, 25, 'a-chart', 2, 1)
    kids.add(view.result.then)
  }
  assert.equal(kids.size, 8, '아이들이 대학교 지도에서 먼저 찾아본 것')
  for (let i = 0; i < 3; i++) {
    const s = family(710 + i)
    const day = scene(s, 25, 'a-chart', i, 1)
    const picked = s.magnet
    assert.equal(picked, [6, 4, 2][i])
    for (let n = 0; n < 7; n++) {
      const home = resume(s)
      const a = home.after.find((x) => x.id === 'a-chart')
      Object.assign(home, { turn: Math.floor(a.at / 4), week: a.at % 4, magnet: n })
      if (i === 2) {
        home.affair = { id: 'moms', heat: 20, from: e.weekNo(home) }
        assert.equal(e.afterLine(home), null)
        home.affair = null
      }
      const line = e.afterLine(home)
      assert.equal(line.pick, day.result.say)
      if (n !== picked) {
        assert(line.text.includes('‘' + e.rungs[n][0] + '’'), line.text)
        assert.doesNotMatch(line.text, /목표를 왜 이렇게 낮게/)
      } else assert.match(line.text, [/맨 위 칸/, /제자리에/, /목표를 왜/][i])
      assert.equal(home.magnet, n)
    }
  }
}
console.log('통과 · 여덟 아이가 대학 지도에서 본 것과 하트를 다시 붙인 21가지, 학부모 모임과의 충돌')

// 사진을 직접 내려 달라고 한 날, 이미 지운 날, 신문에서 빼 달라고만 한 날을 헷갈리지 않는다.
{
  let count = 0
  for (const truth of ['self', 'made', 'both']) for (const first of [0, 1, 2]) for (const next of [0, 1, 2]) {
    const s = family(812 + first, first % 2, next % 2)
    s.truths = { meme: truth }
    scene(s, 57, 'w-meme-open', first)
    const changed = scene(s, 57, 'w-meme-new', next, 2)
    if (next === 1) assert([0, 2].every((n) => s.affair.got.includes(n)))
    if (next === 2 && truth === 'both') assert.match(changed.result.then, /사진부터 지웠다/)
    for (const last of [-1, 0, 1, 2]) {
      const home = resume(s)
      if (last >= 0) {
        const paper = scene(home, 58, 'w-meme-last', last)
        assert.equal(paper.text.includes('선생님이 말씀하신 뒤로'), next === 1, paper.text)
        if (next === 0) assert.match(paper.text, /그만 쓰자고/)
        if (next === 1) assert.doesNotMatch(paper.text, /선생님은.*모르신|자기는 아니라고/)
      }
      for (const ending of ['good', 'bad']) {
        const z = resume(home)
        const id = 'w-meme-' + ending
        const { text, picks } = scene(z, 58, id, null, 2)
        scene(z, 58, id, picks.find((p) => !p.why).i, 2)
        if (truth === 'self') {
          if (next === 0) assert.match(text, /그날 알았다고|알았어/, text)
          else if (last === 1) assert.match(text, /신문/, text)
          if (next === 0 || last === 1) assert.doesNotMatch(text, /말을 못|싫어하는 줄도 모르고|한 번도 안 올라/)
        } else if (truth === 'both') {
          if (next === 1) assert.match(text, /선생님 앞에서/, text)
          if (next === 2) assert.match(text, /다음 날/, text)
          if (next !== 0) assert.doesNotMatch(text, /그걸 지우고|네가 먼저 내리라고/)
        } else if (ending === 'good' && first === 1) assert.match(text, /전화해서 내린/)
        count++
      }
      if (next === 1 || last === 1) {
        delete home.storyAnswers
        delete home.affair.says
        if (truth === 'self' && last === 1 && next !== 0) assert.match(scene(resume(home), 58, 'w-meme-bad').text, /신문/)
        // 반 신문에 보낸 말은 옛 저장에서 일기마저 없으면 알 수 없다. 못 했다고 단정하지 않는다.
        home.log = home.album = []
        const past = scene(resume(home), 58, 'w-meme-bad').text
        if (truth === 'both' && next === 1) assert.match(past, /선생님 앞에서/)
        if (truth === 'self' && last === 1 && next !== 0) assert.doesNotMatch(past, /말을 못|말하지 못|거절한 적이|싫어하는 줄도 모르고/, past)
      }
    }
  }
  assert.equal(count, 216)
  console.log('통과 · 단톡방 사진을 만든 경위와 아이가 쓴 말, 반 신문, 예전 저장까지 ' + count + '가지')
}

{
  const days = new Set(), rides = new Set(), photos = new Set()
  const lines = {
    gate: [/문지기/, /비밀번호/, /문지기/],
    crown: [/왕관/, /왕관/, /왕관/],
    last: [/모퉁이/, /일곱 바퀴/, /일곱 바퀴/],
    phone: [/사랑한다고/, /사랑합니다/, /사장님/],
    photo: [/네 컷/, /눈을 감고/, /눈을 감고/],
    note: [/하트가 세 개/, /하트가 하나/, /하트/],
    rabbit: [/토끼/, /토끼/, /토끼/],
    fence: [/잘 가라고/, /잘 가랑/, /잘 가라고/],
  }
  for (let k = 0; k < 64; k++) {
    const z = family(5388 + k * 13, k % 2, (k >> 1) % 2)
    const outing = k % 4 === 0 ? 0 : k % 4 === 1 ? 2 : 1
    scene(z, 38, 'v-lastday', outing)
    const { text, result } = scene(z, 46, 'a-assign', 0, 3)
    // 이름이나 조사만 달라도 다른 반응으로 세지 않는다.
    if (outing === 1) {
      assert.match(text, /네 컷/)
      photos.add(e.storyOf('a-assign').text(z))
    }
    assert.match(result.then, /벨/)
    rides.add(e.storyOf('a-assign').pick[0].then(z))
    for (const kind of ['plain', 'call', 'draw', 'part', 'cut', 'note']) {
      const s = resume(z)
      if (kind === 'call') scene(s, 46, 's-order', 0)
      if (kind === 'draw') scene(s, 46, 's-gacha', 0)
      if (kind === 'note') {
        delete s.flags.kidsOut
        delete s.flags.kidsRide
        delete s.flags.kidsHouse
        scene(s, 46, 's-spelling', k % 3)
      }
      if (kind === 'part') e.partNow(s)
      if (kind === 'cut') s.affair = { id: 'cut', heat: 30, turns: [], truth: 'held', clues: [] }
      const { result } = scene(s, 47, 'a-graduation', 2, 1)
      const w = s.flags.gradWalk
      assert(lines[w], w)
      days.add(w)
      assert.match(result.then, lines[w][0], w)
      if (kind === 'cut') assert.equal(w, 'fence')
      if (kind === 'note') assert.equal(w, 'note')
      if (kind === 'part') assert.notEqual(w, 'photo')
      for (const change of [true, false]) {
        const home = resume(s), a = home.after.find((x) => x.id === 'a-graduation')
        home.affair = null
        home.turn = Math.floor(a.at / 4)
        assert(home.turn >= 48)
        home.week = a.at % 4
        if (change) e.partNow(home)
        const later = e.afterLine(home, (x) => x.id === a.id)
        assert(later && later.pick === result.say, w)
        if (w === 'photo' && change) {
          assert.doesNotMatch(later.text, /교복/)
          assert(!later.text.includes(e.buddyName(home)))
        } else assert.match(later.text, lines[w][1])
        // 일기는 졸업할 때 남긴 물건을 본다. 그 뒤 성격이나 단짝이 달라져도 다시 고르지 않는다.
        const page = e.recall.days({ origin: { name: home.name, family: home.family }, diaryDates: e.recall.datesOf(home), diaryWays: e.recall.dayWays(home) })
          .find((r) => r.key === 'day/a-graduation')
        assert.match(page.text, lines[w][2])
        assert(!/[{}]|undefined|NaN/.test(page.text + later.text))
      }
    }
  }
  assert.equal(days.size, 8)
  assert.equal(rides.size, 8)
  assert.equal(photos.size, 8)
  console.log('통과 · 중학교 배정 뒤 버스 여덟 길과 졸업식 오후 여덟 가지, 저장·절교·새 단짝 뒤의 대사와 일기 768건')
}

{
  const answers = new Set()
  let checked = 0
  for (const turn of [30, 33, 34, 41]) for (const i of [0, 1, 2]) {
    for (const each of [null, ...e.fundSteps]) for (const cash of [-20, 1000]) for (const changeAfter of [false, true]) {
      const s = firstFace(family(500 + checked++, turn % 2, i % 2), 'u-open')
      s.현금 = cash
      const opened = scene(s, turn, 'u-open', i, 2)
      assert.equal(s.대학통장, 0)
      assert.doesNotMatch(opened.result.then, /넣고 왔다|입금했다/)
      if (i === 1) answers.add(e.storyOf('u-open').pick[i].then(s))
      if (!changeAfter && each != null) e.openFund(s, each)
      const first = e.fundSaving(s)
      e.fundMonth(s, first)
      if (changeAfter && each != null) e.openFund(s, each)
      const z = resume(s), a = z.after.find((x) => x.id === 'u-open')
      assert.equal(z.대학통장, first + (turn === 34 ? 10 : Math.round((turn === 33 ? 0.026 : 0) * first)))
      z.turn = Math.floor(a.at / 4)
      z.week = a.at % 4
      const back = e.afterLine(z, (x) => x.id === 'u-open')
      assert(back && back.pick === opened.result.say)
      assert.doesNotMatch(back.text, /두 번째|[{}]|undefined|NaN/)
      if (z.대학통장 > 0) {
        assert(back.text.includes(z.대학통장 + '만 원'), back.text)
        assert.doesNotMatch(back.text, /아직 0원|비어 있/)
      } else assert.doesNotMatch(back.text, /찍혔다|세뱃돈|모였다/)
      if (turn === 34) assert.match(back.text, /세뱃돈/)
    }
  }
  assert.equal(answers.size, 8)
  console.log('통과 · 여덟 아이의 대학 통장과 ' + checked + '가지 월말 정산·수첩 변경·세뱃돈·미납 뒤의 대사')
}

{
  // 같은 일이 다른 이름으로 다음 주에 잡히거나 뒤에 다시 오지 않는다.
  for (const pair of [['s-holiday', 'h-info-1'], ['s-recorder', 'a-recorder']]) for (const id of pair) {
    const other = pair.find((x) => x !== id)
    const z = family()
    z.turn = 31
    const story = e.storyOf(id)
    const draw = (s) => e.hearts.small(s, [], (x) => x.id === id, true)
    assert(!e.twinMet(z, story))
    if (story.small) assert.equal(draw(z), id)
    z.queue = [{ kind: 'story', id: other, week: 3 }]
    assert(e.twinMet(z, story))
    if (story.small) assert.equal(draw(z), '')
    z.queue = []
    z.seen[other] = 28
    assert(e.twinMet(resume(z), story))
    if (story.small) assert.equal(draw(resume(z)), '')
  }
  for (const phone of ['', 'phone', 'folder']) {
    const s = family()
    if (phone) s.flags[phone] = true
    assert.equal(scene(s, 31, 's-holiday').text.includes('모르는 번호'), !phone)
  }
  console.log('통과 · 공휴일 등교와 리코더 두 가지씩, 어느 쪽이 먼저 와도 대기 중과 저장 뒤 중복 방지')
}
{
  const voices = new Set()
  const cues = {
    camera: [/영상 통화/, /도시락/],
    clock: [/몇 시/, /기다릴게/],
    photo: [/숙제 물어보지/, /숙제는/],
    light: [/현관 불/, /현관 불/],
    noise: [/떠드는 소리/, /설거지/],
  }
  const late = e.forks.book.find((f) => f.id === 'late5')
  for (let k = 0; k < 32; k++) for (const [before, i] of [['ho-w-rice', 0], ['ho-w-rice', 1], ['ho-w-rice', 2], ['ho-w-reasons', 2], ['', 0]]) {
    const s = family(140 + k, k % 2, (k >> 1) % 2)
    if (before) scene(s, 25, before, i)
    const z = resume(s)
    z.turn = 33
    z.queue = []
    assert(late.if(z))
    const { text, result } = scene(z, 33, 'm-sitter', 2)
    const key = z.flags.supperCall
    assert(cues[key])
    voices.add(key)
    if (before === 'ho-w-rice') {
      assert.match(text, [/잠들었던/, /태블릿/, /열 시/][i])
      if (i) assert.equal(key, i === 1 ? 'camera' : 'clock')
    } else if (before) assert.equal(key, 'photo')
    assert.match(result.then, cues[key][0])
    const home = resume(z)
    const after = home.after.find((q) => q.id === 'm-sitter')
    home.turn = Math.floor(after.at / 4)
    home.week = after.at % 4
    // 뒤에 수첩을 고치거나 첫 봄 기록이 없어져도 방금 나눈 통화가 바뀌지 않는다.
    home.style = {}
    home.storyAnswers = {}
    const line = e.afterLine(home, (x) => x.id === 'm-sitter')
    assert(line && line.pick === result.say)
    assert.match(line.text, cues[key][1])
    assert(!/[{}]|undefined|NaN/.test(result.then + line.text))
  }
  assert.equal(voices.size, 5)
  for (const chosen of [0, 1, 2]) {
    const s = family(500 + chosen)
    s.현금 = 500
    scene(s, 30, 'm-sitter', chosen)
    const z = resume(s)
    z.turn = 32
    assert(!late.if(z))
    assert(!e.storyOf('h-work-1').crisis(z))
    z.turn = 33
    assert(late.if(z))
    z.forks = { late5: { i: chosen, turn: 33 } }
    assert(e.supperPlans.late(z))
    z.turn = 35
    assert(!e.storyOf('m-sitter').if(z))
    z.turn = 36
    assert(!e.supperPlans.late(z))
  }
  console.log('통과 · 저녁 통화 다섯 가지와 첫 봄의 선택, 저장 후 이어지는 대화 160가지, 석 달간 저녁 돌봄과 퇴근 약속')
}

{
  const cues = {
    rice: [/진밥/, /밥물/],
    video: [/영상 통화/, /거치대/],
    menu: [/김을 자른다/, /단골/],
    show: [/인형들/, /공연표/],
    clock: [/여덟 시/, /십 분/],
    team: [/별명/, /일등/],
    quiet: [/낮에 있었던/, /체육 시간|안 자지/],
  }
  const routes = new Set()
  for (let k = 0; k < 32; k++) for (const id of ['ho-w-rice', 'ho-w-reasons']) for (const i of [0, 1, 2]) {
    const s = family(973 + k, k % 2, (k >> 1) % 2)
    scene(s, 25, id, i)
    const z = resume(s)
    z.현금 = 500
    const { result } = scene(z, k % 2 ? 30 : 33, 'm-sitter', 0, 3)
    const route = z.flags.supperCare
    assert(cues[route])
    routes.add(route)
    if (id === 'ho-w-rice') assert.equal(route, ['rice', 'video', 'clock'][i])
    else if (!i && z.flags.freeFriday !== 'list') assert.equal(route, z.flags.freeFriday)
    else assert(['team', 'quiet'].includes(route))
    assert.match(result.then, cues[route][0], route)
    const home = resume(z)
    home.storyAnswers = {}
    home.flags.freeFriday = ''
    home.temper.social = !home.temper.social
    const after = home.after.find((q) => q.id === 'm-sitter')
    home.turn = Math.floor(after.at / 4)
    home.week = after.at % 4
    const line = e.afterLine(home, (x) => x.id === 'm-sitter')
    assert(line && line.pick === result.say)
    assert.match(line.text, cues[route][1], route)
    assert(!/[{}]|undefined|NaN/.test(line.text))
  }
  assert.equal(routes.size, 7)
  for (let week = 0; week < 4; week++) for (let i = 0; i < 3; i++) {
    const s = family()
    s.현금 = 500
    scene(s, 30, 'm-sitter', i, week)
    const z = resume(s)
    z.queue = []
    for (let gap = 0; gap < 14; gap++) {
      z.turn = 30 + Math.floor((gap + week) / 4)
      z.week = (gap + week) % 4
      assert.equal(e.supperPlans.care(z), gap < 12)
    }
  }
  console.log('통과 · 저녁을 맡긴 192집에서 첫 봄과 다음 저녁 일곱 가지, 석 달 약속 시작 주와 만료 주')
}

{
  const when = (s, t, week = 0) => Object.assign(s, { turn: t, week, queue: [] })
  const lead = e.storyOf('f-leader'), helper = e.storyOf('m-sitter')
  const late = e.forks.book.find((f) => f.id === 'late5')
  const replies = new Set()
  for (let i = 0; i < 3; i++) for (let k = 0; k < 24; k++) {
    const s = family(5571 + k * 13, k % 2, (k >> 1) % 2)
    s.현금 = 1000
    scene(s, 38, 'm-sitter', i, k % 4)
    const z = when(resume(s), 40, 3)
    assert(!lead.if(z))
    z.turn = 42
    assert(lead.if(z))
    const moved = scene(z, 42, 'h-work-1', 1)
    assert.match(moved.text, [/세 달이 끝났다/, /다음 달 내 이름/, /전화하고/][i])
    assert.match(moved.result.then, [/모레/, /동그라미/, /문 좀 열어/][i])
    assert.match(moved.result.then, /15만 원/)
    assert(!lead.if(when(z, 43)))
    assert(lead.if(when(z, 45)))
    z.부부 = 90
    const accepted = scene(z, 45, 'f-leader', 2)
    assert.match(accepted.text, /복사기 옆/)
    assert.match(accepted.result.then, /김치볶음밥/)
    const next = when(resume(z), 46)
    assert(!helper.if(next))
    assert(!late.if(next))
    assert(e.supperPlans.offered(when(next, 52)))
    const note = scene(next, 53, 'f-approval', k % 3)
    assert.match(note.lines.join(' '), /김치볶음밥/)
    if (note.result.slipped) assert.match(note.result.then, /내 몫으로 남겨 놓은 김치볶음밥/)
    assert.equal(next.현금, 1000 + [-270, -90, 0][i] - 15 - [2, 1, 0][k % 3])
    replies.add(k % 3 + '/' + !!note.result.slipped)
    const apart = resume(z)
    apart.flags.separate = true
    assert(!scene(apart, 53, 'f-approval').lines.join(' ').includes('김치볶음밥'))
    assert(!e.supperPlans.offered(when(next, 56)))
  }
  assert.equal(replies.size, 4)
  const s = family(6107)
  when(s, 42)
  s.queue.push({ kind: 'story', id: 'm-sitter', week: 3 })
  assert(!lead.if(s))
  s.queue[0].id = 'f-leader'
  assert(e.supperPlans.offered(s) && !helper.if(s) && !late.if(s))
  s.queue = []
  s.부부 = 88
  scene(s, 25, 'ho-w-rice', 1)
  scene(s, 33, 'ho-back-w-rice', 1)
  const alone = scene(s, 39, 'f-leader', 0)
  assert.match(alone.text, /당번표/)
  assert(!scene(resume(s), 47, 'f-approval').lines.join(' ').includes('김치볶음밥'))
  console.log('통과 · 저녁 당번표와 퇴근 약속, 팀장 제안, 8개월 뒤 아이 메모와 실제 잔액 72건')
}

{
  const choices = [0, 1, 2]
  let count = 0
  for (const cause of ['ours', 'next', 'baby']) for (const first of choices) {
    const s = family(505 + count, first % 2, cause === 'baby' ? 0 : 1)
    s.truths = { floor: cause }
    s.area = 0
    const open = scene(s, 28, 'w-floor-open', first)
    if (!first) assert.match(open.result.then, { ours: /뛰어내리고/, next: /책을 보고/, baby: /숙제/ }[cause])
    for (const early of [false, true]) for (const note of choices) for (const lift of choices) for (const visit of choices) {
      const z = resume(s)
      if (early) scene(z, 28, 'w-floor-hurt-them', visit, 1)
      const letter = scene(z, 28, 'w-floor-note', note, 2)
      assert.equal(letter.text.includes('의자 발에 고무'), early && visit === 1 && cause === 'ours')
      const elevator = scene(z, 29, 'w-floor-lift', lift)
      if (cause === 'baby' && lift === 1 && (!note || (early && visit === 1))) {
        assert.match(elevator.result.then, /아기 울음소리/)
        assert(!elevator.result.then.includes('왜 못 주무시는지'))
      }
      for (const kid of choices) {
        const child = resume(z)
        const tiptoe = scene(child, 29, 'w-floor-hurt-me', kid, 1)
        assert.doesNotMatch(tiptoe.text + tiptoe.result.then, /물어보지도|먼저 안 물어본|여덟 시까지|슬리퍼도 샀다/)
        if (cause !== 'baby' || first !== 0) assert(!tiptoe.text.includes('숙제하고'))
        if (first === 0 && !early && note !== 0 && lift === 2)
          assert.match(tiptoe.text, { ours: /내 방에서 소리/, next: /책 보고/, baby: /숙제하고/ }[cause])
        if (lift === 1 && kid === 1) assert.match(tiptoe.result.say, /열 시 뒤에도/)
        if (!early) {
          const door = scene(child, 29, 'w-floor-hurt-them', visit, 3)
          assert.doesNotMatch(door.text, /듣지도 않/)
          if (visit === 1) assert.match(door.result.then, { ours: /의자 발/, next: /벽 너머/, baby: /아기가 울고/ }[cause])
        }
        for (const end of ['good', 'bad']) {
          const home = resume(child)
          const facts = e.floorRecord(home)
          assert.equal(facts.open, first)
          assert.equal(facts.note, note)
          assert.equal(facts.lift, lift)
          assert.equal(facts.rubber, visit === 1 && cause === 'ours')
          const closed = scene(home, 30, 'w-floor-' + end).text
          assert.match(closed, { ours: /의자|매트/, next: /옆집.*운동 기구/, baby: /아기|외손주/ }[cause])
          if (cause === 'baby' && (lift === 0 || note === 0 || visit === 1)) assert.doesNotMatch(closed, /진작 알았으면|경비 아저씨/)
          if (cause !== 'ours') assert.doesNotMatch(closed, /의자 발|고무를 끼/)
          count++
        }
      }
    }
  }
  console.log('통과 · 아랫집 인터폰 세 가지 원인과 방문을 열어 본 날, 매트·합의·아래층 방문 순서와 두 결말 ' + count + '건')
}

// 휴가, 교대, 혼자 있던 날은 같은 종이를 돌려줘도 다른 기억이다. 그때의 표와 메뉴를 잘못 빌리지 않는다.
{
  const next = 'ho-back-w-reasons', voices = [new Set(), new Set()]
  const cues = { list: /이유 다섯/, show: /인형/, menu: /김밥 메뉴/, clock: /시간표/ }
  for (const [seed, kid] of Object.entries({
    832: { social: true, order: true, competitive: true },
    833: { social: true, order: true, competitive: false },
    834: { social: true, order: false, fresh: true },
    835: { social: true, order: false, fresh: false },
    836: { social: false, detail: true, competitive: true },
    837: { social: false, detail: true, competitive: false },
    838: { social: false, detail: false, reason: true },
    839: { social: false, detail: false, reason: false },
  })) for (const first of [0, 1, 2]) for (const later of [0, 1]) for (const cell of [false, true]) {
    const s = family(+seed, +seed % 2, +cell)
    Object.assign(s.temper, kid)
    const { result: friday } = scene(s, 25, 'ho-w-reasons', first)
    const home = resume(s)
    delete home.flags.springPick
    home.flags.phone = cell
    const { result, text: intro } = scene(home, 37, next, later)
    const then = result.then
    voices[later].add(then)
    assert.match(then, later ? /키를 속인/ : /설거지.*물소리보다 작게 이름/)
    if (first === 0 && later) assert.match(then, cues[s.flags.freeFriday])
    if (first === 1) {
      assert.match(friday.then, /선수 교체/)
      assert.match(then, /선수 교체/)
    }
    if (first === 2) {
      const [atHome, paper] = {
        show: [/관객들 잠듦/, /공연표/], menu: [/신메뉴/, /점심 메뉴/],
        list: [/늦잠/, /이유를 적었던/], clock: [/빈칸/, /시간표/],
      }[s.flags.freeFriday]
      assert.match(friday.then, atHome)
      assert.match(friday.then, /사진.*창밖.*언제 와/)
      assert.match(intro, /창밖 사진/)
      assert.match(intro, paper)
      assert.match(then, later ? /사진/ : /창밖/)
    }
    if (first !== 0) assert.doesNotMatch(then, /인형|김밥|시간표|다섯 가지/)
    const z = resume(home), after = z.after.find((q) => q.id === next)
    z.turn = Math.floor(after.at / 4)
    z.week = after.at % 4
    const line = e.afterLine(z, (x) => x.id === next)
    assert.equal(line?.pick, result.say)
    assert.match(line.text, !later ? /설거지/ : cell ? /문자.*제비뽑기/ : /종이쪽지.*제비뽑기/)
  }
  for (const set of voices) assert(set.size >= 6)
  console.log('통과 · 학교가 쉬던 금요일부터 첫사랑 고백까지 8명 × 3가지 선택 × 2가지 응답 × 휴대폰 유무')
}

// 좋은 결말도 비용을 내거나 그 대답을 몇 달 뒤 다시 물으면 두 가지 모두 보인다.
{
  const families = ['party', 'copy', 'punch', 'vote', 'breakup', 'notes', 'floor', 'group', 'parttime', 'debt', 'lend', 'moms']
  for (let n = 0; n < 8; n++) {
    const s = family(137 + n, 1, n % 2)
    s.체력 = 100
    s.현금 = 2000
    for (const id of families) {
      const story = e.storyOf('w-' + id + '-good')
      assert.equal(e.shownOnly(s, story), -1, story.id)
      const view = scene(s, 39, story.id)
      assert.equal(view.picks.length, story.pick.length, story.id)
      assert(view.picks.every((p) => !p.why), story.id)
    }
    for (const group of Object.values(e.affairs)) {
      const story = e.storyOf(group.good)
      if (!story || e.shownOnly(s, story) < 0) continue
      assert(!story.keepAnswer)
      for (const p of story.pick) assert.doesNotMatch(p.fx || '', /(?:현금|대학통장)-/, story.id)
    }
    assert(e.shownOnly(s, e.storyOf('w-ai-good')) >= 0)
  }
  console.log('통과 · 돈이나 다음 약속이 걸린 열두 가지 마무리에서 같은 집도 양쪽을 고를 수 있다')
}

// 필통을 먼저 산 사람, 버린 필통, 주말에 같이 산 것과 내일 다시 들고 갈 것이 뒤섞이지 않아야 한다.
{
  const choices = [0, 1, 2], openings = new Set(), snacks = new Set(), voices = new Set()
  let count = 0
  for (const cause of ['they', 'ours', 'both']) for (const first of choices) for (const kid of choices) for (const friend of choices) {
    const s = family(784 + count, 1, count % 3 === 0 ? 0 : 1)
    s.truths = { copy: cause }
    const age = (first + kid + friend) % 2 === 0 ? 27 : 53
    scene(s, age, 'w-copy-open', first)
    openings.add(e.pencilCase.open(s))
    const hurt = (home, before) => {
      const child = scene(home, age + (before ? 0 : 1), 'w-copy-hurt-me', kid, before ? 1 : 3)
      if (kid === 0) assert.doesNotMatch(child.result.then, /두 달 모았/)
      if (first === 2) assert.match(child.text, /웃었/)
      if (first === 1) assert.match(child.text, /처음에 쓰던/)
    }
    if (first === 2) hurt(s, true)
    const gate = scene(s, age, 'w-copy-hurt-you', friend, 2)
    if (friend === 1) snacks.add(e.pencilCase.snack(s))
    if (first !== 2) assert.match(gate.text, { they: /저도 이름/, ours: /먼저 쓰던/, both: /오늘은 저/ }[cause])
    for (const bag of choices) for (const hair of choices) {
      const z = resume(s)
      const lips = scene(z, age + 1, 'w-copy-bag', bag)
      assert.equal(lips.text.includes('어묵'), friend === 1)
      assert.match(lips.text, age < 48 ? /립밤/ : /틴트/)
      if (age < 48) assert.doesNotMatch(lips.result.then, /틴트/)
      const cut = scene(z, age + 1, 'w-copy-hair', hair, 2)
      assert.equal(cut.text.includes('압수'), bag === 0)
      assert.equal(cut.text.includes('같이 고른'), bag === 1)
      if (first !== 2) hurt(z, false)
      for (const end of ['good', 'bad']) for (const i of [0, 1]) {
        const home = resume(z), money = home.현금
        const last = scene(home, age + 2, 'w-copy-' + end, i)
        const word = e.endWords.of(resume(home), 'copy', end).text
        voices.add(word)
        assert(!/[{}]|undefined|NaN|\[object Object\]/.test(word + last.text))
        if (hair === 1) assert.match(last.text, /핀/)
        else if (hair === 0 && cause === 'they') assert.match(last.text, /약속/)
        else if (kid === 1) assert.match(last.text, /고양이랑 별/)
        else if (friend === 1) assert.match(last.text, /어묵/)
        if (end === 'good' && !i) {
          assert.equal(home.현금, money - 1)
          assert.match(last.result.say, /만 원/)
          assert.match(last.result.then, /만 원 안에서/)
          assert.match(word, /천 원씩 열 번/)
        }
        if (end === 'bad' && !i) {
          assert.match(last.result.then, kid === 2 ? /버린 필통.*고무줄/ : /내일 들고 갈래/)
          assert.match(word, kid === 2 ? /고무줄/ : /갖고 갈래/)
        }
        if (kid === 2 && i === 1 && end === 'good') assert.match(last.result.then, /고무줄/)
        count++
      }
    }
  }
  assert.equal(openings.size, 4)
  assert.equal(snacks.size, 4)
  assert.equal(voices.size, 5)
  const old = family()
  assert.doesNotMatch(scene(old, 29, 'w-copy-bag').text, /어묵|교문/)
  assert.doesNotMatch(e.endWords.of(old, 'copy', 'bad').text, /고무줄|필통/)
  console.log('통과 · 같은 필통, 세 가지 속사정과 달라지는 네 아이, 두 결말과 버린 뒤의 물건, 꾸밈비와 마지막 말 ' + count + '건')
}

// 등산을 미룬 집에는 총무 얘기가 없고, 교통카드 충전과 아이가 써 버린 비상금은 중학교 때도 구별한다.
{
  const book = new Set(), bus = new Set(), msgs = new Set()
  const clues = { bird: [/곤줄박이/, /밤 한 알/, /할아버지/], food: [/오이/, /오이/, /오이/],
    time: [/몇 분/, /기록/, /천천히/], quiet: [/말 안/, /한마디/, /제일 말/] }
  for (let n = 0; n < 48; n++) {
    const s = family(454 + n, n % 2, (n >> 1) % 2)
    s.area = 0
    const z = resume(s)
    const shelf = scene(z, 26, 'z-eun-hiker', 1)
    book.add(e.mountainBus.book(z))
    assert(shelf.result.then.includes('도서관') && !z.due.some((r) => r.id === 'z-eun-hiker2'))
    const rise = scene(s, 26, 'z-eun-hiker', 0)
    const clue = clues[s.flags.hikeStart]
    assert.match(rise.text, clue[0])
    assert.match(rise.result.then, clue[1])
    assert(s.due.some((r) => r.id === 'z-eun-hiker2'))
    const home = resume(s)
    home.체력 = 88
    home.flags.phone = !!(n % 2)
    home.flags.folder = !(n % 2)
    const next = scene(home, 28, 'z-eun-hiker2', n % 3)
    assert.match(next.text, clue[2])
    assert.equal(next.text.includes('내 휴대폰을 빌려'), !(n % 2))
    assert.match(JSON.stringify(next.lines), /아홉 시.*만 원/)
    for (const i of [0, 1, 2]) {
      const x = family(354 + n)
      x.현금 = 500
      const ride = scene(x, 32, 's-fare', i)
      assert.equal(x.현금, i === 1 ? 500 : 499)
      if (i === 2) {
        assert.match(ride.result.then, /8천 원.*천 원짜리 두 장.*떡볶이/)
        bus.add(ride.result.then)
      }
      const middle = firstFace(resume(x), 's-buscard')
      middle.log = []; middle.album = []
      const later = scene(middle, 53, 's-buscard')
      assert.match(later.text, [/데리러/, /걸어온/, /떡볶이/][i])
      msgs.add(later.text)
    }
  }
  assert.equal(book.size, 4)
  assert.equal(bus.size, 3)
  assert.equal(msgs.size, 3)
  const old = family()
  assert.doesNotMatch(scene(old, 28, 'z-eun-hiker2').text, /제일 말|천천히|오이|할아버지/)
  console.log('통과 · 북한산 버스 네 아이와 산악회 공지 48집, 교통카드와 중학교 버스비 144건')
}

// 문을 잠근 학교, 단짝과의 냉전, 휴대폰을 빌려야 하는 날. 같은 아이가 다음 문장에서도 같은 사정이어야 한다.
{
  const calls = new Set(), referee = new Set(), kiosks = new Set(), praises = new Set(), notes = new Set(), pens = new Set()
  for (let n = 0; n < 64; n++) {
    const s = family(1317 + n * 9007, n % 2, (n >> 1) % 2)
    s.area = 0
    s.현금 = 900
    if (n % 4 === 1) { s.yarn = { id: 'meal', how: [] }; scene(s, 26, 'z2-meal-1', 0) }
    if (n % 4 === 2) scene(s, 25, 'ho-w-reasons', 0)
    if (n % 4 === 3) scene(s, 25, 'ho-w-reasons', 2)
    const base = resume(s)
    for (const i of [0, 1, 2]) {
      const home = firstFace(resume(base), 'h-info-1')
      home.flags.phone = !!(n & 1)
      home.flags.folder = !!(n & 4)
      home.flags.tvSold = !!(n & 8)
      if (n & 16) home.palSore = 200
      const old = home.현금
      const { lines, result } = scene(home, 35, 'h-info-1', i)
      const words = JSON.stringify(lines)
      assert.equal(words.includes('전화 빌렸어'), !e.hasCell(home))
      calls.add(lines[2][1])
      if (!i) {
        referee.add(result.then)
        assert.match(result.then, /심판/)
      }
      if (i === 1) {
        if (home.flags.tvSold) assert.doesNotMatch(result.then, /텔레비전/)
        if (!e.hasCell(home) || (n & 16)) assert.doesNotMatch(result.then, /한테 전화/)
        assert.equal(result.then.includes('창밖 사진'), n % 4 === 3)
      }
      if (i === 2) {
        assert.match(result.then, /수족관.*5만 원.*학교 일정표/)
        assert.equal(home.현금, old - 5)
      }
      const after = home.after.find((q) => q.id === 'h-info-1')
      home.turn = Math.floor(after.at / 4)
      home.week = after.at % 4
      // 학교에 가는 날에만 맞는 줄은 방학이 끝난 뒤에 나온다.
      let follow = e.afterLine(home, (x) => x.id === after.id)
      for (let w = after.at + 1; !follow && w < after.at + 9; w++) {
        Object.assign(home, { turn: Math.floor(w / 4), week: w % 4 })
        follow = e.afterLine(home, (x) => x.id === after.id)
      }
      assert.match(follow?.text, [/심판/, /달력/, /학교 알림/][i])
      const lessons = resume(base)
      const k = scene(lessons, 36, 'h-teach', i)
      if (!i) kiosks.add(k.result.then)
      const paper = resume(base)
      paper.palSore = 400
      const { text, result: r } = scene(paper, 36, 's-spelling', i)
      notes.add(e.storyOf('s-spelling').text(paper))
      assert.match(text, /빨리 낳아.*하트/)
      if (!i) assert.doesNotMatch(r.then, /놀러 온/)
      if (i === 1) {
        const missed = r.then.includes('구겼다')
        pens.add(missed)
        const graduation = scene(resume(paper), 47, 'a-graduation', 2, 1)
        assert.equal(graduation.result.then.includes('빨간 펜은 금지'), missed)
      }
      if (i < 2) {
        const z = resume(base)
        const h = scene(z, 39, 'h-elevator', i)
        const food = h.text.match(/(불고기|김밥|달걀말이|라면)/)?.[1]
        assert(food && h.result.then.includes(food), h.text + h.result.then)
        if (n % 4 === 1) assert.equal(food, '불고기')
        praises.add(food)
      }
    }
  }
  for (const variants of [calls, referee, kiosks, praises, notes]) assert(variants.size >= 4, [...variants].join(' / '))
  assert.equal(pens.size, 2)
  console.log('통과 · 64집의 쉬는 날 대화와 다음 주, 주문 기계, 음식 자랑, 빨간 펜과 졸업식')
}

// 균형형 자동 진행은 레고를 못 팔게 하는 보기 등을 거의 고르지 않는다. 네 장의 엇갈린 선택도 빠짐없이 본다.
{
  const read = (story, n) => {
    let s = family(711 + n, n % 2, (n >> 1) % 2)
    Object.assign(s, { 현금: 1800, yarn: { id: story, step: 1, how: [] } })
    const path = []
    for (let j = 0; j < 4; j++) {
      const i = Math.floor(n / 3 ** j) % 3, cash = s.현금
      s.yarn.step = j + 1
      const { text, result } = scene(s, 30 + Math.floor(j / 2), 'z2-' + story + '-' + (j + 1), i, j % 2 * 2)
      s = resume(s)
      assert.equal(s.yarn.how[j], i)
      path.push({ text, then: result.then, i, cost: cash - s.현금 })
    }
    if (story === 'meal') assert.equal(s.storyAnswers['z2-meal-1']?.i, path[0].i)
    return path
  }
  for (let n = 0; n < 81; n++) {
    const [, sale, fund, shoes] = read('shoes', n)
    const sold = sale.i !== 1
    assert.match(fund.text, sold ? /7만 8천 원.*2만 원이 모자/ : /2만 8천 원.*7만 원이 모자/)
    assert.equal(fund.cost, [4, 0, 2][fund.i])
    assert.equal(shoes.text.includes('4만 8천'), !sold)
    assert.equal(shoes.text.includes('9만 8천'), sold)
    assert.match(shoes.text, [/양말/, /과자도 참았어/, /설거지 열 번/][fund.i])
    if (shoes.i === 0) assert.match(shoes.then, [/같이 샀잖아/, /발이 잘리잖아/, /설거지해서/][fund.i])
    if (shoes.i === 2) assert.match(shoes.then, [/문이 안 빠져/, /안 팔고 남은/, /천 원만 깎아/][sale.i])
    const [map, visit, ask, paper] = read('work', n)
    assert.equal(ask.cost, 0)
    if (ask.i === 0) assert.match(ask.then, [/회사 목소리/, /사진 새로/, /코코아 식고/][visit.i])
    assert.doesNotMatch(ask.text + paper.text, /맨날 늦|전화[를 ]+스무/)
    assert.match(paper.text, [/목소리가 한 칸/, /1분.*유치원 사진/, /코코아가 다 식/][visit.i])
    assert.equal(paper.text.includes('책상'), visit.i === 1)
    assert.match(paper.text, [/메일을 스무 통/, /점심은 박 부장/, /수요일에는/][ask.i])
    if (paper.i === 2) assert.match(paper.then, [/필통/, /인터넷 지도/, /버스를 거꾸로/][map.i])
    const [, secret, meal, thanks] = read('meal', n)
    assert.doesNotMatch(secret.text + meal.then + thanks.text, /저녁마다|셋째 주|어제야 들었/)
    if (meal.i !== 2) assert.match(meal.then, /물어/)
    if (meal.i === 1) assert.match(meal.then, /구석 자리에 ‘예약’ 종이/)
    assert.match(thanks.text, [/월요일/, /예약석 덕에/, /네 명/][meal.i])
    assert.equal(thanks.text.includes('예약석'), meal.i === 1)
    if (thanks.i === 1) assert.match(thanks.then, [/계단에서/, /미안하다고/, /도시락 두 개/][secret.i])
    const [, , farewell, call] = read('desk', n)
    assert.match(call.text, [/단무지/, /샤프심/, /먼저 말 걸/][farewell.i])
  }
  for (const id of ['work', 'shoes', 'meal', 'desk']) {
    const s = family()
    s.yarn = { id, step: 4 }
    const view = scene(s, 32, 'z2-' + id + '-4', id === 'work' || id === 'shoes' ? 2 : 1)
    assert.doesNotMatch(view.text + view.result.then, /목소리가 한 칸|1분|유치원 사진|첫 월요일|월요일이랑|단무지|9만 8천|레고 안|그때 그분|필통/)
  }
  const leave = family()
  leave.flags.onLeave = 35
  assert(!e.yarnKeys.work(leave))
  leave.turn = 36
  assert(e.yarnKeys.work(leave))
  console.log('통과 · 레고와 할머니 선물, 회사 숙제, 반찬통, 짝꿍의 네 장면 324가지와 선택 기록이 빈 저장 4가지')
}

// 보건실에서 곧장 병원으로 온 날과, 다른 날 다시 쓰러진 경우. 지난번 결정을 이번에도 했다고 단정하지 않는다.
for (const girl of [0, 1]) for (const mom of [0, 1]) {
  const seen = new Set()
  for (const i of [0, 1, 2]) for (const k of [10, 11]) {
    const s = family(k, girl, mom)
    s.부부 = 85
    s.현금 = 1500
    const first = scene(s, 34, 'h-collapse', i)
    // 1월이다. 학교에 가지 않는 주에는 학교 계단이 나오지 않는다.
    assert.match(first.text, /쓰러졌다고 전화가 왔다/)
    assert.doesNotMatch(first.text, /학교 계단/)
    const last = first.result.slipped ? -1 : i
    seen.add(last)
    const next = scene(resume(s), 35, 'h-collapse')
    assert.match(next.text, /얼마 전 퇴원/)
    assert.match(next.text, [/저번 기록/, /잠부터 자자고/, /문제집 갖다줄/, /누구 차례/][last + 1])
    assert.doesNotMatch(next.text, /그때 쉬게 하라고|학교 계단/)
    if (i === 0) assert.match(scene(resume(s), 35, 'h-collapse', 0).result.then, /내 알람/)
    delete s.storyAnswers
    s.log = []
    s.album = []
    assert.match(scene(resume(s), 66, 'h-collapse').text, /예전에 입원했던 병원이다. 의사 선생님이 저번 기록/)
  }
  assert.equal(seen.size, 4)
  for (const earlier of [-1, 0, 1, 2]) {
    let found = false
    for (let k = 11; k < 60 && !found; k++) {
      const s = family(k, girl, mom)
      s.부부 = 85
      s.현금 = 1500
      if (earlier >= 0) scene(s, 29, 'h-collapse', earlier)
      const { result } = scene(s, 30, 'h-early', 2)
      if (!result.slipped) continue
      assert.match(result.then, /구급차/)
      const z = resume(s), q = z.queue.find((q) => q.id === 'h-collapse')
      assert.equal(q.week, 0)
      const { text } = e.openStory(z, q)
      assert.match(text, /보건실에서 부른 구급차/)
      assert.doesNotMatch(text, /학교 계단|[{}]/)
      assert.equal(text.includes('점심시간 됐어?'), earlier < 0)
      found = true
    }
    assert(found)
  }
}
console.log('통과 · 지난 입원에서 고른 세 가지와 뜻대로 안 된 날, 구급차로 바로 간 날, 기록이 없는 집')

// 고비가 여러 해 만에 돌아오면 일지 180줄에는 첫날이 없다. 같은 답과 바꾼 답, 뜻대로 안 된 결과를 나눠 확인한다.
{
  let pairs = 0
  const journal = (s) => {
    s.log = []
    s.album = []
    s.부부 = s.체력 = 90
    s.현금 = 4000
    return resume(s)
  }
  for (const id of ['h-collapse', 'h-burnout', 'h-return', 'h-listless', 'h-cold', 'h-skip', 'h-lock', 'h-separate']) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      let found = false
      for (let k = 15; k < 64 && !found; k++) {
        const s = journal(family(k, i % 2, j % 2))
        const first = scene(s, 60, id, i)
        if (first.result.slipped) continue
        const z = journal(s)
        const second = scene(z, 104, id, j)
        if (second.result.slipped) continue
        found = true
        const detail = [id, i, j, second.result.then].join(' ')
        assert.notEqual(first.result.then, second.result.then, detail)
        assert.equal(e.crisisReplies(z, id, j), i === j ? 2 : 1, detail)
        if (id === 'h-burnout') {
          assert.match(second.text, [/상담센터 번호/, /조금만 더 하라는/, /걸을까/][i])
          assert.doesNotMatch(second.text, /한 달을 숨겼/)
        }
        if (id === 'h-collapse' && j === 2) assert.equal(second.result.then.includes('이번에도'), i === j, detail)
        if (id === 'h-return' && j === 0) assert.equal(second.result.then.includes('첫 달'), i !== j, detail)
        if (id === 'h-separate' && j === 2) assert.equal(second.result.then.includes('저번에 말했잖아'), i === j, detail)
        if (i !== j && e.faceRow(z, id, j)?.t) {
          const line = e.tell(z, e.faceRow(z, id, j).t)
          if (id === 'h-listless' && j === 1) assert.match(line, /운동화/)
          if (id === 'h-skip' && j === 0) assert.doesNotMatch(line, /버스를 타고 돈 뒤/)
          if (id === 'h-return' && j === 1) assert.doesNotMatch(line, /침대 옆에/)
          if (id === 'h-lock' && j === 1) assert.doesNotMatch(line, /또 떼어/)
        }
        pairs++
      }
      assert(found, [id, i, j].join(' '))
    }
  }
  assert.equal(pairs, 72)
  for (const id of ['h-listless', 'h-collapse', 'h-cold', 'h-burnout', 'h-skip']) {
    const seen = new Set()
    for (let k = 1; k < 96 && seen.size < 4; k++) {
      const s = journal(family(k))
      const a = scene(s, 60, id, 1)
      const z = journal(s)
      const b = scene(z, 104, id, 1)
      const misses = [a, b].filter((v) => v.result.slipped).length
      assert.equal(e.crisisReplies(z, id, 1), 2 - misses)
      assert.equal(e.crisisReplies(z, id, 1, true), misses)
      if (a.result.slipped && !b.result.slipped) {
        assert.doesNotMatch(b.result.then, /문제집 이름까지|저번에도|과목마다|공책 중간중간|네 번을 빠졌/)
        if (id === 'h-listless') assert.match(b.result.then, /운동화/)
      }
      assert.notEqual(a.result.then, b.result.then)
      seen.add([a.result.slipped, b.result.slipped].join())
    }
    assert.equal(seen.size, 4, id)
  }
  // 같은 달 일지와 앨범에 둘 다 있으면 한 번이다. 기록이 없으면 과거에 같은 답을 골랐다고 쓰지 않는다.
  const old = family()
  scene(old, 41, 'h-return', 0)
  delete old.count[e.crisisReplyKey('h-return', 0)]
  old.album.push({ ...old.log.find((l) => l.title.includes('돌아왔다')) })
  assert.match(scene(resume(old), 93, 'h-return', 0).result.then, /깍두기부터/)
  assert.match(scene(journal(old), 93, 'h-return', 0).result.then, /첫 달/)
  for (const id of ['h-burnout', 'h-collapse']) {
    let s = family()
    const saw = new Set()
    for (const t of [33, 70, 109]) {
      s = journal(s)
      saw.add(scene(s, t, id, 0).result.then)
    }
    assert.equal(saw.size, 3, id)
  }
  console.log('통과 · 일지가 밀려난 고비 8종에서 같은 선택과 바꾼 선택 72가지, 그중 위험이 있는 다섯 보기의 성공과 실패 20가지')
}

// 한 차례 조짐만 보이다 지나간 일이 다시 시작해도 예고와 흐르는 화면 모두 처음 읽은 줄을 피한다.
for (const id of ['notes', 'granny']) {
  const shown = new Set(), n = e.affairs[id].signs.length
  let s = family()
  for (let i = 0; i <= n; i++) {
    s.turn = 87 + i * 3
    s.week = 0
    s.omen = { id, used: [], from: e.weekNo(s), until: e.weekNo(s) + 4, asked: 0 }
    const preview = globalThis.tease.of(s)
    const line = e.signLine(s)
    if (i < n) {
      assert.equal(preview?.id, id)
      assert.equal(preview.n, s.omen.used[0])
      assert(!shown.has(line.text), line.text)
      shown.add(line.text)
    } else {
      assert.notEqual(preview?.id, id)
      assert(e.signNow(s))
      s.week = 2
      assert.equal(e.signLine(s), null)
    }
    s = resume(s)
  }
  assert.equal(shown.size, n)
}
console.log('통과 · 필기와 할머니 조짐은 지난번에 읽지 않은 줄부터, 다 본 뒤에도 물어볼 기회 유지')

// 신청서가 없던 저장은 10월에 직접 고른다. 신청한 집은 집에서 같이 준비하거나 당일에 개입하는 해만 센다.
for (const y of [2, 4, 6, 7, 8]) {
  const s = family(32 + y), item = { kind: 'stageday', week: 2 }
  s.turn = y * 12 + 7
  s.week = 2
  const day = e.stageDayOf(s)
  assert(e.stopsHere(s, item))
  s.flags.stagePick = { turn: s.turn - 13, key: day.acts[0].key }
  assert(e.stopsHere(s, item))
  s.flags.stagePick = { turn: s.turn - 1, key: '옛날 신청서에만 있던 공연' }
  assert(e.stopsHere(s, item))
  s.flags.stagePick.key = day.acts[0].key
  const z = resume(s)
  assert.equal(e.stopsHere(z, item), ![2, 6].includes(y))
  assert(e.yearDays.signedAct(z, e.stageDayOf(z)))
}
console.log('통과 · 가을 발표회 다섯 학년에서 신청 전후와 예전 저장에 따라 실제 선택 여부 구별')

// 아픈 날의 간호, 밥을 차리고 주고받은 말과 불을 쓰지 않기로 한 약속을 서로 바꾸지 않는다.
{
  const supper = (s) => scene(resume(s), 38, 's-ramen')
  const check = (v) => assert.doesNotMatch(v.title + v.text + v.picks.map((p) => p.say), /아무것도 못 해|처음.*끓|처음.*라면/)
  for (const k of [0, 1, 2, 3]) {
    const start = () => family(710 + k, k % 2, k >> 1)
    check(supper(start()))
    for (const i of [0, 1, 2]) {
      const s = start()
      const { result } = scene(s, 26, 'h-flu', i)
      s.log = s.album = []
      const v = supper(s)
      check(v)
      if (i === 0) {
        assert.match(result.then, /행주/)
        assert.match(v.text, /카레.*행주/)
        const again = resume(s)
        assert.match(scene(again, 37, 'h-flu', 0).result.then, /한 번 떠다/)
        assert.match(supper(again).text, /물 딱 한 번/)
      } else assert.doesNotMatch(v.text, /행주|물 딱 한 번/)
      const b = start()
      scene(b, 25, 'ho-w-rice', i)
      assert.match(supper(b).text, [/진밥/, /태블릿/, /금방 왔네/][i])
      const c = start()
      scene(c, 30, 'h-cook', i)
      const original = resume(c)
      assert.equal(e.pastChoice(original, 'h-cook'), i)
      if (i === 1) {
        const entry = original.log.find((r) => r.turn === c.turn && r.title === '부엌에서 탄 냄새가 났다')
        assert.match(entry.body, /^다음엔 불 켜기 전에 전화해 → /)
        entry.body = '“다음엔 불 켜기 전에 전화해”' + entry.body.slice('다음엔 불 켜기 전에 전화해'.length)
        assert.equal(e.pastChoice(original, 'h-cook'), i)
      }
      c.log = c.album = []
      assert.equal(supper(c).text.includes('불 켠다'), i === 1)
      const d = start()
      scene(d, 33, 's-ramen', i)
      d.log = d.album = []
      const z = resume(d)
      assert.equal(scene(z, 40, 'h-cook').text.includes('혼자 불 안 쓰기로'), i === 2)
      z.turn = 42
      const f = e.forks.book.find((r) => r.id === 'couple6')
      const p = f.picks[0]
      e.forks.take(z, f, { i: 0, name: p[0], fx: p[5] })
      const late = resume(z)
      const back = late.after.find((r) => r.id === 'only-fork-couple6')
      late.turn = Math.floor(back.at / 4)
      late.week = back.at % 4
      const text = e.afterLine(late, (r) => r.id === back.id).text
      assert.match(text, [/물 많이/, /라면/, /불 안 썼음/][i])
    }
    const old = start()
    old.seen['h-flu'] = 25
    check(supper(old))
    assert.doesNotMatch(supper(old).text, /행주|물 딱 한 번/)
  }
  console.log('통과 · 라면을 끓여 준 아이가 앞에서 한 간호, 밥 먹던 날의 톡과 불을 쓰는 약속을 네 가족에서 대조')
}

// 살림 통장 잔액을 읽고, 대학 통장의 돈을 실제로 빌려준 집에서만 다섯 달 뒤에 갚으라는 말이 나온다.
{
  for (const cash of [0, 88, 89, 399, 400, 3944]) {
    const s = family(7111, 0, 1)
    e.openFund(s, 30)
    s.현금 = cash
    s.대학통장 = 856
    const mine = scene(s, 75, 'u-mine')
    assert.equal(mine.text.includes('돈이 모자란다'), cash < 89)
    const home = scene(s, 75, 'u-uncle')
    assert.equal(home.text.includes('살림 통장으로는 모자란다'), cash < 400)
    assert.equal(home.text.includes('생활비는 그대로'), cash >= 400)
    for (const p of home.picks.filter((p) => !p.why)) {
      const z = resume(s)
      scene(z, 75, 'u-uncle', p.i)
      assert.equal(z.대학통장, p.i === 0 ? 456 : 856)
      assert.equal(z.현금, p.i === 1 ? cash - 100 : cash)
      const due = resume(z).due?.find((r) => r.id === 'u-uncle-back')
      assert.equal(!!due, p.i === 0)
      if (!due) continue
      assert.equal(due.turn, 80)
      const back = resume(z)
      scene(back, 80, 'u-uncle-back', 1)
      assert.equal(back.대학통장, 856)
    }
  }
  const read = globalThis.read
  try {
    globalThis.read = (key, def) => key === 'hakbumo-picks' ? { 'u-cut': [[1, 2, 0, '배달 앱을 지웠다.']] } : def
    for (const n of [5, 10, 20, 30, 50]) {
      const s = family(51)
      s.round = 2
      e.openFund(s, n)
      s.fund.missed = 3
      const view = scene(s, 75, 'u-cut')
      const changed = view.picks.find((p) => p.again)
      assert.equal(!!changed, n > 10, '수첩에서 정한 납입액 ' + n)
      assert(view.picks.filter((p) => !p.why).length >= 2)
      if (!changed) continue
      assert.match(changed.say, /10만 원/)
      assert.match(scene(s, 75, 'u-cut', changed.i).result.then, /10만 원/)
      assert.equal(resume(s).fund.each, 10)
    }
  } finally {
    globalThis.read = read
  }
  console.log('통과 · 노트북과 보증금, 89만 원과 400만 원 경계, 다섯 달 뒤의 입금과 수첩의 납입액 다섯 가지')
}

// 같은 담임이 세 달 연속 ‘조금만 더’라고 재촉하지 않도록, 남은 기간과 상황에 맞춘 말을 대조한다.
{
  for (const key of ['subject', 'rest', 'tired', 'stress']) for (const y of [2, 3]) {
    for (let seed = 1; seed <= 16; seed++) {
      const s = family(seed)
      const r = { key, who: 'teacher', lv: 2, y, need: 8, per: 2, sub: 1, line: 55 }
      const lines = ['late', 'close', 'last'].map((kind, i) => {
        s.turn = y * 12 + 9 + i
        const a = askTalk.near(s, r, { kind, got: 5 + i, more: 3 - i, left: 3 - i, by: 1, can: 3 - i })
        assert(a && !/[{}]|undefined|NaN/.test(a.text + a.why))
        assert(!a.text.includes(y === 2 ? '3월에' : '4월에'))
        return a.text
      })
      assert.equal(new Set(lines).size, 3)
      assert(lines.filter((v) => v.includes('조금만 더 하면')).length <= 1)
      assert.match(lines[0], /세 달/)
      assert.match(lines[2], /이번 달/)
    }
  }
  console.log('통과 · 초5와 초6에서 담임의 부탁 네 가지가 학년 말에 세 번 돌아오는 문구 128조합')
}
// 겨울 고비의 마지막 답을 불러온다. 한 시간마다 쉬던 아이와 토요일을 통째로 쉬던 아이의 약속은 다르다.
{
  const replies = { good: [/세 그릇/, /네 장/], scar: [/알람/, /하루 종일/], lost: [/한 달/, /병실/] }
  let count = 0
  for (const end of Object.keys(replies)) for (const i of [0, 1]) {
    const winter = family(301 + i, i, 1 - i)
    winter.crux = { id: 'empty', from: 423, at: 428, how: [0, 1, 2, 1, 2], score: 0, step: 6, end, k: 1, side: i }
    scene(winter, 107, 'hx-empty-' + end, i, 3)
    const old = resume(winter)
    assert.equal(old.cruxes.empty.reply, i)
    delete old.cruxes.empty.reply
    assert.doesNotMatch(scene(old, 110, 'u-sat').text, /세 그릇|네 장|알람|하루 종일|한 달|병실/)
    for (const may of [0, 1, 2]) for (const june of [0, 1, 2]) {
      let s = resume(winter)
      const start = scene(s, 110, 'u-sat', may, 2)
      assert.match(start.text, replies[end][i])
      assert.match(start.text, /저녁 여섯 시/)
      s = resume(s)
      if (may !== 2) s.mock = [{ turn: 111, scores: [{ grade: 1 }, { grade: may ? 1 : 5 }] }]
      const next = scene(s, 111, 'u-sat-june', june, 3)
      if (may === 1) {
        assert.match(next.text, /둘 다 1등급/)
        assert.doesNotMatch(next.text, /어디에 원서/)
        if (june === 0) assert.match(next.result.then, /열두 문제/)
      }
      if (may === 2) assert.doesNotMatch(next.text + next.result.then, /성적표|이 점수/)
      assert.doesNotMatch(next.result.then, /먼저 어긴/)
      const late = scene(resume(s), 113, 'u-sat-aug', 0, 2)
      assert.match(late.text, june === 0 ? /열 시에 깨운/ : may === 1 ? /열두 문제/ : /거의 다 쉬었다/)
      if (june === 0) assert.doesNotMatch(late.result.say, /그대로/)
      count++
    }
  }
  console.log('통과 · 겨울을 넘긴 여섯 가지 방법과 봄부터 여름까지 토요일 약속 ' + count + '조합')
}
// 같은 재수 친구와도 공부하는 곳과 주고받은 물건은 다르다. 수학 만점이면 시험과 연습 문제를 구분한다.
{
  let count = 0
  const reactions = new Set()
  for (const mode of [0, 1, 2, 3]) for (const i of [0, 1, 2]) for (const j of [0, 1, 2]) for (const raw of [null, 97, 99, 100]) {
    let s = family(710 + i + j, (i + j) % 2, mode % 2)
    s.repeatMode = mode
    const april = scene(s, 121, 'e-oldmate', i)
    assert.match(april.text, [/도서관/, /독서실/, /반에/, /같은 방/][mode])
    s = resume(s)
    s.mock = [{ turn: 111, scores: [{}, { raw: 70 }] }]
    if (raw != null) s.mock.push({ turn: 123, scores: [{}, { raw }] })
    const june = scene(s, 123, 'e-oldmate-june', j, 3)
    assert.match(june.text, raw === 97 ? /6월 모의고사/ : /연습 문제/)
    assert.equal(june.text.includes('그림책'), i === 0)
    const upset = april.result.then.includes('말도 못 해?')
    if (i === 1) reactions.add(upset)
    assert.equal(june.text.includes('하루에 하나'), i === 1 && !upset)
    assert.equal(june.text.includes('말도 못 하냐고'), upset)
    assert.equal(june.text.includes('전화기'), mode === 3)
    const aug = scene(s, 125, 'e-oldmate-aug', j)
    assert.equal(aug.text.includes('인사만'), j === 2)
    const sept = scene(s, 126, 'e-oldmate-sept', i)
    assert.equal(sept.text.includes('편지가 왔는데'), mode === 3)
    const nov = scene(resume(s), 128, 'e-oldmate-nov', (i + j) % 3)
    assert.equal(nov.text.includes('돌려준 그림책'), i === 0)
    assert.match(nov.text, [/도서관 앞/, /독서실 앞/, /학원 앞/, /학원으로/][mode])
    count++
  }
  assert.equal(reactions.size, 2, '하루 한 문제 제안을 받아들인 집과 화낸 집')
  console.log('통과 · 네 곳에서 만난 재수 친구, 수학 성적과 공부를 봐 준 약속, 돌려받은 그림책 ' + count + '조합')
}
// 초5의 걱정이 적은 보기로 몰리던 세 일. 말투뿐 아니라 나중에 다시 꺼낼 물건과 하는 일이 달라야 한다.
{
  const boxes = new Set(), late = new Set(), again = new Set()
  for (let mask = 0; mask < 8; mask++) {
    const s = family(812)
    const [detail, social, order] = [1, 2, 4].map((n) => !!(mask & n))
    Object.assign(s.temper, { detail, social, order })
    s.flags.beganWith = 'i-parcel'
    const box = scene(s, 24, 'i-parcel', 1)
    assert.match(box.text, /옆집/)
    assert.match(box.text, /무릎 보호대/)
    assert.match(box.result.then, /이름 스티커/)
    const later = resume(s)
    later.turn = 47
    const prize = e.firstSpring.prize(later)
    assert.equal(prize.name, '이름표상')
    assert.match(prize.line, /스티커/)
    if (social) assert.match(box.result.then, detail ? /연습/ : /그럴 수도 있지/)
    else assert.match(box.result.then, detail ? /자를 들고/ : /허리를/)
    boxes.add(box.result.then)
    const supper = scene(s, 25, 'ho-w-rice', 2)
    const [question, atNight, laterLine, answer] = order
      ? detail ? [/손등/, /파란 줄/, /손 모양/, /종이컵/] : [/수저/, /숟가락/, /태블릿/, /숟가락/]
      : social ? [/밥솥/, /녹음/, /밥솥을 톡톡/, /응/] : [/몇 분/, /초시계/, /2시간 17분/, /몇 시/]
    assert.match(supper.lines.flat().join(' '), question)
    assert.match(supper.result.then, atNight)
    assert.match(supper.result.then, /열 시/)
    late.add(supper.result.then)
    const z = resume(s)
    Object.assign(z.temper, { detail: !detail, social: !social, order: !order })
    const dinner = scene(z, 33, 'ho-back-w-rice', 1)
    assert.match(dinner.text, laterLine)
    assert.match(dinner.result.then, answer)
    again.add(dinner.result.then)
    delete s.flags.supperLate
    assert.match(scene(resume(s), 33, 'ho-back-w-rice', 1).result.then, /남은 거/)
  }
  assert.deepEqual([boxes.size, late.size, again.size], [4, 4, 4])
  console.log('통과 · 옆집 택배 네 가지와 졸업식, 저녁 톡 네 가지와 돌아온 당번표')
}
// 휴게소 두 번째 선택부터 여름 사진과 5주 뒤까지. 다른 해의 여행이나 고학년 물건에는 인형이 나오지 않는다.
{
  const trip = e.tripPlay
  const kinds = new Set()
  for (const turn of [29, 41, 53, 89]) for (const action of ['back', 'call', 'new']) for (const detail of [true, false]) {
    let s = family(912, +detail)
    Object.assign(s, { turn, week: 1, holiday: { kind: 4, turn, text: '여행', title: '여름 여행' }, holidayHistory: [{ kind: 4, turn: turn - 1 }] })
    s.temper.detail = detail
    const item = { id: 'w-trip-rain', kind: 'story', week: 1, play: { kind: 'trip' } }
    let at = trip.start(s)
    for (let j = 0; j < 12 && at.step !== 'end'; j++) at = at.step === 'stop'
      ? trip.act(s, at, at.n === 1 ? action : trip.guess(s, at))
      : at.step === 'lost' ? trip.blame(s, at, 0) : trip.after(at)
    assert.equal(at.step, 'end')
    e.eventPlays.close(s, item, trip.result(s, at))
    s = resume(s)
    assert.equal(e.eventPlays.last(s, 'trip').did[1], action)
    const last = resume(s)
    last.flags.plays.trip.turn -= 12
    assert.match(scene(last, turn, 'w-trip-rain', 1, 1).result.then, /지우개/)
    const { result } = scene(s, turn, 'w-trip-rain', 1, 1)
    const expected = turn >= 48 ? [/지우개/, /지우개/, /주사위/] : action === 'back' ? [/앞발/, /몽이/, /발 길이/]
      : action === 'new' ? [/여덟/, /몽구/, /몽구/] : detail ? [/택배차/, /그린 길/, /택배차/] : [/꼴찌/, /꼴찌/, /꼴찌/]
    assert.match(result.then, expected[0])
    assert.match(s.holiday.text, expected[1])
    kinds.add(s.flags.rainBoard)
    e.endHoliday(s)
    const z = resume(s)
    z.turn++
    assert.match(e.tell(z, e.afterBook['w-trip-rain'][1].t), expected[2])
    if (turn >= 48) assert.doesNotMatch(result.then + s.holiday.text, /몽이|몽구|토끼/)
  }
  assert.equal(kinds.size, 5)
  console.log('통과 · 바다 가는 길에 고른 물건, 숙소의 보드게임과 사진, 귀가 뒤의 이야기 24조합')
}

// 원래 고른 휴대폰, 단톡방에서 놓친 일과 뒤늦은 결산이 한 집의 일인지 본다.
// 자동으로 넘기는 짧은 글과 ‘내가 정하기’로 여는 본문에도 같은 달수가 나와야 한다.
{
  const bill = (s, from, gap, bought) => {
    const item = { id: 'a-phone-rule', kind: 'story', from: { turn: from, i: 0 }, week: 0 }
    s.turn = from + gap
    s.queue = [item]
    const v = e.openStory(s, item)
    const auto = e.passOf(s, item)
    assert.equal(auto?.who, 'me')
    for (const line of [v.text, e.tell(s, auto.what)]) {
      assert.match(line, bought)
      assert(line.includes(e.monthsSaid(gap) + ' 동안'), line)
      assert.match(line, /스물한 번/)
      assert.match(line, /3만 3천 원/)
      assert.doesNotMatch(line, /[{}]|undefined|NaN/)
    }
    assert.equal(e.takePass(s, item, auto)?.say, auto.say)
  }
  for (const mom of [0, 1]) for (const girl of [0, 1]) {
    for (const face of [0, 1, 2]) for (const missed of [0, 1, 2]) {
      for (const choice of [1, 2]) {
        const s = family(8010 + 11 * face + missed, girl, mom)
        s.faced = { 'a-phone': face, 'a-red': missed }
        const initial = scene(s, 26, 'a-phone', choice)
        assert.match(initial.result.say, choice === 1 ? /중학교/ : /통화와 문자/)
        const saved = resume(s)
        saved.log = []
        const u = scene(saved, 30, 'a-red', 0)
        assert.match(u.text, [/빨간 옷/, /떡볶이집/, /모둠 발표/][missed])
        assert.match(u.text, choice === 1 ? /중학교/ : /폴더폰/)
        assert.doesNotMatch(u.text, choice === 1 ? /폴더폰/ : /중학교/)
        assert.match(u.result.say, choice === 1 ? /스마트폰을 사러/ : /스마트폰으로 바꿔/)
        assert.match(u.result.then, [/파란 옷/, /두 시에 갔었음/, /말하는 거/][missed])
        assert(e.hasSmart(saved))
        const next = resume(saved)
        bill(next, 30, [2, 3, 4, 7][2 * mom + girl], choice === 1 ? /중학교까지 안 기다리고/ : /폴더폰을 스마트폰으로/)
      }
    }
    const direct = family(8026, girl, mom)
    scene(direct, 26, 'a-phone', 0)
    bill(resume(direct), 26, 4, /^스마트폰을 사 준 날/)
    const old = family(8027, girl, mom)
    old.faced = { 'a-red': 1 }
    assert.doesNotMatch(scene(old, 30, 'a-red').text, /폴더폰|중학교/)
    assert.doesNotMatch(scene(old, 32, 'a-phone-rule').text, /폴더폰|중학교/)
  }
  console.log('폴더폰과 입학 약속, 놓친 단톡 소식 여섯 갈래와 늦게 연 벌금표의 두 화면 대조 통과')
}

// 부모가 해 준 말이 남을 만한 일. 메뉴를 고른 날, 도장을 그만둔 날, 교문 앞의 농담과 숙제가 겹친 주.
{
  for (const i of [0, 1, 2]) {
    const s = family(8753)
    s.신뢰 = 82
    scene(s, 28, 'a-cheapest', i)
    const saved = resume(s)
    saved.log = []
    saved.album = []
    const item = { id: 'a-envelope', kind: 'story', from: { turn: 28, i }, week: 1 }
    saved.turn = 35
    const v = e.openStory(saved, item)
    assert.match(v.text, [/탕수육 큰 거/, /작게 말할게/, /냉장고 코드/][i])
    assert.match(v.text, /일곱 달 동안/)
    assert.match(v.text, /3만 4천 원/)
    assert.equal(e.passOf(saved, item).what, v.text)
    delete saved.storyAnswers
    assert.doesNotMatch(e.openStory(saved, item).text, /탕수육|작게 말할게|냉장고 코드/)
    e.putFlags(saved, e.againPicks['a-cheapest'].flag)
    assert.match(e.openStory(saved, item).text, /통장 보여 줬잖아/)
  }
  for (const i of [0, 2]) {
    const s = firstFace(family(8754), 'a-taekwondo')
    scene(s, 27, 'a-taekwondo', i)
    const saved = resume(s)
    saved.turn = 32
    saved.log = []
    const v = e.openStory(saved, { id: 'a-gym-again', kind: 'story', from: { turn: 27, i }, week: 0 })
    assert.match(v.text, i ? /멀리 돌아가던/ : /울었다더니/)
    assert.match(v.text, /다섯 달 만에/)
  }
  const meeting = family(8755)
  scene(meeting, 24, 'a-chonghoe', 1)
  assert.match(scene(resume(meeting), 25, 'a-green').text, /볼펜 줍느라/)
  assert.match(scene(resume(meeting), 37, 'a-green').text, /작년에 떨어뜨린 볼펜/)
  for (const start of ['i-parcel', 'i-chicken']) {
    const home = family(8756)
    scene(home, 25, start, 1)
    const next = start === 'i-parcel' ? 'i-chicken' : 'i-parcel'
    const repeated = start === 'i-parcel' ? /이번엔 안 뜯었어/ : /치킨은 안 뜯고/
    assert.match(scene(resume(home), 26, next).text, repeated)
    assert.doesNotMatch(scene(resume(home), 35, next).text, repeated)
  }
  for (const i of [0, 1]) {
    const home = firstFace(family(8757), 'h-answer')
    scene(home, 26, 'z-eun-jam', i)
    const sameMonth = scene(resume(home), 26, 'h-answer', null, 3)
    assert.equal(/집에서 끝내기/.test(sameMonth.text), i === 0)
  }
  const home = firstFace(family(8758), 'h-answer')
  scene(home, 26, 'h-answer', 2)
  assert.match(scene(resume(home), 27, 'z-eun-jam').text, /이름까지 베껴/)
  assert.doesNotMatch(scene(resume(home), 36, 'z-eun-jam').text, /이름까지 베껴/)
  console.log('탕수육과 용돈 봉투, 늦게 다시 입은 도복, 교문 앞 볼펜과 택배·학원 숙제의 순서 대조 통과')
}

// 폴더폰을 받고 단톡방에 직접 글을 쓴 뒤 약속 시각을 놓친 집과, 먼저 소식을 놓친 집.
// 사진을 내려 달라는 동안 단체 사진으로 바로 웃기지 않는다. 방에서 나왔으면 거기서 닫는다.
{
  const missed = e.storyOf('a-red')
  const kinds = [/빨간 옷/, /떡볶이집/, /모둠 발표/]
  for (const face of [0, 1, 2]) for (const choice of [1, 2]) {
    for (const first of ['a-red', 'w-meme-open']) {
      const s = family(117 + face, choice - 1, face % 2)
      s.faced = { 'a-red': face }
      s.truths = { meme: 'made' }
      scene(s, 26, 'a-phone', choice)
      if (first === 'a-red') {
        const earlier = scene(s, 28, 'a-red', 1)
        assert.doesNotMatch(earlier.text, /태블릿/)
        const photo = scene(resume(s), 30, 'w-meme-open', 0)
        assert.match(photo.text, /일 뒤로 .*태블릿/)
        assert.match(photo.text, kinds[face])
        continue
      }
      const opening = scene(s, 27, 'w-meme-open', 0)
      assert.match(opening.text, /태블릿을 빌려/)
      const asked = scene(s, 27, 'w-meme-new', 0, 2)
      assert.match(asked.result.then, /단톡방/)
      const home = resume(s)
      home.log = []
      home.turn = 28
      home.week = 0
      home.queue = [{ id: 'a-red', kind: 'story', from: { turn: 26 }, week: 1 }]
      home.due = []
      e.hushQueue(home, 'w-meme-new')
      assert.equal(home.queue.length, 0)
      assert.equal(home.due[0]?.id, 'a-red')
      assert.equal(home.due[0]?.from.turn, 26)
      const left = resume(home)
      scene(left, 29, 'w-meme-bad', 0)
      assert.equal(missed.if(resume(left)), false)
      scene(home, 29, 'w-meme-good', 0)
      const late = resume(home)
      assert(missed.if(late))
      const later = scene(late, 30, 'a-red', 0)
      assert.match(later.text, kinds[face])
      assert.match(later.text, /태블릿을 돌려/)
      assert.match(later.text, choice === 2 ? /폴더폰/ : /중학교/)
      assert.doesNotMatch(later.text, /거기 못 들어간|거기 없던/)
      assert.equal(missed.if(late), false)
    }
    const phone = family(903)
    scene(phone, 26, 'a-phone', 0)
    assert.doesNotMatch(scene(resume(phone), 28, 'w-meme-open', 0).text, /태블릿/)
    const remote = family(904)
    scene(remote, 26, 'a-phone', choice)
    const tv = scene(resume(remote), 27, 'i-remote', 2)
    assert.match(tv.result.say, /내 폰/)
    assert.match(tv.result.then, /내 폰을 들고/)
  }
  assert.doesNotMatch(e.giftPicks['a-red'].mix.then, /단톡방에 없/)
  for (const face of missed.faces) assert.doesNotMatch(face.gift.then, /단톡방에 없/)
  assert(!missed.months.some((m) => [1, 2, 8].includes(m)))
  console.log('사진 놀림과 놓친 반 소식 두 순서, 스마트폰과 태블릿, 나간 단톡방, 부모 폰으로 바꾼 TV 채널 통과')
}

// 새 집의 같은 답도 책상 앞에서 한 약속이나 아이가 평소에 보인 행동에 따라 달라진다.
{
  const openers = { shoes: new Set(), work: new Set(), meal: new Set(), desk: new Set() }
  const nights = new Set(), pages = new Set()
  for (let n = 0; n < 32; n++) {
    const s = family(3127 + n)
    Object.assign(s.temper, { social: !!(n & 1), order: !!(n & 2), detail: !!(n & 4), candor: !!(n & 8), sensitive: !!(n & 16) })
    for (const id in openers) {
      const start = scene(resume(s), 30, 'z2-' + id + '-1')
      openers[id].add(start.text)
      if (id === 'shoes') assert.doesNotMatch(start.text, /할머니|겨울 신발/)
      if (id === 'meal') assert.doesNotMatch(start.text, /라면|식당|상가/)
    }
    const z = resume(s)
    z.yarn = { id: 'desk', how: [2, 1, 2], step: 4 }
    const call = scene(z, 32, 'z2-desk-4', 2).result.then
    nights.add(call)
    assert.match(call, /전학 가도 계속 친구네/)
    for (let i = 0; i < 3; i++) {
      const home = resume(s)
      scene(home, 25, 'ho-r-desk', i)
      const back = resume(home)
      delete back.flags.springPick
      const comic = scene(back, 35, 'ho-back-r-desk', 1).result.then
      assert.match(comic, [/손전등/, /장래 희망/, /연필/][i])
      pages.add(comic)
    }
  }
  assert.deepEqual(Object.values(openers).map((set) => set.size), [3, 3, 3, 2])
  assert.equal(nights.size, 2)
  assert.equal(pages.size, 3)
  const z = family()
  const old = scene(z, 35, 'ho-back-r-desk', 1).result.then
  assert.doesNotMatch(old, /손전등|장래 희망|연필/)
  console.log('통과 · 반찬통, 회사, 서랍과 짝꿍의 첫 장면과 부산에서 온 전화, 새 책상에서 한 일과 열 달 뒤 만화')
}

// 네 번째 장을 여는 집. 앞의 세 선택을 바꾸고 저장을 다시 열어도 그 집에서 있었던 일만 읽는다.
{
  const starts = {
    shoes: [/열쇠/, /빵/, /나머지는 비밀/],
    desk: [/이불 밑/, /다른 엄마/, /우유 잔/],
    work: [/그려 준/, /갈아타는/, /숙제는 했어/],
    meal: [/불고기/, /이름표/, /세 그릇/],
  }
  const knocks = [/쪽지/, /글씨/, /전화해서 미안해/]
  const check = (words, signs, selected) => signs.forEach((re, n) => assert.equal(re.test(words), n === selected, words))
  const options = [0, 1, 2]
  const lengths = { text: 0, then: 0 }
  let n = 0
  for (const [id, signs] of Object.entries(starts)) {
    const page = 'z2-' + id + '-4'
    for (const a of options) for (const b of options) for (const c of options) {
      const s = family(8301 + n, a % 2, b % 2)
      s.현금 = 1500
      s.yarn = { id, how: [], step: 1 }
      for (const [step, choice] of [a, b, c].entries()) {
        s.yarn.step = step + 1
        scene(s, 30 + step, 'z2-' + id + '-' + s.yarn.step, choice)
      }
      s.yarn.step = 4
      for (const answer of options) {
        const { text, picks, result } = scene(resume(s), 33, page, answer)
        check(text, signs, a)
        if (id === 'desk' && answer === 2) check(result.then, knocks, b)
        assert(picks.every((p) => p.thought?.endsWith('?')), id)
        lengths.text = Math.max(lengths.text, text.length)
        lengths.then = Math.max(lengths.then, result.then.length)
        n++
      }
    }
    const old = family()
    old.yarn = { id, how: [], step: 4 }
    const v = scene(resume(old), 33, page, 2)
    check(v.text, signs, -1)
    if (id === 'desk') check(v.result.then, knocks, -1)
  }
  assert.equal(n, 324)
  assert(lengths.text <= 160 && lengths.then <= 150, JSON.stringify(lengths))
  console.log('통과 · 신발과 공책, 회사 숙제와 반찬통의 마지막 장 ' + n + '가지와 이전 선택을 모르는 저장')
}

// 초등학교에서 중학교로 넘어가는 폰 약속은 전단지, 통장, 새 폰의 알림음까지 같은 집의 기록이어야 한다.
{
  for (const girl of [0, 1]) for (const mom of [0, 1]) {
    const s = family(1180, girl, mom)
    s.flags.folder = true
    s.temper.order = true
    const cash = s.현금
    const day = scene(s, 48, 'b-folder', 2, 3)
    assert.match(day.result.say, /중1.*매달 3만 원/)
    assert.match(day.result.then, /36만 원.*방학.*녹음/)
    assert.equal(s.rules.length, 1)
    for (let m = 1; m <= 12; m++) {
      e.tickRules(s)
      assert.equal(s.현금, cash - 3 * m, m + '개월째')
      s.turn++
    }
    const old = resume(s)
    assert.match(e.ruleLine(old).text, /계약서/)
    assert.match(e.phoneLine(old).text, /방학도 중1.*알림음/)
    assert.equal(e.phoneLine(old), null)
    const unknown = resume(s)
    unknown.storyAnswers = {}
    unknown.log = []
    unknown.album = []
    assert.doesNotMatch(e.phoneLine(unknown).text, /알림음|녹음|방학/)
    const talk = family(1182, girl, mom)
    talk.flags.folder = true
    talk.temper.order = false
    assert(scene(talk, 48, 'b-folder', 2, 3).result.dare)
    assert(!talk.rules?.length)
    talk.turn = 60
    assert.doesNotMatch(e.phoneLine(resume(talk)).text, /알림음|녹음|방학/)
    for (const kind of ['folder', 'promise', 'none']) {
      const z = family(1171, girl, mom)
      if (kind === 'folder') z.flags.folder = true
      if (kind === 'promise') z.flags.phonepromise = true
      scene(z, 48, kind === 'folder' ? 'b-folder' : 'b-firstphone', 1, 3)
      for (const month of [56, 58]) {
        const h = resume(z)
        const v = scene(h, month, 'b-phone-due', 1)
        assert.equal(v.text.includes('폴더폰'), kind === 'folder')
        assert.equal(v.text.includes('중학교 가면'), kind === 'promise')
        assert.equal(v.result.say.includes('기말고사'), month === 56)
        assert.match(v.result.then, /할머니.*새 폰/)
        assert(e.hasSmart(h))
      }
    }
  }
  console.log('통과 · 폴더폰 12번만 지급, 중2 알림음, 입학 전 약속과 늦게 돌아온 전단지')
}

// 친구한테 빌린 돈, 부모가 먼저 건넨 말과 도덕 숙제. 예전 저장에는 없던 행동을 채워 넣지 않는다.
{
  for (let i = 0; i < 3; i++) {
    const s = family(2510 + i)
    s.flags.phone = true
    s.신뢰 = 80
    const cash = s.현금
    const day = scene(s, 63, 'b-borrow', i)
    assert.equal(s.현금, cash - 23)
    assert.doesNotMatch(day.result.then, /저한테도 만 원/)
    s.log = []
    s.album = []
    s.flags.separate = true
    const v = scene(resume(s), 65, 'b-borrow-after', 0)
    assert.match(v.text, [/네 명 집/, /용돈/, /돌려준 폰/][i])
    assert.match(v.result.then, /둘이 같이/)
    delete s.storyAnswers
    assert.doesNotMatch(scene(resume(s), 66, 'b-borrow-after').text, /내 등 뒤|용돈|서랍/)
  }
  for (const girl of [0, 1]) {
    const s = family(3108 + girl, girl, girl)
    scene(s, 65, 'b-only', 2)
    const name = e.tell(s, '{친구}')
    const sheet = scene(resume(s), 66, 'b-contract', 0)
    assert(sheet.lines[1].includes(name))
    assert.match(sheet.result.then, /오늘부터/)
    s.turn++
    e.partNow(s)
    assert.notEqual(e.tell(s, '{친구}'), name)
    for (let i = 0; i < 2; i++) {
      const later = scene(resume(s), 67, 'b-contract', i)
      assert.equal(later.lines[1], sheet.lines[1])
      assert.match(later.text, /혼자/)
      assert(!(later.text + later.result.then).includes(e.tell(s, '{친구}')))
    }
  }
  console.log('통과 · 빚을 갚은 세 가지 길과 상담, 단짝이 바뀌기 전 두 이름으로 쓴 도덕 숙제')
}

// 같은 초등학교 일이라도 반 대표를 뽑던 날, 하트를 붙인 사람, 약속한 기간을 따로 본다.
{
  let pen = 0, missing = 0
  for (let seed = 1; seed < 25; seed++) {
    const home = family(seed)
    const start = scene(home, 24, 'a-chonghoe', seed % 2)
    if (seed % 2) assert.match(start.result.then, /떡볶이/)
    const s = resume(home)
    const v = scene(s, 25, 'a-green', 0)
    if (v.result.slipped) continue
    if (seed % 2) {
      assert.match(v.result.then, /이번엔 떨어뜨리지 말고/)
      pen++
    } else {
      assert.doesNotMatch(v.result.then, /떡볶이|볼펜/)
      missing++
    }
    delete home.storyAnswers
    assert.doesNotMatch(scene(resume(home), 25, 'a-green', 0).result.then, /떡볶이/)
  }
  assert(pen && missing)
  for (let face = 0; face <= 2; face++) {
    const home = family(241 + face)
    home.faced = { 'a-chart': face }
    const start = scene(home, 25, 'a-chart', 1, 1)
    for (const rung of [0, 4, 6]) {
      const s = resume(home)
      const row = s.after.find((x) => x.id === 'a-chart')
      Object.assign(s, { turn: Math.floor(row.at / 4), week: row.at % 4, magnet: rung })
      const line = e.afterLine(s)
      assert.match(line.text, [/그날 밤|그날 밤에도/, /왜 안 붙였|또 물어보면/, /책장 주인/][face], start.result.then)
      if (rung !== 4) assert(line.text.includes('‘' + e.rungs[rung][0] + '’'))
    }
    const clean = family(322 + face)
    clean.faced = { 'a-cat': face }
    scene(clean, 26, 'a-cat', 1, 2)
    const late = resume(clean)
    late.turn += 2
    assert.equal(e.afterLine(late), null)
    late.turn++
    assert.match(e.afterLine(late).text, /세 달.*양말/)
  }
  const box = family(77)
  scene(box, 26, 'a-tv', 0, 3)
  box.turn++
  assert.equal(e.afterLine(box), null)
  box.turn++
  assert.match(e.afterLine(resume(box)).text, /작은 걸 얻어 왔다.*책장/)
  console.log('통과 · 토끼 볼펜, 세 집의 하트와 동그라미, 석 달 치 방 청소와 돌아온 텔레비전')
}

// 집에서 기다리면 벨을 먼저 눌렀던 기억이 돌아온다. 새 주소나 교육청에 전화한 날과 섞지 않는다.
{
  for (const face of [0, 1, 2]) for (const pick of [0, 1]) {
    const s = family(5749 + face)
    s.faced = { 'a-assign': face }
    scene(s, 46, 'a-assign', pick, 3)
    for (const moved of [true, false]) for (const f of [0, 1, 2]) {
      if (moved && f) continue
      const r = resume(s)
      r.faced['a-bus'] = f
      r.forks = { far1: { i: 0 } }
      if (moved) r.flags.newSchool = 47
      const v = scene(r, 49, 'a-bus', 1, 1)
      assert.equal(e.pastChoice(resume(r), 'a-bus'), 1)
      if (f) assert.match(v.text, /매일 차로.*오늘만/)
      assert.equal(v.result.then.includes('나 벨 눌렀어'), !moved && !f && !pick)
      if (!f) {
        r.turn++
        assert.match(e.afterLine(resume(r)).text, moved ? /분식집/ : /전화.*1분/)
      }
    }
  }
  console.log('통과 · 배정받던 날 세 곳의 두 선택, 매일 태워 주는 약속과 이사 전후 버스 벨')
}

// 중1에 냉장고에 적은 학교와 고른 사람이 중3까지 간다. 초5의 배치표는 그때 붙인 칸과 지금의 자석을 구분한다.
{
  let cases = 0
  for (const face of [0, 1, 2, 3, 4]) for (const kind of ['local', 'sci', 'lang', 'work', 'art', 'jasa']) for (const chart of [0, 1, 2]) {
    const start = family(50030 + cases, face % 2, chart % 2)
    start.faced = { 'p-name': face, 'a-chart': face % 3 }
    scene(start, 25, 'a-chart', chart, 1)
    start.magnet = 0
    start.high.want = kind
    start.log = []
    start.album = []
    for (const i of [0, 1, 2]) {
      const s = resume(start)
      const v = scene(s, 57, 'p-name', i)
      const r = v.result
      if (face) assert.doesNotMatch(r.then, /밥을 마저|밥을 먹었다|청소기/)
      if (i === 0) {
        assert.equal(s.high.aim, kind)
        assert.match(r.then, [face ? /맨 위에 하트/ : /발뒤꿈치|내 눈높이/, /동그라미|하트/, /어리다고/][chart])
      } else if (i === 1) {
        const name = e.highName(s, s.high.aim)
        assert.notEqual(s.high.aim, kind)
        assert(v.text.includes(name) && r.say.includes(name) && r.then.includes(name), JSON.stringify([v.text, name, r.say, r.then]))
        const label = e.tell(s, '{나} 희망')
        assert(r.then.includes(label))
        const h = resume(s)
        const consult = scene(h, 73, 'p-check-mine', 2, 2)
        assert(consult.text.includes(name) && consult.text.includes(label))
        assert.equal(h.high.aim, null)
        const reply = scene(resume(h), 79, 'c-fork', 1, 1)
        assert.match(reply.text, /말부터 듣/)
        assert.match(reply.result.then, /내 말 듣네/)
        const time = h.after.find((x) => x.id === 'p-check-mine').at
        Object.assign(h, { turn: Math.floor(time / 4), week: time % 4 })
        assert.match(e.afterLine(h).text, /동그라미/)
        assert.match(scene(resume(h), 79, 'c-fork').text, /동그라미/)
      } else {
        assert.equal(s.high.aim, null)
        assert.equal(s.high.told, kind)
        const ask = scene(resume(s), 75, 'c-ask')
        assert(ask.text.includes(kind === 'local' ? '집 앞 일반고' : e.highName(s, kind)), ask.text)
        assert.doesNotMatch(ask.text, /2년 만에/)
      }
      cases++
    }
  }
  for (const familyId of [1201, 1215, 1580]) {
    const s = family(familyId)
    s.flags.homecut = true
    const v = scene(s, 56, 'p-name', 1)
    assert.doesNotMatch(v.title, /미용실/)
    assert(v.result.say.includes(e.highName(s, s.high.aim)))
    assert.doesNotMatch(v.result.then, /희망’/)
  }
  console.log('통과 · 초5 대학 배치표부터 중1 진로, 중3 상담과 10월 원서 ' + cases + '가지')
}

// 버스를 탔다고 모든 집이 길을 잃은 건 아니다. 부모가 따라갔는지도 아이가 알아야 한다.
{
  for (const face of [0, 1, 2]) for (const i of [0, 1]) {
    const s = family(500 + face)
    s.faced = { 'a-bus': face }
    scene(s, 46, 'a-assign', 0)
    const day = scene(s, 48, 'a-bus', i)
    s.high.want = 'local'
    const line = (r) => scene(resume(r), 57, 'p-name').text
    if (!day.result.slipped) {
      if (face === 1) assert.match(line(s), /시장/)
      else if (face === 2) assert.match(line(s), /버스 두 대|한 정거장씩/)
      else if (i === 1) assert.match(line(s), /벨 잘못/)
      else {
        assert.doesNotMatch(line(s), /차로 안 따라/)
        const time = s.after.find((x) => x.id === 'a-bus').at
        Object.assign(s, { turn: Math.floor(time / 4), week: time % 4 })
        assert.match(e.afterLine(s).text, /따라갔다고/)
        assert.match(line(s), /차로 안 따라/)
      }
    }
    s.flags.newSchool = 52
    assert.doesNotMatch(line(s), /차로 안 따라|벨 잘못|시장|버스 두 대|한 정거장씩/)
  }
  console.log('통과 · 중1 첫 등교와 전학 뒤 집 앞 학교를 고르는 이유, 들키지 않은 날과 들킨 날')
}

// 세 군데를 적어 둔 종이를 중3에 처음 펴 본다. 면접 대본은 실제로 그 학교 원서를 쓴 경우에만 기억한다.
{
  const read = globalThis.read
  try {
    const s = family(4173)
    s.round = 2
    s.faced = { 'p-name': 0 }
    globalThis.read = (key, fallback) => key === e.recall.picksKey ? { 'p-name': [[1, 0, 0, '']] } : fallback
    const v = scene(s, 56, 'p-name', 2)
    assert.match(v.result.then, /두 번 접어/)
    assert(s.flags.highFolded)
    assert.match(scene(resume(s), 79, 'c-fork').text, /서랍/)
    scene(s, 73, 'c-counsel', 0)
    const h = resume(s)
    assert.match(scene(h, 74, 'c-ask', 0).text, /두 번 접어/)
    const fall = scene(resume(h), 79, 'c-fork', 1)
    assert.match(fall.text, /네 군데/)
    assert.doesNotMatch(fall.text, /안 보기로|미뤄/)
    assert.match(fall.result.then, /같이 걸어/)
    const form = scene(h, 79, 'c-fork', 0)
    assert.match(form.result.then, /급식이 맛있다고/)
    const later = resume(h)
    later.turn = 81
    assert(e.storyOf('c-interview').if(later))
    const meeting = scene(later, 81, 'c-interview', 1, 2)
    assert.match(meeting.text, /원서를 한 번/)
    assert.match(meeting.result.then, /두 시간.*첫 줄/)
    // 다른 자리에서 처음 들은 집은 적어 둔 데도 다르다.
    for (const [face, words] of [[1, /교복 주머니/], [2, /영수증/], [3, /저금통/], [4, /젓가락 봉투/]]) {
      const z = family(4173 + face)
      Object.assign(z, { round: 2, faced: { 'p-name': face } })
      const day = scene(z, 56, 'p-name', 2)
      assert(z.flags.highFolded)
      for (const text of [day.result.then, scene(resume(z), 79, 'c-fork').text, scene(resume(z), 74, 'c-ask').text]) {
        assert.match(text, words)
        assert.doesNotMatch(text, /서랍|두 번 접어 둔/)
      }
    }
    const other = family(5759)
    other.turn = 79
    e.highDo(other, 'aim:lang send:lang')
    const second = scene(resume(other), 81, 'c-interview', 1)
    assert.match(second.text, /물빛외고/)
    assert.doesNotMatch(second.result.then, /두 시간.*첫 줄/)
    const old = family(7145)
    old.seen['p-name'] = 56
    for (const id of ['c-counsel', 'c-ask', 'c-fork']) assert.doesNotMatch(scene(resume(old), 79, id).text, /세 군데|두 번 접어|미뤄|다시 얘기하자고/)
  } finally {
    if (read) globalThis.read = read
    else delete globalThis.read
  }
  console.log('통과 · 혼자 적어 둔 진로와 부모가 함께 걸은 길, 자사고와 외고 면접의 서로 다른 첫 줄')
}

// 이름 넷을 다 설명하지 않는다. 아이가 손으로 짚은 한 명만, 실제로 본 사진이나 만난 토요일로 알아본다.
{
  const rows = {
    swim: [61, /급식 세 번/, /피자 한 판/, /밥그릇/],
    dance: [73, /까치발/, /초인종/, /종이 뭐/],
    cram: [62, /수요일에 비/, /피자 한 조각/, /제발 맑음/],
    sci: [86, /개미 이름을/, /치즈/, /개미 이름이다/],
    dad: [49, /옷핀/, /주방 세제/, /잠옷 단추/],
    eldest: [50, /막내만/, /가위부터/, /동그라미/],
    party: [90, /딸기를 양보했던/, /피자 상자/, /내가 줄 차례/],
    tool: [77, /연필깎이/, /의자/, /수리 끝/],
    late: [90, /운동화/, /피자/, /시곗바늘/],
    move: [52, /연필 썼어/, /콜라/, /볼펜으로/],
  }
  const kinds = new Set(), texts = new Set()
  for (let seed = 1; seed < 200 && kinds.size < 10; seed++) {
    const s = family(seed, seed % 2, seed % 5 ? 1 : 0)
    s.temper.detail = true
    s.faced = { 'r-class': 0 }
    scene(s, 30, 'r-class', 0)
    const key = s.flags.photoFirst
    if (kinds.has(key)) continue
    kinds.add(key)
    const [turn, ...cues] = rows[key]
    for (const i of [0, 1, 2]) {
      const home = family(seed, seed % 2, seed % 5 ? 1 : 0)
      home.temper.detail = true
      home.faced = { 'r-class': 0 }
      scene(home, 30, 'r-class', i)
      home.log = []
      home.album = []
      const later = resume(home)
      const next = scene(later, turn, 'r-' + key)
      assert.match(next.text, cues[i], key + ': ' + next.text)
      assert(next.text.length <= 160, next.text)
      const old = resume(home)
      delete old.flags.photoFirst
      assert.doesNotMatch(scene(old, turn, 'r-' + key).text, cues[i])
      const other = e.paths.four(home).find((k) => k !== key)
      assert.equal(scene(resume(home), rows[other][0], 'r-' + other).text, scene(old, rows[other][0], 'r-' + other).text)
      texts.add(next.text)
    }
    const cold = family(seed, seed % 2, seed % 5 ? 1 : 0)
    cold.seen['a-left-out'] = 29
    // 사진이 아니라 전화, 떡볶이집, 교실 그림, 빌려준 공책으로 알게 된 집은 그 자리를 떠올린다.
    for (const [face, cue] of [[1, /전화/], [2, /떡볶이집/], [3, /교실 그림|방석/], [4, /물건/]]) for (const i of [0, 1, 2]) {
      const z = family(seed, seed % 2, seed % 5 ? 1 : 0)
      z.temper.detail = true
      z.faced = { 'r-class': face }
      scene(z, 30, 'r-class', i)
      assert.equal(z.flags.photoFirst, key)
      const text = scene(resume(z), turn, 'r-' + key).text
      assert.match(text, cue)
      assert.doesNotMatch(text, /반 사진|사진 뒤/)
      assert(text.length <= 160, text)
    }
    scene(cold, 30, 'r-class', 1)
    assert(!cold.flags.photoFirst)
    assert.doesNotMatch(scene(resume(cold), turn, 'r-' + key).text, cues[1])
  }
  assert.equal(texts.size, 30)
  console.log('통과 · 열 명 중 먼저 짚어 준 친구 한 명, 사진과 토요일의 기억 30가지, 놀림을 겪은 집과 예전 저장')
}

// 재도전과 발표는 보기의 next가 아니라 실제 심사로 예약된다. 아이에게 무슨 말을 했는지 주말·야근과 구분한다.
{
  const seen = new Set()
  for (let seed = 1; seed < 60 && seen.size < 4; seed++) {
    const s = family(seed)
    for (const first of [0, 1]) {
      const z = resume(s)
      scene(z, first ? 65 : 68, 'r-rise', first)
      const win = !!z.flags.riseWin
      const result = win ? 'r-rise-win' : 'r-rise-miss'
      assert(z.due.some((d) => d.id === result && d.turn === 69))
      if (!first) assert.equal(z.flags.riseLate, 69)
      if (win) {
        const day = scene(resume(z), 69, result, 2)
        assert.equal(day.result.say.includes('기다려 준'), first === 0)
        assert.equal(day.result.then.includes('김치찌개'), first === 1)
        assert.equal(day.result.then.includes('같이 못 먹은'), first === 0)
      } else {
        for (const told of [0, 1, 2]) {
          const h = resume(z)
          h.marksLog = [{ turn: 67, rows: [{ sub: '수학', score: 100 }] }]
          assert.doesNotMatch(scene(h, 69, result, told).result.then, /망했|틀려/)
          assert(h.due.some((d) => d.id === 'r-rise-again' && d.turn === 78))
          const k = resume(h)
          const before = scene(k, 78, 'r-rise-again', 1)
          assert.match(before.text, [/다음에 잘/, /한테만 말했는데/, /적어 둔 종이/][told])
          const last = k.flags.riseWin ? 'r-rise-late' : 'r-rise-end'
          assert(k.due.some((d) => d.id === last && d.turn === 81))
          const final = scene(resume(k), 81, last, k.flags.riseWin ? 2 : 0)
          assert.match(final.result.then, /엄지/)
          assert.doesNotMatch(final.result.say, /기다려 준/)
        }
      }
      seen.add(first + '/' + win)
    }
  }
  assert.equal(seen.size, 4)
  const weekend = family()
  weekend.flags.easyDesk = true
  scene(weekend, 65, 'r-rise', 0)
  assert.equal(weekend.flags.riseLate, 69)
  assert.equal(weekend.flags.risePlan, 'weekend')
  assert.doesNotMatch(scene(resume(weekend), 69, 'r-rise-win', 2).result.then, /같이 못 먹은/)
  console.log('통과 · 김치찌개와 야근, 주말 근무, 첫 탈락을 알린 세 가지 방법과 두 해의 승진 발표')
}

// 방학에 적은 28칸. 맡겨도 혼자 잘 놀던 아이와 다음 날부터 같이 적은 아이가 한 달 뒤에 같은 일을 말하지 않는다.
{
  const paths = new Set()
  // 벽의 28칸을 처음 본 자리와 끝 칸을 채우는 날은 집마다 다르다. 네 가지로 짝지어도 앞에서 적은 칸만 말한다.
  for (let seed = 1; seed <= 80 && paths.size < 8; seed++) for (const [begin, end] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
    const s = family(seed)
    s.현금 = 200
    s.faced = { 'v-days': begin, 'v-days-end': end }
    const wantsHelp = e.likes(s, '맡기기') < 0
    const first = scene(s, 52, 'v-days', 1, 3).result
    const next = scene(resume(s), 53, 'v-days-end', null, 2).text
    assert(s.due.some((d) => d.id === 'v-days-end' && d.turn === 53))
    if (wantsHelp) {
      assert.match(first.then, begin ? /다섯 개에서 막혔다/ : /네 번째 칸/)
      assert.match(next, begin ? /여섯 번째 칸/ : /네 번째 칸/)
      assert.match(next, /번갈아/)
      assert.doesNotMatch(next, /버스|계란말이|시장/)
      paths.add('같이' + begin + end)
    } else {
      assert.match(first.then, /모르는 버스/)
      assert.match(next, /시장/)
      assert.equal(/계란말이/.test(next), !begin && !end)
      assert.doesNotMatch(next, /내 글씨|번갈아/)
      paths.add('혼자' + begin + end)
    }
    // 예전 저장에는 뜻대로 됐는지 남아 있지 않다.
    delete s.flags.daysHelp
    delete s.flags.daysBus
    assert.doesNotMatch(scene(resume(s), 53, 'v-days-end').text, /버스|번갈아|시장/)
  }
  assert.equal(paths.size, 8)
  for (const start of [0, 2]) for (const begin of [0, 1]) {
    const s = family()
    s.현금 = 200
    s.faced = { 'v-days': begin, 'v-days-end': 0 }
    scene(s, 52, 'v-days', start, 3)
    const last = scene(resume(s), 53, 'v-days-end', 2, 2)
    assert.match(last.text, start === 0 ? /일곱 칸엔 ‘잠’/ : /열아홉 칸엔.*아이스크림/)
    assert.match(last.result.then, /잔소리 네 번 참음/)
  }
  for (const box of [null, 0, 1, 2]) for (const face of [0, 1, 2, 3, 4]) {
    const s = family(9)
    s.faced = { 'v-days-end': face % 2, 'b-exam-low': face, 'b-exam-mid': face }
    if (box != null) scene(s, 53, 'v-days-end', box, 2)
    s.marksLog = [{ turn: 55, rows: [{ sub: '수학', score: 86 }, { sub: '국어', score: 74 }] }]
    const low = resume(s)
    low.marksLog[0].rows[0].score = 53
    const l = scene(low, 55, 'b-exam-low', 1)
    assert.match(l.text, /53점/)
    const m = scene(resume(s), 55, 'b-exam-mid', 2)
    const high = resume(s), h = scene(high, 55, 'b-exam-high', 1)
    for (const [t, pat] of [[l.result.then, /방학 마지막 날/], [m.text, face ? /방학 끝날 때 푼/ : /방학 끝날 때 같이/], [h.text, /28칸/]]) assert.equal(pat.test(t), box === 1)
    assert.match(h.text, /86점.*안방.*새끼손가락.*베개/)
    assert.match(h.result.then, /웃었다/)
    assert(high.due.some((d) => d.id === 'b-napkin' && d.turn === 56))
    assert.match(scene(resume(high), 56, 'b-napkin', 1).result.then, /베개.*웃지 말지/)
    assert.doesNotMatch(scene(resume(high), 58, 'b-napkin').text, /다음 달/)
  }
  for (const [score, letter] of [[59, 'E'], [60, 'D'], [69, 'D'], [70, 'C'], [79, 'C'], [80, 'B'], [89, 'B'], [90, 'A'], [100, 'A']]) {
    const s = family()
    // 백 점 맞은 집에는 틀린 문제가 나오는 꼴이 뽑히지 않는다.
    if (score < 100) s.faced = { 'b-exam-mid': 0 }
    s.marksLog = [{ turn: 55, rows: [{ sub: '국어', score: 81 }, { sub: '수학', score }] }, { turn: 57, rows: [{ sub: '수학', score: 42 }] }]
    const exam = scene(resume(s), 55, 'b-exam-mid', 2)
    assert(exam.text.includes(score + '점'))
    assert(exam.result.then.includes(score + '점이면 ' + letter))
    if (score === 100) {
      assert.doesNotMatch(exam.picks.map((p) => p.say).join(' '), /틀린|틀렸/)
      assert.match(scene(s, 55, 'b-exam-mid', 0).result.then, /백 점/)
    }
  }
  const s = family()
  scene(s, 53, 'v-parrot', 1)
  // 7월 3주에 온 새의 주인이 8월 1주에 오기도 한다. 달이 바뀌었다고 한 달 만이라고 하지 않는다.
  assert.doesNotMatch(scene(resume(s), 54, 'v-parrot-owner').text, /한 달 만/)
  assert.doesNotMatch(scene(resume(s), 58, 'v-parrot-owner').text, /한 달 만/)
}

// 대회 준비 중에 관심사가 바뀌어도 등수가 적힌 편지는 실제 나간 곳에서 온다.
{
  for (const [k, name] of ['소설 공모전', '비행기 대회', '심폐소생술 대회', '단편 영화제'].entries()) {
    for (const i of [0, 1, 2]) {
      const s = family(k + 1)
      s.interests = [0, 1, 2, 3].map((x) => x === k ? 70 : 4)
      const first = scene(s, 97, 'v-contest', i)
      assert(first.text.includes(name))
      assert.equal(s.due.some((d) => d.id === 'v-contest-end'), i !== 1)
      if (i === 1) continue
      s.interests.push(s.interests.shift())
      const last = scene(resume(s), 98, 'v-contest-end')
      assert(last.text.includes(name), first.text + ' → ' + last.text)
      assert.equal(last.text.includes('내가 볼래'), first.result.then.includes('나 대신'))
    }
  }
}
console.log('통과 · 방학 28칸, 첫 시험 성취도 경계와 안방 약속, 늦게 온 새 주인과 네 가지 대회 결과')

// 부산에 가려고 떼어 놓은 차비는 한 번만 든다. 공책을 보여 준 날, 만나기로 한 집에만 방학 사진이 온다.
{
  for (const goodbye of [0, 1, 2, null]) for (const answer of [0, 1, 2]) {
    const s = family(801)
    s.현금 = 300
    s.yarn = { id: 'desk', step: 3, how: [2, goodbye] }
    if (goodbye != null) {
      const promise = scene(s, 31, 'z2-desk-3', goodbye)
      assert.match(promise.text, [/집에서는 말해도/, /허락받았어/, /이번엔 진짜 말하지 마/][goodbye])
    }
    s.yarn.step = 4
    const pay = s.현금
    const last = scene(s, 32, 'z2-desk-4', answer)
    if (answer === 0) {
      assert.match(last.result.then, /부산.*차비.*돼지국밥/)
      assert.equal(pay - s.현금, 15)
    }
    s.yarn = null
    s.log = []
    s.album = []
    const jan = resume(s)
    Object.assign(jan, { turn: 33, week: 1, hush: 0 })
    assert.equal(e.looseEnds.line(jan), null)
    jan.turn = 34
    const feb = resume(jan), next = resume(jan)
    const memory = e.looseEnds.line(jan)
    if (answer === 0) {
      assert.match(memory.text, /부산.*짝꿍.*돼지국밥/)
      assert.match(memory.text, [/단무지/, /샤프/, /걔가 울었어/, /계산할 때/][goodbye ?? 3])
      assert.equal(jan.현금, pay - 15)
      assert.equal(e.looseEnds.line(resume(jan)), null)
      feb.hush = 1
      assert.equal(e.looseEnds.line(feb), null)
      feb.turn = 35
      feb.hush = 0
      assert.match(e.looseEnds.line(feb).text, /부산/)
      next.turn = 46
      assert.equal(e.looseEnds.line(next), null)
    } else assert.equal(memory, null)
    // 선택을 잃은 옛 저장에서 만났다고 지어내지 않는다.
    delete next.storyAnswers
    next.turn = 34
    assert.equal(e.looseEnds.line(next), null)
  }
  console.log('통과 · 전학 전날 세 가지 약속과 부산에 간 겨울, 가지 않은 겨울, 기억이 일부 없는 저장')
}

// 처음 탄 버스와 혼자 탄 지하철 사이. 계란빵 먹던 날과 거꾸로 탄 두 아이가 직접 돌아온 날.
{
  const saw = new Set()
  for (let seed = 1; seed <= 40; seed++) {
    for (const face of [0, 1, 2]) for (const i of [0, 1]) {
      const s = family(seed)
      s.faced = { 'a-bus': face }
      scene(s, 46, 'a-assign', 0)
      const first = scene(s, 48, 'a-bus', i)
      const sub = scene(resume(s), 57, 's-subway').text
      const food = first.result.then.includes('계란빵')
      const walk = face === 1 && i === 1
      assert.equal(sub.includes('계란빵'), food, first.result.then + sub)
      assert.equal(sub.includes('길 건너서'), walk)
      assert.equal(sub.includes('여덟 정거장'), true)
      if (face === 1) saw.add(food ? '먹음' : walk ? '건넘' : '엇갈림')
    }
    if (saw.size === 3) break
  }
  assert.equal(saw.size, 3)
  console.log('통과 · 거꾸로 탄 버스에서 직접 돌아왔거나 부모가 왔거나 만나지 못한 집과 박물관에 가던 날')
}

// 간식값을 이미 받았으면 돈 대신 소문을 수습한다. 다른 집까지 통장에 3만 원이 들어가지 않는다.
{
  let count = 0
  for (const truth of ['owed', 'mixed', 'given']) for (const first of [0, 1, 2]) {
    const s = family(830 + first, first % 2, 1)
    s.현금 = 200
    s.truths = { lend: truth }
    const paid = truth === 'owed' && first === 1
    const start = scene(s, 26, 'w-lend-open', first)
    assert.equal(s.현금, paid ? 203 : 200, start.result.then)
    assert.equal(start.result.then.includes('삼만 원이 들어왔다'), paid)
    const account = start.picks.find((p) => p.i === first)
    if (!account.unsure) assert.equal(account.chips.some((c) => c.key === '현금'), paid)
    if (paid) {
      const old = resume(s)
      delete old.storyAnswers
      old.log = []
      old.album = []
      assert.match(scene(old, 26, 'w-lend-class').text, /다 받았/)
    }
    s.log = []
    s.album = []
    for (const atSchool of [-1, 0, 1, 2]) {
      const z = resume(s)
      if (atSchool !== -1) {
        const room = scene(z, 26, 'w-lend-class', atSchool, 3)
        assert.equal(room.text.includes('다 받았'), paid)
        if (first === 2) assert.match(room.text, /내가 했던 말/)
        if (atSchool === 0 && paid) {
          assert.match(room.picks.find((p) => p.i === 0).say, /소문/)
          assert.doesNotMatch(room.result.then, /먼저 갚|금요일/)
        }
      }
      for (const own of [-1, 0, 1, 2]) {
        const a = resume(z)
        if (own >= 0) {
          const page = scene(a, 27, 'w-lend-own', own)
          assert.doesNotMatch(page.text + page.result.then, /갚아|오천 원|먼저 줬다/)
          assert.equal(page.text.includes('또 전화'), paid)
        }
        for (const end of ['good', 'bad']) for (const last of [0, 1]) {
          const f = resume(a)
          const close = scene(f, 27, 'w-lend-' + end, last, 2)
          if (paid) {
            assert.match(close.text, /다 받았/)
            assert.doesNotMatch(close.text + close.result.then, /남은 돈|안 갚|갚지|갚았|못 받/)
          } else if (truth === 'owed' && atSchool === 0) assert.match(close.text, /남은 이만 원/)
          if (first === 0 && end === 'good' && last === 1) assert.match(close.result.then, /달력/)
          if (end === 'good' && (last === 1 || paid)) {
            const w = resume(f)
            w.turn = 28
            w.week = 1
            const note = e.wakeLine(w)
            assert.match(note?.text || '', last === 1 ? /커피 몇 번/ : /전화하진 말고/)
            w.week = 3
            w.turn = 29
            assert.equal(e.wakeLine(w), null)
          }
          if (truth !== 'owed') assert.doesNotMatch(close.text, /다 받았|이만 원|갚았/)
          assert.equal(f.현금, 200 + (paid ? 3 : 0) - (own === 2 ? 3 : 0))
          count++
        }
      }
    }
  }
  console.log('통과 · 간식값의 세 가지 사정, 반의 소문, 스스로 한 말, 통장과 결말 ' + count + '가지')
}

// 다른 선택은 모두 같은 초5 집. 관계가 좋아지면 빨간 눈금 위에서도 학습과 속얘기가 달라진다.
{
  const base = family(3183)
  base.turn = 26
  base.week = 1
  base.role = 'near'
  base.board = e.planBoard(base, 'balance')
  const metrics = []
  for (const value of [44.9, 45, 55, 59.9, 60, 72, 85]) {
    const s = resume(base)
    s.신뢰 = value
    const aims = e.pressure(s).aims
    const plot = Object.values(e.crushPlay.plots)[0]
    const clues = e.crushPlay.cards(s, e.crushPlay.start(s, plot.story))
    assert.equal(!!clues.find((c) => c.key === 'dinner').more, value >= 60)
    const power = e.learningPower(s), alone = e.slotGain(s, 'self:1')
    const high = resume(s)
    high.turn = 87
    const above = e.topRoom(high, 86)
    s.omen = { id: 'lend', used: [0], asked: 0 }
    s.truths = { lend: 'owed' }
    const heard = e.askSign(s)
    assert.equal(heard.open, value >= 45)
    assert.equal(!!s.omen.heard, heard.open)
    assert.equal(e.askSign(s), null)
    scene(s, 26, 'w-lend-open', 0, 2)
    metrics.push({ value, power, alone, above, stress: aims.스트레스[0], drive: aims.열정[0], heat: s.affair.heat })
  }
  assert(metrics[0].heat > metrics[1].heat)
  assert(metrics[0].alone < metrics[1].alone)
  for (const key of ['power', 'drive', 'above']) assert(metrics[2][key] < metrics[5][key], JSON.stringify(metrics))
  assert(metrics[2].stress > metrics[5].stress)
  assert.equal(metrics[5].above, metrics[6].above)
  assert(metrics[5].power < metrics[6].power)
  console.log('통과 · 아이와 사이 45·60 전후의 간식값과 첫사랑 대화, 55·72·85에서 의욕과 공부, 고등학교 과목별 성장')
}

// 단톡방에서 부모가 한 실수를 떠안은 아이만 나중에 같은 걱정을 한다.
{
  let total = 0
  for (let seed = 1; seed <= 8; seed++) for (const i of [0, 1, 2]) {
    const s = family(seed, i % 2, seed % 2)
    const then = scene(s, 25, 'a-wrong-chat', i).result
    const z = resume(s)
    z.log = []
    z.album = []
    z.truths = { moms: 'kids' }
    const chat = scene(z, 59, 'w-moms-open', i)
    assert.equal(chat.text.includes('저 봤어요'), then.then.includes('저 봤어요'))
    assert.equal(chat.text.includes('핑계'), i === 1)
    assert.equal(chat.text.includes('바로 전화해서'), i === 2)
    const child = scene(resume(z), 60, 'w-moms-child', 1)
    assert.equal(child.text.includes('또 내가 폰'), i === 1)
  }
  const endings = new Set()
  for (const truth of ['mine', 'rumor', 'kids']) for (const start of [0, 1, 2]) {
    const s = family(652 + start, start % 2, truth === 'mine' ? 0 : 1)
    s.현금 = 2000
    s.truths = { moms: truth }
    const row = scene(s, 26, 'w-moms-open', start)
    assert.doesNotMatch(row.text, /단톡방에 글|핑계/)
    const call = scene(resume(s), 26, 'w-moms-hurt-one', 0, 2)
    assert.equal(call.text.includes('그날 전화'), start === 1)
    assert.doesNotMatch(call.text, /카페/)
    assert.equal(scene(resume(s), 26, 'w-moms-coffee', 0, 3).text.includes('둘만 남'), start === 2)
    for (const meet of [false, true]) for (const child of [0, 1, 2, null]) {
      const z = resume(s)
      if (meet) scene(z, 26, 'w-moms-hurt-one', 0, 3)
      if (child != null) {
        const pillow = scene(z, 27, 'w-moms-child', child)
        if (child === 1) assert.match(pillow.result.then, meet ? /만나서/ : start === 1 ? /금방 끊/ : /아직 못 했/)
      }
      const cart = scene(z, 27, 'w-moms-mart', truth === 'kids' ? 2 : 1, 3)
      if (truth === 'kids') assert.match(cart.result.then, [/그날 밤/, /서운했다며/, /어른들 일이라며/, /모둠 숙제/][child ?? 3])
      assert.match(scene(resume(z), 28, 'w-moms-hurt-one').text, /마트에서/)
      for (const good of [0, 1]) {
        const r = resume(z)
        scene(r, 29, 'w-moms-good', good)
        assert.equal(e.pastChoice(resume(r), 'w-moms-good'), good)
        r.turn = 30
        const wake = e.wakeLine(r)
        assert.match(wake.text, good ? /빨래/ : /무릎/)
        total++
      }
      if (child !== 0 || meet) continue
      for (const choice of [0, 1, 2]) {
        const ended = resume(z)
        scene(ended, 29, 'w-moms-bad', choice)
        for (const gap of [11, 12, 13]) for (let i = 0; i < 3; i++) {
          const next = resume(ended)
          const bus = scene(next, 29 + gap, 'w-moms-later', i)
          assert.match(bus.text, [/한 해 가까이/, /꼬박 일 년/, /일 년 넘게/][gap - 11])
          assert.match(bus.text, [/어색하게/, /반찬통/, /게임/][choice])
          if (truth === 'rumor' && i === 2) assert.match(bus.result.then, /셋이 보자고/)
          assert.equal(e.pastChoice(resume(next), 'w-moms-later'), i)
          if (gap === 11 && choice === 2) {
            next.turn = 119
            next.style = {}
            const last = e.epilogue(next, -1)
            const words = last.since + last.ten.last
            assert.doesNotMatch(words, /모임 사람을 마트에서 만나면 서로 다른 줄/)
            if (/학부모 모임/.test(words)) {
              assert.match(words, [/계산대까지/, /장은 각자/, /묵은 얘기/][i])
              endings.add(i)
            }
          }
          total++
        }
      }
    }
  }
  assert.equal(endings.size, 3)
  console.log('통과 · 단톡방에서 한 실수와 세 집의 모임, 아이에게 한 말, 화해하기까지 걸린 시간과 결말 ' + total + '가지')
}

// 연말에 다른 일정이 꽉 차도 방학 전에 한 약속은 사라지지 않는다.
{
  const next = (s, t, week) => {
    s.turn = t
    s.week = week
    s.acts = [t, 3]
    s.queue = [{ kind: 'notice', week }]
    e.affairWeek(s)
    assert.equal(s.queue.at(-1).kind, 'notice')
    return s.queue.find((q) => q.affair)
  }
  for (const dec of [33, 45, 57]) for (const first of [0, 1, 2]) for (const second of [0, 1, 2]) {
    let s = family()
    scene(s, dec, 'a-left-out', first, 2)
    s = resume(s)
    const follow = next(s, dec, 3)
    assert.equal(follow?.id, ['w-left-ask', 'a-left-teacher', 'a-left-wait'][first])
    if (first === 2) assert.doesNotMatch(e.openStory(s, follow).text, /두 주|두 달/)
    e.choose(s, follow, second)
    const reported = first === 0 || second === 0
    for (let w = 0; w < 3; w++) assert(!next(s, dec + 1, w))
    s = resume(s)
    const eve = next(s, dec + 1, 3)
    if (reported) assert(!eve)
    const found = reported ? next(s, dec + 2, 0) : eve
    assert.equal(found?.id, reported ? 'a-left-sign' : 'w-left-eve')
    assert.equal(e.schoolToday(s), reported)
    if (reported) assert.equal(e.openStory(s, found).text.includes('저쪽 집'), first === 0)
    e.choose(s, found, 1)
    assert.equal(s.affair.count, 2)
    if (reported) {
      assert.match(scene(resume(s), dec + 3, 'w-left-good').text, /손 떨린/)
      assert.match(scene(resume(s), dec + 3, 'w-left-bad').text, /아직 안 괜찮았는데/)
    }
  }
  // 11월에 이미 조사관을 만난 집은 12월 마지막 등교 주에 결과가 나온다.
  const earlier = family(2540)
  scene(earlier, 56, 'a-left-out', 0, 1)
  scene(earlier, 56, 'w-left-ask', 1, 3)
  earlier.affair.step = 4
  earlier.affair.count = 1
  assert.equal(next(resume(earlier), 57, 3)?.id, 'a-left-sign')
  // 담임에게 알린 뒤 답을 못 듣고 방학까지 넘어간 옛 저장.
  const old = family(2540)
  scene(old, 57, 'a-left-out', 1, 2)
  scene(old, 58, 'a-left-summer', 1)
  old.affair.step = 1
  old.affair.count = 1
  const loaded = resume(old)
  const eve = next(loaded, 58, 3)
  assert.equal(eve?.id, 'w-left-eve')
  assert.match(e.openStory(loaded, eve).text, /그때 선생님이 한 명씩/)
  console.log('통과 · 따돌림을 처음 알게 된 겨울, 세 학년의 첫 선택과 그 뒤의 대답 27가지, 조사 결과와 예전 저장')
}

// 따돌림에 대처한 순서가 달라지면 저녁상에서 꺼내는 말과 졸업 편지도 달라진다.
{
  const closed = e.storyOf('w-left-class')
  const photo = e.storyOf('w-left-group').pick[1].risk
  const letters = e.affairs.left.letter
  let count = 0
  for (const truth of ['nick', 'missed', 'told']) {
    const s = family(79, truth === 'nick' ? 0 : 1)
    s.truths = { left: truth }
    scene(s, 25, 'a-left-out', 0)
    for (const how of [0, 1, 2]) {
      const signed = resume(s)
      scene(signed, 26, 'a-left-sign', how)
      if (how !== 1) assert.equal(photo.p(signed), 0)
      for (const answer of [-1, 0, 1, 2]) {
        const r = resume(signed)
        if (answer !== -1) scene(r, 27, how === 2 ? 'w-left-panel' : 'a-left-report', answer)
        if (answer === 2 || how === 2) assert.equal(photo.p(r), 0)
        // 몇 달 전 일지가 이미 밀린 집에서도 같은 말이어야 한다.
        r.log = []
        r.album = []
        for (let idx = 0; idx < 3; idx++) {
          const a = resume(r)
          const at = [29, 31, 34][idx]
          const good = scene(a, at, 'w-left-good', idx)
          assert.doesNotMatch(good.text, /와서 말했|와서 물었|다 같이 방|그 애도 미안|먼저 미안/)
          if (how === 2) assert.match(good.text, [/심의 결과/, /마지막 줄/, /자리도 모둠도/, /청소 당번표/][answer + 1])
          else if (answer >= 0) assert.match(good.text, [/책꽂이/, /답장/, /편지 안 받길/][answer])
          else if (how === 0) assert.match(good.text, /한 줄 더/)
          assert.equal(good.text.includes('급식은'), e.classWeek(a))
          const badHome = resume(r)
          const bad = scene(badHome, at, 'w-left-bad', idx)
          assert.doesNotMatch(bad.text, /작년에|까먹은 거라고 해도/)
          if (!e.classWeek(badHome)) assert.doesNotMatch(bad.text, /급식을 아직|점심때 혼자/)
          badHome.turn = 38
          assert.equal(closed.if(badHome), idx !== 0 && how !== 2)
          for (const [home, result, phrases] of [
            [a, 'good', [/뒤집어/, /답장/, /캡처 한 장/]],
            [badHome, 'bad', [/옆 동네/, /도서실/, /보드게임/]],
          ]) {
            const old = resume(home)
            old.turn = 119
            const msg = letters[result](old)
            assert.match(msg, phrases[idx])
            assert.match(msg, /초5/)
          }
          count += 2
        }
      }
    }
    const extra = resume(s)
    scene(extra, 26, 'a-left-sign', 0)
    for (const i of [0, 1, 2]) {
      const r = resume(extra)
      scene(r, 28, 'w-left-again', i)
      const after = scene(resume(r), 29, 'w-left-good')
      assert.match(after.text, [/신고한 뒤로/, /아무도 모르나/, /바로 얘기/][i])
      assert.doesNotMatch(after.text, /숙제방’도 없어졌다\./)
    }
    const b = family()
    b.truths = { left: truth }
    scene(b, 43, 'a-left-out', 1)
    scene(b, 44, 'a-left-teacher', 1)
    const glad = scene(resume(b), 45, 'w-left-good')
    if (truth === 'told') assert.match(glad.text, /울던/)
    if (truth === 'missed') assert.match(glad.text, /약속을 지켰다/)
    for (const i of [0, 1, 2]) {
      const finish = scene(resume(b), 46, 'w-left-bad', i)
      assert.match(finish.text, /다른 중학교/)
      assert.match(finish.picks.find(p => p.i === i).say, /중학교/)
      assert.doesNotMatch(finish.result.then, /지금 학교|하루에 한마디|졸업까지/)
    }
  }
  console.log('통과 · 사과 편지, 접촉 금지, 전학과 졸업, 그날 저녁과 마지막 편지 ' + count + '가지')
}

// 돈이 모자라 학원을 끊고도 멀다고 둘러댄 집, 아이에게 이미 이유를 말해 준 집.
{
  let count = 0
  for (const debt of ['coin', 'kin', 'wage']) for (const cell of ['phone', 'folder', 'none']) {
    const z = family(158, cell === 'folder' ? 0 : 1, debt === 'coin' ? 0 : 1)
    z.truths = { debt }
    if (cell !== 'none') z.flags[cell] = true
    scene(z, 37, 'w-debt', 0)
    scene(z, 38, 'w-debt-pay', 1)
    const keep = scene(z, 39, 'w-debt-again', 1).result
    assert.match(keep.then, /300만 원/)
    for (const idx of [0, 1, 2]) {
      const s = resume(z)
      scene(s, 40, 'w-debt-cut', 1)
      const a = scene(resume(s), 41, 'w-debt-kid', idx)
      if (idx === 0) assert.match(a.result.then, /공부 못해서.*여태 잘만 다녔/)
      if (idx === 1) {
        assert.match(a.result.then, /학원 다시/)
        assert.equal(a.result.then.includes('휴대폰'), cell === 'phone')
      }
      const g = resume(z)
      scene(g, 41, 'w-debt-gran', idx)
      const repaid = scene(resume(g), 42, 'w-debt-good')
      assert.match(repaid.text, /돌려줬다/)
      assert.equal(repaid.text.includes('5백만 원'), idx === 0)
      assert.equal(repaid.text.includes('카드'), debt !== 'wage')
      const x = scene(s, 43, 'w-debt-bad', 0)
      assert.equal(x.text.includes('카드'), debt !== 'wage')
      assert.equal(x.result.then.includes('휴대폰 요금'), cell !== 'none')
      const c = scene(s, 45, 'w-debt-half', idx)
      if (idx === 2) assert.equal(c.result.then.includes('사진을 찍어'), cell === 'phone')
      const end = resume(s)
      end.log = []
      end.album = []
      assert.match(e.tell(end, e.affairs.debt.letter.bad), [/28만 원/, /준비물값/, /14만 원/][idx])
      Object.assign(end, { turn: 50, week: 1, 부부: 80, queue: [], due: [], hush: 0 })
      const joined = e.looseEnds.line(end)
      assert.match(joined?.text || '', [/나 혼자/, /준비물값/, /계산기/][idx])
      assert.match(joined.text, /한 통장/)
      assert.equal(e.looseEnds.line(resume(end)), null)
      count++
    }
  }
  console.log('통과 · 학원을 쉰 이유, 맡은 통장과 카드, 휴대폰과 체험학습비가 편지와 화해로 이어지는 ' + count + '가지')
}

// 모둠 과제에는 아이가 이미 들은 말과 실제로 한 일이 남아야 한다.
{
  let count = 0
  for (const truth of ['idle', 'redo', 'home']) for (const open of [0, 1, 2]) {
    const start = family(517 + open, Number(truth === 'idle'), open % 2)
    start.flags.phone = true
    start.truths = { group: truth }
    scene(start, 49, 'w-group-open', open)
    for (const teach of [-1, 0, 1, 2, 3]) {
      const s = resume(start)
      if (teach !== -1) {
        s.temper.sensitive = teach === 3
        const teacher = scene(s, 49, 'w-group-teacher', Math.min(teach, 2), 3)
        assert.equal(teacher.text.includes('넷 이름으로'), open === 1)
        if (teach > 1) assert.match(teacher.result.then, teach === 3 ? /국어 모둠/ : /모둠 안 하기/)
      }
      s.log = []
      s.album = []
      for (const again of [-1, 0, 1, 2]) {
        const t = resume(s)
        if (again >= 0) {
          t.temper.sensitive = teach !== 3
          const next = scene(t, 50, 'w-group-again', again)
          assert.equal(next.text.includes('모둠 안 하기'), teach === 2)
          assert.equal(next.text.includes('국어 시간'), teach === 3)
        }
        const good = scene(resume(t), 51, 'w-group-good')
        const bad = scene(resume(t), 51, 'w-group-bad')
        assert.equal(good.text.includes('다음 실험도'), again < 0)
        if (truth === 'idle') {
          assert.equal(good.text.includes('약속대로 각자'), teach === 0)
          assert.doesNotMatch(good.text, /점수를 다시 보겠/)
        }
        if (truth === 'redo') assert.equal(good.text.includes('도로 넣었단다'), again === 0)
        if (truth === 'home') {
          assert.equal(good.text.includes('시간 바꿔'), again === 1)
          assert.equal(bad.text.includes('이름을 빼겠다고'), again !== 1 && open === 1)
          assert.doesNotMatch(bad.text, /놀았다고 흉본/)
        }
        count++
      }
      if (teach === 3) {
        delete s.storyAnswers
        assert.doesNotMatch(scene(resume(s), 50, 'w-group-again').text, /국어 시간|모둠 안 하기/)
      }
    }
  }
  for (const i of [0, 1, 2, 3]) {
    const s = family()
    s.turn = 75
    if (i < 3) scene(s, 75, 'c-peer', i)
    else {
      const r = e.choose(s, { kind: 'story', id: 'c-peer', week: 1 }, 2, 'partner')
      assert.match(r.then, /고양이/)
    }
    const next = scene(resume(s), 85, 'w-group-open')
    assert.match(next.text, [/1점/, /5점/, /감사합니다/, /고양이/][i])
  }
  // 폰이 없던 집은 중2 봄에 산다. 사기 전인 4월(61)에는 태블릿으로 쓰고, 산 뒤와 5월(62)부터는 제 폰으로 쓴다.
  for (const truth of ['made', 'both', 'self']) for (const [at, phone] of [[26, 0], [26, 1], [61, 0], [61, 1], [62, 0]]) for (const i of [0, 1, 2]) {
    const s = family()
    s.truths = { meme: truth }
    if (phone) s.flags.phone = true
    const opened = scene(s, at, 'w-meme-open', i)
    if (i === 2) assert.equal(opened.result.then.includes('태블릿'), !phone && at < 62)
    assert.equal(scene(resume(s), at, 'w-meme-new').text.includes('장난이라고 했지'), i === 2)
  }
  console.log('통과 · 사회 점수와 과학 실험, 아이가 다 고친 표, 교사와 나눈 말 ' + count + '가지와 지난 발표, 사진에 한 대답')
}

// 지난 출석부를 같은 달에 다시 세지 않는다. 결석한 짝꿍에게 연락할 때는 아이가 쓸 수 있는 기기를 쓴다.
{
  let count = 0
  for (const skip of ['unsure', 'friend', 'class']) for (const phone of ['none', 'folder', 'phone']) {
    const z = family(85, phone === 'folder' ? 1 : 0, skip === 'unsure' ? 1 : 0)
    if (phone !== 'none') z.flags[phone] = true
    z.truths = { skip }
    scene(z, 49, 'w-skip-belly', 2)
    for (const earlier of [-1, 0, 1, 2]) {
      const s = resume(z)
      if (earlier >= 0) {
        const sheet = scene(s, 51, 'w-skip-days', earlier)
        assert.match(sheet.title, /끝까지.*4일/)
        assert.match(sheet.text, /4일.*5일.*11일/)
        if (earlier === 2) assert.equal(sheet.result.then.includes('리모컨'), phone === 'none')
        assert.equal(sheet.picks.find(x => x.i === 2).say.includes('휴대폰'), phone !== 'none')
      }
      for (const i of [0, 1]) {
        const a = resume(s)
        const fresh = scene(a, i ? 53 : 51, 'w-skip-good', i, i ? 0 : 3)
        assert.match(fresh.text, [/11일.*9일/, /상담실/, /2교시/, /이틀 가고/][earlier + 1])
        if (earlier >= 0) assert.doesNotMatch(fresh.text, /못 간 날이 9일/)
        if (i) assert.match(fresh.result.then, /개학하면/)
        a.log = []
        a.album = []
        const reply = scene(resume(a), 56, 'w-skip-mate', 1)
        assert.match(reply.text, i ? /두 골목/ : /빈칸/)
        assert.equal(reply.text.includes('내 폰을 빌려'), phone === 'none')
        const msg = e.sceneLine(a, 'after', e.afterBook['w-skip-mate'][1]).text
        assert.equal(msg.includes('읽지는 마'), phone === 'none')
        const letter = e.tell({ ...a, turn: 119 }, e.affairs.skip.letter.good)
        assert.match(letter, i ? /두 골목/ : /달력/)
        assert.match(letter, /중1 때/)
        count++
      }
    }
    for (const i of [0, 1]) for (const j of [0, 1, 2]) {
      const a = resume(z)
      scene(a, 51, 'w-skip-bad', i)
      const b = resume(a)
      const card = scene(b, 57, 'w-skip-card', j)
      assert.match(card.text, i ? /사물함에 체육복/ : /이름표가 그대로/)
      const letter = e.tell({ ...b, turn: 119 }, e.affairs.skip.letter.bad)
      assert.match(letter, [/모른 척/, /비워 뒀/, /왜 전화/][j])
    }
  }
  for (const start of [50, 63, 77]) for (const i of [0, 1]) {
    const s = family(718, i, start % 2)
    s.flags.phone = true
    s.현금 = 500
    scene(s, start, 'w-night-raid', i)
    const test = scene(s, start + 2, 'w-night-guild', 1)
    assert.doesNotMatch(test.text + test.result.then, /망쳤다|하나도 못 풀/)
    const a = resume(s)
    scene(a, start + 3, 'w-night-good', i)
    const seat = scene(resume(a), start + 6, 'w-night-seat')
    assert.match(seat.text, i ? /토요일 저녁/ : /우유/)
    assert.match(e.tell(a, e.affairs.night.letter.good), i ? /거실/ : /우유/)
    const b = resume(s)
    scene(b, start + 3, 'w-night-bad', i)
    b.log = []
    b.album = []
    for (const j of [0, 1, 2]) {
      const r = resume(b)
      const bus = scene(r, start + 6, 'w-night-bus', j)
      assert.match(bus.text, i ? /화요일/ : /병원/)
      assert.doesNotMatch(bus.result.then, /남한테.*처음/)
      assert.match(e.tell(resume(r), e.affairs.night.letter.bad), [/머리띠/, /깨워 주지/, /정문/][j])
    }
  }
  console.log('통과 · 출석부와 짝꿍, 달력과 등굣길 ' + count + '가지, 배움터에서 돌아온 날과 새벽의 기억')
}

// 휴게소에서 숙소로. 늦게 도착해 주인을 못 본 밤의 열쇠, 파라솔에서 들은 노래와 여름 사진.
{
  let count = 0
  for (const area of [0, 5, 6]) for (const turn of [29, 41, 65, 89]) for (const t of [330, 375, 390]) {
    const s = family(346, +(area === 0), turn === 29 ? 0 : 1)
    Object.assign(s, { turn, week: 1, area, holiday: { kind: 4, turn, title: '가족 여행 2박 3일', text: '' } })
    const small = turn < 48
    const arrival = e.tripPlay.result(s, { ...e.tripPlay.start(s), t, did: ['wake', 'back', 'press', 'nap'], bad: [] })
    if (t > 375) {
      assert.match(arrival.body, /화분/)
      assert.doesNotMatch(arrival.body, /주인까지 웃었다/)
      for (const line of [arrival.album, arrival.body]) assert.match(line, small ? /여섯 번째/ : /일곱 번째/)
    } else assert.match(arrival.body, /주인까지 웃었다/)
    const id = small ? 'w-trip-wave' : 'w-trip-phone'
    e.eventPlays.close(s, { id, kind: 'story', play: { kind: 'trip' } }, arrival)
    const home = resume(s)
    assert.equal(scene(resume(home), turn, 'w-trip-room').text.includes('어젯밤엔'), t > 375)
    assert.equal(scene(resume(home), turn, 'w-trip-rain').text.includes('열쇠'), t > 375)
    const expected = area === 6 ? 'regions:9' : 'regions:8'
    if (small) {
      home.faced = { 'w-trip-wave': 0 }
      assert.equal(scene(resume(home), turn, id).text.includes('화분'), t > 375)
      const face = resume(home)
      face.faced['w-trip-wave'] = 1
      assert.equal(scene(face, turn, id).text.includes('화분'), t > 375)
    } else {
      home.flags.phone = true
      home.faced = { 'w-trip-phone': 0 }
      for (const song of ['mine', 'theirs', 'nap']) {
        const r = resume(home)
        r.temper.reason = true
        r.flags.plays.trip.did[3] = song
        const result = scene(r, turn, id, 0).result
        assert.match(result.then, /세 곡째/)
        assert.match(r.holiday.text, /세 곡/)
        assert.doesNotMatch(result.then, /네 번째/)
        assert.equal(result.then.includes('차에서'), song !== 'nap')
        r.flags.plays.trip.turn -= 12
        assert.doesNotMatch(scene(r, turn, id, 0).result.then, /차에서/)
      }
    }
    const result = scene(home, turn, id, 2)
    assert.equal(result.result.place, expected)
    assert.equal(home.holiday.tripScene.place, expected)
    count++
  }
  const s = family()
  s.affair = { id: 'debt' }
  s.seen['w-debt'] = 38
  assert.doesNotMatch(scene(s, 41, 'w-trip-room').text, /알기 전에/)
  s.seen['w-debt'] = 41
  assert.match(scene(s, 41, 'w-trip-room').text, /알기 전에/)
  console.log('통과 · 화분 밑 열쇠와 숙소에 도착한 때, 해운대와 남해의 여름 사진, 차에서 듣던 노래 ' + count + '가지')
}

// 우산을 갖다 준 날 현관에만 있었는지, 같이 밥까지 먹었는지 한 줄에도 남는다.
{
  let count = 0
  const back = (s) => e.feedLine(s, 'heart', { only: (r) => /옆머리가 짝짝이|우리 된장국에|손등에 핸드크림/.test(r.t) })
  for (const mom of [0, 1]) for (const girl of [0, 1]) for (const i of [0, 1, 2]) {
    const s = family(993, girl, mom)
    s.heart = { id: 'secret', from: 72, turn: 84, trust: 1, state: 'dating', step: 2, note: '' }
    s.turn = 89
    assert.equal(back(s), null)
    scene(s, 90, 'l-secret-meet', i)
    const b = resume(s)
    b.turn = 93
    assert.equal(e.pastChoice(b, 'l-secret-meet'), i)
    assert.equal(e.feedLine(b, 'heart', { only: (r) => r.t.includes('미용사 실기 시험') }), null)
    const t = back(b).text
    assert(!/[{}]|잠깐 본 게 다|undefined/.test(t), t)
    assert.match(t, [/된장국.*봉지/, /옆머리가 짝짝이/, /핸드크림.*손 안 튼대/][i])
    assert.equal(back(resume(b)), null)
    const cut = resume(s)
    scene(cut, 114, 'l-secret-cut', 0)
    assert.equal(back(cut), null)
    count++
  }
  console.log('○ 우산, 된장국과 핸드크림을 기억하고 미용실에 간 다음에는 같은 말을 거둔다', count)
}

// 수시 발표 전후, 전문대, 정시 접수, 마지막 전화를 서로 바꾸지 않는다.
{
  const endings = [
    [117, '', {}, '없음'],
    [117, '수시', { offers: [0] }, '없음'],
    [117, '수시', { registered: 0 }, '합격'],
    [118, '수시', { juniorBid: { year: 9, state: 'win' } }, '합격'],
    [118, '수시', { juniorBid: { year: 9, state: 'lose' } }, '접수 전'],
    [118, '정시', { regular: [0] }, '없음'],
    [119, '정시', { regular: [0], queue: [{ kind: 'wait' }] }, '대기'],
    [119, '정시', { regular: [0] }, '끝'],
    [119, '정시', { juniorBid: { year: 9, state: 'win' } }, '합격'],
    [119, '추가모집', {}, '끝'],
    [119, '추가모집', { registered: 2 }, '합격'],
  ]
  const groups = {
    '합격': /합격증을|신입생 단톡방/,
    '접수 전': /정시를 써야|정시가 남았|정시 모의지원/,
    '대기': /추가 합격은 전화/,
    '끝': /한 해 더 하면/,
  }
  for (const [turn, admission, more, got] of endings) {
    const b = Object.assign(family(), { turn, week: 2, admission, picks: [0], queue: [], sat: {} }, more)
    for (const [stage, line] of Object.entries(groups)) {
      const result = e.feedLine(resume(b), 'result', { only: (r) => line.test(r.t) })
      assert.equal(!!result, got === stage, [turn, admission, got, stage, result?.text].join(' '))
    }
  }
  console.log('○ 수시·전문대·정시·추가모집 발표와 접수 시점이 맞는 집에서만 그 얘기를 한다', endings.length * 4)
}

// 수업을 떠올릴 때 과목과 학년이 맞아야 한다. 학원이 여전히 남았는지도 본다.
{
  const line = (s, act, text, sub = 1) => e.feedLine(resume(s), act, { sub, out: 2, only: (r) => r.t.includes(text) })?.text
  const s = family()
  s.turn = 65
  s.dir = 'save'
  s.board = ['online:1']
  for (const [prev, now, expect] of [[null, null, false], ['tutor:1', null, false], ['academy:1', 'academy:3', false], ['academy:1', null, true]]) {
    s.board = ['online:1', ...(now ? [now] : [])]
    s.history = prev ? [{ turn: 64, board: [prev] }] : []
    for (const word of ['학원 대신 인강을', '학원 다닐 때는']) assert.equal(!!line(s, 'online', word), expect, word)
  }
  s.turn = 121
  for (const [when, key, yes] of [[101, 'online:1', false], [118, 'online:2', false], [119, 'tutor:1', false], [119, 'online:1', true], [120, 'online:1', false]]) {
    s.history = [{ turn: when, board: [key] }]
    const entries = e.feedLines.filter((r) => r.if === e.onlineLastYear)
    assert.equal(entries.length, 8)
    for (const r of entries) assert.equal(!!line(s, 'online', r.t), yes, when + key + r.t)
  }
  s.turn = 33
  s.flags = {}
  s.area = 1
  s.board = ['academy:1']
  for (const role of ['work', 'us', 'near', 'info']) for (const cell of [true, false]) {
    s.role = role
    s.flags.folder = cell
    assert.equal(!!line(s, 'partner', '단속 나왔어'), cell && ['work', 'us'].includes(role))
  }
  console.log('○ 작년에 들은 인강, 학원 그만둔 뒤, 아이에게 전화할 수 있는 귀갓길')
}

// 수학 94점인데 마지막 장을 통째로 안 풀었다고 하지 않는다. 과목을 바꿔도 그 과목만 읽는다.
{
  const paper = (turn, math, rest, band) => {
    const s = family(318)
    s.turn = turn
    s.week = e.examWeek(s)
    s.flags.phone = true
    s.marksLog = [{ turn, rows: ['국어', '수학', '영어', '사회', '과학'].map((sub) => ({ sub, score: sub === '수학' ? math : rest, band })) }]
    assert.equal(e.examPhase(s), 0)
    return s
  }
  const gets = (s, id) => e.buzz.fits(s, e.buzz.talkOf(id))
  const news = (s, re) => e.feedLine(resume(s), 'exam', { when: 0, only: (r) => re.test(r.t) })
  for (const score of [55, 74, 79, 80, 90, 94, 100]) {
    const s = paper(61, score, 98)
    assert.equal(gets(s, 'lastpage'), score < 80)
    assert.equal(gets(paper(61, 98, score), 'lastpage'), false)
    assert.equal(!!news(s, /첫날 망했/), score < 75)
    s.marksLog[0].turn--
    assert(!gets(s, 'lastpage'))
  }
  for (const s of [paper(85, 100, 100, 1), paper(85, 72, 70, 1)]) {
    assert(!gets(s, 'dontask'))
    assert(gets(s, 'easyexam'))
    assert(!news(s, /첫날 망했|시험을 망쳐|망했으니/))
  }
  const low = paper(85, 48, 40, 5)
  assert(!gets(low, 'easyexam'))
  assert(gets(low, 'dontask'))
  assert(!news(low, /시험을 잘 본 옷/))
  console.log('○ 시험 주 문자와 한 줄은 이번 시험의 해당 과목·점수·등급에 맞게')
}

// 고1 첫 시험의 과목은 종이에 찍힌 그대로, 영수증의 5만 원은 두 달 전 선택에 따라.
{
  for (const face of [0, 1, 2]) for (const score of [94, 100]) {
    const s = family()
    s.faced = { 'c-grade3': face }
    const item = e.storyOf('c-grade3')
    assert(!item.if(s))
    s.marksLog = [
      { turn: 85, rows: [{ sub: '수학', band: score === 100 ? 1 : 2, score: score === 100 ? 100 : 77 }, { sub: '국어', band: 1, score }] },
      { turn: 88, rows: [{ sub: '수학', band: 3, score: 74 }] },
    ]
    if (score === 100) s.marksLog[0].rows.reverse()
    assert(item.if(s))
    const v = scene(s, 86, 'c-grade3', 1)
    const said = v.text + JSON.stringify(v.lines)
    assert(said.includes('국어') && said.includes(score + '점') && said.includes('1등급'), said)
    assert(!said.includes('74점') && !said.includes('77점'))
    assert.match(v.result.then, /실수도 실력/)
    if (score === 100) assert(!/틀린 문제|오답/.test(v.result.then))
    assert(s.due.some((q) => q.id === 'c-mistake'))
    assert.match(scene(resume(s), 89, 'c-mistake').text, /첫 중간고사/)
  }
  for (const mom of [0, 1]) for (const girl of [0, 1]) for (const i of [0, 1, 2]) {
    const s = family(710, girl, mom)
    s.자율 = 90
    scene(s, 87, 'c-income', i)
    const b = resume(s)
    assert.equal(e.pastChoice(b, 'c-income'), i)
    assert.equal(b.due.some((q) => q.id === 'c-receipt'), i !== 1)
    if (i === 1) continue
    for (const j of [0, 1]) {
      const c = resume(s), cash = c.현금
      const v = scene(c, 89, 'c-receipt', j)
      if (!i) assert.match(v.text, /커피값 4만 원.*5만 원/)
      else assert.match(v.text, /살림해서 남긴 3만 원.*용돈 2만 원/)
      assert.equal(c.현금, cash - (j ? 4 : 5))
      assert.match(v.result.then, j ? /신발 가게/ : /지갑/)
    }
  }
  console.log('○ 고1 첫 시험과 그때 했던 말, 월급 인터뷰와 영수증까지')
}

// 같은 간격을 쓰는 세 가지 말다툼. 아이가 어디서 뭘 들었는지 다음 갈림길과 졸업 뒤에도 맞춘다.
{
  const why = (s, tie) => e.homeLater.why(s, { tie, m: { bond: 66 }, home: { share: () => 0, near: 0.3 } })
  const words = {
    'h-fight': [/애가 듣는다고/, /밤늦도록/, /같이 걷고/],
    'h-fight-clean': [/청소기를 받아/, /이불을 뒤집어/, /다섯 가지/],
    'h-fight-car': [/바나나우유/, /차에서 크게 싸운/, /용돈 봉투/],
  }
  const read = new Set()
  for (const id of Object.keys(words)) for (const i of [0, 1, 2]) {
    for (let seed = 3; seed < 44; seed++) {
      const s = family(seed, seed % 2, seed % 2)
      Object.assign(s, { 부부: 22, 체력: 90 })
      const { result } = scene(s, 49, id, i)
      const kind = id + '/' + i + (result.slipped ? '/slip' : '')
      if (!read.has(kind)) {
        read.add(kind)
        const saved = resume(s)
        saved.log = saved.album = []
        assert.equal(saved.seen['h-fight'], 49)
        assert.equal(e.pastChoice(saved, id), result.slipped ? -1 : i)
        const word = result.slipped ? id === 'h-fight-car' ? /혼자 돌아온/ : /여행 가방/ : words[id][i]
        for (const fork of ['h-rooms', 'h-counsel', 'h-post']) {
          const v = scene(resume(saved), 56, fork)
          if (fork !== 'h-post') assert.match(v.text, word, kind)
          if (i !== 1) assert.doesNotMatch(v.text, /크게 싸|싸운 뒤|그날 싸운/)
          assert.doesNotMatch(scene(resume(saved), 61, fork).text, word)
        }
        assert.doesNotMatch(why(saved, 'sameroof'), /크게 싸우고/)
        assert.equal(/애가 듣는다고/.test(why(saved, 'sameroof')), id === 'h-fight' && i === 0)
        assert.equal(/나가서 싸웠다/.test(why(saved, 'couple')), id === 'h-fight' && i === 2)
        if (id === 'h-fight-car') {
          saved.체력 = 90
          scene(saved, 81, 'h-fight', 0)
          assert.match(scene(resume(saved), 86, 'h-counsel').text, /애가 듣는다고/)
        }
      }
      if (i !== 1 || read.has(id + '/1') && read.has(id + '/1/slip')) break
    }
  }
  assert.equal(read.size, 12)
  const old = family()
  old.seen['h-fight'] = 48
  assert.doesNotMatch(scene(old, 55, 'h-counsel').text, /싸운|싸우|늦도록|애가 듣는다고/)
  for (const meal of [0, 1, 2]) for (const paper of [0, 1, 2]) for (const call of [1, 2]) {
    const s = family(73, paper % 2, meal % 2)
    scene(s, 48, 'h-cold-dinner', meal)
    const a = resume(s)
    const note = scene(a, 55, 'h-cold-paper', paper)
    assert.match(note.text, [/나만 얘기/, /김치볶음밥/, /같이 먹자는 말/][meal])
    const b = resume(a)
    const reply = scene(b, 66, 'h-separate', call).result.then
    if (call === 2) {
      assert.match(reply, paper === 2 ? /그 종이에/ : /사인했잖아/)
      assert.doesNotMatch(reply, paper === 2 ? /사인했잖아/ : /그 종이에/)
    }
    const c = resume(b)
    const back = scene(c, 67, 'h-return', 1)
    assert.match(back.text, call === 2 ? /나한테 말고/ : /거짓말했어/)
    assert.match(why(c, 'sameroof'), [/동그라미/, /이혼하는/, /서랍/][paper])
    assert.equal(why(c, 'couple').includes('동그라미'), paper === 0)
    if (call === 2) assert.match(scene(c, 115, 'h-separate', 2).result.then, /또 나야/)
  }
  console.log('○ 말다툼을 멈추거나 끝까지 한 날과 뜻대로 되지 않은 날 12가지, 저녁상과 사인, 전화를 부탁한 날 18가지')
}

// 저녁을 같이 먹으려고 한 선택과 야근 수당. 다른 부모의 퇴직을 들은 아이만 “도”라고 한다.
{
  const dropLogs = (s) => {
    const copy = resume(s)
    copy.log = copy.album = []
    return copy
  }
  for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) {
    const s = family(81 + a + b, a % 2, b % 2)
    const r = scene(s, 39, 'h-work-1', a)
    assert.match(r.result.then, [/18만 원/, /복사기 옆/, /여섯 시/][a])
    const m = dropLogs(s), junior = scene(m, 60, 'h-work-2', b)
    assert.match(junior.text, [/야근까지/, /복사기 옆/, /여섯 시까지만 있음/][a])
    const h = dropLogs(m)
    for (const c of [0, 1, 2]) {
      const z = dropLogs(h), v = scene(z, 86, 'h-work-3', c)
      assert.match(v.text, b === 0 ? /35만 원/ : [/18만 원/, /복사기 옆/, /여섯 시까지만 있음/][a])
      assert.equal(v.text.includes('35만 원'), b === 0)
      assert.equal(v.text.includes('18만 원'), b !== 0 && a === 0)
      assert.doesNotMatch(v.text, /년 넘게|내년이면 대학|도 회사 그만/)
      assert(v.text.length <= 160, v.text)
      const then = e.tell(z, v.result.slipped ? e.afterBook['h-work-3'][c].slip.t : e.afterBook['h-work-3'][c].t)
      assert.match(then, v.result.slipped ? /아직은/ : [/부딪힐까/, /따라왔던/, /버스/][c])
    }
    assert(!e.storyOf('h-work-3').crisis({ ...h, turn: 86, flags: { remote: true } }))
    assert(!e.storyOf('h-work-2').crisis({ ...s, turn: 72, seen: { 'h-far-office': 68 } }))
  }
  for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) {
    const s = family(129 + a + b, b % 2, a % 2)
    scene(s, 89, 'f-threepm', a)
    const next = dropLogs(s)
    assert.equal(scene(resume(next), 90, 'h-work-3').text.includes('도 회사 그만'), a === 0)
    const middle = scene(next, 92, a === 1 ? 'f-library' : 'f-apron', b)
    if (a !== 1) assert.equal(middle.text.includes('영화를 보러'), a === 2)
    if (a === 2) {
      assert(next.storyAnswers['f-threepm'].dare)
      assert.doesNotMatch(middle.text, /열세 시간/)
      const old = dropLogs(s)
      old.storyAnswers['f-threepm'] = { turn: 89, i: 2 }
      assert.match(scene(old, 92, 'f-apron').text, /열세 시간/)
      old.storyAnswers['f-threepm'].turn = 88
      assert.doesNotMatch(scene(old, 92, 'f-apron').text, /열세 시간|영화를 보러/)
    }
    const known = a !== 1 || b !== 2
    const z = dropLogs(next)
    assert.equal(scene(resume(z), 93, 'h-work-3').text.includes('도 회사 그만'), known)
    for (const c of [0, 1, 2]) {
      const v = scene(dropLogs(z), 95, 'f-newcard', c)
      assert.equal(v.text.includes('커피'), !known)
      assert.equal(v.text.includes('신발 가게'), a === 0)
      if (a === 1) assert.match(v.text, [/셔츠 단추/, /도서관 얘기/, /모르는 사람/][b])
      if (c === 2) assert.match(v.result.then, a === 1 ? /식권 세 장/ : /함박스테이크/)
    }
  }
  console.log('○ 초등 때 맡았던 일과 중학교 때 야근한 날, 퇴직을 알게 된 때와 새 직장 첫 월급 54가지')
}

// 수첩에서 비교하는 주사위 확률을 실제 초등학교 앞머리 보기와 대조한다.
{
  const preview = (s, id) => scene(s, id === 's-bangs' ? 36 : 89, id).picks.find((p) => p.dare).dare.n
  const s = family(1409)
  s.known = {}
  s.natures = {}
  const spouse = preview(s, 'f-threepm')
  for (const [trust, chance] of [[0, 35], [39.9, 35], [40, 45], [64.9, 45], [65, 55], [100, 55]]) {
    s.신뢰 = trust
    assert.equal(preview(s, 's-bangs'), chance)
    assert.equal(globalThis.bold.example(trust), chance)
    assert.equal(preview(s, 'f-threepm'), spouse)
  }
  // 좋아하는 방법과 알아낸 성향까지 같을 때, 관계가 더해져도 확률은 20~85 안에 든다.
  s.known = { 웃기: 1 }
  s.natures = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i, 1]))
  assert.equal(preview(s, 's-bangs'), 85)
  s.신뢰 = 20
  s.known = { 웃기: -1 }
  s.natures = {}
  assert.equal(preview(s, 's-bangs'), 20)
  console.log('○ 수첩의 35·45·55%와 앞머리를 같이 자르는 보기, 아이의 신뢰와 무관한 영화 보기, 확률 상한과 하한')
}

// 비상 연락처 3번. 중1 때 이틀 자고 온 체험학습을 되풀이하지 않고, 전화를 받은 날만 그렇게 기억한다.
{
  const keep = (s) => {
    const copy = resume(s)
    copy.log = copy.album = []
    return copy
  }
  let total = 0
  for (const first of [0, 1, 2]) for (const cell of ['none', 'folder', 'phone']) {
    const seen = new Set()
    for (let seed = 70; seed <= 110 && seen.size < 4; seed++) {
      const s = family(seed, first % 2, seed % 2)
      scene(s, 37, 'h-near-1', first)
      if (cell !== 'none') s.flags[cell] = true
      for (const i of [0, 1, 2]) {
        const a = keep(s)
        a.role = 'work'
        const trip = scene(a, 53, 'h-near-2', i)
        const missed = trip.result.slipped
        const index = missed ? 3 : i
        if (seen.has(index)) continue
        seen.add(index)
        assert.match(trip.text, [/월요일/, /계단/, /스피커/][first])
        assert.doesNotMatch(trip.text + trip.lines.join(' ') + trip.result.then, /수련회/)
        if (i === 2) {
          assert.equal(trip.result.then.includes('회사에서 정말'), cell !== 'none')
          assert.equal(trip.result.then.includes('방문 두 번'), cell === 'none')
        }
        const b = keep(a)
        const coat = scene(b, 93, 'h-near-3')
        assert.match(coat.text, [/그냥 한번 걸어/, /배 아플 땐/, /비상 연락처 1번/, /두 번 걸어도/][index])
        const why = e.homeLater.why(b, { tie: 'keys' })
        assert.match(why, [/진짜 받네/, /3번/, /이름을 썼다/, /두 번이나 놓쳤다/][index])
        assert(!/[{}]/.test(why))
        total++
      }
    }
    assert.equal(seen.size, 4)
  }
  const old = family()
  old.seen['h-near-2'] = 60
  assert.doesNotMatch(scene(old, 90, 'h-near-3').text, /체험관|1번|두 번/)
  assert.doesNotMatch(e.homeLater.why(old, { tie: 'keys' }), /놓쳤다|3번|1번|진짜 받네/)
  for (const i of [0, 1, 2]) {
    const s = family()
    scene(s, 62, 'h-info-2', i)
    const b = keep(s)
    const q = b.after.find((a) => a.id === 'h-info-2')
    assert(q)
    if (i === 1) assert(q.at - q.from >= 8)
    b.turn = Math.floor(q.at / 4)
    b.week = q.at % 4
    const line = e.afterLine(b, (a) => a.id === 'h-info-2')
    assert.match(line.text, [/목요일/, /또 아깝다고/, /세 개 맞힌/][i])
    assert.doesNotMatch(line.text, /모르고 문제집|시험을 준비시킨/)
    assert.match(scene(b, 88, 'h-info-3').text, [/설명회/, /다 풀라더니/, /내가 이겼/][i])
    total++
  }
  console.log('○ 스피커와 비상 연락처, 받지 못한 전화와 이삿날, 두 달 걸린 문제집과 다음 입시 ' + total + '가지')
}

// 뒷말을 한 아이, 뒤에서 제 흉을 들은 아이, 하지도 않은 말을 했다고 오해받은 아이.
{
  let count = 0
  const keep = (s) => {
    const copy = resume(s)
    copy.log = copy.album = []
    return copy
  }
  for (const cause of ['said', 'heard', 'added']) for (const first of [0, 1, 2]) {
    const s = family(108 + first, first % 2, cause === 'heard' ? 0 : 1)
    s.truths = { talk: cause }
    s.flags.phone = true
    scene(s, 61, 'w-talk-open', first)
    const door = scene(keep(s), 62, 'w-talk-hurt-me', 0)
    assert.match(door.result.then, { said: /흉본 건 맞아/, heard: /내 흉본 건/, added: /싫다고 안 했어/ }[cause])
    const wrote = keep(s)
    scene(wrote, 62, 'w-talk-hurt-me', 1)
    assert.match(scene(keep(wrote), 63, 'w-talk-hurt-you').text, /다시 전화/)
    for (const eat of [false, true]) for (const reply of [-1, 0, 1, 2]) {
      const a = keep(s)
      if (eat) scene(a, 62, 'w-talk-hurt-you', 1)
      if (reply >= 0) {
        const say = scene(a, 63, 'w-talk-sorry', reply)
        assert.equal(say.text.includes('휴지 줬잖아'), eat)
        assert.equal(!!a.flags.talkSorry, reply === 0 && cause !== 'added')
      }
      const b = keep(a)
      const good = scene(keep(b), 65, 'w-talk-good').text
      const bad = scene(keep(b), 65, 'w-talk-bad').text
      const letter = (side) => e.tell({ ...b, turn: 119 }, e.affairs.talk.letter[side])
      if (cause === 'said') {
        assert.equal(good.includes('사과해 줘서'), reply === 0)
        assert.equal(good.includes('네 흉본 거 미안해'), reply !== 0)
        assert.equal(letter('good').includes('모퉁이'), reply !== 0)
        assert.equal(bad.includes('다음 주'), reply === 1)
        assert.equal(letter('bad').includes('알았어'), reply === 0)
      } else if (cause === 'heard') {
        assert.equal(good.includes('요만큼'), reply === 0)
        assert.equal(good.includes('나도 뒤에서'), reply !== 0)
        assert.equal(letter('good').includes('요만큼'), reply === 0)
        assert.equal(bad.includes('서로 사과는'), reply === 0)
        assert.equal(letter('bad').includes('서로 사과'), reply === 0)
      } else {
        assert.equal(good.includes('못 믿어서'), reply === 0)
        assert.equal(good.includes('놀이터'), reply === 1)
        assert.equal(letter('bad').includes('안 한 말까지'), reply === 0)
      }
      count++
    }
    const away = keep(s)
    scene(away, 64, 'w-talk-away', 0)
    assert.match(e.tell(keep(away), e.affairs.talk.letter.bad), /답이 안 와서/)
    if (cause !== 'added') continue
    const teacher = keep(s)
    scene(teacher, 62, 'w-talk-teacher', 0)
    assert(teacher.flags.talkClear)
    assert.match(scene(keep(teacher), 65, 'w-talk-good').text, /두 개 먹어도 돼/)
    assert.match(scene(keep(teacher), 63, 'w-talk-third').text, /아직 안 괜찮은데/)
    for (const i of [0, 1, 2]) {
      const a = keep(teacher)
      scene(a, 63, 'w-talk-third', i)
      assert.match(scene(keep(a), 65, 'w-talk-good').text, [/아직 화는/, /피자/, /놀지 말라고/][i])
      count++
    }
  }
  console.log('○ 뒷말의 세 속사정, 부모가 만난 날과 아이가 사과한 날, 화해와 졸업 편지 ' + count + '가지')
}

// 중1 5월의 체험학습. 넣어 준 물건, 같은 해의 방 배정, 갈 수 없었던 집과 다음 해 여행.
{
  const p = e.playDays
  const photos = e.storyOf('b-photos340')
  const rooms = e.affairs.three.beats.find((b) => b.id === 'w-three-room')
  const clues = { game: '보드게임 상자', torch: '저 손전등', wear: '같은 티셔츠', umbrella: '같이 쓴 우산' }
  const terms = new Set()
  let n = 0
  for (let seed = 72; seed < 83; seed++) {
    const s = family(seed, seed % 2, seed % 3 === 0 ? 1 : 0)
    s.turn = 50
    s.week = 2
    assert(p.campOn(50, s))
    assert(rooms.if(s))
    const now = scene(resume(s), 50, 'b-gyosaeng', 0, 0)
    assert.doesNotMatch(now.text + now.result.then, /수련회|체험학습/)
    assert.match(now.result.then, /문틈으로 손만/)
    s.queue = [{ kind: 'camp', week: 2 }]
    assert(!rooms.if(s))
    for (const id of ['game', 'torch', 'wear', 'umbrella']) {
      const t = resume(s)
      const r = p.keepBag(t, 'camp', id === 'wear' ? {} : { [id]: 0 })
      const a = resume(t)
      a.queue = []
      assert(!rooms.if(a))
      const expect = id === 'umbrella' && !r.rains ? 'wear' : id
      terms.add(expect)
      assert.equal(a.flags.campBag.photo, expect)
      for (const turn of [51, 54, 55]) {
        a.turn = turn
        assert(photos.if(a))
        assert(!rooms.if(a))
        const v = scene(resume(a), turn, photos.id)
        assert(v.text.includes(clues[expect]))
        assert(v.text.startsWith(turn === 51 ? '지난달에' : '봄에'))
        assert.doesNotMatch(v.title + v.text, /수련회|수학여행/)
        n++
      }
      delete a.flags.campBag.photo
      assert.doesNotMatch(scene(resume(a), 55, photos.id).text, /보드게임|손전등|티셔츠|우산/)
      a.turn = 61
      assert(rooms.if(a))
      assert(photos.if(a))
      const next = scene(a, 61, photos.id, 0)
      assert.match(next.text, /수학여행/)
      assert.doesNotMatch(next.text, /보드게임|손전등|티셔츠|우산/)
      a.turn = 66
      assert(!rooms.if(a))
    }
    const gone = resume(s)
    gone.turn = 51
    assert(!photos.if(gone))
  }
  assert.equal(terms.size, 4)
  for (const t of [50, 61]) for (const cause of ['left', 'cut', 'mid']) for (const phone of [false, true]) {
    const s = family(111)
    s.flags.phone = phone
    s.truths = { three: cause }
    const stayed = scene(s, t, 'w-three-room', 2)
    assert.equal(stayed.result.then.includes('내 폰'), !phone && t < 62)
    assert(s.flags.threeStay)
    const a = resume(s)
    if (t === 50) assert(!p.campOn(50, a))
    a.turn++
    assert(!photos.if(a))
    const post = scene(a, t + 1, 'w-three-monday', 1)
    assert(post.text.includes(t === 50 ? '체험학습' : '수학여행'))
    assert(post.result.then.includes(t === 50 ? '체험학습' : '수학여행'))
    a.turn = 66
    assert.equal(photos.if(a), t === 50)
    n++
  }
  console.log('○ 5월 가방과 단체 사진, 빠진 여행과 이듬해 일정 ' + n + '가지')
}

// 배드민턴 짝 때문에 틀어진 세 친구. 실제로 들은 말과 이후 부모가 한 일만 편지에 남는다.
{
  const copy = (s) => {
    const a = resume(s)
    a.log = a.album = []
    return a
  }
  const letter = (s, key) => e.tell({ ...copy(s), turn: 119 }, e.affairs.three.letter[key])
  let n = 0
  for (const cause of ['left', 'cut', 'mid']) for (const first of [0, 1, 2]) {
    const s = family(56 + first, 1, first % 2)
    s.truths = { three: cause }
    scene(s, 38, 'w-three-open', first)
    const a = copy(s)
    const door = scene(a, 39, 'w-three-hurt-me', 1)
    assert.equal(door.text.includes('다른 애랑 놀면'), first === 2)
    const yes = copy(a)
    const heard = scene(yes, 42, 'w-three-good', 0)
    assert.match(heard.result.then, /계란/)
    const both = copy(s)
    scene(both, 39, 'w-three-hurt-me', 0)
    assert.match(letter(both, 'good'), /끝까지 들어 줘서/)
    if (first === 1) {
      const told = copy(s)
      scene(told, 39, 'w-three-told', 0)
      assert.match(letter(told, 'good'), /미안하다고 먼저/)
    }
    const gone = copy(s)
    const after = scene(gone, 40, 'w-three-away', 1)
    assert.match(after.result.then, /내 휴대폰/)
    assert.doesNotMatch(after.result.then, /그때 처음|보고 알았다/)
    assert.match(letter(gone, 'bad'), /답장/)
    for (const group of [0, 1, 2]) {
      const p = copy(s)
      p.flags.phone = true
      scene(p, 39, 'w-three-group', group)
      const chat = scene(p, 40, 'w-three-chat', 0)
      assert.equal(chat.result.then.includes('같은 모둠이 돼서 화해한'), cause === 'mid' && group === 0)
      for (const i of [0, 1]) {
        const b = copy(p)
        const done = scene(b, 42, 'w-three-good', i)
        assert.doesNotMatch(done.result.then, /계란/)
        assert.equal(done.text.includes('발표할 때'), cause === 'cut' && group === 2)
        assert.equal(done.text.includes('모둠에서 둘이'), cause === 'mid' && group === 0)
        const l = letter(b, 'good')
        assert.doesNotMatch(l, /끝까지 들어 줘서/)
        assert.equal(l.includes('다리가'), i === 1)
        assert.equal(l.includes('다른 애랑'), i === 0 && first === 2)
        n++
      }
      for (const i of [0, 1, 2]) {
        const b = copy(p)
        scene(b, 42, 'w-three-bad', i)
        const l = letter(b, 'bad')
        assert.equal(l.includes('앞치마'), i === 1)
        if (!i) assert.match(l, { left: /오래 갖고/, cut: /읽어 준/, mid: /한 명한테만/ }[cause])
        n++
      }
    }
  }
  console.log('○ 세 친구의 모둠과 단톡방, 전화, 전학, 세 켤레와 편지 ' + n + '가지')
}

// 초등 때 처음 폰 얘기를 꺼낸 까닭과 할머니의 털신. 같은 달이라도 먼저 받은 선물만 기억한다.
{
  const open = (s) => {
    const a = resume(s)
    a.log = a.album = []
    return a
  }
  const shoes = (s, t, i, week = 0) => {
    s.yarn = { id: 'shoes', step: 4, how: [1, 1, 1] }
    const v = scene(s, t, 'z2-shoes-4', i, week)
    s.yarn = null
    return v
  }
  const call = (s, i, w) => scene(s, 56, 'b-phone-due', i, w)
  let n = 0
  for (const mom of [0, 1]) for (const girl of [0, 1]) for (const face of [0, 1, 2]) {
    const s = family(675 + face, girl, mom)
    s.faced = { 'a-phone': face }
    scene(s, 28, 'a-phone', 1)
    const a = open(s)
    const later = e.tell(a, e.afterRow(a, { id: 'a-phone', i: 1 }).t)
    assert.match(later, [/젤리/, /후문 앞 문방구/, /일곱 시/][face])
    const first = scene(open(a), 48, 'b-firstphone', 0)
    assert.match(first.result.then, [/젤리/, /후문 앞 문방구/, /리본/][face])
    const old = open(a)
    delete old.faced
    const fallback = scene(old, 48, 'b-firstphone', 0)
    assert.doesNotMatch(fallback.text + fallback.result.then, /젤리|문방구|리본/)
    for (const pick of [0, 1, 2]) for (const i of [0, 1, 2]) {
      const early = open(a)
      if (face !== 0) scene(early, 48, 'b-firstphone', 1)
      const gift = shoes(early, face === 0 ? 44 : 56, pick)
      if (face === 0) scene(early, 48, 'b-firstphone', 1)
      assert.doesNotMatch(gift.text, /내 폰/)
      const late = call(open(early), i, 3).result.then
      assert.equal(late.includes('내 겨울 신발'), i === 1)
      assert.equal(late.includes('사진을 새 폰에도'), i === 1 && pick === 0)
      const other = open(a)
      scene(other, 48, 'b-firstphone', 1)
      const earlyCall = call(other, i, 0)
      assert.doesNotMatch(earlyCall.result.then, /겨울 신발|털신/)
      const gift2 = shoes(open(other), face === 1 ? 56 : 67, pick, 3)
      assert.equal(gift2.text.includes('내 폰 사 줬잖아'), i === 1)
      n += 2
    }
  }
  console.log('○ 젤리와 문방구와 알림장, 털신과 새 폰을 주고받은 순서 ' + n + '가지')
}

// 이어폰값 23만 원은 한 번만 돌려받는다. 먼저 한 사과와 서랍을 뒤진 뒤 나눈 얘기도 남긴다.
{
  const keep = (s) => {
    const c = resume(s)
    c.log = c.album = []
    return c
  }
  const read = (s, side) => e.tell({ ...keep(s), turn: 119 }, e.affairs.lost.letter[side])
  const setup = (cause, i) => {
    const s = family(992 + i, i % 2, cause !== 'planted' ? 1 : 0)
    s.truths = { lost: cause }
    s.현금 = 300
    scene(s, 38, 'w-lost-open', i)
    return keep(s)
  }
  let n = 0
  for (const i of [0, 1, 2]) {
    const z = setup('clean', i)
    for (const reply of [-1, 0, 1, 2]) {
      const a = keep(z)
      scene(a, 39, 'w-lost-mom', 1)
      assert.equal(a.현금, 277)
      if (reply !== -1) scene(a, 40, 'w-lost-refund', reply)
      assert.equal(a.현금, reply === -1 ? 277 : 300)
      for (const end of ['good', 'bad', 'away']) for (const j of [0, 1]) {
        const b = keep(a)
        const v = scene(b, 42, 'w-lost-' + end, j)
        const cost = end === 'bad' && j === 1 ? 6 : 0
        const cash = v.picks.find((p) => p.i === j).chips.find((k) => k.key === '현금')?.n || 0
        assert.equal(cash, (reply === -1 ? 23 : 0) - cost)
        assert.equal(b.현금, 300 - cost)
        assert.equal(v.text.includes('23만 원'), reply === -1)
        if (end === 'good') assert.equal(v.text.includes('놀이터에서'), reply === 2)
        if (end === 'away' && reply === 0) assert.doesNotMatch(v.text, /이제야/)
        if (end !== 'away' && reply === 1) assert.match(read(b, end), /돈보다/)
        n++
      }
    }
    for (const cause of ['took', 'planted', 'clean']) {
      const a = setup(cause, 2)
      if (cause !== 'clean') scene(a, 39, 'w-lost-found', 0)
      scene(a, 40, 'w-lost-drawer', i)
      for (const end of ['good', 'bad']) {
        const b = keep(a)
        scene(b, 42, 'w-lost-' + end, 1)
        const letter = read(b, end)
        assert.match(letter, [/마트 가는 길/, /미안하다는 말이 먼저/, /영수증이랑 충전기/][i])
        assert.doesNotMatch(letter, /들어 줘서/)
        n++
      }
    }
    const b = setup('took', 0)
    scene(b, 39, 'w-lost-found', i)
    scene(b, 40, 'w-lost-back', 0)
    for (const later of [-1, 0, 1]) {
      const x = keep(b)
      if (later >= 0) scene(x, 41, 'w-lost-late', later)
      assert.match(scene(keep(x), 42, 'w-lost-good').text, [/화냈던/, /그만 미안해해/, /선생님 없이/][later + 1])
      assert.match(read(x, 'good'), [/같이 연습/, /세 글자/, /선생님 앞에서/][later + 1])
      assert.match(scene(keep(x), 42, 'w-lost-bad').text, /사과는 했지만/)
      n++
    }
  }
  console.log('○ 이어폰 사과, 서랍과 졸업 편지, 환불 전후의 전학과 잔액 ' + n + '가지')
}

// 담임이 먼저 부른 날, 부모가 상담을 신청한 날이 어느 쪽이 먼저여도 서로 모르는 척하지 않는다.
{
  const saved = (s) => {
    const a = resume(s)
    a.log = a.album = []
    if (a.affair) a.affair.turns = []
    return a
  }
  let n = 0
  for (const cause of ['chatty', 'hope', 'mixup']) for (const i of [0, 1, 2]) {
    const s = family(640 + i, i % 2, cause === 'chatty' ? 0 : 1)
    s.truths = { scold: cause }
    scene(s, 38, 'w-scold-open', i)
    delete s.flags.scoldWrote
    for (const response of [0, 1, 2]) {
      const a = saved(s)
      const first = scene(a, 39, 'w-scold-hurt-teacher', response)
      assert.equal(first.text.includes('지난번 전화'), i === 1)
      const paper = scene(saved(a), 40, 'w-scold-paper', 2)
      assert.match(paper.text, /저번에 만났잖아/)
      assert.match(paper.result.then, [/급식 당번/, /셋이 얘기했잖아/, /손 들어도/][response])
      assert.doesNotMatch(paper.result.then, /말밖에 못 들었다/)
      const b = saved(s)
      scene(b, 39, 'w-scold-paper', response)
      const second = scene(saved(b), 40, 'w-scold-hurt-teacher')
      assert.equal(second.text.includes('상담할 때'), response === 0)
      assert.equal(second.text.includes('안 간다며'), response === 2)
      assert.equal(scene(saved(b), 40, 'w-scold-hurt-me').text.includes('상담에 가지 말라고'), response === 0)
      scene(a, 40, 'w-scold-hurt-me', 0)
      for (const ask of [0, 1, 2]) {
        const x = saved(a)
        scene(x, 41, 'w-scold-seat', ask)
        const yes = scene(saved(x), 42, 'w-scold-good')
        const no = scene(saved(x), 42, 'w-scold-bad', 0)
        assert.equal(no.result.then.includes('셋이 다시'), response === 1)
        if (cause === 'mixup') {
          assert.equal(yes.text.includes('앞자리로 옮긴 날'), ask === 0)
          assert.equal(no.text.includes('미안하다'), ask === 0)
        } else if (cause === 'chatty') {
          assert.equal(yes.text.includes('공책'), response === 0)
          assert.match(no.text, /편의점/)
        } else {
          assert.equal(yes.text.includes('손을 들어도'), response === 2 || i === 1)
          assert.equal(no.text.includes('모르는 문제'), ask === 0)
        }
        n++
      }
    }
  }
  console.log('○ 먼저 온 상담 안내와 뒤늦은 면담, 교탁 앞자리, 혼났던 이유 ' + n + '가지')
}

// 대학을 고르는 밤에 꺼낼 수 있는 기억은, 그 학교에서 진짜 있었던 일뿐이다.
{
  const memories = /학생증|분식집|정문 사진|붙고 나서|제육/
  for (const [i, order, expected] of [[0, true, '학생증'], [1, true, '정문 사진'], [1, false, '분식집'], [2, false, '붙고 나서']]) {
    const s = family(72, +order, +!order)
    s.goal = { id: 3, turn: 92 }
    s.temper.order = order
    scene(s, 106, 'u-campus', i)
    const z = resume(s)
    z.turn = 119
    const line = e.kidReason(z, 3, 7)
    assert(line.includes(expected), line)
    assert.doesNotMatch(e.kidReason(z, 4, 7), memories)
    assert.doesNotMatch(e.kidReason(z, 4, 3), /가 봤|다녀|같이 갔/)
    assert.match(e.kidReason(z, 4, 1), /약학과 수업/)
    assert.match(e.kidReason(z, 4, 5), /약학과 수업/)
    const old = resume(s)
    delete old.storyAnswers['u-campus']
    assert.doesNotMatch(e.kidReason(old, 3, 7), memories)
    old.storyAnswers = s.storyAnswers
    old.goal.turn = 107
    assert.doesNotMatch(e.kidReason(old, 3, 7), memories)
    scene(s, 112, 'u-dream-bus', 1)
    const later = resume(s)
    later.turn = 119
    assert.match(e.kidReason(later, 3, 7), /제육/)
  }
}
console.log('통과 · 대학 구경을 미룬 집, 같이 간 집, 혼자 가 본 두 결과와 나중에 들른 날')

// 평촌 벼룩시장은 달력에 직접 적힌 선택이 없어도 동네와 첫 봄의 추첨으로 열린다.
{
  const s = e.startFamily({ girl: 0, mom: 1, diff: 1, name: '도현', area: 8 }, 1770)
  const id = 'ho-t-flea'
  for (let n = 0; n < 160 && s.turn < 28; n++) {
    const q = e.current(s)
    if (q?.id === id) break
    if (q) e.autoItem(s, q)
    else e.weekTick(s)
  }
  assert.equal(e.current(s)?.id, id)
  assert(s.turn < 28)
  const first = e.openStory(s, e.current(s))
  assert.match(first.text, /평촌 중앙공원/)
  for (const [i, now, after] of [[0, /풀어 주셨다/, /매일 차고/], [1, /베개 밑/, /치킨/], [2, /중고|6만 원/, /할아버지/]]) {
    const z = resume(s)
    const answer = e.choose(z, e.current(z), i)
    assert.match(answer.then, now)
    const h = resume(z)
    assert.match(e.sceneLine(h, 'after', e.afterBook[id][i]).text, after)
  }
}
console.log('통과 · 평촌의 첫 봄에 실제로 열린 벼룩시장과 시계를 팔아 버린 뒤 세 갈래')

// 짝사랑 소문 뒤에 돌아오는 마음. 지우개와 영화 사이에 소문이 난 집도 한 번만 꺼낸다.
{
  const keep = (s) => {
    const z = resume(s)
    z.log = z.album = []
    return z
  }
  const echo = /칼국수 먹을 때|별로라고 했던 거|공책은 버렸는데/
  let count = 0
  for (const late of [false, true]) for (const truth of ['loud', 'told', 'seen']) for (const opening of [0, 1, 2]) {
    const s = family(131 + opening, 1, +(truth !== 'seen'))
    s.truths = { leak: truth }
    s.flags.phone = true
    const turn = late ? 64 : 43
    if (late) {
      s.seen['f-shampoo'] = 60
      scene(s, 63, 'f-eraser', 2)
    }
    scene(s, turn, 'w-leak-open', opening)
    const own = scene(keep(s), turn, 'w-leak-own', 0, 2)
    assert.equal(own.result.then.includes('그래서 뭐'), opening === 2)
    scene(s, turn, 'w-leak-board', opening, 3)
    for (const door of [-1, 0, 1, 2]) {
      const a = keep(s)
      if (door >= 0) {
        const meeting = scene(a, turn + 1, 'w-leak-friend', door)
        assert.equal(meeting.result.then.includes('네가 대답을 안 해서'), door === 0 && truth === 'told' && opening === 2)
      }
      for (const [end, i] of [['good', 0], ['bad', 0], ['bad', 1]]) {
        const b = keep(a)
        const option = end === 'good' ? scene(b, turn + 2, 'w-leak-good').picks[0].i : i
        const done = scene(b, turn + 2, 'w-leak-' + end, option)
        if (end === 'good') {
          assert.equal(/울던 날부터|라면만 먹던 날부터|방문 앞에서 서로/.test(done.text), door === 0, done.text)
          assert.equal(done.text.includes('나도 전화로'), opening === 1 && truth !== 'told', done.text)
        }
        const c = keep(b)
        const expected = end === 'bad' ? (i === 0 ? '칼국수 먹을 때' : '') : ({ loud: '별로라고 했던 거', seen: '공책은 버렸는데', told: '' })[truth]
        c.seen['f-shampoo'] = 60
        const eraser = late ? '' : scene(c, 63, 'f-eraser', opening).text
        const movie = scene(keep(c), late ? 73 : 66, 'f-question').text
        const line = late ? movie : eraser
        assert.equal(echo.test(line), !!expected, line)
        if (expected) assert(line.includes(expected), line)
        if (!late) assert.doesNotMatch(movie, echo)
        if (end === 'bad') {
          const old = keep(b)
          old.seen['f-shampoo'] = 60
          delete old.storyAnswers['w-leak-bad']
          assert.doesNotMatch(scene(old, late ? 73 : 63, late ? 'f-question' : 'f-eraser').text, echo)
        }
        const other = keep(c)
        other.heart = { id: 'library', state: 'like' }
        assert.equal(e.crushAgain(other, late), '')
        count++
      }
    }
  }
  console.log('통과 · 짝사랑의 세 소문, 전화와 방문 앞 사과, 지우개와 영화의 순서 ' + count + '가지')
}

// 도장을 그만둔 집에도 예체능 시간표가 남을 수 있다. 도복을 다시 입는 날은 따로 지킨다.
{
  const id = 'a-taekwondo'
  const gym = /태권도장|태권도 승급/
  const tryLesson = (z, r) => e.feedLine(resume(z), 'academy', { sub: 5, out: r.out, only: (x) => r === x })
  const active = e.feedLines.filter((r) => r.act === 'academy' && gym.test(r.t))
  const homeKick = e.feedLines.find((r) => r.t.includes('태권도에서 배운 발차기'))
  assert.equal(active.length, 4)
  const visits = new Set()
  for (const face of [0, 1, 2]) for (const i of [0, 1, 2]) {
    const s = family(8754, +(i !== 1), face % 2)
    s.flags.met = [id, ...[0, 1, 2].filter((n) => n !== face).map((n) => e.faceMark(id, n))]
    s.turn = 27
    s.자율 = 90
    s.표현 = 90
    s.현금 = 900
    s.board = ['academy:5', 'self:1', 'academy:5', 'family', 'academy:5', 'family', 'family']
    for (const r of active) assert(tryLesson(s, r), r.t)
    const opening = scene(s, 27, id, i)
    visits.add(opening.text.replace(/하린이|시우/g, '아이'))
    assert.equal(s.faced[id], face)
    assert.equal(s.현금, i === 1 ? 884 : 900)
    const z = resume(s)
    z.log = z.album = []
    z.turn = 28
    z.board[0] = 'academy:5'
    assert.equal(e.pastChoice(z, id), i)
    for (const r of active) assert.equal(tryLesson(z, r), null, r.t)
    assert(tryLesson(z, homeKick))
    const due = z.due.find((q) => q.id === 'a-gym-again')
    assert.equal(!!due, i !== 1)
    if (!due) continue
    for (const turn of [30, 32, 34]) {
      const h = resume(z)
      h.turn = turn
      h.week = 0
      const item = { ...due, kind: 'story', week: 0 }
      h.queue = [item]
      const line = e.openStory(h, item).text
      assert(line.includes(['세 달', '다섯 달', '일곱 달'][(turn - 30) / 2]), line)
      assert.match(line, [[/울었다더니/, /멀리 돌아가던/], [/혼자 띠 매나/, /인사 못 하고/], [/맨 앞에 서/, /맨 뒤에 숨은/]][face][i / 2])
      assert.match(e.choose(h, item, 0).then, [/앞니/, /혼자 맨 띠/, /열두 명/][face])
    }
  }
  assert.equal(visits.size, 3)
}
console.log('통과 · 도장 그만둔 세 가지 사정, 세 선택과 다시 부른 세 시기, 예체능 학원 다섯 줄')

// 설거지로 갚는 날. 신발을 산 까닭은 봉투를 열었을 때가 아니라 할머니께 드린 뒤에야 안다.
{
  function later(saved, end) {
    const s = resume(saved)
    s.turn = 119
    s.affairs = { scam: end }
    s.style = {}
    e.homeLater.recall()
    // 다른 추억으로 넘어가지 않는 집을 골라 실제 10년 뒤 글에서 확인한다.
    for (let seed = 1; seed <= 32; seed++) {
      s.seed = seed
      if (e.roll(s, 'later/deed', 0) > 0.3) continue
      return e.homeLater.page(s, {
        ahead: '', tie: 'home', cold: false, c: null, first: { text: '졸업했다.', place: 'living' },
        m: { bond: 65 }, home: { hobby: () => 0 },
      }).since
    }
    assert.fail('사기 사건을 돌아볼 집')
  }
  const amounts = { card: '스물다섯', more: '일흔', pool: '일흔다섯' }
  const fee = { card: 0, more: 14, pool: 15 }
  let count = 0
  for (const truth of Object.keys(amounts)) for (const shoes of [-1, 0, 1, 2]) for (const rest of [-1, 0, 2]) {
    const s = family(91 + shoes, Number(rest === 0), Number(shoes > 0))
    if (shoes >= 0) {
      s.yarn = { id: 'shoes', step: 3, how: [1, 0] }
      scene(s, 40, 'z2-shoes-3', shoes ? 2 : 0)
      if (shoes !== 1) scene(s, 42, 'z2-shoes-4', 0)
      s.yarn = null
    }
    s.truths = { scam: truth }
    scene(s, 46, 'w-scam-open', rest === -1 ? 2 : 0)
    if (rest >= 0) scene(s, 46, 'w-scam-rest', rest, 2)
    scene(s, 47, 'w-scam-again', 2)
    s.log = s.album = []
    const a = resume(s)
    const text = scene(a, 48, 'w-scam-bad', 0).result.then
    assert.equal(a.현금, s.현금 - fee[truth])
    assert(text.includes(amounts[truth] + ' 번'), text)
    assert(text.includes(rest === 2 ? '용돈도' : rest < 0 ? '수업료로 치자며' : '안 갚아도 된다며'), text)
    assert.equal(text.includes('그때도'), shoes === 1, text)
    assert.equal(text.includes('할머니 신발'), shoes === 2, text)
    count++
  }
  const wake = (s) => e.tell(s, e.affairs.scam.wake.good[0].t(s))
  for (const end of ['good', 'bad']) for (const i of [0, 1]) {
    const s = family()
    s.truths = { scam: 'pool' }
    scene(s, 46, 'w-scam-open', 0)
    scene(s, 47, 'w-scam-rest', 1)
    const id = 'w-scam-' + end
    const text = scene(s, 48, id, i).text
    s.log = s.album = []
    const z = resume(s)
    if (end === 'good') {
      assert.match(text, /친구들 몫 십만 원/)
      assert.match(wake(z), i ? /볼펜/ : /구매 확정/)
    }
    assert.match(later(z, end), end === 'good' ? (i ? /볼펜/ : /돈 넘어가는/) : (i ? /송금하기 전에/ : /이천 원/))
    delete z.storyAnswers[id]
    if (end === 'good') assert.doesNotMatch(wake(z), /볼펜|구매 확정/)
    assert.doesNotMatch(later(z, end), /볼펜|돈 넘어가는|이천 원/)
  }
  console.log('통과 · 사기 사건의 돈과 설거지 약속 ' + count + '가지, 신발을 샀던 날과 마지막 선택 네 가지, 기록이 없는 집')
}

// 화장실에서 온 연락은 화면, 본문과 발신자가 같다. 시험 날에는 그 집에서 실제로 겪은 일만 돌아온다.
{
  let n = 0
  for (const mom of [0, 1]) for (const device of ['', 'folder', 'phone']) for (const first of [0, 1, 2]) {
    const s = family(80 + first, 1, mom)
    if (device) s.flags[device] = true
    const sms = scene(s, 39, 'a-first-period', first)
    assert.equal(sms.text.includes('대신'), !device)
    assert.equal(sms.text.includes('모르는 번호'), !device)
    assert.equal(sms.lines[0][0], e.tell(s, device ? '{아이}' : '{친구}'))
    assert.doesNotMatch(sms.text, /폰을 빌려/)
    s.log = s.album = []
    for (const i of [0, 1]) {
      const next = resume(s)
      const { result } = scene(next, 76, 'c-pads', i)
      const t = result.then
      assert.equal(/흰 바지/.test(t), i === 0 && first === 0 && !!mom, t)
      assert.equal(/직원분/.test(t), i === 0 && first === 0 && !mom, t)
      assert.equal(/같이 찾아보고/.test(t), i === 1 && first === 1, t)
      assert.equal(/케이크/.test(t), i === 0 && first === 2, t)
      assert.doesNotMatch(t, /종류가 그렇게 많은 줄|내일 볼 시험/)
      assert.equal(s.현금 - next.현금, i ? 0 : 4)
      n++
    }
    delete s.storyAnswers['a-first-period']
    for (const i of [0, 1]) {
      const t = scene(resume(s), 76, 'c-pads', i).result.then
      assert.doesNotMatch(t, /흰 바지|직원분|같이 찾아보고|케이크|그렇게 많은 줄/)
    }
  }
  console.log('통과 · 초6 학교에서 연락한 사람, 폴더폰과 스마트폰, 중3 시험 날까지 이어지는 기억 ' + n + '가지와 예전 저장')
}

// 폴더폰도 문자와 통화는 된다. 단톡방에는 스마트폰이 있어야 직접 들어간다.
{
  for (const phone of ['', 'folder', 'phone']) {
    const base = family(372, 0, 1)
    if (phone) base.flags[phone] = true
    base.turn = 52
    const s = resume(base)
    for (const three of ['good', 'bad']) {
      s.affairs = { three }
      const ride = scene(s, 52, 'b-cars')
      assert.equal(ride.text.includes('폰을'), !phone, ride.text)
      assert.equal(ride.text.includes('새 친구'), !phone && three === 'bad')
    }
    const game = scene(s, 53, 'b-pc', 1)
    assert.equal(game.text.includes('모르는 번호'), !phone)
    assert.equal(game.result.then.includes('아까 그 번호'), !phone)
    assert.equal(game.result.then.includes('한테도 걸었다'), !!phone)
    const porridge = e.storyOf('b-marry').pick[1].then(s)
    assert.equal(porridge.includes('집으로'), !phone)
    assert.doesNotMatch(porridge, /맛이 없어서/)
    s.turn = 61
    assert.equal(e.storyOf('b-blue').if(s), phone === 'phone')
    assert.equal(e.storyOf('b-blue-mine').if(s), phone !== 'phone')
    if (phone) assert.match(scene(s, 61, 'b-door', 2).result.then, /시우한테서 문자가/)
  }
  console.log('통과 · 폴더폰, 스마트폰과 폰 없는 집의 학원 마중, PC방 전화, 배탈과 방문, 새벽 단톡방')
}

// 월초에 잡은 학교 일도 실제로 놓인 주에 등교하는지 본다. 방학에도 집에서 이어지는 일은 남긴다.
{
  const pe = '체육 시간에 짝이 없어서 선생님과 배드민턴을 쳤단다.'
  for (const [t, w, school] of [[52, 2, true], [52, 3, false], [53, 2, false], [53, 3, true], [58, 1, false], [59, 1, true], [59, 2, false]]) {
    const s = Object.assign(family(190, 0), { turn: t, week: w })
    assert.equal(e.amiss(s, pe), !school)
    assert(!e.amiss(s, '초등학교 때 체육 시간에 같이 놀던 친구다.'))
    for (const id of ['a-first-period', 'b-voice', 'b-marry']) assert.equal(e.classMisses(s, e.storyOf(id)), !school)
    s.seen['w-three-open'] = 50
    s.storyAnswers = { 'w-three-open': { i: 2, turn: 50 } }
    assert.equal(scene(s, t, 'w-three-hurt-me', undefined, w).text.includes('내일 아침에'), school)
    const result = scene(s, t, 'w-lost-last', 2, w)
    assert.equal(result.text.includes('반에서'), school)
    assert.equal(result.result.then.includes('통화'), !school)
    assert.equal(scene(s, t, 'w-account-last', 0, w).result.then.includes('1교시'), school)
    s.faced = { 'h-onion': 1 }
    const onion = scene(s, t, 'h-onion', 0, w).result.then
    assert.equal(onion.includes('급식'), school, onion)
    assert.equal(onion.includes('과자 봉지'), !school, onion)
    assert.equal(e.storyOf('b-door').pick[1].risk.then(s).includes('학교에 갔다'), school)
  }
  const weeks = new Set()
  for (let seed = 1; seed <= 32; seed++) {
    const s = family(seed, 0)
    s.turn = 52
    s.due = [{ turn: 52, id: 'b-marry' }, { turn: 52, id: 'b-voice' }]
    s.board = e.planBoard(s, 'balance')
    e.issueMonth(s)
    for (const id of ['b-voice', 'b-marry']) {
      const q = s.queue.find((row) => row.id === id)
      if (!q) continue
      assert(q.week < 3, id + ' 여름방학 ' + q.week)
      weeks.add(id)
    }
  }
  assert.equal(weeks.size, 2)
  const ring = scene(family(72, 0), 51, 'b-voice', 1)
  assert.match(ring.text, /교무실 전화/)
  assert.match(ring.result.then, /두 번 더.*네 번째/)
  console.log('통과 · 32집의 7월 배정 주, 방학 경계 일곱 번과 결석 문자, 변성기 전화, 방문과 양파, 세 가지 큰일')
}

// 지갑의 5만 원. 직접 물은 날과 짝이 축의금 얘기를 먼저 꺼낸 날에 똑같은 일을 기억한다.
{
  const ask = (saved, hand) => {
    const s = resume(saved)
    s.log = s.album = []
    if (!hand) {
      const v = scene(s, 56, 'b-wallet', 1)
      return [v.text, v.result.then]
    }
    scene(s, 56, 'b-wallet')
    const q = s.queue[0], how = e.passOf(s, q, true)
    assert.equal(how?.who, 'partner')
    return [e.tell(s, how.what), e.takePass(s, q, how).then]
  }
  let n = 0
  for (const [first, drawer, recall] of [[0, -1, /네 말 믿어/], [1, -1, /담임께/], [2, -1, /손잡이/], [2, 0, /사과한 적이 있다.*그 주말.*그냥 물어봐/], [2, 1, /손잡이/], [2, 2, /손잡이/]]) {
    const s = family(992 + first, 1, first % 2)
    s.truths = { lost: 'clean' }
    scene(s, 38, 'w-lost-open', first)
    if (drawer >= 0) scene(s, 40, 'w-lost-drawer', drawer)
    scene(s, 42, 'w-lost-good', 1)
    // 돈을 꺼냈냐고 묻는 데 통장 잔액은 필요 없다. 예전에 믿어 준 집과 사과한 집만 그 말을 듣는다.
    for (const cash of [-151, 0, 200]) {
      const z = resume(s)
      z.현금 = cash
      const { result } = scene(z, 56, 'b-wallet', 0)
      assert.equal(z.현금, cash)
      assert.equal(result.then.includes('믿는다며'), first === 0)
      assert.equal(result.then.includes('따진 거잖아'), drawer === 0)
      assert.equal(result.then.includes('한테는 물어봤어'), first !== 0 && drawer !== 0)
      assert.match(result.then, /축의금.*생일 선물.*미안/)
    }
    const archive = resume(s)
    delete archive.storyAnswers
    const remembered = scene(resume(archive), 56, 'b-wallet', 0).result.then
    assert.equal(remembered.includes('믿는다며'), first === 0)
    assert.equal(remembered.includes('따진 거잖아'), drawer === 0)
    archive.log = archive.album = []
    assert.doesNotMatch(scene(archive, 56, 'b-wallet', 0).result.then, /이어폰|믿는다며|따진 거잖아/)
    for (const hand of [false, true]) {
      const [text, then] = ask(s, hand)
      assert.match(text, recall)
      assert.match(then, /축의금/)
      assert.doesNotMatch(then, /스물다섯/)
      const old = resume(s)
      old.storyAnswers = {}
      assert.doesNotMatch(ask(old, hand)[0], /믿어|담임께|손잡이|마트 가는 길/)
      n++
    }
  }
  for (const [id, choice] of [['w-scam-bad', 0], ['z2-shoes-3', 2]]) for (const paid of [true, false]) {
    const s = family(71)
    if (id === 'w-scam-bad') {
      s.truths = { scam: 'card' }
      scene(s, 45, 'w-scam-open', 0)
    } else s.yarn = { id: 'shoes', step: 3, how: [0, 1] }
    scene(s, 46, id, paid ? choice : 1)
    s.yarn = null
    for (const hand of [false, true]) {
      const then = ask(s, hand)[1]
      assert.equal(then.includes('스물다섯'), paid, then)
      assert.equal(then.includes('이천 원'), paid, then)
      n++
    }
  }
  console.log('통과 · 지갑에서 없어진 돈과 옛 기록, 잔액별 대화 18가지, 직접 물은 날과 배우자가 답한 날 ' + n + '가지')
}

// 재수 첫 3월. 노트북을 두고 한 말, 실제로 꺼낸 돈, 독서실과 기숙 학원의 저녁은 서로 다르다.
{
  let n = 0
  const seen = new Set()
  for (const first of [-1, 0, 1, 2]) {
    const root = family(314 + first, 1, Number(first < 1))
    root.turn = 36
    root.신뢰 = 90
    e.openFund(root, 30)
    root.대학통장 = 900
    if (first >= 0) {
      const purchase = scene(root, 55, 'u-mine', first)
      assert.equal(root.대학통장, first === 0 ? 811 : 900, purchase.result.then)
    } else scene(root, 74, 'u-uncle', 0)
    root.log = root.album = []
    for (const mode of [0, 1, 2, 3]) {
      const s = resume(root)
      s.turn = 119
      e.startRetake(s, mode)
      s.현금 = s.repeatFee
      const enabled = e.storyOf('u-again').if
      assert(!enabled({ ...s, 대학통장: 249 }))
      assert.equal(!!enabled(s), mode !== 0)
      e.issueMonth(s)
      const q = s.queue.find((q) => q.id === 'u-again')
      if (q) seen.add(mode)
      if (!mode) continue
      for (const diff of [-1, 0]) for (const pay of [0, 1]) {
        const z = resume(s)
        z.현금 = z.repeatFee + diff
        const before = z.대학통장
        const { text, result } = scene(z, 120, 'u-again', pay, 2)
        const t = result.then
        assert.equal(text.includes('돈이 없다'), diff < 0, text)
        assert.equal(z.현금, z.repeatFee + diff + (pay ? 0 : 250))
        assert.equal(z.대학통장, before - (pay ? 0 : 250))
        assert.equal(z.fund.book.filter((r) => r.n === -250 && r.turn === 120).length, pay ? 0 : 1)
        if (pay) {
          assert.match(t, [/집에서/, /독서실/, /도시락 두 개/, /기숙 학원에서 전화/][mode])
          if (mode === 3) assert.doesNotMatch(t, /쌀을 씻|집에 온|도시락/)
        } else {
          assert.match(t, [/전에 돈을 꺼낸/, /노트북 값 89만 원/, /스무 살/, /3일 만에/][first + 1])
          assert.doesNotMatch(t, /안 건드리던/)
        }
        n++
      }
      const old = resume(s)
      old.storyAnswers = {}
      old.log = old.album = []
      old.fund.book = []
      assert.doesNotMatch(scene(old, 120, 'u-again', 0, 2).result.then, /노트북|스무 살|전에 돈을 꺼낸/)
    }
  }
  assert.deepEqual([...seen].sort(), [1, 2, 3])
  console.log('통과 · 재수 학원비가 있는 세 가지 경로와 집에서 하는 재수, 노트북, 이전 출금과 당일 잔액 ' + n + '가지')
}
// 단톡방 소문은 말한 사람만 보고 맞힐 수 없고, 그 방에 없는 사람은 말하지 않는다.
{
  const said = {}
  for (const [, , who, , real] of e.bulletinChecks) (said[who] ||= [0, 0])[real ? 0 : 1]++
  assert(Object.keys(said).length >= 5, '소문을 말하는 사람이 적다')
  for (const [who, [real, fake]] of Object.entries(said)) assert(real >= 2 && fake >= 2, `${who}: 맞는 말 ${real}, 헛소문 ${fake}`)
  const speakers = (s) => {
    const seen = new Set()
    for (let i = 0; i < 6; i++) {
      const list = e.bulletinOf(s)
      assert.equal(list.length, 3)
      for (const n of list) seen.add(e.bulletinChecks[n][2]), (s.seen['notice' + n] = s.turn)
    }
    return seen
  }
  for (const turn of [26, 38, 50, 62, 74, 88, 100, 110]) {
    const s = family(300 + turn)
    s.turn = turn
    if (turn < 84) assert(speakers(s).has('{이웃} 엄마'), '이웃 엄마가 한마디도 안 한다 ' + turn)
    const moved = family(300 + turn)
    moved.turn = turn
    moved.flags.newSchool = turn - 1
    assert(!speakers(moved).has('{이웃} 엄마'), '전학한 반에 이웃 엄마가 있다 ' + turn)
    assert.equal(e.roomName(moved, '{이웃} 엄마'), '반 엄마')
  }
  const lead = family(311)
  lead.turn = 75
  // 우리 아이가 반장인 해에는 어느 글에서도 나 자신을 만나지 않고, 다음 해에는 다시 반장 엄마가 나온다.
  const met = '반장 엄마가 {아이} 얘기를 했다. 반장네도 온단다.'
  assert.match(e.tell(lead, met), /^반장 엄마가 .*반장네도/)
  lead.seen['c-burger'] = 73
  assert.match(e.tell(lead, met), /^같은 반 엄마가 .*같은 반 친구네도/)
  const mart = scene(lead, 74, 'z-bong-mart', 0)
  assert.match(mart.text, /같은 반 엄마를 차례로/)
  assert.doesNotMatch(mart.text + mart.result.then, /반장/)
  lead.turn = 85
  assert.match(e.tell(lead, met), /^반장 엄마가/)
  const sore = family(312)
  sore.turn = 40
  assert.equal(e.roomName(sore, '{친구} 엄마'), '{친구} 엄마')
  sore.palSore = 40 * 4 + 8
  assert.equal(e.roomName(sore, '{친구} 엄마'), '반 엄마')
  console.log('통과 · 단톡방 소문은 다섯 사람이 맞는 말과 헛소문을 섞어 말하고, 새 반에는 이웃 엄마가 없다')
}

// 학원 두 번과 서로 다른 두 학원은 다르다. 과외가 있는 집에 영어 학원 선생님을 만들지 않는다.
{
  const id = 'z-bong-rumor', fits = e.storyOf(id).if
  const home = (one, two) => {
    const s = e.makeFamily({ name: '진서', girl: 1, mom: 1, area: 10, diff: 1 }, 1)
    s.turn = 26
    s.board = [one, two, 'rest', 'rest', 'rest', 'rest', 'rest']
    return s
  }
  for (const [first, second, both] of [['academy:4', 'tutor:1', false], ['academy:1', 'academy:1', false], ['academy:1', 'academy:2', true]]) {
    const s = home(first, second)
    assert(fits(s))
    assert(!fits({ ...s, flags: { jobless: true } }))
    assert(!fits({ ...s, flags: { separate: true } }))
    e.issueMonth(s)
    const q = s.queue.find((item) => item.id === id)
    assert(q)
    for (const i of [0, 1, 2]) {
      const a = resume(s)
      a.week = q.week
      a.queue = [q]
      const text = e.openStory(a, q).text, result = e.choose(a, q, i)
      if (!both) assert.doesNotMatch(text + result.then, /수학|영어/)
      if (i === 1) assert.match(result.then, both ? /수학 학원 숙제를 영어 학원/ : /내 흉내.*방금 그거요/)
    }
  }
  assert(!fits(home('live:1', 'tutor:2')))
  assert(!fits(home('academy:1', 'rest')))
  const nam = home('academy:2', 'rest')
  Object.assign(nam, { turn: 96, area: 5, 수학: 20, 영어: 90 })
  const room = { id: 'z-nam-room', kind: 'story', week: 0 }
  nam.queue = [room]
  assert(e.storyOf(room.id).if(nam))
  assert.doesNotMatch(e.openStory(nam, room).text, /수학/)
  assert.match(e.choose(nam, room, 2).then, /막차 시간표.*다음 수업/)
  console.log('통과 · 봉선동의 학원과 과외 구분, 남해 막차 때문에 듣지 못한 수업')
}
// 441건 중 무작위 진행으로 보기 힘든 두 장면은 앞의 조건부터 밟아 본다.
{
  // 분당에서 학원에 다니고 문자만 되는 폴더폰이 있는 초6. 달력이 실제로 골라 준 주에 연다.
  const s = e.makeFamily({ name: '가은', girl: 1, mom: 1, area: 3, diff: 1 }, 77)
  s.turn = 39
  s.flags.folder = true
  s.board = e.planBoard(s, 'balance')
  s.board[0] = 'academy:1'
  const id = 'z-bun-duck', ok = e.storyOf(id).if
  assert(ok(s))
  assert(!ok({ ...s, flags: {} }))
  assert(!ok({ ...s, board: ['rest'] }))
  assert(!ok({ ...s, area: 0 }))
  e.issueMonth(s)
  const duck = s.queue.find((q) => q.id === id)
  assert(duck)
  for (const i of [0, 1, 2]) {
    const a = resume(s)
    a.week = duck.week
    a.queue = [duck]
    const view = e.openStory(a, duck)
    assert.match(view.text, /탄천.*오리/)
    assert(!view.text.includes('친구 폰'))
    assert.match(view.lines.at(-1)[1], /생물/)
    const reply = e.choose(a, duck, i)
    assert.match(reply.then, [/나무 옆으로/, /학원으로 들여/, /세 통/][i])
  }
  // 합격한 대학과 등록한 대학이 다른 집에 "나 거기 가는 거 진짜 맞지?"가 뜨면 안 된다.
  for (const accepted of [false, true]) {
    const z = family(904)
    Object.assign(z, { turn: 118, week: 1, goal: { id: 3, turn: 85 }, admission: '수시',
      registered: accepted ? 3 : 7, offers: [3, 7], picks: [3, 7], outcomes: [{ id: 3, win: true }, { id: 7, win: true }],
      queue: [{ kind: 'wait', regular: false, week: 1 }] })
    e.collegeNights(z)
    assert.equal(z.queue[0].kind, 'wait')
    z.queue = []
    e.collegeNights(z)
    const current = z.queue[0]
    assert.equal(current.id, accepted ? 'q2-dream-go' : 'q2-dream-won')
    const view = e.openStory(z, current)
    assert.equal(view.text.includes('진짜 맞지'), accepted)
    assert(view.text.includes(e.colleges[3].school))
    for (const p of view.picks.filter((p) => !p.why)) {
      const home = resume(z)
      const result = e.choose(home, home.queue[0], p.i)
      assert(result.then && !/[{}]|undefined/.test(result.then))
      e.collegeNights(home)
      assert(!home.queue.some((q) => q.id?.startsWith('q2-dream-')))
    }
  }
  console.log('통과 · 분당에서 실제로 열린 탄천 문자 세 가지와 대학 발표 대기, 합격만 한 밤과 등록까지 한 밤')
}

// 어제까지 다섯 시에 창고 문을 닫던 사람이 갑자기 본사 옆 팀과 퇴근하지 않는다.
{
  let n = 0
  for (const office of [-1, 0, 1, 2]) for (const first of [0, 1]) for (const weekend of [false, true]) {
    const s = family(171 + first)
    if (office >= 0) {
      s.flags.movedFar = 54
      s.현금 = 500
      scene(s, 55, 'h-far-office', office)
    }
    if (weekend) s.flags.easyDesk = true
    const a = resume(s)
    a.log = a.album = []
    const home = scene(a, 66, 'r-rise', first)
    assert.equal(home.who, office < 0 ? 'boss' : 'meOnly')
    assert.equal(home.text.includes('전화가 왔다'), office >= 0)
    assert(home.text.includes('12월'))
    if (office >= 0) assert.doesNotMatch(home.result.then, /옆 팀|사무실에 셋/)
    if (first) {
      assert.match(home.result.then, /김치찌개/)
      if (office >= 0 && !weekend) assert.match(home.result.then, [/지사에 있는 넷/, /노트북/, /다섯 시.*장부/][office])
    }
    // 실제 심사 추첨은 위에서 검사했다. 여기서는 같은 집의 탈락 장면을 펼친다.
    const z = resume(a)
    delete z.flags.riseWin
    const exam = scene(z, 69, 'r-rise-miss', 2)
    assert.equal(exam.text.includes('커피를 들고'), office < 0)
    assert.equal(exam.result.then.includes('전화로'), office >= 0)
    assert.match(exam.text, first ? /김치찌개/ : weekend ? /이번 토요일/ : /먼저 자/)
    const retake = scene(resume(z), 78, 'r-rise-again')
    assert.equal(retake.who, home.who)
    assert.match(retake.text, /적어 둔 종이/)
    if (office >= 0) assert.doesNotMatch(retake.text, /자료실에 와서/)
    if (office === 2) {
      const near = resume(z)
      delete near.flags.movedFar
      assert.equal(scene(near, 78, 'r-rise-again').who, 'boss')
    }
    n++
  }
  for (const junior of [-1, 0, 1, 2]) {
    const s = family(411 + junior)
    if (junior >= 0) scene(s, 60, 'h-work-2', junior)
    const home = resume(s)
    home.log = home.album = []
    home.history = Array.from({ length: 10 }, () => ({ role: 'work' }))
    const candidate = scene(home, 68, 'r-rise')
    const cues = ['아침에만', '애 맡길 데', '엘리베이터']
    for (const [i, cue] of cues.entries()) assert.equal(candidate.text.includes(cue), i === junior)
    assert(candidate.text.length <= 160, candidate.text)
    assert.doesNotMatch(scene(s, 69, 'r-rise-miss').text, /김치찌개|이번 토요일|먼저 자/)
  }
  console.log('통과 · 지사·재택·창고와 본사의 승진 심사, 발표 날 아이의 문자 ' + n + '가지, 후배와 퇴근한 날과 기록이 없는 집')
}

// 2월 말 빈 학교에서 괴롭힘을 당하거나 겨울방학 중에 감기로 결석하지 않는다.
{
  for (const [turn, week, open] of [[28, 2, true], [28, 3, false], [29, 2, false], [29, 3, true], [70, 3, false], [59, 1, true], [59, 2, false]]) {
    const s = Object.assign(family(91), { turn, week })
    assert.equal(e.leftSchool(s), open)
    if (turn === 59) {
      s.seen['w-left-eve'] = 58
      assert.equal(e.leftSchool(resume(s)), open)
    }
  }
  // 이 문구는 공통 주간 글이 아니라 친구 사귀는 힘이 3단계로 오르는 날에 뽑힌다.
  const friend = family(389)
  Object.assign(friend, { turn: 70, week: 3, gifts: { mix: 'a' }, giftSeen: { mix: 2, said: ['mix30', 'mix32'] },
    history: Array.from({ length: 42 }, (_, i) => ({ turn: 24 + i, board: ['hobby:1'] })) })
  assert.equal(globalThis.gifts.level(friend, 'mix'), 3)
  assert.equal(globalThis.gifts.line(friend), null)
  assert.equal(friend.giftSeen.mix, 2)
  friend.turn++
  friend.week = 0
  assert.match(globalThis.gifts.line(friend).text, /결석.*사진이 다섯 장/)
  assert.equal(friend.giftSeen.mix, 3)
  // 11주 전 냉장고에 붙인 쪽지의 맞춤법이 시험에 나오는 날은 개학 뒤로 미뤄진다.
  const s = firstFace(family(920), 's-spelling')
  s.turn = 35
  s.week = 2
  s.seen['s-spelling'] = 32
  s.after = [{ id: 's-spelling', i: 2, missed: false, at: e.weekNo(s), from: e.weekNo(s) - 11 }]
  assert.equal(e.afterLine(s), null)
  const march = resume(s)
  march.turn++
  march.week = 0
  const note = e.afterLine(march)
  assert.match(note.text, /‘낫다’와 ‘낳다’/)
  assert.equal(note.place, 'classroom')
  assert.equal(e.afterLine(march), null)
  const miss = resume(s)
  miss.after[0].missed = true
  assert.match(e.afterLine(miss).text, /덕분에 나았어/)
  const early = firstFace(family(921), 's-spelling')
  scene(early, 32, 's-spelling', 2, 1)
  const noteDue = early.after.find((x) => x.id === 's-spelling')
  assert.equal(noteDue.at, 35 * 4)
  noteDue.missed = false
  early.turn = 36
  early.week = 1
  assert.match(e.afterLine(resume(early)).text, /‘낫다’와 ‘낳다’/)
  console.log('통과 · 2월 말의 복도와 겨울방학 결석, 개학 뒤 한 번만 오는 맞춤법 문제와 냉장고의 하트')
}
// 고르면 저녁 일정이 바뀌는 보기도, 결과와 기록에는 눌렀던 글이 그대로 남는다.
{
  let n = 0
  for (let face = 0; face < 5; face++) for (const math of [false, true]) {
    const s = family(640 + face)
    s.faced = { 'b-exam-low': face }
    s.turn = 55
    s.board = [math ? 'academy:1' : 'rest', 'rest', 'rest', 'rest', 'rest', 'rest', 'family']
    const item = { id: 'b-exam-low', kind: 'story', week: 0 }
    s.queue = [item]
    const picks = e.openStory(s, item).picks.filter((p) => !p.why)
    for (const p of picks) {
      const z = structuredClone(s), r = e.choose(z, z.queue[0], p.i)
      assert.equal(r.say, p.say)
      n++
    }
  }
  assert(n >= 20, '본 보기 ' + n)
  console.log('통과 · 수학 학원을 새로 등록해도 누른 보기의 글이 결과에 그대로 남는다 ' + n + '가지')
}
// 시골에서 여섯 해를 다닌 아이는 서울 최상위부터 지방 국립까지 농어촌 전형으로 쓸 수 있고, 도시 아이는 하나도 못 쓴다.
{
  const rural = e.colleges.filter((c) => c.special === '농어촌 6년')
  assert(rural.some((c) => c.tier === 0) && new Set(rural.map((c) => c.tier)).size >= 5, '농어촌으로 쓸 급이 좁다')
  assert.equal(new Set(e.colleges.map((c) => c.title)).size, e.colleges.length, '이름이 같은 학과가 둘이면 결과 글에서 구분이 안 된다')
  const lives = (area) => {
    const s = e.startFamily({ name: '하린', girl: 1, mom: 1, diff: 1, area }, 77)
    e.fastForward(s, 114)
    return s
  }
  const sea = lives(5), city = lives(0)
  for (const c of rural) {
    assert.equal(e.eligibility(sea, c), '', c.title)
    assert.match(e.eligibility(city, c), /시골/, c.title)
    // 같은 급의 일반 전형보다 합격선이 낮아야 시골에서 다닌 뜻이 있다.
    const plain = e.colleges.filter((x) => !x.special && x.tier === c.tier && x.field !== 3 && !/의예|약학/.test(x.major))
    if (plain.length && !/의예/.test(c.major)) assert(c.pct < Math.max(...plain.map((x) => x.pct)), c.title)
  }
  const young = e.startFamily({ name: '하린', area: 5 }, 5), town = e.startFamily({ name: '하린', area: 0 }, 5)
  assert.match(e.qualificationNotes(young).join(' '), /여기서 계속 다니면 쓸 수 있어요/)
  assert.match(e.qualificationNotes(town).join(' '), /우리 동네는 해당이 없어요/)
  console.log('통과 · 농어촌 전형 ' + rural.length + '곳은 시골에서 다닌 집만 쓰고, 첫날부터 어떤 자리가 있는지 안다')
}

// 아이가 해낸 일을 부모의 선택으로 기억하거나, 그날 만든 물건이 달라지지 않는다.
{
  const days = [
    [26, 'a-intro'], [26, 'a-materials'], [28, 'a-group'], [30, 'a-worksheet'],
    [26, 'i-remote'], [29, 'i-shower'], [30, 'i-socks'], [33, 'i-gyul'], [34, 'i-bungeo'],
    [50, 'b-parents'], [51, 'b-mic'], [60, 'b-myself'], [61, 'b-insa'],
  ]
  const rooms = {
    'a-worksheet': ['door', 'roomDay'], 'i-socks': ['house:7', 'roomDay'],
    'b-mic': ['club', 'cafeteria'], 'b-myself': ['living', 'room'], 'b-insa': ['dinner', 'living'],
  }
  for (const [turn, id] of days) {
    const s = family()
    s.자율 = 95
    s.dir = 'like'
    if (id === 'b-parents') s.flags.phone = 1
    scene(s, turn, id)
    const before = structuredClone(s), item = s.queue[0], way = e.passOf(s, item)
    assert.equal(way?.who, 'child', id)
    assert.equal(e.passOf(s, { ...item, mine: true }), null)
    assert.deepEqual(e.passOf(resume(s), item), way, id)
    const r = e.takePass(s, item, way)
    assert.equal(r.then, e.tell(before, e.handedBook[id].kid.did), id)
    assert.equal(r.like, 0, id)
    assert(!r.causes.some(({ by }) => ['like', 'dislike', 'nature', 'half', 'stale'].includes(by)), id)
    if (rooms[id]) {
      const [room, together] = rooms[id]
      assert.equal(r.place, room, id)
      assert.equal(r.face, e.handedBook[id].kid.scene.face, id)
      assert.equal(s.log.find((x) => x.body === r.then)?.place, room, id)
      const manual = structuredClone(before)
      manual.queue[0].mine = true
      const mine = e.choose(manual, manual.queue[0], way.pick)
      assert.equal(mine.place, together, id)
      assert.notEqual(mine.then, r.then, id)
    }
    assert(!r.slipped && !/[{}]|undefined/.test(r.then), id)
    for (const k of ['체력', '예민', '배우자', 'style']) assert.deepEqual(s[k], before[k], id + ' ' + k)
    if (id === 'a-materials') {
      assert.equal(r.thing?.id, 'scope')
      assert.equal(s.스트레스, before.스트레스)
    }
    if (id === 'b-parents') {
      assert.equal(s.스트레스, before.스트레스)
      const copy = resume(s), next = copy.after.find((x) => x.id === id)
      copy.turn = Math.floor(next.at / 4)
      copy.week = next.at % 4
      const line = e.afterLine(copy, (x) => x.id === id)
      assert(line.by && line.pick.includes('보낸 어버이날 카톡') && line.text.includes('첫 화면'))
    }
  }
  console.log('통과 · 작은 일 ' + days.length + '가지에서 아이가 나서는 날과 부모가 직접 고르는 날, 만든 물건과 나중의 대답')
}

// 이웃집에 귤을 돌리겠다는 말이 부모한테서 나왔을 때만 ‘함께’에 대한 호불호가 갈린다.
for (const social of [true, false]) {
  const s = Object.assign(family(), { 자율: 65, 친구: 50, 신뢰: 55, 스트레스: 26 })
  s.temper.social = social
  scene(s, 33, 'i-gyul')
  const manual = structuredClone(s), word = e.choose(manual, manual.queue[0], 1)
  assert.equal(word.like, social ? 1 : -1)
  assert(social ? manual.신뢰 > s.신뢰 : manual.신뢰 < s.신뢰)
  const own = e.choose(s, s.queue[0], 1, 'child')
  assert.equal(own.like, 0)
  assert.equal(s.신뢰, 55)
  assert.equal(s.스트레스, 26)
  assert.equal(s.친구, 53)
  assert.equal(s.자율, 67)
}

// 표가 풀린 그날 밤. 미리 돈을 챙긴 아이에게 부모가 뒤늦게 시킨 일의 대가가 붙지 않는다.
for (const mom of [1, 0]) {
  const s = Object.assign(family(71, mom, mom), { 자율: 70, 친구: 62, 피로: 33 })
  const v = scene(s, 56, 'b-concert')
  assert.match(v.text, /15만 4천 원/)
  const manual = structuredClone(s)
  const own = e.choose(s, s.queue[0], 2, 'child')
  assert.match(own.then, /용돈 모아 놨어.*15만 5천 원.*천 원.*수고비/)
  assert.equal(s.친구, 62)
  assert.equal(s.피로, 33)
  assert(s.자율 > 70)
  const rule = e.choose(manual, manual.queue[0], 2)
  assert.match(rule.then, /약속까지 취소.*밤 열한 시.*백 원짜리 열 개/)
  assert(manual.친구 < 62 && manual.피로 > 33)
  assert.equal(s.현금, manual.현금)
  assert.doesNotMatch(own.then + rule.then, /두 달|[{}]/)
}
// 아이가 먼저 톡을 보낸 어버이날과 헌 폰을 담임이 직접 발견한 날.
for (const mom of [1, 0]) {
  const s = family(71, 1, mom), other = mom ? '아빠' : '엄마'
  s.flags.phone = 1
  scene(s, 50, 'b-parents')
  const otherBefore = s.다른신뢰, stress = s.스트레스
  const text = e.choose(s, s.queue[0], 2, 'child').then
  assert(text.includes(other + '도 사랑해.') && text.includes(other + '는 초성 퀴즈 못 풀잖아.'), text)
  assert(s.다른신뢰 > otherBefore)
  assert.equal(s.스트레스, stress)
  const a = family(71, 1, mom)
  a.flags.phone = 1
  scene(a, 86, 'c-fakephone')
  const plain = structuredClone(a), trust = a.신뢰, before = a.스트레스
  const phone = e.choose(a, a.queue[0], 0, 'child')
  assert.match(phone.then, /선생님이 충전.*앞니 빠진 사진/)
  assert.equal(a.신뢰, trust)
  assert(a.스트레스 > before)
  const rule = e.choose(plain, plain.queue[0], 0)
  assert.match(rule.then, /배신자/)
  assert(plain.신뢰 < trust)
}

// 한쪽 말을 따로 들으면 반대편의 서운함은 남지만 바로 또 불러내지는 않는다.
// 교복 소매를 보여 주는 첫날은 직접 고르고, 다음 달은 원래대로 흐른다.
{
  const s = family(889)
  s.현금 = 2000
  scene(s, 59, 'w-moms-open', 1)
  Object.assign(s.affair, { shape: 'deep', form: 'side' })
  assert.equal(e.bigForms.due(s), 'w-moms-hurt-two')
  s.affair.more = 1
  scene(s, 59, 'w-moms-hurt-two', 0, 2)
  const z = resume(s)
  assert.equal(e.bigForms.due(z), '')
  assert(z.affair.sore[0] > 0)
  assert.equal(e.affairMost(z.affair), 2)
  z.turn = 60
  z.week = 0
  const fit = { kind: 'story', id: 'b-fit', week: 0 }
  z.queue = [fit, { kind: 'story', id: 'p-lang-form', week: 1 }]
  assert(!e.keepChildDay(z))
  z.queue.pop()
  assert(e.keepChildDay(z))
  assert.equal(e.passOf(z, fit), null)
  const next = resume(z)
  next.queue = [{ kind: 'story', id: 'b-movie', week: 2 }]
  assert(!e.keepChildDay(next))
  const bill = e.storyOf('h-big-leak')
  assert(bill.crisis(z))
  z.affair = { id: 'night', heat: 29, last: e.weekNo(z) }
  assert(!bill.crisis(z))
  z.affair = null
  assert(bill.crisis(z))
}
console.log('통과 · 학부모 모임 사이 교복을 보여 준 날과 새벽 폰 이야기 뒤로 미룬 누수')

// 모임에만 세 번 연달아 답한 뒤에는 아이의 하루를 먼저 본다.
// 같은 주의 모임과 화해할 기회는 남는다. 이미 잡힌 아이의 하루가 있으면 그날을 쓴다.
{
  const s = family(889)
  s.현금 = 2000
  scene(s, 27, 'w-moms-open', 1)
  scene(s, 28, 'w-moms-coffee', 1)
  scene(s, 29, 'w-moms-child', 1)
  assert.equal(s.affair.meetings, 3)
  s.turn = 30
  s.week = 1
  s.hush = 0
  s.queue = []
  Object.assign(s.affair, {
    shape: 'deep', form: 'side', sore: [0, 0], due: null, step: 5, count: 3,
    from: e.weekNo(s) - 14, last: e.weekNo(s) - 4, heat: 20, peak: 60,
  })
  const auto = resume(s)
  auto.queue = [{ kind: 'story', id: 's-gacha', week: auto.week }]
  assert(e.choose(auto, auto.queue[0], 1, 'child'))
  assert.equal(auto.affair.meetings, 3)
  const busy = resume(s)
  busy.queue = [{ kind: 'story', id: 's-gacha', week: busy.week, mine: true }]
  assert(!e.childBeforeMeeting(busy))
  for (const planned of [false, true]) {
    const z = resume(s)
    if (planned) z.queue = [{ kind: 'story', id: 's-gacha', week: 3, mine: true }]
    const base = resume(z)
    delete base.affair.meetings
    e.affairWeek(base)
    e.affairWeek(z)
    const [kid, meeting] = z.queue
    assert.equal(meeting.id, 'w-moms-good')
    assert.equal(kid.week, z.week)
    assert.equal(meeting.week, base.queue[0].week)
    assert.equal(base.queue[0].id, meeting.id)
    assert.equal(z.affair.heat, base.affair.heat)
    assert.equal(z.queue.length, 2)
    if (planned) assert.equal(kid.id, 's-gacha')
    else assert.equal(z.small.at(-1), z.turn)
    const next = resume(z)
    const q = e.current(next)
    const pick = e.openStory(next, q).picks.find((p) => !p.why)
    assert(e.choose(next, q, pick.i))
    assert.equal(next.affair.meetings, 0)
    assert.equal(e.current(next).id, 'w-moms-good')
    assert(e.choose(next, e.current(next), 0))
    assert.equal(next.affairs.moms, 'good')
  }
}
console.log('통과 · 모임에만 세 번 대답한 뒤에는 아이와 먼저, 같은 주의 화해까지')

// 부모가 실제로 본 장면만 차 안에서 대답할 수 있다. 저장 후 관심사가 바뀌어도 두 달 뒤에 같은 얘기를 한다.
{
  const ride = (s, say, line, i = 2) => {
    const z = resume(s)
    const v = scene(z, 112, 'u-nightcar', i)
    const p = v.picks.find((p) => p.i === i)
    assert.match(p.say, say)
    assert.equal(v.result.say, p.say)
    const later = resume(z)
    later.turn += 2
    later.hush = 0
    later.interests.reverse()
    later.flags.first = {}
    const answer = e.afterLine(later, (x) => x.id === 'u-nightcar')
    assert.match(answer.text, line, p.say)
    assert.equal(answer.pick, p.say)
    assert(!e.afterLine(later, (x) => x.id === 'u-nightcar'))
  }
  for (const [k, words] of [
    [/소설 세 번/, /이름 또/, /어제 냈어/], [/열한 대/, /대회 나간/, /영상이 먼저/],
    [/베개/, /박수/, /옆 사람/], [/뒷모습/, /연락드릴게요/, /영화제/],
  ].entries()) {
    const s = family(443 + k)
    s.temper.order = false
    s.interests = [0, 1, 2, 3].map((i) => i === k ? 82 : 23)
    scene(s, 97, 'v-contest', 0)
    ride(s, /시험 못/, /이어폰/)
    scene(s, 98, 'v-contest-end', 0)
    s.interests.reverse()
    s.log = []
    s.album = []
    ride(s, words[0], words[1])
    // 응원만 하고 아직 다시 준비한다는 소식을 못 들었다면 내년에 나갔다고 단정하지 않는다.
    Object.assign(s, { turn: 110, week: 1, queue: [], hush: 0, 스트레스: 15 })
    assert(!e.looseEnds.line(s))
    s.count['after/v-contest-end0'] = 1
    const quiet = resume(s)
    quiet.cruxMute = true
    assert.match(e.looseEnds.line(quiet).text, /모의고사/)
    assert.match(e.looseEnds.line(s).text, words[2])
    assert(!e.looseEnds.line(s))
    if (k === 0) {
      s.temper.sensitive = true
      ride(s, /기다린다/, /화난 거/, 0)
      ride(s, /떡볶이/, /분식집/, 1)
      delete s.storyAnswers['v-contest']
      ride(s, /시험 못/, /이어폰/)
    }
  }
  for (const i of [0, 1, 2]) {
    const s = family()
    s.temper.order = true
    scene(s, 97, 'v-contest', i)
    if (i !== 1) scene(s, 98, 'v-contest-end', 0)
    if (i === 1) ride(s, /시험 못/, /이어폰/)
    else ride(s, /생기부/, /방금 만들었어/)
    const z = family(221 + i)
    z.flags.first = {}
    scene(z, 25, 'ho-r-desk', i)
    ride(z, /시험 못/, /이어폰/)
    const fort = resume(z)
    scene(fort, 35, 'ho-back-r-desk', 0)
    ride(fort, /회사/, /책상 밑/)
    scene(z, 35, 'ho-back-r-desk', 1)
    ride(z, [/비밀 본부/, /칠판/, /지우개/][i], [/본부 이전/, /모의고사/, /연필 깎는/][i])
    z.flags.first.springAuto = true
    ride(z, /시험 못/, /이어폰/)
  }
}
console.log('통과 · 차 안에서만 할 수 있는 아홉 가지 대답, 두 달 뒤의 대화와 이듬해 대회')

// 교내에서 쓴 희망서와 방과 후 일은 실제 겪은 만큼만 첫 책, 첫 기사에 남는다.
// 빚을 다 갚은 날은 아이에게 빚을 돌리지 않고 중학교 때 함께 먹던 한 끼와 잇는다.
{
  const graduate = (major) => {
    const id = e.colleges.findIndex((c) => c.major === major)
    const s = Object.assign(family(771, 1, 0), {
      turn: 119, week: 2, 신뢰: 72, 다른신뢰: 72, 부부: 66, 스트레스: 30, 성실: 80, 열정: 70, 현금: 2400, 국어: 60,
      registered: id, admission: '정시', regular: [id], offers: [id], style: { 함께: 8, 맡기기: 6 },
      history: Array.from({ length: 96 }, (_, i) => ({ turn: i + 24, dir: 'balance', role: 'near', board: ['hobby:4'], cash: 1000 })),
    })
    s.temper.order = true
    return s
  }
  const read = (z) => e.epilogue(resume(z), z.registered)
  const writer = graduate('국어국문')
  writer.cruxes = { paper: { end: 'lost', from: 102, turn: 104, track: 0, how: [2, 1, 2, 2, 1], reply: 1 } }
  const first = read(writer)
  assert.equal(first.headline, '첫 책을 낸 작가')
  assert.equal(first.place, 'outside:2')
  assert.equal(first.tag, '동네 서점')
  assert.match(first.body, /버리던 날.*43쪽부터/)
  assert.match(first.grownWords, /어디까지 읽었어/)
  assert.doesNotMatch(first.body, /책 열한 권은/)
  const far = read({ ...writer, 신뢰: 22, 다른신뢰: 26 })
  assert.match(far.body, /사 왔다는 말은 아직/)
  assert.doesNotMatch(far.body + far.grownWords, /43쪽|어디까지/)
  writer.cruxes.paper.how[2] = 1
  assert.doesNotMatch(read(writer).body, /43쪽|책을 내다 버리던/)
  const press = graduate('자율전공')
  for (const truth of ['want', 'home', 'friend', null]) for (const end of ['good', 'bad', null]) {
    const z = structuredClone(press)
    z.truths = { parttime: truth }
    if (end) z.seen['w-parttime-' + end] = 97
    const r = read(z)
    assert.equal(r.headline, '과학 잡지 기자')
    if (!end || truth !== 'want') assert.doesNotMatch(r.body + r.grownWords, /카메라|폰으로|한 군데 더/)
    else {
      assert.match(r.grownWords, /한 군데 더/)
      assert.match(r.body, end === 'good' ? /그때 알바해서 산/ : /“폰으로.”$/)
      if (end === 'bad') assert.doesNotMatch(r.body, /그때 알바해서 산/)
    }
  }
  for (const i of [0, 1, 2, null]) {
    const z = graduate('경영학')
    if (i != null) {
      z.yarn = { id: 'meal', how: [0, 1, 2], step: 4 }
      scene(z, 56, 'z2-meal-4', i)
      z.yarn = null
      z.log = []
      z.album = []
    }
    Object.assign(z, { turn: 119, debt: 1700, truths: { debt: 'coin' }, affairs: { debt: 'good' } })
    const r = read(z)
    assert.equal(r.tie, 'debt')
    assert.equal(r.homePlace, 'places:4')
    assert.doesNotMatch([r.scene, r.why, ...r.letter.lines].join(' '), /키우느라|나 때문에 빌린|가르칠 돈부터/)
    if (i == null) assert.doesNotMatch(r.scene, /반찬통|계란말이/)
    else assert.match(r.scene, [/몇 켤레/, /친구 이름/, /제일 예쁜/][i])
  }
}
console.log('통과 · 버린 책 뒤의 첫 책, 중고 카메라와 첫 기사, 빚을 갚은 날의 네 가지 저녁')

// 희망서에 이미 적힌 학과와 책장. 첫 상담 이후의 대회 결과나 이사로 책이 바뀌지 않는다.
{
  function start(track, details = () => {}) {
    const s = Object.assign(family(1308 + track, track % 2, 1), {
      turn: 102, week: 0, queue: [], cruxPlan: [{ y: 8, id: 'paper', from: 102, to: 104 }],
      interests: [0, 1, 2, 3].map((i) => i === track ? 80 : 1), 신뢰: 90,
    })
    details(s)
    assert(e.crux.start(s))
    return s
  }
  function wrote(s, missed = false) {
    s.flags.contestKind = 0
    s.seen['v-contest'] = 97
    s.storyAnswers = { 'v-contest': { turn: 97, i: 0, missed } }
  }
  function camera(s) {
    s.seen['f-mail'] = 53
    s.seen['w-parttime-bad'] = 97
    s.truths = { parttime: 'want' }
  }
  const cases = [
    ['novel', 0, wrote, /결말/, /걔 안 죽었는데/, /단서/],
    ['photo', 0, camera, /잡지/, /고양이/, /사흘/],
    ['stars', 1, null, /별자리/, /물구나무/, /여기가 위/],
    ['birds', 2, null, /출근부/, /부장이라/, /부장님/],
    ['film', 3, null, /대본집/, /모르게 찍은/, /운동화/],
    ['map', 0, null, /지도/, /논두렁/, /파란 점/],
  ]
  assert.equal(start(0, (s) => wrote(s, true)).crux.shelf, 'books')
  assert.equal(start(0, (s) => { camera(s); s.truths.parttime = 'need' }).crux.shelf, 'books')
  assert.equal(start(0, (s) => { wrote(s); s.storyAnswers['v-contest'].by = 'auto' }).crux.shelf, 'books')
  for (const [name, track, before, topic, joke, again] of cases) {
    let s = start(track, before || undefined)
    assert.equal(s.crux.shelf, name)
    const first = scene(s, 102, 'hx-paper-1', 1)
    assert.match(first.result.then, topic)
    s.seen['f-mail'] = 102
    s.interests.reverse()
    s = resume(s)
    const later = scene(s, 102, 'hx-paper-2', 1, 2)
    assert.doesNotMatch(later.result.then, /열한 권/)
    for (const i of [0, 1, 2]) {
      const h = resume(s)
      const day = scene(h, 103, 'hx-paper-3', i)
      assert.match(day.text, topic)
      assert.equal(joke.test(day.result.then), i === 0)
      const reply = scene(h, 103, 'hx-paper-4', 1, 1)
      assert.match(reply.text, [/새벽/, /책등/, /이겼는데/][i])
      const alt = resume(h)
      scene(h, 104, 'hx-paper-5', e.crux.side(h, 'paper'))
      assert.equal(h.crux.end, 'good')
      const done = scene(h, 104, 'hx-paper-good', 1, 2)
      const saved = resume(h), letter = e.crux.echo(saved, false)
      assert.equal(saved.cruxes.paper.shelf, name)
      assert.equal(letter.includes('공책'), i === 2)
      assert.doesNotMatch([day.title, day.text, reply.text, done.text, letter].join(' '), /열한 권|undefined|\[object/)
      if (name === 'map') assert.match(done.text, /사학과/)
      scene(alt, 104, 'hx-paper-5', 2)
      assert.equal(alt.crux.end, 'scar')
      assert.match(scene(alt, 104, 'hx-paper-scar', 0, 2).result.then, [again, /책등/, /도서관/][i])
    }
  }
}
console.log('통과 · 여섯 책장과 세 가지 선택이 저장 뒤에도 새벽의 대화, 미정, 편지에 이어진다')

// 수능 전날, 보온통을 만지던 아이에게 한 말. 모기나 수험표를 찾은 집, 다른 방법을 쓴 집에서는 작년의 약속이 생기지 않는다.
{
  const cases = [
    ['w-skip-bad', /여섯 시 이십 분/, /계란은 두 개/, /계란 두 개/],
    ['w-skip-good', /냉장고 앞/, /동그라미 딱 하나/, /동그라미/],
    ['v-lastday', /문지기/, /비밀번호/, /시급/],
  ]
  for (const [past, title, night, later] of cases) {
    const home = (face = 0) => {
      const s = family(856, 0, 1)
      s.faced = { 'e-eve': face }
      if (past === 'v-lastday') {
        s.seen[past] = 38
        s.flags.kidsHouse = true
      } else {
        s.seen[past] = 75
        s.storyAnswers = { [past]: { turn: 75, i: 0 } }
      }
      return s
    }
    const next = (s) => scene(resume(s), 128, 'e-eve2', 0, 2).result.then
    for (const face of [0, 1, 2]) for (const i of [0, 1, 2]) {
      const s = home(face)
      const v = scene(s, 116, 'e-eve', i, 2)
      const talked = !face && i === 1
      assert.equal(title.test(v.title), !face)
      assert.equal(night.test(v.result.then), talked, v.result.then)
      const year = next(s)
      assert.equal(later.test(year), talked, year)
      assert.equal(year.includes('부엌에 나와'), !face && !talked, year)
    }
    const other = home()
    if (past === 'v-lastday') delete other.flags.kidsHouse
    else other.storyAnswers[past].i = 1
    assert.doesNotMatch(scene(other, 116, 'e-eve', 1, 2).result.then, night)
    assert.doesNotMatch(next(other), later)
  }
}
console.log('통과 · 수능 전날 등교 달력, 아침밥, 이불집과 수험표, 모기 잡는 밤이 재수와 맞는다')

// 같은 침묵도 털어놓은 얘기까지 같지 않다. 다음 장면에서는 그날 들은 것만 말한다.
for (const [paper, grade, question, reply] of [
  [{ end: 'lost', how: [1, 2, 2] }, 98, /버릴 줄/, /책 제목/],
  [{ end: 'good', how: [1, 2, 1], shelf: 'photo' }, 88, /사진 찍은 사람/, /촬영 협조/],
  [{ end: 'good', how: [1, 2, 2], shelf: 'photo' }, 43, /몇 번, 몇 점/, /성까지/],
  [null, 99, /성적표/, /지갑/],
  [null, null, /이름을 딱/, /성까지/],
]) {
  const s = family(442)
  s.temper.sensitive = false
  s.marksLog = grade ? [{ turn: 73, mean: grade }] : []
  if (paper) s.cruxes = { paper: { turn: 103, track: 0, ...paper } }
  const first = scene(s, 112, 'u-nightcar', 0)
  assert.match(first.result.then, question)
  const z = resume(s)
  Object.assign(z, { turn: 114, hush: 0, cruxes: {}, marksLog: [] })
  assert.match(e.afterLine(z, (x) => x.id === 'u-nightcar').text, reply)
}
console.log('통과 · 학원 앞에서 아이가 먼저 꺼낸 책, 잡지, 성적표, 이름과 두 달 뒤의 대답')

// 중1에 미룬 약속, 중3의 원서와 면접. 아는 얘기는 아이가 실제로 쓴 첫 줄에 따라 갈린다.
{
  const home = (aim) => {
    const s = family(890632)
    Object.assign(s, { turn: 79, week: 1, 정보: 86, 현금: 2100 })
    if (aim) e.highDo(s, 'aim:' + aim)
    return s
  }
  for (const [kind, word] of [['art', /노을예고.*음악/], ['lang', /물빛외고.*다른 것/], ['local', /집 앞 일반고/]]) {
    const s = home()
    s.high.told = kind
    s.seen['p-name'] = 56
    const z = scene(resume(s), 79, 'c-fork', 2, 1)
    assert.match(z.text, word)
    assert.match(z.text, /70만 원/)
    assert.match(z.result.then, /집 앞/)
  }
  for (const parent of [false, true]) {
    const s = home('lang')
    if (parent) Object.assign(s.high, { want: 'art', hope: 'lang' })
    const z = scene(s, 79, 'c-fork-lang', 0, 1)
    assert.match(z.result.then, parent ? /좋다고 했습니다/ : /가사/)
    const fresh = resume(s)
    fresh.high.hope = null
    fresh.high.want = 'lang'
    const own = scene(fresh, 81, 'c-interview', 1, 2)
    assert.match(own.result.then, parent ? /처음엔.*좋다고/ : /무슨 노래냐고/)
    assert.doesNotMatch(own.result.then, /급식/)
    const other = home('lang')
    scene(other, 79, 'c-fork-lang', 1)
    assert.doesNotMatch(scene(resume(other), 81, 'c-interview', 1, 2).result.then, /노래냐고|처음엔.*좋다고/)
  }
  for (const [at, why, met] of [[77, 'class', true], [72, 'class', false], [77, 'friend', false]]) {
    const s = home('jasa')
    s.seen['w-skip-bad'] = at
    s.truths = { skip: why }
    const z = scene(s, 79, 'c-fork-jasa', 1, 1)
    assert.equal(z.text.includes('배움터'), met)
    assert.equal(z.result.then.includes('칠판'), met)
    const own = scene(resume(s), 81, 'c-interview', 1, 2)
    assert.equal(/햄버거.*칠판/.test(own.text), met)
    assert.equal(own.result.then.includes('기다려 주시더라'), met)
  }
}
console.log('통과 · 중1 때 미뤘던 학교와 중3의 면접 답, 작은 배움터와 원서 첫 줄을 구분한다')

// 반의 소문에 휘말린 아이는 여러 해 이어지는 첫사랑과 다른 아이다. 사귀던 상대, 맡아 둔 물건과 부모가 들려준 얘기를 잇는다.
{
  let n = 0
  for (const why of ['did', 'got', 'sides']) for (let first = 0; first < 3; first++) for (let gift = 0; gift < 3; gift++) for (const next of ['joke', 'photo', 'skip']) {
    const s = family(777 + n, n % 2, n % 3 ? 0 : 1)
    s.truths = { breakup: why }
    const start = scene(s, 49, 'w-breakup-open', first), name = start.text.match(/같은 반 (\S+?)랑 사귀었/)[1]
    const r = scene(s, 49, 'w-breakup-gift', gift, 2)
    assert(r.text.includes(name), r.text)
    if (next === 'joke') scene(s, 50, 'w-breakup-camps', 2)
    if (next === 'photo') scene(s, 50, 'w-breakup-own', 1)
    const a = scene(resume(s), 51, 'w-breakup-good', 0), b = scene(resume(s), 51, 'w-breakup-bad', 0)
    for (const page of [a, b]) assert(page.text.includes(name), name + ' → ' + page.text)
    if (why === 'sides') assert.match(a.text, [/애들이 우리/, /그날 공원에서/, /선물 상자/][gift])
    if (why === 'did') assert.match(a.text, gift === 1 ? /볼펜/ : /안녕/)
    if (why === 'got') assert.match(a.text, gift === 0 ? /옷장/ : /체육복/)
    assert.match(a.result.then, next === 'joke' ? /세 글자/ : next === 'photo' ? /솜사탕/ : [/숙제/, /오늘은 내가/, /미안하다고/][first])
    n++
  }
  console.log('통과 · 헤어졌다는 소문의 세 사정과 상대 이름, 상자와 부모의 대답 ' + n + '가지')
}

// 기숙사에 들어간 날과 나오는 날. 첫날 본 것만 기억하고 같은 금요일에 집과 기숙사 이야기가 겹치지 않는다.
{
  const dorm = (kind = 'sci') => {
    const s = family(371)
    s.school = e.highNames[kind]
    s.현금 = 5000
    return s
  }
  for (const id of ['g-sci-bed', 'g-sci-laundry']) assert(!e.canPass(e.storyOf(id)))
  for (const bed of [-1, 0, 1, 2]) for (const call of [-1, 0, 1, 2]) {
    const s = dorm()
    if (bed >= 0) scene(s, 84, 'g-sci-bed', bed)
    if (call >= 0) scene(s, 109, 'v-callog', call, 2)
    const page = scene(resume(s), 117, 'v-lastroom', null, 1)
    assert.match(page.text, [/양말 여섯 짝/, /맨 위 칸/, /오늘은 같이/, /딸기야/][bed + 1])
    assert.equal(page.text.includes('내 편지'), call === 2)
    assert.match(page.text, /집에 가고 싶다/)
  }
  for (let p = 0; p < 3; p++) {
    const s = dorm()
    scene(s, 90, 'g-sci-laundry', p, 1)
    assert(!e.storyOf('g-sci-friday').if(s))
    const copy = resume(s)
    copy.turn++
    assert(e.storyOf('g-sci-friday').if(copy))
    const f = scene(copy, 91, 'g-sci-friday', 1, 1)
    assert.match(f.text, [/약속/, /갈비/, /이불/][p])
    assert(!e.storyOf('g-sci-laundry').if(copy))
    assert(!e.storyOf('g-sci-laundry').if({ ...s, turn: 91, queue: [{ id: 'g-sci-friday' }] }))
  }
  for (const kind of ['sci', 'gift']) for (const [score, band] of [[100, 1], [90, 3], [76, 2], [59, 5]]) {
    const s = dorm(kind)
    s.marksLog = [{ turn: 85, rows: [{ sub: '수학', score, band }] }]
    const call = scene(s, 86, 'g-sci-rank', null, 2)
    assert(call.lines[2][1].includes(score + '점'))
    assert(call.lines[2][1].includes(kind === 'sci' ? band + '등급' : e.scoreLetter(score) + '래'))
    assert.equal(call.lines[3][1].includes('잘했는데'), kind === 'sci' ? band <= 2 : score >= 90)
    assert.doesNotMatch(call.text, /제일 잘했다/)
  }
  console.log('통과 · 기숙사 첫날부터 짐 빼는 날까지 16가지, 같은 금요일과 주말 세 가지, 두 학교 성적표 여덟 가지')
}

// 학폭 신고에서 먼저 만난 두 집, 보낸 문자와 멈춘 문자, 다시 신고된 일과 심의 결과를 구분한다.
{
  let n = 0
  for (const why of ['first', 'both', 'laugh']) for (const met of [true, false]) for (const sorry of [0, 1, 2]) {
    const s = family(419 + n)
    s.truths = { insult: why }
    s.현금 = 2000
    scene(s, 92, 'w-insult-open', 0)
    if (met) {
      s.flags.onLeave = true
      const talk = scene(s, 92, 'w-insult-hurt-you', 1, 2)
      assert.equal(talk.place, 'living')
      assert.doesNotMatch(talk.text + talk.result.then, /반차|일하는데/)
    }
    const mid = resume(s)
    const meet = scene(mid, 96, 'w-insult-sorry', sorry)
    assert.match(meet.text, /새 담임/)
    assert.equal(meet.text.includes('지난번 두 집'), met)
    const settled = sorry === 0 && why !== 'both' || sorry === 1 && why !== 'first'
    assert.equal(!!mid.flags.insultSettle, settled)
    for (const sent of settled ? [-1, 0, 1, 2] : [-1]) {
      const fresh = resume(mid)
      if (sent >= 0) scene(fresh, 96, 'w-insult-promise', sent, 3)
      const good = scene(resume(fresh), 98, 'w-insult-good', 0)
      if (settled) {
        assert.match(good.text, [/학교에서 서로/, /베개/, /말만 듣고/, /문자를 보내고/][sent + 1])
        assert.doesNotMatch(good.text, /학폭위/)
      } else assert.match(good.text, why === 'laugh' ? /이모티콘/ : /1호 서면사과/)
      const bad = scene(resume(fresh), 98, 'w-insult-bad', 0)
      assert.match(bad.text, /2호 접촉 금지와 3호 학교봉사/)
      assert.doesNotMatch(bad.text + bad.result.then, /나올 것 같|한 달 뒤에 결과/)
      assert.equal(bad.text.includes('한 번만 더'), sent === 2)
      if (why === 'laugh') {
        assert.match(bad.text, /따라 웃|이모티콘/)
        assert.match(bad.result.then, /다 같이 비웃은/)
      }
      n++
    }
  }
  console.log('통과 · 상담실에서 만난 두 집과 휴직, 약속을 어긴 문자와 지운 문자, 심의 전후 ' + n + '가지')
}

// 6월 밥상과 여름 상담실. 적어 본 학교, 못 적은 학교, 집에서 다닐 약속을 구별한다.
{
  const ask = (s, way, words, follow) => {
    const z = resume(s)
    const talk = scene(z, 112, 'd-consult', 1, 2)
    assert.equal(z.flags.consultQuestion, way, talk.text)
    assert.match(talk.result.then, words)
    const later = resume(z)
    Object.assign(later, { turn: 113, week: 2, hush: 0, storyAnswers: {} })
    const after = e.afterLine(later, (a) => a.id === 'd-consult')
    assert.match(after?.text || '', follow, JSON.stringify(later.after))
  }
  for (const [i, way, words, follow] of [[0, 'six', /두 개를 동시에/, /둘 다 붙으면/], [1, 'split', /물음표/, /세 번째/], [2, 'safe', /무조건 붙는 데/, /재작년/]]) {
    const s = family(420 + i)
    s.flags.oneBox = true
    scene(s, 111, 'u-june', i, 1)
    assert.equal(e.pastChoice(s, 'u-june'), i)
    if (i === 1) {
      s.storyAnswers['u-june'].missed = true
      ask(s, 'half', /어느 쪽/, /컴퓨터/)
      s.storyAnswers['u-june'].missed = false
    }
    ask(s, way, words, follow)
    s.flags.homeOnly = true
    ask(s, 'local', /첫차/, /막차/)
  }
  for (const [flag, day, way, words, follow] of [
    ['jeongsi', '', 'exam', /정시/, /메뉴/], ['oneBox', '', 'one', /한 군데/, /거기 가면/],
    ['', 'g-sci-paper', 'lab', /온도계/, /4분/], ['', 'hx-paper-lost', 'course', /과를 바꿀/, /첫해/],
    ['', '', '', /일곱 번째/, /기숙사/],
  ]) {
    const s = family(921)
    if (flag) s.flags[flag] = true
    if (day) s.seen[day] = 103
    ask(s, way, words, follow)
    s.현금 = 500
    scene(s, 112, 'd-consult', 0, 2)
    assert.equal(s.flags.consultQuestion, undefined)
  }
}
console.log('통과 · 원서 여섯 장을 적은 방식과 상담실 질문, 세 주 뒤 아이의 대답')

// 졸업식의 몸짓은 6년 전 아이의 몫. 전학과 절교로 지금 단짝이 달라져도 그 애 이름으로 덮지 않는다.
{
  const last = (way, pick = 2) => {
    const s = family()
    s.flags.gradWalk = way
    s.seen['a-graduation'] = 47
    s.storyAnswers = { 'a-graduation': { turn: 47, i: pick } }
    s.flags.newSchool = 63
    s.flags.parted = 71
    return resume(s)
  }
  for (const [way, old, now] of [
    ['gate', /비밀번호/, /나 찾았어/], ['photo', /표정/, /나 보라고/], ['phone', /치킨집/, /가만 안 둬/],
    ['fence', /손가락을 하나/, /영상/], ['note', /하트/, /복도/], ['last', /한 바퀴/, /복도/],
    ['crown', /왕관/, /복도/], ['rabbit', /토끼/, /복도/],
  ]) {
    const v = scene(last(way), 119, 'e-graduation', way === 'phone' ? 0 : 1)
    assert.match(v.text, old)
    assert.match(v.result.then, now)
    assert.doesNotMatch(v.text, /undefined|NaN/)
  }
  const meat = last('phone', 1)
  meat.부부 = 60
  const party = scene(meat, 119, 'e-graduation', 0)
  assert.match(party.text, /고깃값/)
  assert.match(party.result.then, /세\. 명\. 만/)
  const apart = last('photo', 1)
  apart.flags.separate = true
  const two = scene(apart, 119, 'e-graduation', 0)
  assert.match(two.text, /따로 지내는/)
  assert.doesNotMatch(two.result.then, /고깃집/)
  const old = last('photo', -1)
  old.palSore = 500
  const quiet = scene(old, 119, 'e-graduation', 2)
  assert.doesNotMatch(quiet.text, /혀를 내밀|초등학교/)
  assert.match(quiet.result.then, /떨어져 섰다/)
  const no = family()
  no.flags.gradWalk = 'gate'
  assert.doesNotMatch(scene(no, 119, 'e-graduation', null).text, /비밀번호|문지기/)
}
console.log('통과 · 졸업식의 비밀번호, 표정, 고깃값, 전학과 서먹한 친구, 보지 못한 옛 기록')

// 똑같이 생긴 모의고사 세 봉투가 집에 따라 다른 얘기다.
for (const [kind, i, note, result] of [
  ['book', 0, /총무님/, /왈왈/], ['novel', 1, /메모장/, /스승/],
  ['room', 2, /과자/, /손톱/], ['fee', 2, /가격표/, /투자자/], ['', 0, /드라마/, /반쯤/],
]) {
  const s = family(312)
  s.현금 = 500
  if (kind === 'book' || !kind) scene(s, 109, 'd-chongmu', kind ? 0 : 2)
  if (['book', 'novel', 'fee'].includes(kind)) s.seen['f-villain'] = 98
  if (kind === 'room') s.school = e.highNames.sci
  if (kind === 'fee') s.flags.homeOnly = true
  const z = resume(s)
  const won = z.현금
  const v = scene(z, 113, 'd-bongtu', i)
  assert.match(v.text, note)
  assert.match(v.result.then, result)
  assert.equal(won - z.현금, [37, 12, 9][i])
}
console.log('통과 · 모의고사 세 봉투, 총무님 공책을 읽었을 때만 돌아오는 농담과 나눈 금액')

// 방을 비우는 날. 같은 ‘사진만 찍고 버린다’를 골라도 손에 든 물건에 맞는 사진을 남긴다.
{
  for (const [flag, object, action] of [
    ['kidsRide', /어린이 입장권/, /오늘 날짜/], ['kidsOut', /네 컷 사진/, /나까지 셋/],
    ['kidsHouse', /이불집/, /잘게 찢어/], ['suneungNote', /점수를 적은 종이/, /뒷면만/], ['', /달력/, /상자 네 개/],
  ]) {
    const s = family()
    if (flag) s.flags[flag] = true
    const v = scene(resume(s), 118, 'v-box', 1)
    assert.match(v.text, object)
    assert.match(v.result.then, action)
  }
  const cut = family()
  cut.flags.kidsOut = true
  cut.temper.detail = true
  cut.flags.kidsPhoto = '준서'
  const eyes = () => scene(resume(cut), 118, 'v-box', 1).result.then
  assert.match(eyes(), /셋 다 감았어/)
  cut.flags.kidsPhoto = 'kindergarten'
  assert.doesNotMatch(eyes(), /눈 감은 칸/)
  for (const [face, memory] of [[0, /노래방/], [1, /집에 온 .*녹음.*목소리.*그거 나야/], [2, /떡볶이 두 접시/], [3, /의자/], [4, /볼펜/]]) {
    const s = family(84 + face)
    s.faced = { 'r-class': face }
    scene(s, 30, 'r-class', 0)
    const photo = () => scene(resume(s), 118, 'r-four', 2).result.then
    assert.match(photo(), memory)
    if (face === 3) assert.match(scene(resume(s), 118, 'r-four', 0).result.then, /창가/)
    s.seen['w-left-bad'] = 32
    assert.match(photo(), /신발만/)
  }
}
console.log('통과 · 네 컷 사진, 입장권, 달력, 비밀번호를 정리한 날과 초5 친구 넷의 졸업 사진')

{
  const remembered = (z, id, turn, i) => {
    z.seen[id] = turn
    z.storyAnswers ??= {}
    z.storyAnswers[id] = { turn, i }
  }
  for (const [i, words] of [[0, /두 번 눌렀.*시장 앞.*학교 앞/], [1, /교육청/]]) {
    const s = family(311)
    s.faced = { 'a-bus': 1 }
    remembered(s, 'a-assign', 46, i)
    const ride = () => scene(resume(s), 48, 'a-bus', 1).result.then
    assert.match(ride(), words)
    s.flags.newSchool = 47
    assert.doesNotMatch(ride(), /교육청|두 번 눌렀/)
  }
  for (const [grade, want] of [[28, /감사합니다/], [65, /월요일/]]) {
    const z = family()
    z.truths = { lost: 'took' }
    remembered(z, 'w-lost-back', grade - 1, 0)
    assert.match(scene(resume(z), grade, 'w-lost-good', 1).result.then, want)
    remembered(z, 'w-lost-late', grade, 0)
    assert.match(scene(resume(z), grade + 1, 'w-lost-good', 1).result.then, /배웅/)
  }
  for (const kind of ['교과', '종합']) {
    const z = family(390)
    z.school = e.highNames.gift
    z.goal = { id: e.colleges.findIndex((c) => c.kind === kind), turn: 85 }
    const v = scene(resume(z), 85, 'c-goal', 0, 2)
    assert.match(v.result.then, /A, B/)
    assert.match(v.result.then, kind === '교과' ? /다른 길/ : /어떤 전형/)
    assert.doesNotMatch(v.result.then, /\d등급/)
  }
  const z = family()
  z.high = { told: 'art' }
  assert.match(scene(z, 87, 'c-goal', 0).result.then, /포스트잇인데/)
  z.faced = { 'h-hand': 2 }
  assert.doesNotMatch(scene(resume(z), 88, 'h-hand', 0).result.then, /4층/)
  z.seen['g-sci-bed'] = 84
  assert.match(scene(resume(z), 88, 'h-hand', 0).result.then, /4층/)
}
console.log('통과 · 배정 뒤 이사와 버스, 이어폰 사과 뒤 외출, 영재학교와 예고의 목표, 짐을 든 손')

// 배정이 뜬 날은 오전이다. 친구가 빠져도 같이 갔던 부모는 그대로 정류장에 있다.
{
  for (const face of [0, 1, 2, 3, 4]) for (const i of [0, 1]) {
    const s = family(320 + face)
    s.faced = { 'a-assign': face }
    const v = scene(s, 46, 'a-assign', i, 3)
    assert.equal(v.light, 'day')
    assert.equal(v.result.light, 'day')
    if (!i) assert.notEqual(v.result.who, 'friend')
  }
  for (const i of [1, 2]) {
    const s = family(706)
    s.seen['r-class'] = 32
    const trust = s.신뢰
    scene(s, 118, 'r-four', i)
    assert(s.신뢰 >= trust, '아이들끼리 약속을 잡는다고 서먹해지지 않는다')
  }
}
console.log('통과 · 중학교 배정일 오전 다섯 자리와 친구들끼리 정하는 마지막 모임')
