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
