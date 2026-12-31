// 입시와 살림의 규칙. 값을 손으로 계산할 수 있는 것만 못 박아 둔다. 글귀와 대학 이름에는 기대지 않는다.
//   node tests/rules.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createContext, runInContext, runInThisContext } from 'node:vm'
import { codeOf, gameFiles } from '../build/web.mjs'
import { verdict } from '../tools/one_answer.mjs'
import { line, miscounted, readScore, score } from '../tools/sound_check.mjs'
import { engine as e, familyOf, leaveSchool, policyOf, sayMissing, ways } from './engine.mjs'
import { legacy } from './legacy-homes.mjs'
import { flaws, suite } from './kit.mjs'
import { familyLives, graduate, memory, ready, terms } from './graduates.mjs'

const { test, finish } = suite('규칙')
sayMissing()
const same = (a, b, why) => assert.equal(JSON.stringify(a), JSON.stringify(b), why)
const copy = (s) => structuredClone(s)
const near = (a, b, why) => assert(Math.abs(a - b) < 0.05, `${why || ''} ${a} / ${b}`)
// 그달 첫 주에 서 있는 가족
function at(turn, seed = 1, options = {}) {
  const s = e.makeFamily(options, seed)
  s.turn = turn
  s.board = e.planBoard(s, 'balance')
  e.issueMonth(s)
  return s
}
const exam = (...grades) => ({ scores: grades.map((grade) => ({ grade, raw: 0, point: 0 })) })
const marks = (grade, point) => ({ scores: Array.from({ length: 6 }, () => ({ grade, point, raw: point })) })
// 48(중1 3월)부터 졸업까지 한 달도 빠짐없이 산 기록
function lived(s, areaAt) {
  for (s.turn = 48; s.turn < 120; s.turn++) {
    s.area = s.schoolArea = areaAt(s.turn)
    e.recordLocation(s)
  }
  s.turn = 119
  return s
}

// ── 가족 ──
test('엄마와 아빠, 딸과 아들을 바꿔도 돈과 성격은 그대로다', () => {
  const ref = e.makeFamily({}, 81)
  for (const mom of [0, 1])
    for (const girl of [0, 1]) {
      const s = e.makeFamily({ mom, girl }, 81)
      for (const key of ['salary', 'temper', 'aptitude', 'affinity', 'interests', '현금', '신뢰']) same(s[key], ref[key], key)
      same(e.parents(s), mom ? ['엄마', '아빠'] : ['아빠', '엄마'])
      assert.equal(e.tell(s, '{딸}'), girl ? '딸' : '아들')
    }
})
test('초5 3월에 시작해 고3 2월에 끝나고, 재수는 3월에 다시 시작한다', () => {
  assert.equal(e.START, 24)
  const names = { 24: '초5 3월', 35: '초5 2월', 36: '초6 3월', 48: '중1 3월', 84: '고1 3월', 116: '고3 11월', 119: '고3 2월', 120: '재수 3월', 131: '재수 2월' }
  for (const [turn, name] of Object.entries(names)) assert.equal(e.stamp({ turn: +turn }), name)
  same([24, 48, 84, 120].map((turn) => e.stage({ turn })), [0, 1, 2, 3])
  same([24, 119, 120].map((turn) => e.lastTurn({ turn })), [119, 119, 131])
})
test('같은 계절 고민도 앞의 판에서 읽은 글로는 다시 묻지 않는다', () => {
  // 보기는 그대로 두고 묻는 글만 바꾼다. 처음 글에 없던 사람이나 회사를 새 글이 꺼내면 따로 사는 집, 쉬는 집, 친구를 잃은 집에 틀린 말이 된다.
  const guarded = [/\{(짝|다른부모)\}|셋이|셋 다|부부|두 사람/, /회사|야근|월급|보너스/, /친구|스터디|동아리/]
  for (const [id, forms] of Object.entries(e.forks.askForms)) {
    const f = e.forks.book.find((x) => x.id === id), all = f.ask + f.picks.flatMap((p) => p.slice(0, 3)).join(' ')
    assert.equal(new Set([f.ask, ...forms]).size, forms.length + 1, id + ' 같은 글이 있다')
    for (const text of forms) for (const word of guarded) if (word.test(text)) assert.match(all, word, id + ' ' + text)
  }
  let read = 0
  for (let seed = 1; seed < 40; seed++) {
    const s = e.startFamily({ name: '솔' }, seed)
    Object.assign(s, { turn: 63, 현금: 20 })
    const first = e.forks.now(s)
    if (!first.form) continue
    s.flags.met = ['line:' + e.feedMark({ act: 'ask', t: first.form })]
    const again = e.forks.now(s)
    if (again.id !== first.id) continue
    assert.notEqual(again.ask, first.ask, first.id)
    assert.deepEqual(e.forks.now(s), again, '같은 계절에 글이 바뀐다')
    read++
  }
  assert(read > 10)
})
test('성격 조합 512가지가 모두 태어나고, 형편이나 성별과 엮이지 않는다', () => {
  const kinds = new Set()
  for (let seed = 0; seed < 8192; seed++) {
    const s = e.makeFamily({ diff: seed % 3 }, seed)
    kinds.add(JSON.stringify(s.temper))
    assert(s.aptitude >= 0.92 && s.aptitude <= 1.08)
    same(e.makeFamily({ diff: (seed + 1) % 3, girl: 0, mom: 1 }, seed).temper, s.temper)
  }
  assert.equal(kinds.size, 512)
})
test('형편이 어려울수록 월급과 통장이 적고, 뽑기로 시작해도 같은 번호는 같은 집이다', () => {
  const [rich, middle, tight] = [0, 1, 2].map((diff) => e.makeFamily({ diff }, 3))
  for (const f of [(s) => e.sum(s.salary), (s) => s.현금]) assert(f(rich) > f(middle) && f(middle) > f(tight))
  same(e.makeFamily({ random: true }, 93), e.makeFamily({ random: true }, 93))
  assert.equal(new Set(Array.from({ length: 60 }, (_, i) => e.makeFamily({ random: true }, i).area)).size > 5, true)
})
test('토씨는 받침이 없는 이름 뒤에서도 글자가 새지 않는다', () => {
  same([e.particle('준호', '이'), e.particle('서윤', '이')], ['', '이'])
})
test('새 판에서 없어진 이야기가 저장에 남아 있어도 그 집을 열 수 있다', () => {
  const s = e.startFamily({ name: '지우' }, 9)
  s.queue = [{ kind: 'story', id: '없는-이야기', week: 0 }, { kind: 'season', week: 0 }]
  same(e.mendSave(s).queue.map((q) => q.kind), ['season'])
})
test('일찍 들어온다고 고르면 가족 저녁이 정말 하루 늘고, 이틀을 넘지 않는다', () => {
  const s = e.startFamily({ name: '지우' }, 9),
    pick = e.forks.book.find((f) => f.id === 'late5').picks[1],
    nights = (board) => board.filter((k) => k === 'family').length,
    ops = Array.isArray(pick) ? pick.find((v) => typeof v === 'string' && v.includes('++family')) : pick.ops,
    board = e.planBoard(s, 'balance')
  const once = e.forks.plan(s, board, { ops })
  same([nights(once), nights(e.forks.plan(s, once, { ops }))], [2, 2])
})
test('이름에는 글자만 남고 여섯 글자에서 끊긴다', () => {
  const name = (text) => e.makeFamily({ name: text }, 1).name
  assert.equal(name(' 서 윤! '), '서윤')
  assert.equal(name('<b>Jay</b>'), 'bJayb')
  assert(name('가나다라마바사아').length <= 6)
  assert(/^[가-힣]{2,}$/.test(name('')) && /^[가-힣]{2,}$/.test(name('123 !?')))
})
test('겪는 동안 성격은 바뀌지 않는다', () => {
  const s = e.startFamily({}, 12),
    before = copy(s.temper)
  e.fastForward(s, 60)
  same(s.temper, before)
})

// ── 저녁과 계절 ──
test('현강은 고등학교부터, 주말에만, 자리가 있어야 들어간다', () => {
  const s = at(60)
  assert(e.slotReason(s, 'live:1', 5))
  s.turn = 90
  assert(e.slotReason(s, 'live:1', 5))
  s.flags.classUntil = 95
  assert(!e.slotReason(s, 'live:1', 5) && !e.slotReason(s, 'live:1', 6) && e.slotReason(s, 'live:1', 2))
})
test('통장이 마이너스면 새 학원은 못 넣고, 다니던 학원은 다닌다', () => {
  const s = at(40)
  s.현금 = -500
  s.board = ['academy:1', 'rest', 'rest', 'rest', 'rest', 'rest', 'rest']
  assert(!e.slotReason(s, 'academy:1', 0))
  assert(e.slotReason(s, 'academy:2', 1))
  assert(!e.slotReason(s, 'self:1', 1))
})
test('통장이 마이너스인 옛 저장에서 시간표가 비어도 없는 학원을 빼라고 하지 않는다', () => {
  const s = at(96)
  s.현금 = -80
  s.board = []
  const { red, lessons } = e.forecast(s)
  assert.equal(lessons, 0)
  assert.match(red, /마이너스/)
  assert.doesNotMatch(red, /하나 빼면|undefined|NaN/)
})
test('현강 자리가 끝나면 그 저녁은 혼자 복습하는 날이 되고, 그렇게 됐다고 알려 준다', () => {
  const s = at(90)
  Object.assign(s.flags, { classUntil: 91, classSubject: 1 })
  s.board = ['rest', 'rest', 'rest', 'rest', 'rest', 'live:1', 'rest']
  s.turn = 91
  e.issueMonth(s)
  assert.equal(s.board[5], 'live:1', '아직 자리가 있다')
  s.turn = 92
  s.papers = []
  e.issueMonth(s)
  assert.equal(s.board[5], 'self:1')
  assert(s.papers.some((p) => p.text.includes('토요일')), '알려 주는 종이가 없다')
})
test('통장이 비면 같은 학원도 다니던 만큼까지만 다닌다', () => {
  const s = at(60)
  s.현금 = -500
  s.board = ['academy:1', 'rest', 'rest', 'rest', 'rest', 'rest', 'rest']
  const next = e.allowed(s, ['academy:1', 'academy:1', 'academy:1', 'self:1', 'rest', 'rest', 'rest'])
  same(next, ['academy:1', 'rest', 'rest', 'self:1', 'rest', 'rest', 'rest'])
})
test('어떤 방향을 골라도 저녁은 일곱 칸이고, 넣을 수 있는 일로만 채운다', () => {
  for (const turn of [24, 45, 60, 87, 111, 123])
    for (let seed = 0; seed < 12; seed++) {
      const s = at(turn, seed, { diff: seed % 3 })
      for (const dir of Object.keys(e.childDirs)) {
        const board = e.planBoard(s, dir)
        assert.equal(board.length, 7)
        board.forEach((k, day) => assert(!e.slotReason(s, k, day), `${dir} ${k}: ${e.slotReason(s, k, day)}`))
      }
    }
})
test('미리 보는 셈은 가족을 건드리지 않는다', () => {
  for (const turn of [24, 60, 99]) {
    const s = at(turn, 7),
      before = JSON.stringify(s)
    for (const dir of Object.keys(e.childDirs)) e.forecast(s, { dir, board: e.planBoard(s, dir) })
    e.monthMoney(s)
    e.comingUp(s)
    e.pressure(s)
    assert.equal(JSON.stringify(s), before)
  }
})
test('아이가 바란 쪽을 고르면 사이가 가까워지고, 같은 부탁을 두 번 이어서 넘기면 그때 한 번 크게 멀어진다', () => {
  const s = at(27)
  s.wishDir = 'easy'
  delete s.passedWish
  const yes = copy(s),
    no = copy(s)
  assert.equal(e.setSeason(yes, { dir: 'easy', role: 'near' }).heard, true)
  assert(yes.신뢰 > s.신뢰 && yes.열정 > s.열정 && yes.unheard === 0)
  const pass = () => {
    const before = no.신뢰,
      r = e.setSeason(no, { dir: 'balance', role: 'near' })
    assert.equal(r.heard, false)
    return [before - no.신뢰, !!r.twice]
  }
  const [first, second, third] = [pass(), pass(), pass()]
  assert(first[0] === 0 && !first[1], '한 번 넘긴 부탁에 벌써 깎인다 ' + first)
  assert(second[0] >= 5 && second[1], '두 번 넘겼는데 조용하다 ' + second)
  assert(third[0] === 0 && !third[1], '한마디 한 뒤에 또 깎인다 ' + third)
  // 다른 부탁을 넘긴 것은 새로 센다.
  no.wishDir = 'like'
  assert(!pass()[1])
})
test('이번 계절의 고민: 초5 여름부터 고3 가을까지 계절마다 둘이 넘고, 고르는 대로 짜이고, 포기한 것이 돌아온다', () => {
  for (let turn = 27; turn <= 114; turn += 3) assert(e.forks.book.filter((f) => f.at?.includes(turn) && !f.dorm).length >= 2, turn + '에 고민이 모자란다')
  // 어느 학년이나 한 계절에 셋이다. 세 번째 아이 때도 처음 보는 고민이 남는다.
  for (let turn = 27; turn <= 114; turn += 3) assert(e.forks.book.filter((f) => f.at?.includes(turn) && !f.dorm).length >= 3, turn + '에 고민이 셋이 안 된다')
  const ids = e.forks.book.map((f) => f.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const f of e.forks.book) {
    assert(f.picks.length >= 2 && new Set(f.picks.map((p) => p[1])).size === f.picks.length, f.id + ' 보기끼리 얻는 것이 같다')
    for (const p of f.picks) assert(e.childDirs[p[3]] && e.meRoles[p[4]] && p[7]?.length > 20, f.id + ' ' + p[0])
  }
  const seen = new Set()
  for (let seed = 1; seed < 9; seed++) {
    const s = e.startFamily({ name: '솔' }, seed)
    s.turn = 63
    const before = JSON.stringify(s),
      fork = e.forks.now(s)
    assert.equal(JSON.stringify(s), before, '보기만 했는데 집이 바뀐다')
    seen.add(fork.id)
    assert.equal(e.forks.plan(s, e.planBoard(s, 'like'), fork.picks[0]).length, 7)
    e.forks.take(s, fork, fork.picks[0])
    assert.equal(e.forks.took(s, fork.id), fork.picks[0].i)
    assert(s.after.some((x) => x.id === 'only-fork-' + fork.id))
    assert(e.forks.now(s)?.id !== fork.id, '한 번 온 고민이 또 온다')
  }
  // 고민만 읽고 시간표를 직접 고친 계절. 형편이 그대로여도 다음 계절에 같은 것을 또 묻지 않고, 수치는 안 움직인다.
  const poor = e.startFamily({ name: '솔' }, 3)
  Object.assign(poor, { turn: 63, 현금: 20 })
  const asked = e.forks.now(poor),
    held = poor.신뢰
  e.forks.take(poor, { id: asked.id }, { i: -1 })
  poor.turn = 66
  assert(/^broke/.test(asked.id) && e.forks.now(poor)?.id !== asked.id && poor.신뢰 === held)
  assert.match(readFileSync(new URL('../game/screen/season.js', import.meta.url), 'utf8'), /else if \(v\.item\.fork\) forks\.take\(/)
  assert(seen.size > 1, '어느 판이나 같은 고민만 온다')
})
test('계절 중간에 말없이 학원을 늘리면 사이가 멀어지고, 줄이면 숨을 돌린다', () => {
  const s = at(30),
    more = copy(s),
    less = copy(s)
  more.board = Array(7).fill('rest')
  e.changeCourse(more, { board: ['academy:1', 'academy:2', 'rest', 'rest', 'rest', 'rest', 'rest'] })
  assert(more.신뢰 < s.신뢰)
  less.board = ['academy:1', 'academy:2', 'rest', 'rest', 'rest', 'rest', 'rest']
  e.changeCourse(less, { board: Array(7).fill('rest') })
  assert(less.스트레스 < s.스트레스 && less.신뢰 === s.신뢰)
})
test('같은 과목을 겹치거나 혼자 하는 저녁이 길면 덜 늘고, 요일을 바꿔도 배우는 양은 같다', () => {
  const s = at(60),
    learn = (...board) => e.sum(e.nightGains({ ...s, board: [...board, ...Array(7 - board.length).fill('rest')] }))
  assert(learn('academy:1', 'academy:1', 'academy:1') < learn('academy:1', 'academy:2', 'academy:0') * 0.9)
  const alone = (n) => learn(...Array.from({ length: n }, (_, i) => 'self:' + (i % 5)))
  assert(alone(4) > alone(3) && alone(7) < alone(3) * 1.6, `사흘 ${alone(3)}, 이레 ${alone(7)}`)
  for (const dir of Object.keys(e.childDirs)) {
    const week = e.planBoard(s, dir)
    near(learn(...week), learn(...[...week].reverse()), dir)
  }
})
test('보통 실력은 한 해 동안 고르게 오른다. 3월이라고 갑자기 아랫반이 되지 않는다', () => {
  for (let turn = e.START; turn < 119; turn++) {
    const step = e.normOf({ turn: turn + 1 }) - e.normOf({ turn })
    assert(step >= 0 && step < 0.6, `${e.stamp({ turn: turn + 1 })}에 ${step}`)
  }
  for (let y = 2; y < 10; y++) assert.equal(e.normOf({ turn: y * 12 + 6 }), e.gradeNorm[y], '9월에는 표에 적힌 그대로')
})
test('공부에 힘줄 때: 스트레스와 의욕 저하가 겹쳐야 진도가 버겁고 어느 한쪽만 풀려도 회복한다', () => {
  const s = at(75)
  const power = (dir) => e.learningPower({ ...s, dir })
  Object.assign(s, { dir: 'study', 스트레스: 68, 열정: 38, 피로: 40 })
  assert.equal(e.studyStrain(s), 18)
  assert(power('study') < power('balance'))
  assert.equal(e.studyStrain({ ...s, 스트레스: 100, 열정: 0 }), 20)
  const was = copy(s)
  assert(e.forecast(s, {}, 1).warns.some((line) => line.includes('진도만')))
  assert(!e.forecast(s, { dir: 'balance' }, 1).warns.some((line) => line.includes('진도만')))
  same(s, was, '예상만 해도 이번 주의 상태가 바뀐다')
  s.스트레스 = 50
  assert.equal(power('study'), power('balance'))
  s.스트레스 = 75
  s.열정 = 60
  assert.equal(power('study'), power('balance'))
})
test('지친 아이도 학교에서 들은 기본 진도는 남는다. 방학·수능 이후·재수 때는 학교 몫이 없다', () => {
  function classDay(turn, { tired = true, end = false, repeat = 0, lesson = false } = {}) {
    const s = at(turn, 923)
    s.board = Array(7).fill('rest')
    if (lesson) s.board[1] = 'self:0'
    if (end) s.sat = {}
    if (repeat) s.repeatMode = repeat
    if (tired) Object.assign(s, { 피로: 94, 스트레스: 96, 열정: 10, 집중: 25, dir: 'study' })
    const day = e.passWeek(s, false)
    if (tired) assert(day.power < 0.45)
    return day.grown[0]
  }
  const march = classDay(48)
  assert(march > 0 && march < classDay(48, { tired: false }))
  assert.equal(classDay(58), 0)
  assert.equal(classDay(117, { end: true }), 0)
  assert.equal(classDay(121), 0)
  assert(classDay(121, { repeat: 1 }) > 0)
  assert(classDay(58, { lesson: true }) < classDay(58, { lesson: true, tired: false }))
})

test('감당할 수 없이 채우면 배우는 힘이 떨어지고 몸과 마음이 먼저 상한다', () => {
  for (let seed = 0; seed < 12; seed++) {
    const full = at(75, seed),
      half = copy(full)
    full.board = ['academy:1', 'academy:2', 'tutor:0', 'academy:1', 'academy:4', 'tutor:1', 'academy:3']
    half.board = ['academy:1', 'rest', 'academy:2', 'hobby:3', 'self:0', 'rest', 'family']
    for (const s of [full, half]) for (let i = 0; i < 24; i++) e.passWeek(s, false)
    assert(full.피로 > half.피로 + 15 && full.스트레스 > half.스트레스 + 10)
    assert(e.learningPower(full) < e.learningPower(half) * 0.8)
    assert(full.신뢰 < half.신뢰)
  }
})

// ── 돈과 이사 ──
test('한 달 통장: 셈한 만큼만, 한 번만 움직인다', () => {
  for (let diff = 0; diff < 3; diff++) {
    const s = at(24, 3, { diff }),
      first = s.현금
    let total = 0
    for (let i = 0; i < 14; i++) {
      e.applyEffects(s, '현금-3')
      const money = e.monthMoney(s)
      assert.equal(money.net, money.income - money.spent)
      assert.equal(e.sum(money.rows.map(([, v]) => v)), money.net, '줄을 더한 값')
      const before = s.현금,
        debt = s.debt
      e.closeMonth(s)
      const row = s.history.at(-1)
      assert.equal(s.현금, before + money.net)
      assert.equal(row.change, money.net - 3)
      assert.equal(row.cash, s.현금)
      assert.equal(s.debt, debt - money.repay)
      total += row.change
    }
    assert.equal(s.현금, first + total)
  }
})
test('달 중간에 시간표를 바꾸면 지나간 주는 지나간 시간표로 낸다', () => {
  const s = at(60)
  s.board = ['tutor:1', 'academy:2', 'rest', 'rest', 'rest', 'rest', 'rest']
  const fee = e.monthMoney(s, true).tuition
  for (let i = 0; i < 3; i++) {
    s.queue = []
    e.weekTick(s)
  }
  // 셋째 주까지 다니고 마지막 주에 다 빼도 공짜가 되지 않는다.
  s.board = Array(7).fill('rest')
  const paid = e.monthMoney(s).tuition
  assert(fee > 0 && Math.abs(paid - (fee * 3) / 4) <= 1, `한 달 ${fee}, 세 주 ${paid}`)
  s.queue = []
  e.weekTick(s)
  assert.equal(e.monthMoney(s).tuition, 0, '다음 달까지 따라오지는 않는다')
})
test('계절 화면이 어림한 통장은 세 달 뒤 통장과 크게 다르지 않다', () => {
  for (const [turn, seed] of [[48, 3], [51, 4], [54, 5], [57, 6]]) {
    const s = at(turn, seed),
      guess = e.forecast(s).net * 3,
      start = s.현금
    s.partner.mode = 'care'
    for (let i = 0; i < 12; i++) {
      s.queue = []
      e.weekTick(s)
    }
    const real = s.현금 - start
    assert(Math.abs(real - guess) < 75, `${e.stamp({ turn })}: 어림 ${guess}, 실제 ${real}`)
  }
})
test('통장이 두둑하면 씀씀이도 커지고, 대학 통장으로 옮긴 돈은 안 샌다', () => {
  const s = at(60),
    loose = () => Math.abs(e.monthMoney(s, true).rows.find(([k]) => k === '통장 믿고 더 쓴 돈')?.[1] || 0)
  Object.assign(s, { 현금: 3000, dir: 'balance' })
  assert.equal(loose(), 0)
  s.현금 = 7000
  assert.equal(loose(), 100)
  s.dir = 'save'
  assert(loose() < 60, '아끼는 철에는 덜 샌다')
  s.현금 = -300
  assert.equal(loose(), 0)
})
test('큰돈 이야기는 넉넉한 집과 맞벌이 집에 한 판에 두세 번 오고, 빠듯한 집에는 안 온다', () => {
  for (const [diff, seed] of [[0, 21], [0, 22], [1, 23], [1, 24], [2, 25]]) {
    const s = e.fastForward(e.startFamily({ diff }, seed), 108),
      turns = e.storiesM.filter((x) => !x.chain && s.seen[x.id] != null).map((x) => s.seen[x.id]).sort((a, b) => a - b)
    if (diff > 1) assert.equal(turns.length, 0)
    else assert(turns.length >= 1 && turns.length <= 4, `형편 ${diff} ${turns}`)
    turns.slice(1).forEach((t, i) => assert(t - turns[i] >= 8, '여덟 달은 띄운다 ' + turns))
  }
})
test('보증금을 더 맡기면 월세가 줄고, 이사하면 그 돈을 돌려받는다', () => {
  const s = at(60)
  Object.assign(s, { 현금: 6000, area: 0, 보증금: e.towns[0][1], debt: 0 })
  const rent = e.monthMoney(s, true).housing,
    item = { kind: 'story', id: 'm-rent', week: 0 }
  s.queue = [item]
  e.choose(s, item, 0)
  same([s.현금, s.보증금], [2000, e.towns[0][1] + 4000])
  assert.equal(e.monthMoney(s, true).housing, rent - 17)
  assert(e.relocate(s, 9, false))
  same([s.현금, s.flags.rentCut], [2000 + e.towns[0][1] + 4000 - e.towns[9][1] - 260, undefined])
  assert.equal(e.monthMoney(s, true).housing, e.towns[9][2])
})
test('마이너스 통장에는 한도가 있고, 끝까지 차면 비싼 수업부터 끊긴다', () => {
  for (const diff of [0, 1, 2]) {
    const s = at(60, 3, { diff }),
      line = -e.overdraft(s)
    s.board = ['tutor:1', 'academy:2', 'rest', 'academy:3', 'self', 'rest', 'hobby:1']
    const dear = [0, 1, 3].sort((a, b) => e.slotCost(s, s.board[b]) - e.slotCost(s, s.board[a]))[0]
    s.현금 = line
    same(e.cutLessons(s), [], '한도까지는 다닌다')
    s.현금 = line - 1
    const cut = e.cutLessons(s)
    assert(cut.length > 0 && s.board[dear] === 'rest', `형편 ${diff}: 가장 비싼 수업이 남았다 ${s.board}`)
    // 다달이 남거나, 더 끊을 수업이 없을 때까지 끊는다.
    assert(e.monthMoney(s, true).net >= 0 || !s.board.some((k) => e.acts[k.split(':')[0]].paid), `형편 ${diff}`)
  }
})
test('이사: 이사비만큼만 줄고, 한 달에 두 번은 못 한다', () => {
  const s = at(40, 8)
  s.현금 = 2000
  const worth = (x) => x.현금 + x.보증금 - x.debt
  assert.equal(e.relocate(s, 1, false), false, '돈이 모자라면 못 간다')
  assert.equal(e.relocate(s, s.area, true), false, '같은 동네')
  const plan = e.relocation(s, 1, true),
    before = worth(s)
  assert(plan.draw > 0 && plan.eligible)
  assert(e.relocate(s, 1, true))
  assert.equal(worth(s), before - plan.cost)
  assert.equal(s.보증금, e.towns[1][1])
  assert.equal(e.relocate(s, 0, false), false, '같은 달에 또')
  const debt = s.debt
  e.closeMonth(s)
  assert.equal(s.debt, debt - 20)
})

// ── 학교 성적 ──
test('형편보다 비싼 동네에서 시작한 집이 이사로 돈을 벌지는 못한다', () => {
  const worth = (x) => x.현금 + x.보증금 - x.debt
  for (const diff of [0, 1, 2]) {
    const home = worth(e.makeFamily({ diff, area: e.presets[diff].area }, 5))
    e.towns.forEach((_, area) => {
      const s = e.makeFamily({ diff, area }, 5)
      assert(worth(s) <= home, `${e.townShort(area)}에서 시작하면 ${worth(s) - home}만 원이 더 많다`)
      const before = worth(s)
      e.towns.forEach((_, to) => {
        const z = copy(s)
        z.현금 += 5000
        if (e.relocate(z, to, false)) assert(worth(z) < before + 5000, `${e.townShort(area)}에서 ${e.townShort(to)}로 가면 돈이 는다`)
      })
    })
  }
})
test('학점은 출석 3분의 2가 먼저다. 공통과목은 40점도 넘어야 한다', () => {
  assert(e.coursePass(true, 32 / 48, 40))
  assert(!e.coursePass(true, 32 / 48, 39))
  assert(e.coursePass(false, 32 / 48, 39))
  assert(!e.coursePass(false, 31 / 48, 99))
})
test('다섯 등급의 경계는 10·34·66·90퍼센트다', () => {
  for (const [rank, band] of [[1, 1], [20, 1], [21, 2], [68, 2], [69, 3], [132, 3], [133, 4], [180, 4], [181, 5], [200, 5]])
    assert.equal(e.classBand(rank), band, rank + '등')
})
test('여섯 학기에 192학점. 같은 달 성적표를 다시 열어도 늘지 않는다', () => {
  const s = graduate()
  assert.equal(s.credits, 192)
  assert.equal(s.academic.length, 6)
  s.turn = 117
  e.recordTerm(s)
  same([s.credits, s.academic.length], [192, 6])
})
test('많이 빠지면 학점이 비고, 보충 수업으로 한 번만 채운다', () => {
  const s = e.makeFamily({}, 0)
  s.turn = 88
  s.flags.schoolMiss = 20
  e.recordTerm(s)
  assert(s.credits < 32)
  e.extraClass(s)
  e.extraClass(s)
  assert.equal(s.credits, 32)
  assert(!s.flags.schoolMiss, '결석은 다음 학기로 넘어가지 않는다')
})
test('예체능, 사회 융합선택, 다른 학교에서 들은 과목에는 등급이 없다', () => {
  const joint = e.makeFamily({}, 0)
  joint.turn = 91
  assert(e.courseChoice(joint, 2, true))
  assert(!e.courseChoice(joint, 2), '같은 과목을 두 번')
  joint.turn = 100
  const { rows } = e.recordTerm(joint)
  assert.equal(rows[4].band, null)
  assert(rows[5].art && rows[5].band == null)
  assert(rows[0].band >= 1 && rows[0].band <= 5)
  const social = e.makeFamily({}, 0)
  Object.assign(social, { turn: 100, subjects: [0], joints: ['local'] })
  assert.equal(e.recordTerm(social).rows[3].band, null)
})
test('수행평가 셈: 중간 30, 기말 30, 발표 20, 실험 20', () => {
  assert.equal(e.labTotal({ mid: 88, oral: 9, practical: 8 }, 92), 88)
  assert.equal(e.labTotal({ mid: 88, oral: 9, practical: 9 }, 92), 90)
  assert.equal(e.labTotal({ mid: 0, oral: 0, practical: 0 }, 0), 0)
  assert.equal(e.labTotal({ mid: 100, oral: 10, practical: 10 }, 100), 100)
})
test('고등학교 배정: 두 지망은 서로 달라야 하고 그 지역 학교여야 한다', () => {
  for (const area of [0, 1, 3, 5, 10]) {
    const s = at(83, 5, { area }),
      lists = e.schoolOptions(s),
      pairs = lists.map((names) => names.slice(0, 2))
    assert(!e.assignSchool(s, lists.map((names) => [names[0], names[0]])))
    assert(!e.assignSchool(s, lists.map(() => ['없는 학교', '또 없는 학교'])))
    assert(!s.school)
    assert(e.assignSchool(s, pairs))
    assert(e.towns.some((t) => t[5].includes(s.school)))
    assert([12, 28, 48].includes(s.commute))
  }
})
test('자사고: 그 학교 이야기가 한 판에 네 개 넘게 오고, 전학하면 등록금이 끊기고 동네 학교 이야기로 바뀐다', () => {
  const plan = policyOf('골고루'),
    stay = { ...plan, pick: (s, v) => (/^g-leave/.test(v.id) ? 1 : plan.pick(s, v)) },
    go = { ...plan, pick: (s, v) => (/^g-leave/.test(v.id) ? 0 : plan.pick(s, v)) },
    met = []
  for (const [i, policy] of [[3, stay], [4, go], [9, stay], [10, stay]]) {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed)
    // 학교는 1월 넷째 주에 정해진다. 그 전에 등록한 집으로 만든다.
    e.fastForward(s, 82, policy)
    // 스스로 다른 학교에 붙은 집이면 그 학교로 간다. 이 시험은 자사고만 붙은 집을 본다.
    s.high.sent = {}
    s.flags.jasago = true
    e.fastForward(s, 85, policy)
    assert.equal(s.school, e.jasaSchool)
    assert(e.monthMoney(s).rows.some(([name]) => name === '고등학교 등록금'))
    e.fastForward(s, 114, policy)
    met.push(Object.keys(s.seen).filter((id) => id.startsWith('g-')).length)
    for (const id of e.jasaSkips) if (s.seen[id] >= 84) assert(s.flags.leftJasa != null && s.seen[id] >= s.flags.leftJasa, id)
    if (s.seen['g-leave'] == null) continue
    if (policy === stay) assert.equal(s.school, e.jasaSchool)
    else {
      assert(e.towns[s.area][5].includes(s.school) || s.flags.moved > s.flags.leftJasa, s.school)
      assert([12, 28].includes(s.commute) || s.flags.moved > s.flags.leftJasa)
      assert(!e.monthMoney(s).rows.some(([name]) => name === '고등학교 등록금'))
      for (const id of ['g-moms', 'g-friends', 'g-half']) assert(!(s.seen[id] > s.flags.leftJasa), id + ': 전학한 집에 자사고 이야기가 왔다')
    }
  }
  assert(met.every((n) => n > 4), '자사고 이야기 ' + met.join(' '))
})
test('자사고 내신: 같은 실력이면 일반고보다 석차가 뒤다', () => {
  const s = at(88, 7)
  s.school = e.towns[s.area][5][0]
  const near = e.schoolRank(s, 74)
  s.school = e.jasaSchool
  assert(e.schoolRank(s, 74) > near)
})

// ── 수능 ──
test('수능: 점수와 등급이 범위 안이고, 영어와 한국사는 점수로 등급을 준다', () => {
  const kinds = new Set()
  for (let i = 0; i < 80; i++) {
    const s = e.makeFamily({}, i)
    s.turn = 116
    for (const k of e.skills) s[k] = i + 20
    kinds.add(e.examDifficulty(s))
    same(e.csat(s), e.csat(copy(s)), '다시 열어도 같은 점수')
    for (const level of [0, 1, 2]) {
      const { scores } = e.csat(s, 'real', level)
      assert.equal(scores.length, 6)
      scores.forEach((q, k) => {
        assert(q.raw >= 0 && q.raw <= (k > 2 ? 50 : 100), q.name + ' ' + q.raw)
        assert(Number.isInteger(q.grade) && q.grade >= 1 && q.grade <= 9)
      })
      const by = (n) => Math.max(1, Math.min(9, n))
      assert.equal(scores[2].grade, by(Math.ceil((100 - scores[2].raw) / 10)), '영어')
      assert.equal(scores[5].grade, by(1 + Math.ceil((40 - scores[5].raw) / 5)), '한국사')
    }
  }
  assert.equal(kinds.size, 3, '쉬운 해, 보통 해, 어려운 해가 다 나온다')
})
test('실력이 오르면 수능 점수도 오른다', () => {
  for (let i = 0; i < 20; i++) {
    const [low, high] = [55, 75].map((v) => {
      const s = e.makeFamily({}, i)
      s.turn = 116
      for (const k of e.skills) s[k] = v
      return e.csat(s).mean
    })
    assert(high > low + 10)
  }
})
test('최저 기준: 수학 필수, 탐구 평균, 잘 본 과목만, 한국사 경계', () => {
  const yes = (id, ...g) => assert.equal(e.gate(e.colleges[id], exam(...g)), true, `${id}: ${g} 는 되어야 한다`)
  const no = (id, ...g) => assert.equal(e.gate(e.colleges[id], exam(...g)), false, `${id}: ${g} 는 안 되어야 한다`)
  // 셋을 더해 4, 한국사 5등급까지
  yes(0, 1, 5, 1, 2, 4, 5)
  no(0, 1, 5, 1, 2, 4, 6)
  // 수학이 반드시 들어간다. 25는 탐구 하나, 24는 두 과목 평균
  no(25, 1, 5, 1, 1, 1, 1)
  yes(25, 1, 2, 4, 1, 2, 4)
  no(24, 1, 2, 4, 1, 2, 4)
  // 둘을 더해 5
  yes(6, 2, 3, 6, 4, 5, 5)
  no(6, 3, 3, 6, 4, 5, 5)
  // 영어 3등급까지, 국어·수학·탐구를 더해 5
  yes(4, 1, 2, 3, 2, 8, 4)
  no(4, 1, 2, 4, 2, 8, 4)
  for (const [id, ok] of [[24, false], [25, true], [4, false]]) assert.equal(e.gate(e.colleges[id], exam(3, 2, 1, 1, 3, 4)), ok)
  assert.equal(e.gate(e.colleges[0], null), null, '수능 전에는 모른다')
  assert(e.colleges.filter((c) => c.min === '없음').every((c) => e.gate(c, exam(9, 9, 9, 9, 9, 9))))
})

// ── 원서 ──
test('수시는 여섯 장, 같은 학교 같은 전형은 한 장, 추천이 있어야 하는 곳이 있다', () => {
  const s = graduate()
  assert(!e.canApply(s, 0))
  assert(e.canApply(s, 0, [0]), '이미 쓴 곳')
  assert(e.canApply(s, 5, [0]), '같은 학교 같은 전형')
  assert(e.canApply(s, 3, [0, 2, 4, 6, 9, 10]), '일곱 번째')
  assert(e.canApply(s, 1), '추천을 못 받은 곳')
  assert(!e.canApply(s, 6), '추천을 받은 곳')
  assert(e.canApply(s, 999))
})
test('정시는 군마다 한 장, 수시에 붙으면 못 쓴다', () => {
  const s = graduate()
  assert(e.validRegular(s, [0, 1, 12]))
  assert(!e.validRegular(s, [1, 2]), '같은 군')
  same([...new Set([0, 1, 12].map((i) => e.colleges[i].group))].length, 3)
  s.offers = [2]
  assert(!e.validRegular(s, [6]))
})
test('지역인재는 중학교 내내 지방, 고등학교 내내 그 권역이어야 한다', () => {
  const s = lived(e.makeFamily({}, 0), (t) => (t < 84 ? 4 : 6))
  assert(!e.eligibility(s, e.colleges[24]))
  assert(e.eligibility(s, e.colleges[26]), '다른 권역')
  assert(e.eligibility(s, e.colleges[29]), '농어촌이 아니다')
  s.residences[12].area = 0
  assert(e.eligibility(s, e.colleges[24]), '한 달이라도 서울에 살았다')
})
test('농어촌 전형은 여섯 해 내내 그 자리여야 하고, 졸업한 뒤의 이사는 세지 않는다', () => {
  const s = lived(e.makeFamily({}, 0), () => 5)
  assert(!e.eligibility(s, e.colleges[29]))
  s.turn = 121
  s.area = 0
  e.recordLocation(s)
  assert(!e.eligibility(s, e.colleges[29]))
  s.residences[59].school = 4
  assert(e.eligibility(s, e.colleges[29]))
})
test('원서를 낸 날의 점수로 굳고, 시험에 안 가면 떨어지고, 조금 모자라면 예비다', () => {
  const s = graduate()
  s.picks = [0]
  s.scoreFreeze = { 0: 118 }
  s.sat = exam(1, 2, 2, 1, 1, 4)
  e.captureOffers(s, false)
  same(s.offers, [0])
  s.수학 = 10
  assert.equal(e.evaluateOffers(s)[0].score, 118)
  s.flags.forgone = 0
  e.captureOffers(s, false)
  assert(!s.offers.length && !s.pending.length)
  s.flags.forgone = null
  s.scoreFreeze[0] = s.outcomes[0].cut - 1
  e.captureOffers(s, false)
  assert(s.outcomes[0].wait && !s.offers.length)
  assert(e.validRegular(s, [0]), '예비만 있으면 정시를 쓸 수 있다')
})
test('합격선: 등급과 백분위가 실제 입시의 폭 안에 있고, 높은 곳은 겨루는 자리도 높고, 작년 선은 표와 같은 글로 적힌다', () => {
  assert.equal(e.colleges.length, 88)
  for (const c of e.colleges) {
    assert(c.grade >= 1 && c.grade <= 5, `${c.title} ${c.grade}등급`)
    assert(c.pct >= 0 && c.pct <= 100, `${c.title} 백분위 ${c.pct}`)
    // 서울은 백분위 60 아래로 못 간다. 정시에서 실기를 40퍼센트 보는 곳만 조금 낮아도 된다.
    if (e.cityZone(c.area)) assert(c.pct >= (c.regular === '실기' ? 55 : 60), `서울 ${c.title} 백분위 ${c.pct}`)
    // 올해 선이 작년과 똑같으면 글도 똑같다.
    for (const [regular, line, text] of [[false, c.bar, e.gradeText(c.grade)], [true, c.cut, e.pctText(c.pct)]]) {
      assert.equal(e.lineWords(c, regular), text, c.title)
      assert.equal(e.lineWords(c, regular, line), text, c.title + ' 셈에서 되돌린 글')
    }
    // 올해 선이 오르면 등급은 작아지고 백분위는 커진다.
    assert(e.scoreAsGrade(c, c.bar + 6) <= c.grade && e.scoreAsGrade(c, c.bar - 6) > c.grade, c.title)
    assert(e.scoreAsPct(c, c.cut + 6) > c.pct && e.scoreAsPct(c, c.cut - 6) < c.pct, c.title)
  }
  // 합격선이 같으면 자리도 같고, 높은 학과는 자리가 꼭 더 높다. 자리는 소수 첫째까지만 적으니 백분위 0.25 안쪽은 같아져도 된다. 실기와 논술의 bar 는 내신이 아니라 그날 시험의 점수라 여기서 안 견준다.
  const climbs = (list, better, line, what, close = 0) => {
    assert(list.length > 5, what)
    for (const a of list)
      for (const b of list) {
        const up = better(a, b),
          at = line(a) - line(b)
        if (up === 0) assert.equal(at, 0, `${what} ${a.title} / ${b.title}`)
        else if (up > 0) assert(up < close ? at >= 0 : at > 0, `${what} ${a.title} / ${b.title} ${at}`)
      }
  }
  for (const kind of ['교과', '종합'])
    climbs(e.colleges.filter((c) => c.kind === kind), (a, b) => b.grade - a.grade, (c) => c.bar, kind)
  climbs(e.colleges.filter((c) => c.regular !== '실기'), (a, b) => a.pct - b.pct, (c) => c.cut, '정시', 0.25)
})
test('원서에 적힌 안정, 적정, 소신은 정말 붙는 만큼이고, 여섯 장을 섞는 법에 따라 걱정이 갈린다', () => {
  // 같은 점수 차이로 해마다 다시 내 본다. 화면의 어림(earlyOdds)과 정말 붙은 비율이 어긋나면 안 된다.
  for (const [id, regular] of [[14, false], [20, false], [12, true]]) {
    const c = e.colleges[id],
      edges = e.edgesOf(c, regular),
      rates = [edges[0] - 6, (edges[0] + edges[1]) / 2, (edges[1] + edges[2]) / 2, edges[2] + 3].map((delta, level) => {
        assert.equal(e.fitLevel(c, delta, regular), level)
        let won = 0
        const s = graduate()
        for (let i = 0; i < 400; i++) {
          Object.assign(s, { seed: 5000 + i * 15, sat: exam(1, 1, 1, 1, 1, 1), picks: [id], regular: [id], scoreFreeze: { [id]: c.bar + delta } })
          s.winterFreeze = { [id]: { type: '수능', test: c.cut + delta } }
          Object.assign(s.flags, { finalists: [id], interview: 1, forgone: undefined })
          Object.assign(s, { 표현: 60, 집중: 58, 스트레스: 45 })
          const [r] = e.evaluateOffers(s, regular)
          if (r.win || r.call) won++
        }
        const odds = regular ? e.winterOdds(delta) : e.earlyOdds(c, delta)
        assert(Math.abs(won / 400 - odds) < 0.1, `${c.title} ${level} 어림 ${odds} 실제 ${won / 400}`)
        return won / 400
      })
    assert(rates[3] > 0.6 && rates[3] < 1 && rates[2] > 0.2 && rates[2] < 0.62 && rates[1] < 0.27 && rates[0] < 0.07, c.title + ' ' + rates.join())
  }
  // 교과는 예비 번호가 많이 빠지고 논술은 거의 안 빠진다.
  assert(e.waitRoom.교과[0] > e.waitRoom.종합[0] && e.waitRoom.종합[1] > e.waitRoom.논술[1])
  // 다 상향, 골고루, 안정 두 장 차례로 다 떨어질 걱정이 준다.
  const s = graduate(),
    mid = [14, 15, 16, 20, 31, 35].map((i) => e.colleges[i]),
    mix = (levels) => e.riskIn(s, levels.map((n, i) => [mid[i], e.deltaIn(mid[i], n), null])).none
  const [bold, even, safe] = [mix([1, 1, 1, 1, 1, 1]), mix([3, 2, 2, 1, 1, 1]), mix([3, 3, 2, 2, 1, 1])]
  assert(bold > 0.35 && even < bold / 2 && safe < even, [bold, even, safe].join())
})
test('수능 최저가 빠듯하면 안정이라고 하지 않고, 면접은 보러 간 아이만 망친다', () => {
  same([2, 1, 0, -1, -2, null].map(e.floorCap), [3, 3, 2, 1, 0, 3])
  assert([2, 1, 0, -1, -2].map(e.floorOdds).every((p, i, all) => !i || p < all[i - 1]))
  const c = e.colleges[14]
  assert.equal(c.min, '둘칠')
  assert.equal(e.floorRoom(c, exam(3, 4, 5, 5, 5, 4)), 0)
  assert(e.gate(c, exam(3, 4, 5, 5, 5, 4)) && !e.gate(c, exam(4, 4, 5, 5, 5, 4)) && !e.gate(c, exam(1, 1, 1, 1, 1, 6)))
  const talk = e.colleges.find((v) => e.hasInterview(v) && v.min === '없음' && v.bar < 70)
  const s = graduate()
  let slipped = 0
  for (let i = 0; i < 80; i++) {
    Object.assign(s, { seed: 7000 + i, sat: exam(3, 3, 3, 3, 3, 3), picks: [talk.id], scoreFreeze: { [talk.id]: 70 }, 표현: 45, 스트레스: 60 })
    s.flags.finalists = null
    assert.equal(e.evaluateOffers(s)[0].slip, 0, '명단이 나오기 전')
    s.flags.finalists = [talk.id]
    const [r] = e.evaluateOffers(s)
    if (r.slip) slipped++
    near(r.score, 70 + (s.flags.interview || 0) - r.slip)
  }
  assert(slipped > 15 && slipped < 60, '면접을 망친 집 ' + slipped)
})
test('면접이 없는 종합전형은 시험 날이 겹치지 않는다', () => {
  const s = graduate(),
    paper = e.colleges.filter((c) => c.kind === '종합' && !e.hasInterview(c))
  same(paper.map((c) => c.id), [12, 15, 23, 31])
  s.picks = paper.map((c) => c.id)
  same(e.listFinalists(s), [])
  assert(paper.every((c) => !e.eligibleForTest(s, c.id)))
})
test('정시 단계형은 수능으로 먼저 추리고, 남은 아이만 면접 점수가 들어간다', () => {
  const s = graduate(),
    high = marks(1, 99),
    low = marks(6, 61),
    c = e.colleges[1]
  same([1, 4, 7, 24, 25, 30, 12].map((i) => e.regularType(e.colleges[i])), ['단계형', '서류', '서류', '충실도', '충실도', '충실도', '수능'])
  const a = e.regularParts(s, c, high),
    b = e.regularParts(s, c, low)
  assert(a.invited && !b.invited)
  assert.equal(e.mixRegular(a, 100) - e.mixRegular(a, 60), 2)
  s.regular = [1]
  s.flags.winterInterview = 100
  for (const [sat, win] of [[low, false], [high, true]]) {
    s.sat = sat
    s.winterFreeze = e.freezeRegular(s)
    assert.equal(!!e.evaluateOffers(s, true)[0].win, win)
  }
})
test('추가모집은 정시까지 끝나고 등록한 곳이 없을 때만', () => {
  const s = graduate()
  s.admission = '수시'
  assert(!e.canJoinExtra(s))
  s.admission = '정시'
  s.registered = 0
  assert(!e.canJoinExtra(s))
  s.registered = null
  assert(e.canJoinExtra(s))
  assert(e.extraResults(s, e.lastVacancies(s)[0]))
  assert.equal(e.extraResults(s, 0), null, '자리가 안 난 곳')
})
test('여든여덟 학과: 만점이면 모두 붙고 바닥이면 모두 떨어진다', () => {
  assert.equal(e.colleges.length, 88)
  let checked = 0
  for (const c of e.colleges)
    for (const high of [true, false]) {
      const v = high ? 100 : 20,
        s = lived(e.makeFamily({}, 3), () => (c.special === '농어촌 6년' ? 5 : c.area))
      for (const k of [...e.skills, '자율', '성실', '집중', '열정']) s[k] = v
      Object.assign(s, { portfolio: high ? 15 : 0, subjects: [c.field, c.field + 4], joints: ['local', 'local'], recommendations: [c.school] })
      for (const t of terms) {
        s.turn = t
        e.recordTerm(s)
      }
      Object.assign(s, { turn: 119, credits: 192, sat: marks(high ? 1 : 9, v) })
      s.flags.winterInterview = v
      assert.equal(e.canApply(s, c.id), '', c.title)
      assert(e.validRegular(s, [c.id]), c.title)
      s.picks = [c.id]
      s.regular = [c.id]
      s.scoreFreeze = e.freezeApplication(s)
      s.winterFreeze = e.freezeRegular(s)
      for (const regular of [false, true]) {
        const r = e.evaluateOffers(s, regular)[0]
        assert(Number.isFinite(r.score) && Number.isFinite(r.cut))
        assert.equal(!!r.win, high, `${c.title} ${regular ? '정시' : '수시'} ${r.score}/${r.cut}`)
        assert(!r.wait)
        checked++
      }
      if (c.special) {
        s.residences.splice(12, 1)
        assert(e.eligibility(s, c) && !e.validRegular(s, [c.id]) && !e.evaluateOffers(s)[0].win, '기록이 빠지면 못 쓴다')
      }
    }
  assert.equal(checked, 352)
})
test('아이가 가져온 원서: 약속을 지켰는지는 붙었는지가 아니라 썼는지로 본다', () => {
  assert(e.colleges.every((c) => e.wishLines[c.major]?.length === 2), '학과마다 아이가 하는 말이 두 줄')
  for (const regular of [false, true])
    for (let i = 0; i < 24; i++) {
      const s = graduate(110 + i)
      s.turn = regular ? 118 : 114
      s.interests[i % 4] = 100
      const c = e.childCard(s, regular)
      assert.equal(c.field, i % 4)
      assert(regular ? !e.eligibility(s, c) : !e.canApply(s, c.id, []))
      assert(e.discussApplication(s, regular, true))
      assert(!e.discussApplication(s, regular, true), '한 번만 이야기한다')
      const kept = copy(s),
        broke = copy(s)
      assert(e.resolveApplicationTalk(kept, regular, [c.id]))
      assert(!e.resolveApplicationTalk(kept, regular, []), '한 번만 정산한다')
      assert(e.resolveApplicationTalk(broke, regular, []))
      assert.equal(broke.broken, kept.broken + 1)
      assert(kept.신뢰 > broke.신뢰 && kept.스트레스 < broke.스트레스)
      const words = [e.applicationEcho(kept, -1), e.applicationEcho(kept, c.id), e.applicationEcho(broke, -1)]
      assert.equal(new Set(words).size, 3)
      assert(words.every((w) => w.includes(c.title)))
    }
})
test('접수증은 한 번만 나오고, 없앤 마감 놀이에서 끈 저장은 고른 원서를 다 낸 채로 이어진다', () => {
  for (const turn of [114, 118, 126, 130]) {
    const regular = e.month(at(turn)) === 1,
      key = regular ? 'regular' : 'picks'
    for (const step of ['white', 'awake', 'rush', 'over', 'chicken']) {
      const s = at(turn),
        item = { kind: 'deadline', week: s.week, regular, ids: [0, 1], step, left: 2, at: 3, ticks: [], won: step === 'over' ? false : undefined }
      s[key] = step === 'over' ? [1] : [0, 1]
      if (step === 'over') s.flags.missedMail = { year: e.year(s), regular, id: 0 }
      s.queue = [item, { kind: regular ? 'regular' : 'apply', week: s.week, step: 'send' }]
      const [bank, love] = [s.현금, s.신뢰]
      e.autoItem(s, item, e.autoPolicy('study'))
      assert.equal(s.queue[0]?.kind, regular ? 'regular' : 'apply')
      assert.deepEqual([...s[key]].sort(), [0, 1])
      assert(!s.flags.missedMail && s.현금 === bank && s.신뢰 === love)
    }
    const s = at(turn),
      r = e.issueReceipts(s, regular, [0, 1], 5)
    assert.equal(r.amount, 10)
    assert(!e.issueReceipts(s, regular, [1], 5))
    assert.equal(new Set(r.applications.map((a) => a.code)).size, 2)
  }
})
test('재수하면 학교 성적은 굳고, 모의고사와 수능은 새로 센다', () => {
  const s = graduate()
  s.mock = [{ turn: 113, mean: 27 }]
  const sat = s.sat
  e.startRetake(s, 0)
  e.issueMonth(s)
  same([s.credits, s.mock.length, s.lastMock.length, s.sat, s.picks.length], [192, 0, 1, null, 0])
  assert.equal(s.lastExam, sat)
  assert(e.canApply(s, 6), '추천은 고3만')
  const score = e.earlyScore(s, e.colleges[2]),
    record = e.roadmap(s).학종
  Object.assign(s, { 성실: 15, 표현: 100, 자율: 10, portfolio: 9, 국어: 50, 수학: 45 })
  assert.equal(e.roadmap(s).학종, record)
  assert.equal(e.earlyScore(s, e.colleges[2]), score)
  s.turn = 123
  near(e.mockTest(s).mean, e.roadmap(s).정시)
})
test('재수 네 가지: 기숙 학원에서는 밖에 못 나가고, 돈이 모자라도 한 해가 끝까지 간다', () => {
  for (const mode of [0, 1, 2, 3]) {
    const s = graduate(31)
    s.현금 = 4
    e.startRetake(s, mode)
    e.issueMonth(s)
    assert.equal(e.monthMoney(s).repeat, e.repeatOptions[mode].fee)
    if (mode === 3) {
      assert(e.slotReason(s, 'academy:1', 0) && !e.slotReason(s, 'self:1', 0))
      assert.equal(e.monthMoney(s).rides, 0)
    }
    e.fastForward(s, 128, { ...e.plainPolicy, other: () => {} })
    assert.equal(s.turn, 128)
  }
})

// ── 달력 ──
test('정해진 날은 제달에 온다', () => {
  const days = {
    28: ['holiday'], 31: ['stageday'], 35: ['photo', 'yearend'], 43: ['grad'], 46: ['photo'], 47: ['uniform', 'yearend'], 81: ['school'], 82: ['placement'], 83: ['placement'],
    88: ['term'], 90: ['course'], 93: ['term'], 100: ['term'], 102: ['course'], 105: ['term'], 110: ['recommend'], 111: ['mock'],
    112: ['term'], 113: ['mock'], 114: ['apply'], 116: ['exam'], 117: ['decisions'], 118: ['regular'], 123: ['mock'], 125: ['mock'], 126: ['apply'], 128: ['exam'], 129: ['decisions'], 130: ['regular'],
  }
  for (const [turn, kinds] of Object.entries(days)) {
    const s = at(+turn)
    for (const kind of kinds) {
      assert(e.scheduledTasks(s).some((t) => t.kind === kind), `${e.stamp(s)} ${kind}`)
      assert(s.queue.some((q) => q.kind === kind), `${e.stamp(s)} ${kind} 이 줄에 없다`)
    }
  }
  // 놀이에서 이야기로 바뀐 날. 열 집에 여섯 집쯤 오고, 오는 집에서는 그달에 한 번, 달력에 그날의 이름으로 적힌다.
  for (const [turn, id] of [[87, 'c-socks'], [97, 'd-survey'], [115, 'e-pray'], [127, 'e-pray-again']]) {
    let came = 0
    for (let seed = 1; seed <= 24; seed++) {
      const s = at(turn, seed),
        n = s.queue.filter((q) => q.kind === 'story' && q.id === id).length,
        due = e.scheduledTasks(s, turn).some((q) => q.id === id)
      assert(n === +due, `${e.stamp(s)} ${id} 이 줄에 ${n}번`)
      came += n
      if (due) assert(e.comingUp({ ...s, turn: turn - 1 }, 1)[0].names.includes(e.storyOf(id).day), e.stamp(s) + ' 달력에 이름이 없다')
    }
    assert(came >= 8 && came <= 21, `${id} ${came}집`)
  }
  // 현강 접수는 고1 11월과 고3 8월 두 번이다. 고2 12월에는 잡아 둔 자리가 저절로 이어지고 한 줄로 알린다.
  const asked = (from, to) => Array.from({ length: to - from }, (_, i) => from + i).filter((turn) => e.scheduledTasks({ turn }).some((t) => t.kind === 'rush'))
  same([asked(84, 96).length, asked(96, 108).length, asked(108, 120).length], [1, 0, 1])
  // 밤에 데리러 가는 날은 고2 5월에 한 번. 이야기에서 벌써 다녀온 집에는 안 온다.
  assert(e.scheduledTasks({ turn: 98 }).some((t) => t.kind === 'route'))
  assert(!e.scheduledTasks({ turn: 98, flags: { rode: true } }).some((t) => t.kind === 'route'))
})
test('남긴 놀이: 지킨 사람이 제시간에 오고, 아이 말을 끝까지 듣는 자리는 한 집에 두 번까지다', () => {
  const safe = e.pickupPlan({ minutes: 20 }),
    rough = e.pickupPlan({ minutes: 14, reds: 2, fast: 1 }),
    plain = e.pickupPlan({ plain: true })
  assert(safe.margin > 0 && /신뢰\+/.test(safe.fx) && !/현금/.test(safe.fx))
  assert(/신뢰-/.test(rough.fx) && rough.fine > 0 && !/신뢰\+/.test(rough.fx))
  assert(!/신뢰/.test(plain.fx) && plain.margin > 0)
  const s = at(98)
  for (const [heard, room] of [[undefined, true], [1, true], [2, false]]) {
    s.flags.heard = heard
    same(e.hearing.room(s), room)
  }
  // 고2 12월에 현강 자리가 이어진다. 통장이 많이 빈 집은 자리를 놓친다.
  for (const [cash, news] of [[500, 'kept'], [-300, 'lost']]) {
    const z = Object.assign(at(105), { 현금: cash })
    Object.assign(z.flags, { classSubject: 1, classUntil: 97 })
    delete z.flags.seatNews
    e.keepSeat(z)
    same(z.flags.seatNews, news)
    same(z.flags.classUntil, news === 'kept' ? 110 : 97)
  }
})
test('옛 저장: 줄에 남은 뺀 놀이는 그날의 이야기로 바뀌거나 말없이 빠진다', () => {
  for (const [turn, kind, id] of [[87, 'experiment', 'c-socks'], [97, 'rubric', 'd-survey'], [62, 'rubric', ''], [115, 'pray', 'e-pray'], [116, 'essay', 'e-essay'], [127, 'pray', 'e-pray-again'], [128, 'essay', 'e-essay-again'], [67, 'clinic', ''], [40, 'boxes', '']]) {
    const s = at(turn)
    s.queue = [{ kind, week: 2 }, { kind: 'term', week: 3 }]
    e.renewDays(s)
    same(s.queue, [...(id ? [{ kind: 'story', id, week: 2 }] : []), { kind: 'term', week: 3 }])
  }
})
test('앞으로의 일정은 실제로 벌어질 일과 같고, 모든 일정에 이름이 있다', () => {
  for (let turn = e.START; turn < 132; turn++) {
    const s = at(turn),
      before = JSON.stringify(s),
      plan = e.comingUp(s)
    assert.equal(JSON.stringify(s), before)
    if (turn === 119 || turn === 131) {
      assert.equal(plan.length, 0)
      continue
    }
    assert(plan.length > 0 && plan.every((d) => d.turn > turn && d.turn <= e.lastTurn(s)))
    for (const d of plan) assert(d.names.length && d.names.every((n) => typeof n === 'string' && n), `${d.month} ${d.names}`)
    // 줄은 주 순서대로 서 있다.
    const weeks = s.queue.map((q) => q.week)
    assert(weeks.every((w) => Number.isInteger(w) && w >= 0 && w <= 3))
    same(weeks, [...weeks].sort((a, b) => a - b))
  }
})
test('정기고사는 중1 2학기부터 고3 1학기까지 있다', () => {
  const list = []
  for (let turn = e.START; turn < 132; turn++) if (e.examName({ turn })) list.push(turn)
  same(list, [55, 57, 61, 64, 67, 69, 73, 76, 78, 80, 85, 88, 91, 93, 97, 100, 103, 105, 109, 112])
})

// ── 선택 ──
// 시험용 이야기를 책에 잠깐 끼워 넣는다. 실제 이야기가 바뀌어도 규칙 시험은 흔들리지 않는다.
const book = e.storyBook()
function tale(id, more = {}) {
  const pick = (say, extra) => ({ say, mark: '웃기', fx: '신뢰+3', then: '그랬다.', ...extra })
  const story = { id: 'test-' + id, topic: 'home', place: 'living', who: 'child', title: '시험', text: '시험.', pick: [pick('가'), pick('나')], ...more }
  if (more.pick) story.pick = more.pick.map(([say, extra]) => pick(say, extra))
  book.all.set(story.id, story)
  return story
}
const ask = (s, story) => {
  const item = { kind: 'story', id: story.id, week: 0 }
  s.queue.unshift(item)
  return item
}
test('고르면 적힌 만큼만 움직이고 줄에서 빠진다', () => {
  // 아이가 좋아하는 방식에는 덤이 붙는다(calendar.js 의 likeFx). 방식을 따지지 않는 큰 이야기(level 2)로 본다.
  const s = at(40)
  s.신뢰 = 50
  const story = tale('once', { level: 2, pick: [['가', { fx: '신뢰+3 현금-7' }], ['나']] }),
    item = ask(s, story),
    bank = s.현금,
    trust = s.신뢰
  const r = e.choose(s, item, 0)
  same(r.moved, [['신뢰', 3], ['현금', -7]])
  same([s.현금, s.신뢰], [bank - 7, trust + 3])
  assert(!s.queue.includes(item) && s.seen[story.id] === 40 && s.count[story.id] === 1)
})
test('보기의 차례는 집마다 섞이지만 다시 열어도 그대로고, 고른 보기의 결과가 나온다', () => {
  const story = tale('seat', { pick: ['가', '나', '다'].map((say) => [say, { then: say + '의 결과.' }]) }),
    orders = new Set()
  for (let seed = 1; seed <= 60; seed++) {
    const s = at(40, seed),
      item = ask(s, story),
      order = e.openStory(s, item).picks.map((p) => p.say).join('')
    assert.equal(e.openStory(s, item).picks.map((p) => p.say).join(''), order)
    orders.add(order)
    const first = e.openStory(s, item).picks[0]
    assert.equal(e.choose(s, item, first.i).then, first.say + '의 결과.')
  }
  assert.equal(orders.size, 6)
})
test('모든 이야기에서, 고른 뒤에 보여 주는 변화는 실제로 움직인 값과 같다', () => {
  let tried = 0
  const wrong = []
  for (const story of [...e.storyBook().all.values()].filter((x) => !x.id.startsWith('test-')))
    story.pick.forEach((_, i) => {
      const s = at(story.at ? e.turnOf([story.at].flat()[0]) : 66, 1 + (tried % 9))
      s.현금 = 4000
      s.정보 = 60
      const item = ask(s, story),
        before = e.snapshot(s),
        r = e.choose(s, item, i)
      if (!r) return
      tried++
      const plain = (list) => list.filter(([k]) => k in before).sort().map(([k, d]) => k + d.toFixed(1)).join(' '),
        real = plain(e.movedSince(s, before))
      if (plain(r.moved) !== real) wrong.push(`${story.id} 선택 ${i + 1}: 보여 준 것 ${plain(r.moved)} / 실제 ${real}`)
    })
  assert(tried > 1000, `${tried}번밖에 못 골랐다`)
  same(wrong.slice(0, 8), [], `${wrong.length}가지`)
})
test('겪어 보고 알게 된 방식은 그 몫까지 보기 아래에 적힌다', () => {
  const s = at(40),
    story = tale('known', { pick: [['농담', { mark: '웃기', fx: '현금-5' }], ['나']] }),
    chips = () => e.openStory(s, ask(s, story)).picks.find((p) => p.i === 0).chips.map((c) => c.key).sort()
  s.temper.reason = false
  same(chips(), ['현금'])
  s.known.웃기 = 1
  same(chips(), ['신뢰', '열정', '현금'].sort())
})
test('사이와 의욕은 60을 넘으면 같은 일로는 덜 오르고, 내려갈 때는 그대로 내려간다', () => {
  const s = at(40),
    shift = (key, from, text) => ((s[key] = from), e.applyEffects(s, key + text)[0][1])
  for (const key of ['신뢰', '다른신뢰', '부부', '열정']) {
    same([shift(key, 40, '+6'), shift(key, 60, '+6')], [6, 6], key)
    const rise = [70, 80, 90].map((from) => shift(key, from, '+6'))
    assert(rise[0] < 6 && rise[0] > rise[1] && rise[1] > rise[2] && rise[2] >= 1, `${key} ${rise}`)
    same([shift(key, 90, '-6'), shift(key, 40, '-6')], [-6, -6], key)
  }
  assert.equal(shift('체력', 80, '+6'), 6)
})
test('조건이 모자라면 못 고르고, 모두 막히면 가장 싼 길 하나는 열린다', () => {
  const s = at(40)
  Object.assign(s, { 현금: 0, 정보: 5 })
  const story = tale('need', { pick: [['비싼 길', { fx: '현금-300' }], ['아는 길', { need: '정보>=30' }], ['열린 길']] })
  // 보기는 집마다 차례를 섞어 보여 준다. 이야기에 적힌 차례(i)로 되돌려 견준다.
  const open = (tale) => [...e.openStory(s, ask(s, tale)).picks].sort((a, b) => a.i - b.i).map((p) => !p.why)
  same(open(story), [false, false, true])
  assert.equal(e.choose(s, s.queue[0], 0), null)
  const all = tale('stuck', { pick: [['비싼 길', { fx: '현금-900' }], ['덜 비싼 길', { fx: '현금-400' }], ['아는 길', { need: '정보>=30' }]] })
  same(open(all), [false, true, false])
})
test('기간이 붙은 깃발은 제때 내려가고, 뒷이야기는 약속한 달에 온다', () => {
  const s = at(40),
    later = tale('later'),
    first = tale('first', { pick: [['가', { flag: '시험깃발@3 오래깃발', next: later.id + ':2' }], ['나']] })
  assert(e.choose(s, ask(s, first), 0).later)
  same([40, 41, 42, 43].map((turn) => ((s.turn = turn), !!e.on(s, '시험깃발'))), [true, true, true, false])
  assert(e.on(s, '오래깃발'))
  s.turn = 41
  e.issueMonth(s)
  assert(!s.queue.some((q) => q.id === later.id))
  s.turn = 42
  e.issueMonth(s)
  const item = s.queue.find((q) => q.id === later.id)
  assert(item, '두 달 뒤에 와야 한다')
  assert.equal(e.openStory(s, item).echo.turn, 40)
})
test('어른끼리 있는 자리에서 고른 일로는 아이 마음이 움직이거나 성격을 알게 되지 않는다', () => {
  const s = at(40)
  s.temper.reason = false
  const talk = tale('grown', { who: 'moms', pick: [['농담', { mark: '웃기', fx: '정보+3' }], ['나']] }),
    r = e.choose(s, ask(s, talk), 0)
  assert(!r.learned && !s.known.웃기)
  same(r.moved.map(([k]) => k), ['정보'])
})
test('두 군데에서 부른 뒷이야기도 한 번만 온다', () => {
  const s = at(40),
    later = tale('once'),
    from = { title: '앞', say: '말', turn: 40 },
    count = () => s.queue.filter((q) => q.id === later.id).length
  s.due.push({ turn: 41, id: later.id, from }, { turn: 41, id: later.id, from }, { turn: 42, id: later.id, from })
  s.turn = 41
  e.issueMonth(s)
  assert.equal(count(), 1)
  e.choose(s, s.queue.find((q) => q.id === later.id), 0)
  s.turn = 42
  e.issueMonth(s)
  assert.equal(count(), 0)
})
test('몰아붙이면 고비가 오지만, 수능을 앞둔 몇 주에는 끼어들지 않는다', () => {
  const s = at(110, 4)
  Object.assign(s, { 피로: 96, 스트레스: 96, 신뢰: 10, 체력: 8, 열정: 8 })
  for (const k of Object.keys(s.streak)) s.streak[k] = k === 'good' ? 0 : 9
  const comes = (turn, week) => {
    Object.assign(s, { turn, week, queue: [] })
    return !!e.findCrisis(s)
  }
  assert(comes(112, 1), '몰아붙였는데도 아무 고비가 없다')
  same([[115, 2], [115, 3], [116, 0], [116, 1]].map(([turn, week]) => comes(turn, week)), [false, false, false, false])
})
test('같은 방식도 아이 성격에 따라 다르게 받아들이고, 한 번 겪으면 표가 난다', () => {
  const story = tale('taste', { pick: [['농담', { mark: '웃기', fx: '' }], ['나']] })
  const [warm, cool] = [false, true].map((reason) => {
    const s = at(40)
    s.temper.reason = reason
    const before = s.신뢰,
      r = e.choose(s, ask(s, story), 0)
    assert(r.learned && s.known.웃기)
    assert.equal(e.openStory(s, ask(s, story)).picks.find((p) => p.i === 0).like, s.known.웃기)
    assert(!e.choose(s, s.queue[0], 0).learned, '두 번째부터는 새로 알게 될 것이 없다')
    return s.신뢰 - before
  })
  assert(warm > 0 && cool < 0)
})

// ── 몇 달 가는 큰일 ──
// 큰일이 벌어지는 달까지 살아온 집 여덟을 만들어 두고, 큰일마다 첫 이야기부터 끝까지 한 가지 태도로 겪게 한다.
const at0 = at(60)
// 올 수 있는 달이 여럿이니 집마다 다른 달에 겪게 한다. turn 은 그 가운데 하나다.
const bigOnes = Object.entries(e.affairs).map(([id, def]) => {
  const turns = e.affairTurns(at0, id)
  assert(turns.length, '시작하는 달이 없다: ' + def.name)
  return { id, def, turns, turn: turns[turns.length >> 1], when: (n) => turns[(n * 5) % turns.length] }
})
// 그 일이 여자아이나 남자아이 집에만 오면 집을 거기에 맞추고, 속사정은 집마다 돌아가며 정한다.
const suited = (s, id, n = 0) => {
  const { girl, truths } = e.affairs[id],
    keys = Object.keys(truths || {})
  if (girl != null) s.family.girl = +girl
  s.truths = keys.length ? { [id]: keys[n % keys.length] } : {}
  s.lastAffair = id
  s.omen = null
  s.affairPlan = []
  return s
}
// 처음 쓰는 시험에서 한 번만 만든다. 시험을 몇으로 나눠 돌려도(--part) 안 쓰는 쪽은 만들지 않는다.
const once = (make) => {
  let made
  return () => (made ??= make())
}
const beforeBig = once(() => Array.from({ length: 8 }, (_, n) => {
  const s = e.startFamily({ girl: n % 2, mom: (n >> 1) % 2, diff: n % 3, name: ['지우', '도현', '솔'][n % 3], area: (n * 3) % e.towns.length }, 41000 + n * 77),
    homes = {}
  // 시험하는 일 말고 다른 큰일은 벌써 겪은 집으로 친다.
  for (const { id } of bigOnes) s.affairs[id] = 'gone'
  for (const { id, turn } of bigOnes.map((b) => ({ id: b.id, turn: b.when(n) })).sort((a, b) => a.turn - b.turn)) homes[id] = suited(copy(e.fastForward(s, turn)), id, n)
  return homes
}))
const cardName = (key) => (e.meRoles[key] || e.childDirs[key]).name
const offCards = (help) => ({
  role: ['work', 'info', 'us', 'near'].find((k) => !help.role?.includes(k)),
  dir: ['study', 'balance', 'save'].find((k) => !help.dir?.includes(k)),
})
// 도움이 되는 카드를 하나만 든다. 집마다 내 역할이나 아이 방향 가운데 하나다.
const oneCard = (def, n) => {
  const all = [...(def.help.role || []).map((role) => ({ role })), ...(def.help.dir || []).map((dir) => ({ dir }))]
  return { ...offCards(def.help), ...all[n % all.length] }
}
const arrows = (n) => Math.sign(n) * (Math.abs(n) >= 16 ? 3 : Math.abs(n) >= 8 ? 2 : n ? 1 : 0)
const open = (view) => view.picks.filter((p) => !p.why)
// 까닭부터 알아보고, 알고 나면 화면에 뜬 ▼ 를 보고 고르는 부모와, 하필 제일 나쁜 것만 고르는 부모.
// 까닭을 알기 전에는 ▼ 가 안 보이므로(heatShown) 까닭을 알 수 있는 보기와 도와주는 곳에 알리는 보기를 먼저 고른다.
// 꼴이 다른 큰일(engine/forms.js)에서는 화면에 적힌 그 꼴의 말도 같이 본다. 할 일이 되는 보기, 더 서운한 사람을 달래는 보기다.
const formHeat = (f) =>
  !f ? 0 : f.form === 'clock' ? (f.does.length ? -3 + f.d / 10 : f.d / 5) : f.form !== 'side' || f.to == null ? 0 : f.to === 2 ? -1 : (f.sore[1 - f.to] - f.sore[f.to]) * 0.8
const seenHeat = (p) => (p.heatShown ? arrows(p.heat) : p.clue ? -2 : p.safe ? -1 : 0) + formHeat(p.form)
const reads = (s, view) => open(view).sort((a, b) => seenHeat(a) - seenHeat(b) || e.roll(s, view.id + a.i) - e.roll(s, view.id + b.i))[0].i
// 화면의 화살표는 사정을 알기 전의 짐작이다. 제일 나쁜 것은 그 집의 속사정으로 따진다.
// 시간과 다투는 일은 세기가 아니라 할 일을 했는지로 갈리므로, 할 일이 안 되는 보기가 제일 나쁘다.
const really = (s, view, p) => (p.form?.form === 'clock' ? (p.form.does.length ? -40 : p.form.d) : 0) + (e.pickNow(s, e.storyOf(view.id), e.storyOf(view.id).pick[p.i]).heat || 0)
const spoils = (s, view) => open(view).sort((a, b) => really(s, view, b) - really(s, view, a))[0].i
const ours = ({ id, def }) => new Set([def.open, def.good, def.bad, def.away, ...(def.extra || []), ...def.beats.map((b) => b.id)].filter(Boolean))
// 큰일을 열고 on(무슨 일, s, 재료) 로 하나하나 알려 주며 끝까지 간다. 끝난 순간의 집을 돌려준다.
function endure(home, big, cards, pick, on = () => {}) {
  const s = copy(home),
    { id, def } = big,
    mine = ours(big)
  delete s.affairs[id]
  for (const flag of ['separate', 'jobless', 'moved', 'newSchool']) delete s.flags[flag]
  s.affairEnd = undefined
  s.queue = [{ kind: 'story', id: def.open, week: s.week, affair: true }]
  s.due = []
  const policy = { ...e.plainPolicy, season: () => cards }
  for (let guard = 0; guard < 400 && !s.affairs[id]; guard++) {
    const item = e.current(s)
    if (!item) {
      e.weekTick(s)
      on('week', s, {})
    } else if (item.kind !== 'story') e.autoItem(s, item, policy)
    else {
      const view = e.openStory(s, item),
        i = mine.has(item.id) ? pick(s, view) : e.plainPolicy.pick(s, view),
        was = s.affair?.heat ?? null,
        // 맡기는 일은 고르기 전의 세기에 따라 결과가 갈린다. 화면에 적힌 때와 같은 때에 읽는다.
        now = mine.has(item.id) && e.pickNow(s, e.storyOf(item.id), e.storyOf(item.id).pick[i]),
        r = e.choose(s, item, i)
      if (mine.has(item.id)) on('pick', s, { was, view, r, pick: now, i, story: item.id })
      if (item.id === def.open) e.changeCourse(s, cards)
    }
  }
  return s
}
const amiss = [] // 세기가 화면에 적힌 것과 다르게 움직인 자리
const allFates = once(() => {
  const fates = Object.fromEntries(bigOnes.map(({ id }) => [id, { read: [], spoil: [] }]))
  for (const big of bigOnes)
    beforeBig().forEach((homes, n) => {
      for (const [mode, pick] of [['read', reads], ['spoil', spoils]]) {
        let last = null,
          weeks = 0
        const check = (kind, z, { was, view, r, pick: p, i, story }) => {
          const where = `${big.id} ${story || ''} ${e.stamp(z)}`
          if (kind === 'week') {
            weeks++
            assert(z.affair.heat >= 0 && z.affair.heat <= 100, `${where} 세기 ${z.affair.heat}`)
            return
          }
          const heat = r.slipped ? p.risk.heat ?? p.heat ?? 0 : p.heat ?? 0
          if (r.affair?.over) {
            last = r.affair
            return assert.equal(r.affair.over, story === big.def.good ? 'good' : story === big.def.away ? 'moved' : 'bad', where)
          }
          // 속사정에 따라 갈리는 보기는 사정을 알기 전까지 정해진 값을 말하지 않는다.
          const shown = view.picks.find((v) => v.i === i)
          if (!shown.unsure) assert.equal(shown.heat, p.heat || 0, where + ' 보기에 적힌 세기')
          if (was == null) {
            assert.equal(r.affair.was, null, where)
            near(z.affair.heat, e.limit(big.def.heat + heat, 20, 88), where)
          } else {
            near(z.affair.heat, e.limit(was + heat), where)
            if (heat) {
              assert.equal(r.affair.was, Math.round(was), where)
              assert.equal(r.affair.turn, Math.sign(heat), where)
            } else assert(!r.affair || r.affair.step, where)
          }
          if (r.affair) assert.equal(r.affair.now, Math.round(z.affair.heat), where)
        }
        const s = endure(homes[big.id], big, oneCard(big.def, n), pick, (...at) => {
          try {
            check(...at)
          } catch (error) {
            amiss.push(`${big.id} ${at[2].story || ''}: ${String(error.message).slice(0, 160)}`)
          }
        })
        if (!last) amiss.push(`${big.id}: 끝 이야기가 오지 않았다`)
        fates[big.id][mode].push({ s, how: s.affairs[big.id], weeks })
      }
    })
  return fates
})
test('큰일: 보기에 적힌 만큼 세기가 움직이고, 화면에 준 앞뒤 값과 화살표가 실제와 같다', () => {
  allFates()
  assert(!amiss.length, `${amiss.length}곳. ${[...new Set(amiss)].slice(0, 12).join('\n    ')}`)
})
test('큰일: 화면을 보고 고르며 카드 하나를 맞춘 집은 거의 잘 넘기고, 제일 나쁜 것만 고르면 카드가 있어도 못 막는다', () => {
  const share = (list, how) => list.filter((f) => f.how === how).length / list.length
  for (const { id, def } of bigOnes) {
    assert.equal(allFates()[id].read.length, beforeBig().length, id)
    const bad = share(allFates()[id].read, 'bad'),
      good = share(allFates()[id].spoil, 'good')
    assert(bad <= 0.25, `${def.name}: 읽고 고른 집의 ${Math.round(bad * 100)}%가 못 막았다`)
    assert(good <= 0.2, `${def.name}: 제일 나쁜 것만 고른 집의 ${Math.round(good * 100)}%가 잘 넘겼다`)
  }
})
test('큰일: 도움 카드를 하나 들면 매주 내려가고, 둘이면 더 내려가고, 없으면 오른다', () => {
  const wrong = []
  for (const { id, def } of bigOnes) {
    const step = (cards) => {
      const s = Object.assign(copy(at0), { ...offCards(def.help), ...cards, week: 1 })
      s.affair = { id, from: e.weekNo(s), last: e.weekNo(s), heat: 60, peak: 60, step: 0 }
      e.affairWeek(s)
      return Math.round((s.affair.heat - 60) * 100) / 100
    }
    const roles = (def.help.role || []).map((role) => ({ role })),
      dirs = (def.help.dir || []).map((dir) => ({ dir }))
    if (step({}) < 0.5) wrong.push(`${def.name}: 아무것도 안 해도 ${step({})}`)
    for (const card of [...roles, ...dirs]) if (step(card) >= 0) wrong.push(`${def.name}: ‘${cardName(Object.values(card)[0])}’를 들어도 한 주에 ${step(card)}`)
    if (roles.length && dirs.length && step({ ...roles[0], ...dirs[0] }) >= step(roles[0])) wrong.push(`${def.name}: 둘을 들어도 더 안 내려간다`)
  }
  assert(!wrong.length, wrong.join(' / '))
})
test('큰일: 무엇을 하면 잦아드는지 적은 글(aid)이 정말로 듣는 카드(help)를 빠짐없이 말한다', () => {
  const wrong = []
  for (const { def } of bigOnes) {
    const told = Object.keys({ ...e.meRoles, ...e.childDirs }).filter((key) => e.tell(at0, def.aid).includes(cardName(key))),
      real = [...(def.help.role || []), ...(def.help.dir || [])]
    if (told.sort().join() !== real.sort().join()) wrong.push(`${def.name}: 글은 ${told}, 셈은 ${real}`)
  }
  assert(!wrong.length, wrong.join(' / '))
})
test('큰일: 같이 오면 말이 안 되는 이야기(clash)는 그 일이 벌어지는 동안 정말로 막힌다', () => {
  for (const { id, def } of bigOnes) {
    const s = copy(at0)
    s.affair = { id, from: e.weekNo(s), last: e.weekNo(s), heat: 20, peak: 60, step: 1 }
    for (const other of def.clash || []) assert(e.affairHushes(s, e.storyOf(other)), `${def.name}: ${other} 은 적어 두었지만 그대로 온다`)
    assert(!e.affairHushes(s, e.storyOf(def.bad)), id + ': 제 이야기를 막는다')
  }
})
test('큰일: 끝나면 줄에 남지 않고, 못 막은 일은 열두 달(작은 일은 네 달) 동안만 자리를 남긴다', () => {
  for (const { id, def } of bigOnes)
    for (const { s, how } of [...allFates()[id].read, ...allFates()[id].spoil]) {
      assert.equal(s.affair, null, id)
      const mine = ours({ id, def })
      assert(!s.queue.some((q) => q.affair || mine.has(q.id)), `${id}: 줄에 남았다 ${JSON.stringify(s.queue)}`)
      assert(!s.due.some((d) => mine.has(d.id)), `${id}: 예약에 남았다`)
      assert.equal(!!e.scarOf(s), how === 'bad', `${id} ${how}`)
      if (how !== 'bad') continue
      const stay = def.short ? 4 : 12
      same([s.scar.id, s.scar.until - s.scar.from], [id, stay])
      const heat = Array.from({ length: 14 }, (_, k) => e.scarHeat({ ...s, turn: s.turn + k }))
      heat.forEach((n, k) => assert(k >= stay ? n === 0 : n > 0 && (!k || n < heat[k - 1]), `${id} ${k}달 뒤 ${n}`))
      const [key, push] = Object.entries(def.push)[0],
        aim = (z) => e.pressure(z).aims[key][0] - e.pressure({ ...z, scar: null }).aims[key][0]
      assert(aim({ ...s, slides: {}, [key]: 50 }) * push >= 0, `${id}: 자리가 거꾸로 민다`)
    }
  // 한 해를 정말로 살아 보면 이름표도 사라진다.
  const { s } = Object.values(allFates()).flatMap((f) => f.spoil).find((f) => f.how === 'bad' && f.s.turn < 60 && e.affairs[f.s.scar.id].scar)
  const z = copy(s)
  assert(e.troublesOf(z).some((t) => t.kind === 'scar') || !e.affairs[z.scar.id].scar, '못 막은 자리가 가족 판에 없다')
  e.fastForward(z, s.scar.until)
  assert(!e.scarOf(z) && !e.troublesOf(z).some((t) => t.kind === 'scar' && t.id === s.scar.id))
})
test('큰일: 방학이라 못 온 이야기는 버리지 않고 개학하면 온다', () => {
  let waited = 0
  for (const { id, def, turn } of bigOnes)
    def.beats.forEach((beat, step) => {
      const story = e.storyOf(beat.id)
      if (!/offSchool|isVacation|leftSchool|inSchool|classWeek|schoolOut/.test([beat.if, story.if].map(String).join())) return
      const s = Object.assign(copy(beforeBig()[1][id]), { turn: Math.floor(turn / 12) * 12 + 5, week: 1, queue: [], due: [] })
      const ready = (z) => (!beat.if || !!beat.if(z, z.affair)) && (!story.if || !!story.if(z))
      Object.assign(s, { ...offCards(def.help), affair: { id, from: 0, last: 0, heat: 60, peak: 60, step } })
      // 8월 둘째 주. 다음 이야기를 할 때는 벌써 지났다.
      const at8 = (z) => Object.assign(z.affair, { from: e.weekNo(z) - 2, last: e.weekNo(z) - 9, heat: 60 })
      at8(s)
      const back = { ...s, turn: s.turn + 1, week: 1 }
      if (ready(s) || !ready(back)) return
      waited++
      e.affairWeek(s)
      assert.equal(s.affair.step, step, `${beat.id} 을 방학에 버렸다`)
      assert(!s.queue.length, beat.id)
      s.turn++
      at8(s)
      e.affairWeek(s)
      assert.equal(s.queue[0]?.id, beat.id, '개학했는데 오지 않는다')
    })
  assert(waited > 6, '방학을 기다리는 이야기 ' + waited)
})
test('큰일: 이사해서 전학하면 옛 학교 이야기는 더 오지 않고, 새 학교 첫 주로 맺는다', () => {
  const school = bigOnes.filter(({ def }) => def.within)
  assert(school.length, '학교에서 벌어지는 일이 없다')
  for (const big of school)
    // 기숙사에 들어간 아이는 이사해도 그 학교를 그대로 다닌다.
    beforeBig().filter((homes) => !e.highs[e.highKind(homes[big.id])]?.dorm).slice(0, 3).forEach((homes, n) => {
      const cards = offCards(big.def.help),
        s = copy(homes[big.id]),
        mine = ours(big),
        came = []
      delete s.affairs[big.id]
      s.affairEnd = undefined
      s.due = []
      s.queue = [{ kind: 'story', id: big.def.open, week: s.week, affair: true }]
      const policy = { ...e.plainPolicy, season: () => cards }
      let moved = null
      // 이야기가 하나뿐인 작은 일은 그 앞에 이사한다. 마감이 있는 일은 몇 주면 끝나므로 첫 이야기를 겪고 바로 이사한다.
      const early = big.def.form && (big.def.form === 'clock' || big.def.short) ? 0 : Math.min(big.def.form ? n % 2 : n, big.def.beats.length - 1)
      for (let guard = 0; guard < 160 && !(moved && (!s.affair || e.weekNo(s) - moved > 12)); guard++) {
        const item = e.current(s)
        if (item) {
          if (moved && mine.has(item.id)) came.push(item.id)
          e.autoItem(s, item, policy)
          continue
        }
        e.weekTick(s)
        // 가운데 이야기가 적게 오는 집은 끝나기 전에 이사한다.
        const most = s.affair?.shape ? e.affairBeatsOf(big.id, s.affair.shape) : 99
        if (!moved && s.affair && (s.affair.step > early || (s.affair.count || 0) + (big.def.extra || []).filter((x) => s.seen[x] != null).length >= Math.min(most, early + 1))) {
          assert(big.def.away != null, `${big.def.name}: 전학한 뒤의 끝 이야기(away)가 아직 없다`)
          s.현금 = 30000
          // 학교를 옮기게 되는 동네로 간다.
          const to = e.towns.findIndex((_, i) => {
            const z = copy(s)
            return e.relocate(z, i, true) && z.flags.newSchool === z.turn
          })
          assert(to >= 0, '전학할 동네가 없다')
          const heat = s.affair.heat
          e.relocate(s, to, true)
          moved = e.weekNo(s)
          // 끝 이야기를 안 적은 일은 이사하는 날 말없이 접는다.
          if (big.def.away) near(s.affair.heat, Math.max(0, heat - 20))
          else assert.equal(s.affair, null)
          assert(!s.queue.some((q) => q.affair), '옛 학교 이야기가 줄에 남았다')
        }
      }
      assert(moved, `${big.def.name}: 이사하기 전에 끝났다`)
      same(came, big.def.away ? [big.def.away] : [], `${big.def.name} ${homes[big.id].name}`)
      same([s.affair, s.affairs[big.id]], [null, 'moved'])
      assert(!e.scarOf(s), '전학한 집에 못 막은 자리가 남았다')
      e.fastForward(s, s.turn + 6, { ...policy, pick: (z, v) => (assert(!mine.has(v.id), v.id + ' 이 이사한 뒤에 왔다'), e.plainPolicy.pick(z, v)) })
    })
})

// ── 큰일 달력 ──
// 새로 시작한 집 마흔. 달력만 먼저 뽑아 본다.
const calendars = Array.from({ length: 40 }, (_, n) => {
  const s = e.startFamily({ girl: n % 2, mom: (n >> 1) % 2, diff: n % 3, name: '지우', area: n % e.towns.length }, 52000 + n * 131)
  return { s, plan: e.planAffairs(s) }
})
test('큰일 달력: 집마다 다른 일이 다른 달에 오고, 한 가지가 거의 모든 집에 오지 않는다', () => {
  const came = {},
    firsts = new Set()
  for (const { s, plan } of calendars) {
    same(e.planAffairs(copy(s)), plan, '같은 집의 달력은 다시 뽑아도 같다')
    assert.equal(new Set(plan.map((p) => p.id)).size, plan.length, '같은 일이 두 번 온다')
    assert(plan.filter(({ id }) => e.adultAffairs.includes(id)).length <= 2, '어른이 겪는 큰일이 너무 많다')
    firsts.add(plan[0]?.id)
    plan.forEach(({ id, turn }, k) => {
      const def = e.affairs[id]
      assert(e.affairMay(s, id, turn), `${id} ${turn}`)
      assert(def.girl == null || !!def.girl === !!s.family.girl, id)
      if (k) assert(turn - plan[k - 1].turn >= Math.ceil((e.affairs[plan[k - 1].id].max ?? 28) / 4) + 2, `${plan[k - 1].id} 다음에 ${id} 이(가) 너무 빨리 온다`)
      ;(came[id] ||= []).push(turn)
    })
    const big = plan.filter((p) => !e.affairs[p.id].short).length
    assert(big >= 2 && big <= 6, `큰일 ${big}개`)
    assert(plan.length - big >= 2, `작은 일 ${plan.length - big}개`)
  }
  assert(firsts.size >= 8, '첫 일의 가짓수 ' + firsts.size)
  // 처음 키우는 집은 첫봄을 비우지 않는다.
  assert(calendars.every(({ plan }) => plan[0].turn <= 27), '첫 일이 6월을 넘긴 집이 있다')
  // 한 해에 두 달만 여는 일(회장 선거)은 마흔 집에 대여섯 번뿐이라 달을 볼 때만 집을 더 센다.
  const more = Array.from({ length: 80 }, (_, n) => e.planAffairs(e.startFamily({ girl: n % 2, area: n % e.towns.length }, 71000 + n * 137))).flat()
  for (const [id, turns] of Object.entries(came)) {
    const could = calendars.filter(({ s }) => e.affairs[id].girl == null || !!e.affairs[id].girl === !!s.family.girl).length
    assert(turns.length / could <= 0.6, `${e.affairs[id].name}: 올 수 있는 집의 ${Math.round((turns.length / could) * 100)}%에 온다`)
    if (turns.length > 5) assert(new Set([...turns, ...more.filter((p) => p.id === id).map((p) => p.turn)]).size >= 3, `${e.affairs[id].name}: 늘 같은 달에 온다 ${turns}`)
  }
  assert(Object.keys(came).length > Object.keys(e.affairs).length * 0.8, '한 번도 안 오는 일이 많다')
})
test('큰일 달력: 앞에 키운 아이가 겪은 일은 이번에 덜 온다', () => {
  let again = 0,
    all = 0
  for (const { s, plan } of calendars) {
    const next = copy(s)
    next.flags.met = plan.map((p) => e.affairs[p.id].open)
    const list = e.planAffairs(next)
    all += list.length
    again += list.filter((p) => plan.some((q) => q.id === p.id)).length
  }
  assert(again / all < 0.3, `다시 온 일 ${Math.round((again / all) * 100)}%`)
})
test('큰일 달력: 아직 남은 새 이야기를 다른 달에도 찾아보고, 못 다니는 학원 대신 지난 판의 간식값을 다시 묻지 않는다', () => {
  const s = e.startFamily({ name: '시우', mom: 1, girl: 0, diff: 2, area: 2 }, 20296623)
  s.flags.met = ['lend', 'moms', 'account', 'meme', 'boss', 'scold'].map((id) => e.affairs[id].open)
  const plan = e.planAffairs(s)
  assert(plan.filter((p) => e.affairs[p.id].short).length >= 2)
  assert(plan.some((p) => p.turn < 36))
  assert(!plan.some((p) => s.flags.met.includes(e.affairs[p.id].open)))
  // 학원에 다니지 않는 초5 11월. 두 달 기다린 뒤 가능한 짧은 사건은 둘 다 전 판에 봤다.
  Object.assign(s, { turn: 32, week: 3, board: ['hobby:4', 'self:0', 'rest', 'hobby:4', 'rest', 'family', 'family'], affairPlan: plan })
  const draw = () => e.affairDraw(s, s.turn, true, plan.map((p) => p.id), 'swap/' + s.turn, true)
  assert.equal(draw(), '')
  s.flags.met = s.flags.met.filter((id) => id !== 'w-lend-open')
  assert.equal(draw(), 'lend')
})
test('큰일: 터지기 몇 주 앞에 조짐이 보이고, 그때 물어보면 덜 커진 채로 시작한다', () => {
  let tried = 0
  const groups = [e.affairFriends, e.adultAffairs], openedGroups = new Set()
  for (const { id, def, when } of bigOnes.filter((b) => b.def.signs?.length && b.def.ask))
    for (let n = 0; n < 4; n++) {
      const s = suited(copy(beforeBig()[n][id]), id, n)
      // beforeBig은 다른 사건이 끼지 않게 모두 gone으로 채워 둔다. 그러면 시험할 갈래까지
      // 횟수 제한에 걸린다. 같은 무리는 첫 장면만 막아 두고 실제 겪은 횟수는 비워 둔다.
      const group = groups.find((ids) => ids.includes(id))
      for (const other of group || []) if (other !== id) {
        delete s.affairs[other]
        s.seen[e.affairs[other].open] = e.START
      }
      delete s.affairs[id]
      Object.assign(s, { affair: null, affairEnd: undefined, omen: null, queue: [], due: [], week: 0, affairPlan: [{ id, turn: when(n) }] })
      for (const flag of ['separate', 'jobless', 'moved', 'newSchool']) delete s.flags[flag]
      let signs = 0,
        opened = null
      const plain = { ...e.plainPolicy, season: () => offCards(def.help) }
      for (let guard = 0; guard < 120 && !opened; guard++) {
        const item = e.current(s)
        if (item?.affair) opened = item
        else if (item) e.autoItem(s, item, plain)
        else signs += e.weekTick(s).lines.filter((l) => l.sign).length
      }
      // 형편이 안 맞아 못 연 집은 세지 않는다.
      if (opened?.id !== def.open) continue
      tried++
      if (group) openedGroups.add(group)
      assert(signs >= 1 && s.omen.id === id, `${id}: 조짐 없이 터졌다`)
      const quiet = copy(s),
        asked = Object.assign(copy(s), { 신뢰: 70, 부부: 70 })
      Object.assign(quiet, { 신뢰: 70, 부부: 70 })
      const r = e.askSign(asked)
      assert(r.text && r.open === true && e.signNow(asked) === null, id + ': 물어도 답이 없다')
      const start = (z) => (e.choose(z, e.current(z), open(e.openStory(z, e.current(z)))[0].i), z.affair.heat)
      assert(start(asked) < start(quiet), `${id}: 물어봤는데도 똑같이 커진 채로 시작한다`)
      assert(!asked.omen && !quiet.omen, '열린 뒤에도 조짐이 남았다')
    }
  assert(tried >= bigOnes.length, `조짐부터 열린 집 ${tried}`)
  assert.equal(openedGroups.size, groups.length, '횟수가 제한된 친구 일과 어른 일도 조짐부터 검사한다')
})
test('큰일: 알아본 것이 둘이 되면 속사정에 따라 갈리는 보기의 결과가 제대로 보인다', () => {
  let shown = 0
  for (const { id, def } of bigOnes)
    for (const beat of [def.open, ...def.beats.map((b) => b.id), def.good, def.bad]) {
      const story = e.storyOf(beat)
      if (!story?.pick.some((p) => p.by)) continue
      for (const [n, truth] of Object.keys(def.truths).entries()) {
        const s = suited(copy(beforeBig()[n][id]), id, n)
        s.affairs = { ...s.affairs, [id]: undefined }
        s.affair = { id, from: e.weekNo(s) - 8, last: e.weekNo(s) - 3, heat: 50, peak: 60, step: 1, clues: ['하나'] }
        const item = { kind: 'story', id: beat, week: s.week, affair: true },
          before = e.openStory(s, item)
        s.affair.known = true
        const after = e.openStory(s, item)
        for (const p of after.picks) {
          const real = e.pickNow(s, story, story.pick[p.i])
          // 아이 성격에 갈리는 보기는 성격을 알 때까지 모르는 채로 남고, 커질지 잦아들지도 안 적힌다.
          if (story.pick[p.i].miss && !s.known[p.mark]) {
            assert(p.unsure === 'kid' && !p.heatShown, `${beat}: 모르는 성격이 드러난다`)
            continue
          }
          assert(!p.unsure, `${beat} ${truth}`)
          assert.equal(p.heat, real.heat || 0, `${beat} ${truth}`)
          if (story.pick[p.i].by) assert(before.picks.find((q) => q.i === p.i).unsure, `${beat}: 속사정에 따라 갈리는데 말이 없다`)
          shown++
        }
      }
    }
  assert(shown > 20, '갈리는 보기 ' + shown)
})
// 밀기 · 기다리기 · 나서기가 늘 틀린 답으로 보이지 않게, 자주 오는 큰일에서는 그 방식이 맞는 아이에게 통한다.
test('큰일: 밀기 · 기다리기 · 나서기는 그 방식이 맞는 아이에게는 통하고, 안 맞는 아이에게는 어긋난다', () => {
  const rows = e.affairStories.flatMap((x) => x.pick.filter((p) => p.miss).map((p) => [x, p])),
    s = e.makeFamily({}, 5),
    mood = (r) => e.readEffects(r.fx).reduce((n, [k, v]) => n + (k === '신뢰' || k === '열정' ? v : k === '스트레스' ? -v : 0), 0),
    born = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => ({ social: !!(n & 1), sensitive: !!(n & 2), competitive: !!(n & 4) }))
  assert(rows.length >= 12, '아이 성격에 갈리는 보기 ' + rows.length)
  for (const [x, p] of rows) {
    assert(['밀기', '기다리기', '나서기'].includes(p.mark) && !p.plain && !p.by, x.id)
    const got = new Set()
    for (const temper of born) {
      Object.assign(s.temper, temper)
      const fit = e.likes(s, p.mark) > 0,
        r = e.pickNow(s, x, p)
      got.add(fit)
      assert.equal(r.then, fit ? p.then : p.miss.then, x.id)
      assert(fit ? mood(r) >= 0 && (r.heat || 0) <= 0 : mood(r) < 0 && (r.heat || 0) >= 0, x.id + ' ' + r.fx + ' ' + r.heat)
    }
    assert.equal(got.size, 2, x.id)
  }
})
// 결과는 고른 글 바로 밑에 뜬다. 방금 읽은 사정을 첫 문장에서 또 말하면 같은 글을 두 번 읽는 것 같다.
test('큰일의 결과 글: 방금 읽은 일을 되풀이하며 시작하지 않고, 흔한 말에 괄호 풀이를 달지 않는다', () => {
  const stems = (t) => new Set([...t.replace(/\{[가-힣]+\}(?:[가-힣]+\/[가-힣]+)?/g, ' ').matchAll(/[가-힣]{2,}/g)].map(([w]) => w.slice(0, 2)))
  let all = 0,
    again = 0
  // 앞에서 고른 것에 따라 달라지는 글도 그 일을 겪는 집에서 읽는다. 빼놓으면 글이 갈릴수록 검사가 빈다.
  const homes = Object.keys(e.affairs).map((id, i) => {
    const s = at(e.turnOf(e.affairs[id].senior ? '고3-6' : '중2-5'), i + 1)
    s.affair = { id, from: 0, last: 0, heat: 50, peak: 50, step: 0, count: 0 }
    ;(s.truths ||= {})[id] = e.drawTruth(s, id)
    return [id, s]
  })
  const words = (x, v) => {
    if (typeof v !== 'function') return v
    const [, s] = homes.find(([id]) => e.affairs[id].open === x.id || x.id.startsWith('w-' + id)) || homes[0]
    try {
      return v(s)
    } catch {
      return null
    }
  }
  for (const x of e.affairStories) {
    const said = [x.title, x.text, ...x.pick.flatMap((p) => [p, p.miss, p.risk, ...Object.values(p.by || {})].map((r) => r?.then))].map(String).join(' ')
    assert(!/[가-힣]\([가-힣][가-힣 ]+\)/.test(said), x.id + ': ' + said.match(/.{0,12}[가-힣]\([가-힣][가-힣 ]+\)/)?.[0])
    const title = words(x, x.title),
      text = words(x, x.text)
    if (typeof title !== 'string' || typeof text !== 'string') continue
    const read = stems(title + ' ' + text)
    for (const p of x.pick)
      for (const r of [p, p.miss, p.risk, ...Object.values(p.by || {})]) {
        const then = words(x, r?.then)
        if (typeof then !== 'string') continue
        all++
        if ([...stems(e.recall.sentences(then)[0])].filter((w) => read.has(w)).length >= 4) again++
      }
  }
  assert(all > 1200 && again / all < 0.035, `되풀이하는 첫 문장 ${again}/${all}`)
})
test('큰일: 절교한 채로 끝나면 단짝 이름이 새 친구로 바뀌고, 옛 단짝은 따로 부른다', () => {
  for (const { id, def } of bigOnes.filter((b) => b.def.parts)) {
    const f = [...allFates()[id].spoil, ...allFates()[id].read].find((x) => def.parts.includes(x.how))
    if (!f) continue
    const s = copy(f.s),
      now = e.tell(s, '{친구}'),
      old = e.tell(s, '{멀어진친구}')
    assert(now && old && now !== old, `${id}: ${old} 다음 단짝이 ${now}`)
    const before = copy(s)
    before.flags = { ...before.flags, parted: undefined }
    assert.equal(e.tell(before, '{친구}'), old, id)
  }
})

// ── 옛 저장 ──
// 배포한 2.0 판에서 뽑은 진짜 저장 셋이다. 크기를 줄이느라 지난 기록만 뒤에서 열여덟 달을 남겼다.
const webSaves = JSON.parse(readFileSync(new URL('./web-saves.json', import.meta.url), 'utf8'))
const reopen = (name) => {
  assert.equal(webSaves[name].affairs, undefined, '옛 저장이 아니다')
  return e.mendSave(copy(webSaves[name]))
}
// 그 집을 until 까지 굴리고 겪은 이야기를 차례로 돌려준다. 벌써 본 이야기가 또 오면 바로 멈춘다.
function liveOn(s, until, on = () => {}) {
  const seen = new Set(Object.keys(s.seen)),
    came = []
  for (let guard = 0; s.turn < until && guard < 4000; guard++) {
    const item = e.current(s)
    if (item?.kind === 'end') break
    if (item?.kind === 'story') {
      assert(!seen.has(item.id) || e.storyOf(item.id).crisis, `${s.name} ${e.stamp(s)}: 벌써 겪은 ${item.id} 가 또 왔다`)
      seen.add(item.id)
      came.push(item.id)
    }
    if (item) e.autoItem(s, item)
    else on(e.weekTick(s))
  }
  return came
}
test('읽던 주차: 큰일과 고등학교의 위기 모두 주간 글과 식구가 대신 한 일을 구분한다', () => {
  for (const kind of ['affair', 'crux']) {
    const s = at(90), from = e.weekNo(s) - 10
    if (kind === 'affair') s.affair = { id: 'sick', from, last: from + 8, step: 1, heat: 25, peak: 60 }
    else s.crux = { id: 'report', from, step: 2, how: [0], side: 1 }
    const note = kind === 'affair' ? e.affairNote : e.crux.note
    assert.equal(note(s, true).weeks, 10)
    assert.equal(note(s).weeks, 11)
    for (const [pending, weeks] of [
      [{ lines: [{ text: '지난주 글' }] }, 10],
      [{ sameWeek: true, lines: [{ text: '친구를 만났다.' }] }, 11],
      [{ lines: [{ what: '도입', text: '대답' }] }, 11],
      [{ lines: [{ text: '도입' }, { what: '', text: '대답' }] }, 11],
      [{ lines: [{ what: '', text: '대답' }] }, 11],
    ]) {
      s.unsaid = pending
      assert.equal(note(JSON.parse(JSON.stringify(s))).weeks, weeks, kind)
    }
  }
})
test('옛 저장: 따돌림을 겪던 집은 그 일이 이어지는 큰일로 살아나고, 겪은 이야기는 다시 안 온다', () => {
  const s = reopen('따돌림 중'),
    left = bigOnes.find(({ id }) => id === 'left'),
    mine = ours(left)
  assert.equal(s.affair?.id, 'left')
  assert(s.affair.heat >= 42 && e.affairNote(s).weeks > 4, JSON.stringify(e.affairNote(s)))
  assert(e.troublesOf(s).some((t) => t.id === 'left'), '챙겨야 할 것에 안 보인다')
  assert(![...s.queue, ...s.due].some((q) => mine.has(q.id)), '예전 예약이 큰일 밖에 남았다')
  // 이어 하다가 저장하고 다시 열어도 처음부터 다시 옮기지 않는다.
  const again = e.mendSave(JSON.parse(JSON.stringify(s)))
  same(again.affair, s.affair)
  let lines = 0
  const came = liveOn(s, 60, (beat) => (lines += beat.lines.filter((l) => l.affair).length)).filter((id) => mine.has(id))
  assert(came.length >= 4 && [left.def.good, left.def.bad].includes(came.at(-1)), came.join())
  // 초등과 중학교에서는 큰일의 줄이 네 주에 한 번 나온다.
  assert(lines >= 3, '그동안 흐른 따돌림 줄 ' + lines)
  // 따돌림이 끝난 뒤에 다른 일이 또 올 수는 있다.
  assert(['good', 'bad'].includes(s.affairs.left) && s.affair?.id !== 'left')
})
test('옛 저장: 오래전에 겪은 따돌림은 다시 열리지 않고, 고등학생 집도 겪은 이야기를 또 겪지 않는다', () => {
  for (const [name, big, until] of [['오래전', 'left', 84], ['고등학생', 'accused', 112]]) {
    const s = reopen(name),
      { def } = bigOnes.find(({ id }) => id === big)
    assert(s.seen[def.open] != null, name + ': 그 일을 겪은 저장이 아니다')
    same([s.affair, s.affairs[big]], [null, 'gone'], name)
    const came = liveOn(s, until)
    assert(came.length > 15, name + ' ' + came.length)
    assert(!came.includes(def.open) && s.affairs[big] === 'gone', name)
  }
})

// ── 내리막 ──
const slideCases = Object.entries(e.slides).map(([id, def]) => ({ id, def }))
// 그 수치가 선 바로 아래인 집. 다른 것은 보통이다.
function sinking({ id, def }, seed, below = 2) {
  const s = at(63, seed, { diff: seed % 3 })
  Object.assign(s, { [def.key]: def.edge - below, role: 'info', dir: 'study', queue: [], week: 1 })
  s.slides = { [id]: { from: e.weekNo(s), held: false } }
  return s
}
test('내리막: 선 아래에서 안 챙기면 매주 내려가고, 선이 없는 집보다 더디게 내려가지 않는다', () => {
  for (const c of slideCases)
    for (let seed = 0; seed < 6; seed++) {
      const s = sinking(c, seed),
        key = c.def.key
      assert.equal(e.slideMark(s, key), 'down', c.id)
      for (let week = 0; week < 16 && s[key] > 15; week++) {
        const before = s[key],
          plain = { ...copy(s), slides: {} }
        e.passWeek(plain, false)
        e.passWeek(s, false)
        assert(s[key] < before, `${c.id} ${week}주: ${before} 에서 ${s[key]}`)
        assert(s[key] <= plain[key] + 0.001, `${c.id} ${week}주: 선 아래인데 ${s[key]}, 선이 없으면 ${plain[key]}`)
      }
      assert(s[key] < c.def.edge - 5, `${c.id}: 네 달을 안 챙겼는데 ${s[key]}`)
    }
})
test('내리막: 챙기면 멈추고 오르며, 손을 놓으면 다시 내려가고, safe 를 넘으면 끝난다', () => {
  for (const c of slideCases) {
    const { id, def } = c,
      cards = [...(def.role || []).map((role) => ({ role })), ...(def.dir || []).map((dir) => ({ dir }))]
    for (const card of cards)
      for (let seed = 0; seed < 4; seed++) {
        const s = Object.assign(sinking(c, seed, 6), card),
          key = def.key
        assert.equal(e.slideMark(s, key), 'held', id)
        for (let week = 0; week < 6; week++) {
          const before = s[key]
          e.passWeek(s, false)
          const up = s[key] - before
          assert(up > 0.05 && up <= def.rise[1] + 0.06, `${id} ${JSON.stringify(card)} 한 주에 ${up}`)
        }
        const let_go = Object.assign(copy(s), { role: 'info', dir: 'study' }),
          was = let_go[key]
        e.passWeek(let_go, false)
        assert(let_go[key] < was, id + ': 손을 놓았는데 안 내려간다')
        // 고른 일로 크게 가까워지면 여섯 주는 멈춘다.
        const cared = Object.assign(copy(s), { role: 'info', dir: 'study' })
        e.slideCare(cared, [[key, 5]])
        for (let week = 0; week < 6; week++, cared.week < 3 ? cared.week++ : (cared.turn++, (cared.week = 0))) {
          const n = cared[key]
          e.passWeek(cared, false)
          assert(cared[key] >= n - 0.001, `${id}: 챙긴 지 ${week}주 만에 내려갔다`)
        }
      }
    const s = sinking(c, 1)
    s[def.key] = def.safe + 1
    const line = e.slideLine(s)
    assert.equal(line?.slide.kind, 'over', id)
    assert(!s.slides[id] && e.slideMark(s, def.key) === '', id)
  }
})
test('내리막: 같은 줄은 한 판에 한 번만 나오고, 다 쓴 뒤에는 숫자만 그 주의 다른 줄 밑에 붙는다', () => {
  for (const c of slideCases) {
    const s = sinking(c, 2),
      said = [],
      whys = []
    for (let n = 0; n < c.def.start.length + 4; n++) {
      s.slides = {}
      s.whyAt = -9
      const line = e.slideLine(s)
      assert(line.why && line.slide.id === c.id, c.id)
      whys.push(line.why)
      if (line.text) said.push(line.text)
    }
    assert(said.length >= 6 && said.length < c.def.start.length + 4 && new Set(said).size === said.length, `${c.id}: ${said.length}줄`)
    // 처음에는 무엇을 하면 되는지까지 적고, 세 번째부터는 짧다.
    assert(/‘.+’/.test(whys[0]) && whys[0].length > whys[2].length * 1.4, `${whys[0]} / ${whys[2]}`)
    s.slides = {}
    s.week = 0
    const lines = e.weekLines(s, [])
    assert(lines.length && lines.every((l) => l.text) && lines.some((l) => l.slide), c.id + ': 숫자가 붙을 줄이 없다')
  }
})
test('흐르는 줄: 한 판에서 같은 글이 두 번 나오지 않는다', () => {
  const s = e.startFamily({ name: '솔', diff: 1 }, 77),
    policy = policyOf('읽는 공부'),
    seen = new Map()
  for (let guard = 0; guard < 4000 && s.turn < 116; guard++) {
    const item = e.current(s)
    if (item) e.autoItem(s, item, policy)
    else for (const l of e.weekTick(s).lines) seen.set(l.text, (seen.get(l.text) || 0) + 1)
  }
  const twice = [...seen].filter(([, n]) => n > 1)
  assert(seen.size > 150 && twice.length <= 1, twice.map(([t, n]) => n + '번 ' + t.slice(0, 40)).join(' / '))
})
test('이야기 고르기: 요 몇 달에 나온 소재는 뒤로 밀리고, 앞 이야기를 겪은 집은 그 뒤 이야기도 겪는다', () => {
  const s = at(60, 5),
    all = [...e.storyBook().all.values()],
    chats = all.filter((x) => e.motifsOf(x).includes('단톡방'))
  assert(chats.length > 20)
  for (const x of chats) {
    s.motif = {}
    const fresh = e.staleness(s, x)
    s.motif = { 단톡방: s.turn - 1 }
    assert(e.staleness(s, x) <= fresh * 0.11, x.id)
    s.motif = { 단톡방: s.turn - 9 }
    assert.equal(e.staleness(s, x), fresh, x.id)
  }
  const later = all.filter((x) => (x.at || x.from) && e.followsUp(x)).map((x) => x.id)
  assert(later.includes('f-heater') && !later.includes('c-pass'), later.join())
  // 할머니, 이웃, 친구, 직장 갈래는 통째로 빠지는 집이 있다. 아이의 꿈 갈래는 앞을 겪었으면 뒤도 온다.
  const dreams = later.filter((id) => e.storyOf(id).arc === '꿈')
  assert(dreams.length > 5 && dreams.every((id) => e.comesTo({ ...s, flags: {} }, e.storyOf(id))), dreams.join())
})
test('이야기 고르기: 중학교까지 멈추는 자리를 정해진 달의 이야기가 다 가져가지 않는다', () => {
  const open = new Set(e.storyBook().pool.map((r) => r.e.id)),
    got = { open: 0, fixed: 0 }
  for (let n = 0; n < 10; n++) {
    const s = at(37, n)
    for (let turn = 38; turn < 84; turn++) {
      // 지난 두 달이 바빴고 큰돈 드는 일도 없는 집. 따로 더 부르는 이야기 없이 정해진 달의 자리만 본다.
      Object.assign(s, { turn, due: [], affair: null, stops: [2, 2], lastStory: turn })
      s.family.diff = 2
      e.issueMonth(s)
      for (const { id } of s.queue.filter((q) => q.kind === 'story')) {
        const x = e.storyOf(id)
        if (!e.canPass(x) && !x.must && !x.big) got[open.has(id) ? 'open' : 'fixed']++
      }
    }
  }
  assert(got.open >= 3 && got.fixed > got.open, JSON.stringify(got))
})
const fallForks = ['h-rooms', 'h-counsel', 'h-funeral', 'h-post']
// 부부 사이가 바닥인 채로 months 달을 산다. 갈림길에서는 hold 면 첫째 보기(붙잡기), 아니면 셋째 보기(놓아 버리기)를 고른다.
function bottom(home, months, hold) {
  const s = copy(home), from = s.turn, came = {}, ids = ['h-fight', ...fallForks, 'h-separate']
  s.affair = null
  s.affairs = Object.fromEntries(Object.keys(e.affairs).map((id) => [id, 'gone']))
  for (const id of ids) (delete s.seen[id], delete s.count[id])
  for (const flag of ['separate', 'rooms', 'letgo', 'bag']) delete s.flags[flag]
  for (const list of ['queue', 'due']) s[list] = s[list].filter((q) => !ids.includes(q.id))
  const policy = {
    ...e.plainPolicy,
    // 화면에서는 보기 차례가 섞이므로 이야기에 적힌 번호로 고른다.
    pass: false,
    season: () => ({ dir: 'balance', role: 'info' }),
    pick: (s, view) => (fallForks.includes(view.id) ? (hold ? 0 : 2) : view.id === 'h-fight' ? 0 : e.plainPolicy.pick(s, view)),
  }
  for (let guard = 0; guard < 2400 && s.turn < Math.min(from + months, 116); guard++) {
    const item = e.current(s)
    s.부부 = Math.min(s.부부, 20)
    if (!item) e.weekTick(s)
    else {
      if (ids.includes(item.id)) came[item.id] ??= s.turn - from
      e.autoItem(s, item, policy)
    }
  }
  return came
}
test('내리막: 바닥인 채로 두면 크게 싸우고 갈림길이 온다. 붙잡은 집은 안 나가고 놓아 버린 집에만 별거가 온다', () => {
  let left = 0
  for (const { debt } of beforeBig().slice(0, 6)) {
    const held = bottom(debt, 40, true), loose = bottom(debt, 40, false)
    const first = (came) => Math.min(...fallForks.map((id) => came[id] ?? 999))
    assert(held['h-fight'] <= 6, `${debt.name}: 큰 싸움이 ${held['h-fight']}달 만에 왔다`)
    assert(first(held) < 40 && first(held) > held['h-fight'], `${debt.name}: 갈림길이 ${first(held)}달 만에 왔다`)
    assert.equal(held['h-separate'], undefined, `${debt.name}: 붙잡았는데 ${held['h-separate']}달 만에 별거가 왔다`)
    if (loose['h-separate'] != null) (left++, assert(loose['h-separate'] > first(loose), `${debt.name}: 갈림길 없이 별거가 왔다`))
  }
  assert(left >= 2, `놓아 버린 여섯 집 가운데 ${left}집만 나갔다`)
})

test('논술: 꾸준히 책 읽은 달은 어느 학교든 한 번씩만 보태고 예상 점수와 발표 때 점수가 같다', () => {
  const c = e.colleges.find((r) => r.kind === '논술' && r.field === 0),
    months = (n) => Array.from({ length: n }, (_, i) => ({ turn: 24 + i, board: ['hobby:4', 'hobby:4'] }))
  for (const kind of ['local', 'lang', 'art', 'sci']) {
    const z = graduate()
    z.turn = 114
    z.sat = null
    z.school = e.towns[z.area][5][0]
    if (kind !== 'local') e.enterHigh(z, kind)
    const initial = e.earlyScore(z, c)
    z.history = months(18)
    near(e.readingForEssay(z), 1.5)
    z.history = months(36)
    near(e.earlyScore(z, c) - initial, 3)
    assert(e.besideGrade(z, c).includes('책'))
    z.history = months(48)
    near(e.earlyScore(z, c) - initial, 4)
    z.history = months(64)
    near(e.earlyScore(z, c) - initial, 4)
    z.history = months(12)
    z.picks = [c.id]
    e.freezePapers(z, false)
    z.turn = 116
    z.history.push({ turn: 114, board: ['hobby:4'] }, { turn: 115, board: ['hobby:4'] })
    z.sat = e.csat(z)
    const offer = e.evaluateOffers(z)[0]
    assert.equal(offer.score, e.earlyScore(z, c))
    near(offer.score - z.scoreFreeze[c.id], e.essayGain)
  }
})

// ── 결말 ──
test('결말의 기억: 아이 곁에서 직접 고른 보기를 달마다 한 번만 세고, 미리 보거나 맡긴 일은 남기지 않는다', () => {
  const s = e.startFamily({ name: '하람' }, 22)
  const ask = (z, by = '') => {
    const item = { kind: 'story', id: 'ho-back-r-desk', week: 0 }
    z.queue = [item]
    return e.choose(z, item, 1, by)
  }
  const other = copy(s)
  assert(ask(other, 'partner'))
  assert(!other.familyDays?.length)
  const item = { kind: 'story', id: 'ho-back-r-desk', week: 0 }
  s.queue = [item]
  const view = e.openStory(s, item)
  assert(!s.familyDays?.length)
  assert(ask(s))
  assert.equal(s.familyDays[0].say, view.picks.find((p) => p.i === 1).say)
  assert(ask(s))
  same(s.familyDays[0].months, [24])
  const z = { ...copy(s), familyDays: s.familyDays, turn: 36 }
  assert(ask(z))
  same(z.familyDays[0].months, [24, 36])
  same(s.familyDays[0].months, [24])
  z.turn = 48
  assert(ask(z))
  same(z.familyDays.map((r) => r.months), [[24, 36], [48]])
  const loaded = e.moments.mend(e.mendSave(JSON.parse(JSON.stringify(z))))
  same(loaded.familyDays, z.familyDays)
  loaded.familyDays[0].months.push(-1, 24, 56, 999)
  loaded.familyDays.push(null, { mark: '묻기', id: 'bad', t: 53 })
  same(e.moments.mend(loaded).familyDays, z.familyDays)
  e.lastYear.settle(z)
  assert(!z.familyDays?.length)
})
test('결말의 기억: 계절을 정한 달에만 아이가 바란 것과 정해 준 것을 나란히 적는다', () => {
  const s = e.startFamily({}, 22)
  const dir = s.wishDir
  e.autoItem(s, e.current(s), policyOf('아이 말대로'))
  e.fastForward(s, 27, policyOf('아이 말대로'))
  same(s.history.filter((r) => r.asked).map((r) => [r.turn, r.asked, r.chosen, r.agreed]), [[24, dir, dir, true]])
})
test('결말의 기억: 시험을 보라고 했다가 병원에 간 날에도 직접 고른 말은 남는다', () => {
  const s = e.startFamily({ name: '재이' }, 6957)
  s.turn = 79
  const item = { kind: 'story', id: 'h-burnout', week: 0 }
  s.queue = [item]
  const v = e.openStory(s, item)
  const p = v.picks.find((p) => p.mark === '밀기')
  const r = e.choose(s, item, p.i)
  assert(r.slipped)
  same(s.familyScenes, [{ id: item.id, t: 79, title: v.title, say: p.say }])
  assert(!s.familyDays?.length)
  const z = e.moments.mend(e.mendSave(copy(s)))
  same(e.afterYears.scenes(z, 'dayoff').map((r) => r.say), [p.say])
})
test('결말의 기억: 위기에 답한 날과 같은 학기에 시간표를 바꾼 날을 함께 기억한다', () => {
  for (const id of e.afterYears.subject.keys()) assert(e.storyOf(id), id)
  const s = e.startFamily({ name: '민준' }, 23)
  s.turn = 56
  const item = { kind: 'story', id: 'h-collapse', week: 0 }
  s.queue = [item]
  const v = e.openStory(s, item)
  const p = v.picks.find((p) => p.mark === '쉬게')
  assert(e.choose(s, item, p.i))
  same(s.familyScenes, [{ id: item.id, t: 56, title: v.title, say: p.say }])
  assert(!s.familyDays?.length)
  s.turn = 64
  s.history = [57, 58, 59, 60].map((turn) => ({ turn, board: ['self:1', 'rest'], dir: 'easy', auto: turn === 57 }))
  const z = e.moments.mend(e.mendSave(JSON.parse(JSON.stringify(s))))
  same(e.afterYears.scenes(z, 'dayoff').map((r) => [r.t, r.say]), [[56, p.say], [58, '화요일 저녁은 푹 쉬도록 비워 뒀다.']])
  assert.match(e.afterYears.counted(z, 'dayoff'), /3개월$/)
  e.lastYear.settle(z)
  assert(!z.familyScenes)
})
const tieOf = (s, id) => e.epilogue(s, id).tie
test('결말 누적: 다시 지쳤어도 처음 버티자고 한 날과 그 뒤의 시간표를 기억한다', () => {
  const s = ready({})
  // 중2 10월에 처음 번아웃을 겪고, 중3 9월에 쓰러졌다가 고2 11월에 다시 지친 집.
  const first = 67
  Object.assign(s.seen, { 'h-burnout': 104, 'h-collapse': 78 })
  s.familyScenes = [{ id: 'h-burnout', t: first, title: '글자가 눈에 안 들어온다고 한다', say: '“이번 시험까지만 버티자”' }]
  for (const r of s.history) r.dir = 'study'
  const z = e.moments.mend(e.mendSave(copy(s)))
  const book = e.epilogue(z, 3)
  assert.equal(book.tie, 'wednesday')
  assert.match(book.choiceNote, /51개월$/)
  same(book.choices.map((r) => r.t), [67, 68])
  assert.equal(book.choices[0].say, s.familyScenes[0].say)
  // 맡긴 기간만 길면 내가 계속 밀어붙였다고 쓰지 않는다.
  for (const r of z.history) if (r.turn > 75) r.auto = true
  assert.equal(tieOf(z, 3), 'breath')
  // 옛 저장은 남아 있는 날짜로 센다. 모르는 대답을 대신 쓰지 않는다.
  delete s.familyScenes
  const old = e.epilogue(s, 3)
  assert.match(old.choiceNote, /40개월$/)
  same(old.choices.map((r) => r.t), [79])
})
test('결말 누적: 같은 집과 같은 대학에서 열네 가지 생활의 차이가 장면, 편지, 십 년 뒤, 다음 세대까지 간다', () => {
  const school = 3
  const cases = [...familyLives({}, school)]
  same(cases.map((r) => r.tie).sort(), Object.keys(e.afterYears.homes).sort())
  for (const { s, tie, far } of cases) {
    const before = JSON.stringify(s)
    const r = e.epilogue(s, school)
    assert.equal(JSON.stringify(s), before, '미리 보기가 집을 바꿨다')
    assert.equal(r.tie, tie, tie)
    assert.equal(r.tie, e.epilogue(copy(s), 9).tie)
    assert.equal(r.tie, e.epilogue({ ...s, seed: s.seed + 1 }, school).tie)
    const book = e.afterYears.homes[tie]
    assert([book.home[1], book.again[0]].map((line) => e.tell(s, line)).includes(r.scene), r.scene)
    assert.equal(r.why, e.tell(s, book.why))
    assert.equal(r.ten.kid, e.tell(s, book.ten))
    assert(r.letter.lines.some((v) => book.letter.some((text) => v.includes(e.tell(s, text)))), tie + ' ' + r.letter.lines.at(-1))
    assert.equal(e.endingBook.far(r), far)
    assert.equal(r.letter.kind === 'drawer', far)
    assert(!flaws([r.scene, r.why, r.call[1], r.ten.kid, ...r.letter.lines].join(' ')).length)
    const loaded = e.moments.mend(e.mendSave(JSON.parse(before)))
    assert.equal(tieOf(loaded, school), tie)
    assert(e.enroll(loaded, school))
    assert.equal(loaded.end.tie, tie)
    const heir = legacy.heirOf(loaded.end)
    assert.equal(heir.tie, tie)
    assert.equal(heir.far, far)
    assert.equal(heir.left.parted, tie === 'groupchat')
    assert(e.heir.check(heir))
    if (tie === 'doorbell') {
      // 고른 방법의 합계와 졸업 때 수치까지 같다. 언제 방향을 바꿨는지만 거꾸로 한다.
      for (const r of s.familyDays) r.mark = r.mark === '기다리기' ? '나서기' : '기다리기'
      assert.notEqual(tieOf(s, school), 'doorbell')
    }
  }
})
test('같은 취미를 오래 지켜도 그날 직접 고른 대답에 따라 십 년 뒤의 장면이 달라진다', () => {
  const lives = [...familyLives()], lines = new Set()
  for (const [id, replies] of Object.entries(e.afterYears.replies)) {
    const tie = e.afterYears.subject.get(id), home = lives.find((v) => v.tie === tie).s, story = e.storyOf(id)
    assert.equal(replies.length, story.pick.length, id)
    for (const [i, text] of replies.entries()) {
      const z = at(e.turnOf(story.at || story.from), home.seed)
      // 여기 적힌 글은 처음 꼴의 것이다. 다른 꼴의 십 년 뒤는 맨 끝의 ‘일곱 날의 다른 꼴’이 본다.
      z.faced = { [id]: 0 }
      const item = ask(z, story), view = e.openStory(z, item), p = view.picks.find((v) => v.i === i)
      assert(p && !p.why, id + ' ' + i)
      e.choose(z, item, i)
      const scene = { id, t: z.turn, title: view.title, say: p.say }
      same(z.familyScenes, [scene])
      const saved = e.moments.mend(e.mendSave(copy({ ...home, familyScenes: z.familyScenes })))
      const r = e.epilogue(saved, 3)
      assert.equal(r.tie, tie)
      assert.equal(r.ten.kid, e.tell(saved, text), id + ' ' + i)
      assert(r.choices.some((v) => v.t === scene.t && v.say === scene.say))
      assert.equal(e.afterYears.replyDay(e.moments.mendEnd(copy(r)))?.say, scene.say)
      assert(!e.afterYears.replyDay({ ...r, ten: { ...r.ten, kid: e.epilogue(home, 3).ten.kid } }))
      assert(!e.afterYears.replyDay({ ...r, choices: [] }))
      assert(!e.afterYears.replyDay({ ...r, origin: null }))
      assert(r.choices.filter((v) => ['저녁 시간표', '좋아하는 걸 더 하고 싶다던 날'].includes(v.title)).length <= 1)
      assert(!lines.has(r.ten.kid))
      lines.add(r.ten.kid)
      assert.equal(e.afterYears.keepsake(saved, 'myturn'), '')
      assert.equal(e.afterYears.keepsake({ ...saved, jumped: scene.t + 1 }, tie), '')
      saved.familyScenes[0].say = '예전에만 있던 다른 보기'
      assert.equal(e.epilogue(saved, 3).ten.kid, e.epilogue(home, 3).ten.kid)
    }
  }
  assert.equal(lines.size, 15)
})
test('취미를 익힌 아이가 나서거나 두 번째 집에서 새 보기를 골라도 그 자리에 있던 대사와 섞이지 않는다', () => {
  const lives = [...familyLives()], lines = new Set()
  for (const [id, list] of Object.entries(e.afterYears.extraReplies)) {
    const tie = e.afterYears.subject.get(id), story = e.storyOf(id)
    for (const [key, text] of Object.entries(list)) shelf({}, () => {
      const home = lives.find((v) => v.tie === tie).s, again = key === 'again'
      const z = at(Math.max(30, e.turnOf(story.at || story.from)), home.seed)
      z.faced = { [id]: 0 }
      if (again) {
        const first = e.makeFamily({}, 31)
        first.round = 1
        e.recall.keep(first, id, 0, false, { then: '저녁을 같이 먹었다.', slipped: false })
        z.round = 2
      } else {
        const hobby = 'hobby:' + gifts.kinds[key].hobby
        z.history = Array.from({ length: 6 }, (_, i) => ({ turn: z.turn - i - 1, board: [hobby, hobby, 'rest', 'rest', 'rest', 'rest', 'rest'] }))
      }
      const item = ask(z, story), view = e.openStory(z, item)
      const p = view.picks.find((v) => again ? v.again : v.gift?.key === key)
      assert(p && !p.why, id + ' ' + key)
      e.choose(z, item, p.i)
      assert.equal(z.familyScenes?.[0]?.say, p.say)
      if (!again) assert(!z.familyDays?.length)
      const saved = e.moments.mend(e.mendSave(copy({ ...home, familyScenes: z.familyScenes })))
      const r = e.epilogue(saved, 3)
      assert.equal(r.tie, tie)
      assert.equal(r.ten.kid, e.tell(saved, text), id + ' ' + key)
      assert.equal(e.afterYears.replyDay(r)?.say, p.say)
      assert(!lines.has(r.ten.kid))
      lines.add(r.ten.kid)
    })
  }
  assert.equal(lines.size, 6)
})
test('결말 누적: 마지막 계절에만 바꾼 시간표로 오랜 습관이 생기지 않고 이별이나 가출을 덮지 않는다', () => {
  const s = ready({})
  s.history.at(-1).board = Array(7).fill('hobby:4')
  assert(!e.afterYears.homes[tieOf(s, 0)])
  for (const r of s.history) Object.assign(r, { role: 'near', dir: 'balance' })
  s.pledges = 31
  assert.equal(tieOf(s, 0), 'myturn')
  assert.equal(tieOf(s, -1), 'table')
  assert.equal(tieOf({ ...s, debt: 1700 }, 0), 'debt')
  assert.equal(tieOf({ ...s, seen: { 'h-runaway': 90 } }, 0), 'comeback')
  assert.equal(tieOf({ ...s, flags: { separate: 999 } }, 0), 'groupchat')
  assert(!e.afterYears.homes[tieOf({ ...s, jumped: 108, style: {} }, 0)])
})
test('결말 누적: 부부가 가깝고 같은 대학에 가도 아이가 오래 고른 저녁과 부탁이 먼저다', () => {
  const pair = (s) => {
    s.style = { 웃기: 20, 맡기기: 20, 쉬게: 20, 아끼기: 20 }
    for (const r of s.history) if (r.turn % 2 === 0) r.role = 'us'
    return s
  }
  const s = pair(ready({}))
  const ending = e.epilogue(s, 3)
  assert.equal(ending.tie, 'couple')
  assert.equal(ending.choiceNote, '부부가 함께 시간을 보낸 달 · 48개월')
  assert.match(ending.why, /둘이 걷는 날/)
  for (const r of s.history) if (r.turn >= 95) r.role = 'near'
  assert.notEqual(tieOf(s, 3), 'couple')
  for (const r of s.history) r.auto = true
  assert.notEqual(tieOf(s, 3), 'couple')
  for (const { s, tie } of familyLives()) {
    if (!['bookmark', 'screening', 'coach', 'workbench', 'extraChair', 'myturn', 'keys', 'coinbox', 'doorbell', 'groupchat'].includes(tie)) continue
    const z = pair(s)
    const end = e.epilogue(z, 3)
    assert.equal(end.tie, tie)
    assert.equal(tieOf(e.moments.mend(e.mendSave(copy(z))), 3), tie)
    if (tie === 'extraChair') {
      for (const r of z.history.slice(0, 39)) r.board[2] = 'hobby:3'
      assert.equal(tieOf(z, 3), 'coach')
    }
  }
})
test('결말 누적: 대신 정한 계절만 오래 이어져도 내가 지켜 온 습관으로 쓰지 않는다', () => {
  const habits = ['myturn', 'groupchat', 'coinbox', 'nightshift', 'unlisted']
  for (const { s, tie } of familyLives()) {
    if (!habits.includes(tie)) continue
    assert.equal(tieOf(s, 3), tie)
    for (const row of s.history) row.auto = true
    const z = e.moments.mend(e.mendSave(copy(s)))
    assert.notEqual(tieOf(z, 3), tie, tie)
    assert.equal(e.afterYears.counted(z, tie), '', tie)
    same(e.afterYears.scenes(z, tie), [], tie)
    // 직접 정한 계절이 길면 중간에 한 계절쯤 맡겨도 사라지지 않는다.
    for (const row of z.history) if (row.turn >= 27) delete row.auto
    assert.equal(tieOf(z, 3), tie)
  }
})
test('결말 누적: 친구와 보낸 저녁은 초등학교 때부터 지킨 달만 세고 계절을 맡긴 달과 한 달의 여러 칸은 뺀다', () => {
  const s = ready({})
  s.familyDays = [{ id: 'a-essay', mark: '함께', title: '책', say: '같이 읽는다', t: 25, months: Array.from({ length: 12 }, (_, i) => 25 + i) }]
  const put = (h) => { h.board = Array(7).fill('hobby:1') }
  for (const h of s.history.filter((h) => h.turn >= 60 && h.turn < 108)) put(h)
  assert.notEqual(tieOf(s, 0), 'extraChair')
  put(s.history[0])
  assert.equal(tieOf(s, 0), 'extraChair')
  assert.equal(e.afterYears.counted(s, 'extraChair'), '친구와 보낸 저녁 · 49개월')
  for (const v of s.history.filter((h) => h.turn === 60 || h.turn === 61)) v.auto = true
  assert.equal(e.afterYears.counted(s, 'extraChair'), '친구와 보낸 저녁 · 47개월')
  assert.notEqual(tieOf(s, 0), 'extraChair')
})
test('결말: 가른 돈을 끝내 안 합친 집은 둘이 남은 식탁이 아니고, 졸업 전에 다시 합친 집은 된다', () => {
  const s = Object.assign(ready({}), { 부부: 85, affairs: { debt: 'bad' }, style: { 웃기: 20, 맡기기: 20, 쉬게: 20, 아끼기: 20 } })
  for (const r of s.history) if (r.turn % 2 === 0) r.role = 'us'
  // 돈을 가른 날이 안 적힌 저장이라 그 뒤에 둘이 보낸 날을 셀 수 없다.
  assert.notEqual(tieOf(s, 3), 'couple')
  assert.equal(tieOf({ ...s, looseEnds: { debt: 100 } }, 3), 'couple')
})
test('이어짐: 빚 때문에 가른 돈은 부부 사이가 나아진 뒤에 한 번만 합치고, 그 뒤로는 각자 낸다는 줄이 안 나온다', () => {
  const house = (부부, more = {}) => Object.assign(at(90, 5), { week: 1, queue: [], due: [], hush: 0, 부부, affair: null, affairs: { debt: 'bad' }, ...more }),
    s = house(75)
  Object.assign(s.seen, { 'w-debt-bad': 80, 'w-debt-half': 83 })
  Object.assign(s, { wake: { id: 'debt', how: 'bad' }, scar: { id: 'debt', until: 9999 }, after: [{ id: 'w-debt-half', at: 0 }] })
  const cool = Object.assign(copy(s), { 부부: 50 }),
    soon = copy(s)
  soon.seen['w-debt-half'] = 89
  // 아직 서먹한 집은 못 합쳤다는 말을 한 번만 하고, 나중에 사이가 나아지면 그때 합친다.
  assert.match(e.looseEnds.line(cool).text, /누렇게 바랬다/)
  assert(e.looseEnds.split(cool) && !e.looseEnds.joined(cool))
  assert.equal(e.looseEnds.line(cool), null)
  assert.match(e.looseEnds.line(Object.assign(cool, { 부부: 70 })).text, /한 통장/)
  assert.equal(e.looseEnds.line(soon), null)
  assert(e.looseEnds.split(s))
  assert.match(e.looseEnds.line(s).text, /한 통장/)
  assert(!s.wake && !s.scar && !s.after.length && !e.looseEnds.split(s) && e.looseEnds.joined(s))
  assert.equal(e.looseEnds.line(s), null)
  // 저장했다가 다시 열어도 합친 집이다.
  assert(e.looseEnds.joined(e.mendSave(copy(s))))
})
test('결말 누적: 실제 고른 말과 저녁 시간표를 학년순으로 펼친다. 첫봄은 십 년 뒤에만 쓴다', () => {
  const s = ready({})
  const line = (t, mark, say) => ({ id: 'test-' + t, t, title: t + '번째 날', say, mark, months: [t] })
  s.familyDays = [
    line(87, '묻기', '“네 생각은 어때?”'),
    line(32, '함께', '“같이 가자.”'),
    line(77, '웃기', '“농담이야.”'),
    { ...line(24, '함께', '“처음 해 본 약속”'), id: 'ho-back-r-desk' },
  ]
  s.flags.first = { spring: ['r-desk', 0] }
  s.history.find((h) => h.turn === 58).board[3] = 'hobby:4'
  const read = e.afterYears.scenes(s, 'bookmark')
  same(read.map((r) => [r.t, r.say]), [[32, '“같이 가자.”'], [58, '목요일 저녁에는 책을 읽기로 했다.'], [87, '“네 생각은 어때?”']])
  const before = copy(s)
  same(e.afterYears.scenes(s, 'bookmark'), read)
  same(s, before)
  const r = e.epilogue(s, 2)
  same(r.choices, e.afterYears.scenes(s, r.tie))
  same(e.moments.mendEnd(copy(r)).choices, r.choices)
  s.history = [
    { turn: 26, asked: 'easy', chosen: 'easy', agreed: true, auto: true },
    { turn: 53, asked: 'study', chosen: 'study', agreed: false },
    { turn: 84, asked: 'like', chosen: 'like', agreed: true },
  ]
  delete s.familyDays
  same(e.afterYears.scenes(s, 'myturn').map((r) => r.t), [84])
  same(e.afterYears.scenes({ ...s, short: true, jumped: 108 }, 'myturn'), [])
  const old = {}
  same(e.moments.mendEnd(old), {})
  same(e.moments.mendEnd({ choices: '고장' }).choices, [])
  same(e.moments.mendEnd({ short: true, choices: [null, ...read, { t: 110, title: '<그날>', say: '“봄”' }] }).choices,
    [{ t: 110, title: '그날', say: '“봄”' }])
})
test('사이가 나쁘면 붙어도 떨어져도 따뜻한 결말이 아니고, 사이가 좋으면 떨어져도 식탁이 남는다', () => {
  const cold = ready({ trust: 15, other: 20, bond: 45, stress: 40 }),
    warm = ready({ trust: 86, other: 85, bond: 80, stress: 20 })
  const bad = [tieOf(cold, 0), tieOf(cold, -1)],
    good = [tieOf(warm, 0), tieOf(warm, -1)]
  assert(!good.some((t) => bad.includes(t)), `${bad} / ${good}`)
  // 어느 대학에 갔는지는 가족 사이를 바꾸지 않는다.
  for (const s of [cold, warm]) assert.equal(new Set([0, 3, 16, 21, 35].map((id) => tieOf(s, id))).size, 1)
})
test('마지막 한 달만 잘하거나 망쳐서는 결말이 바뀌지 않는다', () => {
  const warm = ready({ trust: 88, other: 88, bond: 84, stress: 18 }),
    cold = ready({ trust: 12, other: 15, bond: 40, stress: 60 })
  const was = [tieOf(warm, 0), tieOf(cold, 0)]
  Object.assign(warm, { 신뢰: 45, 다른신뢰: 45 })
  Object.assign(cold, { 신뢰: 60, 다른신뢰: 60 })
  assert.notEqual(tieOf(warm, 0), was[1])
  assert.equal(tieOf(cold, 0), was[1])
})
test('등록: 붙은 곳에 등록하고 192학점을 채워야 하며, 등록금은 한 번만 낸다', () => {
  const s = ready({})
  assert(!e.enroll(s, 3), '붙지 않은 곳')
  s.offers = [3]
  assert(!e.enroll(s, 3), '등록하지 않은 곳')
  s.registered = 3
  s.credits = 191
  assert(!e.enroll(s, 3), '학점이 모자란다')
  s.credits = 192
  s.현금 = 10
  assert(e.enroll(s, 3))
  assert.equal(s.end.loan, s.end.cost.total - 10)
  assert.equal(s.현금, 0)
  assert(!e.enroll(s, 3), '두 번')
  const free = ready({})
  assert(e.enroll(free, -1))
  same([free.현금, free.end.cost], [3000, null])
})
test('전문대: 원서 여섯 장과 따로 세 학과를 권하고, 등록금과 결말 글이 그 학교를 따른다', () => {
  for (let area = 0; area < e.towns.length; area++) {
    const s = ready({}, { area })
    const list = e.juniorPlaces(s)
    assert.equal(new Set(list.map((c) => c.key)).size, 3, `동네 ${area}`)
    same(e.juniorPlaces(s), list, '다시 열어도 같은 세 곳')
    assert(list.some((c) => c.field === e.mainTrack(s)), '아이가 관심 있는 쪽이 하나는 있다')
    for (const c of list) {
      assert([2, 3, 4].includes(c.years) && c.fee > 200 && c.fee < 500, JSON.stringify(c))
      assert(e.offerCosts(s, c).local, '집에서 다닌다')
      const z = copy(s)
      z.junior = c
      assert(e.enroll(z, -1))
      assert(z.end.title.includes(c.title) && z.end.cost.fee === c.fee, z.end.title)
      assert.equal(z.현금, Math.max(0, s.현금 - z.end.cost.need))
    }
  }
})
test('상장은 살아온 대로 세 장이고, 다시 열어도 같은 상장이다', () => {
  const s = ready({})
  s.costs.학비 = 0
  s.style = { 웃기: 40, 밀기: 1 }
  const plain = e.awardsOf(s)
  assert.equal(new Set(plain.map((a) => a.id)).size, 3)
  assert(plain.some((a) => a.id === 'laugh'), '가장 자주 고른 방식')
  assert(!plain.some((a) => ['tuition', 'minus', 'night'].includes(a.id)), '하지 않은 일로는 받지 않는다')
  same(e.awardsOf(copy(s)), plain)
  s.style = { 돈: 40 }
  s.costs.학비 = 30000
  for (const r of s.history) Object.assign(r, { cash: -10, role: 'work' })
  const spent = e.awardsOf(s).map((a) => a.id)
  assert(spent.includes('card') && spent.some((id) => ['tuition', 'minus', 'night'].includes(id)), spent.join())
})
test('결말 글에는 이름표나 빈 값이 남지 않는다', () => {
  for (let seed = 0; seed < 30; seed++) {
    const s = ready({ trust: 20 + seed * 2.5, other: 85 - seed * 2, bond: 40 + seed * 1.5, stress: 75 - seed * 2 }, { seed, name: ['서윤', '지우', 'Jay'][seed % 3] })
    for (const id of [-1, seed]) {
      const text = JSON.stringify(e.epilogue(s, id))
      const bad = /\{[가-힣]+\}|이\/가|은\/는|을\/를|으로\/로|undefined|NaN/.exec(text)
      assert(!bad, `${seed}/${id}: …${text.slice(Math.max(0, bad?.index - 40), bad?.index + 30)}…`)
    }
  }
})

test('우리 집 약속: 고르면 냉장고에 붙고, 다달이 값을 하다가 기한이 되면 한 줄을 남기고 떨어진다', () => {
  const s = e.fastForward(e.startFamily({ name: '솔' }, 11), 40)
  s.rules = []
  for (const row of e.homeRules) {
    const from = e.storyOf(row.id)
    assert(from?.pick[row.pick], `${row.id} ${row.pick}번 보기가 없다`)
    const paid = e.readEffects(row.keep)
    assert(paid.length && paid.every(([k, n]) => k && n), row.id + ' ' + row.keep)
    assert(row.months >= 2 && row.months <= 12 && row.rule.length <= 24, row.id)
    for (const text of [row.rule, row.line, row.fade])
      assert(!/[{}]|[가-힣]\/[가-힣]|undefined/.test(e.tell(s, text)), row.id + ' ' + e.tell(s, text))
  }
  const [first, second, third, fourth] = e.homeRules
  for (const r of [first, second, third, fourth]) e.addRule(s, r.id, r.pick)
  same(s.rules.map((r) => r.id), [second.id, third.id, fourth.id], '셋까지만 붙고 오래된 것이 떨어진다')
  s.rules = []
  e.addRule(s, first.id, first.pick)
  for (let m = 0; m < first.months; m++) {
    assert.equal(e.rulesOf(s)[0].left, first.months - m)
    e.tickRules(s)
    s.turn++
  }
  same([s.rules.length, s.ruleEnd.id], [0, first.id])
  // 큰일을 겪은 다음 몇 주에는 이런 줄이 물러난다. 그 주들이 지난 뒤에 나온다.
  s.hush = 2
  assert.equal(e.ruleLine(s), null)
  s.hush = 0
  assert.equal(e.ruleLine(s).text, e.tell(s, first.fade))
  assert.equal(s.ruleEnd, null)
})

// ── 저장 ──
test('짝에게 맡긴 일: 글이 따로 있는 작은 일만 맡기고, 그날의 수치는 짝의 것이 움직인다', () => {
  for (const [id, row] of Object.entries(e.handedBook)) {
    const x = e.storyOf(id),
      ways = [row.pick != null && row, row.kid].filter(Boolean)
    assert(x && row.what && (row.me || ways.length), id)
    assert(!x.big && !x.crisis, id + ' 큰일은 맡기지 않는다')
    // 짝이 한 일과 아이가 한 일은 고른 보기도, 어떻게 됐는지 적은 글도 있어야 한다.
    for (const way of ways) {
      const p = x.pick[way.pick]
      assert(p && way.did, id + ' 보기가 없다')
      for (const k of ['risk', 'board', 'mini', 'goal']) assert(p[k] == null, `${id} ${k} 가 붙은 보기는 맡기지 않는다`)
    }
  }
  const id = 'a-snack-tab',
    s = at(30, 9),
    item = { kind: 'story', id, week: 0 }
  s.queue = [item]
  assert(e.canHand(s, item))
  assert(!e.canHand({ ...s, turn: 24 }, item), '첫 달에는 직접 고른다')
  assert(!e.canHand(s, { ...item, from: { turn: 26 } }), '내가 고른 일의 뒷이야기는 내 몫이다')
  const before = copy(s),
    r = e.choose(s, item, e.handedBook[id].pick, true)
  assert.equal(r.who, 'partner')
  for (const k of ['체력', '신뢰', '예민']) assert.equal(s[k], before[k], '내 ' + k)
  assert(!/골랐다:/.test(JSON.stringify(s.log)), '일지에 고른 사람 머리말이 남지 않는다')
})
test('저절로 지나가는 작은 일: 무거운 일과 처음 두 달은 내가 고르고, 지나간 일도 수치는 그대로 움직인다', () => {
  const s = at(30, 9),
    light = { kind: 'story', id: 'a-motto', week: 0 }
  s.queue = [light]
  const before = copy(s),
    way = e.passOf(s, light)
  assert(way && way.what)
  assert.deepEqual(copy(s), before, '물어보기만 해서는 아무것도 바뀌지 않는다')
  assert.equal(e.passOf({ ...s, turn: 25 }, light), null, '처음 두 달은 직접 고른다')
  // 내가 고른 일의 뒷이야기는 가벼운 것만 지나간다.
  assert(e.passOf(s, { ...light, from: { turn: 28 } }), '가벼운 뒷이야기는 지나간다')
  for (const id of ['d-checkup', 'a-confess', 'd-winter-camp', 'b-borrow-after'])
    assert(e.tailMine(e.storyOf(id)) && !e.passOf(s, { kind: 'story', id, week: 0, from: { turn: 28 } }), id + ' 은(는) 내가 본다')
  for (const x of e.storyBook().all.values())
    if (!e.tailMine(x)) assert(e.isLight(x) && x.pick.every((p) => e.pickSize(p) <= 23), x.id + ' 무거운 뒷이야기가 지나간다')
  assert.equal(e.passOf(s, { ...light, affair: 'a-left' }), null, '큰일의 장면은 직접 고른다')
  assert.equal(e.passOf(s, { ...light, mine: true }), null, '내가 정하기를 누른 일은 도로 지나가지 않는다')
  for (const x of e.storyBook().all.values())
    if (x.big || x.crisis || x.pick?.some((p) => p.next || p.flag || p.board || p.mini || p.goal))
      assert(!e.isLight(x), x.id + ' 무거운 일이 작은 일로 지나간다')
  // 아이가 알아서 한 일이면 내 몸과 마음은 그대로고, 내 말버릇으로도 세지 않는다.
  const kid = e.handedBook['a-motto'].kid,
    r = e.choose(s, light, kid.pick, 'child')
  assert.equal(r.who, 'child')
  for (const k of ['체력', '예민', '배우자']) assert.equal(s[k], before[k], '내 ' + k)
  assert(s.열정 > before.열정)
  assert.deepEqual(copy(s.style), before.style)
  assert.equal(s.queue.length, 0)
})
test('빚이 한도를 한참 넘기면 집주인이 전화하고, 월세가 더 싼 동네로 옮길 수 있다', () => {
  const s = at(48, 9, { diff: 2, area: 1 })
  s.현금 = -1200
  assert(e.sunk(s))
  assert(!e.sunk({ ...s, 현금: -900 }), '한도의 1.5배까지는 기다려 준다')
  assert(!e.sunk({ ...s, turn: 110 }), '고3에는 이사를 못 간다')
  assert(!e.relocation(s, 0, true).eligible, '평소에는 빚이 깊은 집에 빌려주지 않는다')
  s.flags.evict = s.turn
  const open = e.towns.map((_, i) => e.relocation(s, i, true))
  assert(open.some((q) => q.eligible))
  open.forEach((q, i) => q.eligible && assert(e.towns[i][2] < e.towns[1][2], '더 비싼 동네로는 못 간다'))
  e.relocate(s, 0, true)
  assert.equal(s.area, 0)
  assert(s.현금 >= 0)
})
test('대학 통장: 다달이 들어가고, 모자란 달은 거르고, 졸업하면 첫 등록금을 낸다', () => {
  const s = at(37, 9)
  s.fund = null
  s.대학통장 = 0
  s.현금 = 1000
  e.openFund(s, 10)
  const plain = e.monthMoney(s, true)
  assert(plain.rows.some(([k, v]) => k === '대학 통장에 넣기' && v === -10))
  e.closeMonth(s)
  assert.equal(s.대학통장, 10)
  s.현금 = -900
  s.turn++
  e.closeMonth(s)
  same([s.대학통장, s.fund.missed], [10, 1], '살림 통장이 마이너스인 달은 못 넣는다')
  e.fundMoved(s, e.applyEffects(s, '대학통장-400'), '급한 일')
  assert.equal(s.대학통장, 0, '든 것보다 더 꺼낼 수는 없다')
  // 붙은 학교에 낼 돈은 대학 통장, 살림 통장, 대출 차례로 나간다.
  s.turn = 119
  const cost = e.offerCosts(s, e.colleges[0]),
    need = cost.need
  s.대학통장 = 100
  e.fundBook(s, 100, '모은 돈', 'back')
  s.현금 = 50
  const paid = e.settleTuition(s, cost)
  same([paid.from, paid.cash, paid.loan], [100, 50, need - 150])
  same([s.대학통장, s.현금], [0, 0])
  assert(e.fundWaits(s), '결말 앞에서 통장을 정리하러 간다')
  const rows = e.fundRows(s)
  assert.equal(rows.at(-1).have, 0, '통장에 찍힌 마지막 줄이 남은 돈과 같다')
})
// ── 시험날 ──
// 시험 전날 밤과 점수 나온 날. 점수는 한 번만 매기고, 약속은 한 번만 갚는다.
test('시험날: 학년의 첫 시험과 고등학교 시험, 약속이 걸린 시험은 멈추고, 시험이 없는 달과 재수하는 해에는 안 멈춘다', () => {
  const s = e.makeFamily({}, 3),
    list = []
  for (s.turn = e.START; s.turn < 132; s.turn++) if (e.examPlanned(s)) list.push(s.turn)
  // 고등학교 시험은 하나하나 목표를 걸고 본다.
  same(list, [55, 61, 73, 85, 88, 91, 93, 97, 100, 103, 105, 109, 112])
  s.turn = 64
  s.bet = { sub: 1, goal: 70, turn: 64, name: e.examName(s) }
  assert(e.examPlanned(s), '약속이 걸린 시험')
  s.turn = 63
  s.bet.turn = 63
  assert(!e.examPlanned(s), '시험이 없는 달에는 약속이 있어도 안 멈춘다')
})
test('시험날: 전날 밤에 고른 몫은 그 시험에 한 번만 들어간다', () => {
  for (const pick of ['study', 'sleep', '3']) {
    const s = at(85, 5),
      plain = copy(s)
    s.queue = [{ kind: 'eve', week: 0 }]
    for (let i = 0; i < 3; i++) e.autoExamDay(s, s.queue[0], { exam: () => pick })
    assert.equal(s.eve.pick, pick === 'sleep' ? pick : 'study')
    if (pick === '3') assert.equal(s.eve.sub, 3, '고른 과목을 본다')
    const [now, was] = [s, plain].map((z) => e.sitExam(z, e.examName(z)).rows.map((r) => r.score))
    const up = now.map((n, k) => n - was[k])
    if (pick !== 'sleep') assert(up[s.eve.sub] >= 0 && up[s.eve.sub] <= 5, '같이 본 과목 ' + up)
    if (pick === 'sleep') assert(up.every((n) => n >= -1 && n <= 7), '푹 잔 날 ' + up)
    const score = JSON.stringify(s.marksLog)
    e.sitExam(s, e.examName(s))
    assert.equal(JSON.stringify(s.marksLog), score, '다시 매겨도 그대로다')
  }
})
test('시험날: 점수 나온 날은 다시 열려도 한 번만 셈하고, 약속은 한 줄로 갚는다', () => {
  for (const [goal, won] of [[5, true], [100, false]]) {
    const s = at(85, 9)
    s.week = e.examWeek(s)
    s.queue = []
    s.bet = { sub: 1, goal, turn: 85, name: e.examName(s) }
    e.weekTick(s)
    const item = s.queue.find((q) => q.kind === 'marks')
    assert(item, '약속이 걸린 시험은 점수 나온 날 멈춘다')
    e.autoExamDay(s, item, { exam: (z, when, keys) => keys[1] })
    const once = JSON.stringify(s)
    e.autoExamDay(s, JSON.parse(JSON.stringify(item)), { exam: (z, when, keys) => keys[0] })
    assert.equal(JSON.stringify(s), once, '다시 불러도 그대로다')
    same(s.betLog.filter((r) => r.turn === 85).map((r) => r.won), [won])
    assert(!s.bet, '갚은 약속은 뗀다')
    assert.equal(s.flags.childPicks, won ? 87 : undefined, '이기면 다음 계절 한 칸은 아이가 정한다')
  }
})
test('시험 목표: 두 목표는 할 만한 것과 어려운 것이고, 한 번만 셈하고, 아깝게 놓친 목표는 다음 시험에 다시 나온다', () => {
  let nears = 0
  for (let seed = 1; seed <= 12; seed++) {
    const s = e.startFamily({}, seed * 31)
    e.fastForward(s, 88)
    s.week = e.examWeek(s)
    s.queue = []
    s.bet = null
    const offer = e.examAims.offer(s)
    assert(offer?.easy && offer.hard, '둘 다 내놓는다')
    assert(offer.easy.odds > offer.hard.odds && offer.hard.odds >= 0.08 && offer.easy.odds < 0.95, `${offer.easy.odds} ${offer.hard.odds}`)
    e.examAims.set(s, offer, 'hard')
    const goal = s.examGoal
    e.examAims.set(s, offer, 'easy')
    assert.equal(s.examGoal, goal, '한 번 건 목표는 못 바꾼다')
    e.weekTick(s)
    const item = s.queue.find((q) => q.kind === 'marks')
    assert(item, '목표를 건 시험은 점수 나온 날 멈춘다')
    e.autoExamDay(s, item)
    const once = JSON.stringify(s)
    e.autoExamDay(s, copy(item))
    assert.equal(JSON.stringify(s), once)
    const row = s.goalLog.at(-1)
    assert.equal(row.turn, 88)
    if (!row.keep) continue
    nears++
    assert.equal(s.eve.turn, 91)
    assert(s.eve.plus[row.at] >= 2, '다시 푼 과목은 다음 시험에서 더 나온다')
  }
  assert(nears > 0)
})
test('시험날: 봐주기는 두 번까지 싸고, 그다음부터 꾸준함이 깎인다', () => {
  const s = at(85, 9),
    lost = []
  for (let i = 0; i < 4; i++) {
    const rows = e.skills.slice(0, 5).map((sub) => ({ sub, score: 50, diff: 0, avg: 60 })),
      slip = { name: '시험', turn: 85 + i, rows, mean: 50, avg: 60, diff: 0, bet: { sub: 1, goal: 60 } },
      was = s.성실
    e.autoExamDay(s, { kind: 'marks', slip }, { exam: () => 'forgive' })
    lost.push(e.round(s.성실 - was))
  }
  same(lost, [0, 0, -4, -4])
})
test('시험날: 한 과목이 껑충 뛴 시험도 멈춘다. 평균이 떨어졌으면 안 멈춘다', () => {
  const s = at(88, 5),
    rows = e.skills.slice(0, 5).map((sub, k) => ({ sub, score: 70, diff: k ? 1 : 13, avg: 60 }))
  s.marksLog = [{ turn: 85, name: e.examName({ turn: 85 }), rows, stop: true }]
  const slip = { turn: 88, name: e.examName(s), rows, mean: 70, avg: 60, diff: 3.4 }
  assert(e.examStops(s, slip), '바로 앞에서 멈췄어도 13점 오른 날은 멈춘다')
  assert(!e.examStops(s, { ...slip, diff: -2 }), '평균이 떨어졌으면 자랑할 날이 아니다')
})
test('시험날: 한 판에 멈추는 시험은 여섯 번이 넘고 열다섯 번을 넘지 않는다', () => {
  for (const seed of [11, 14, 17]) {
    const s = e.startFamily({}, seed)
    e.fastForward(s, 119)
    const stops = s.marksLog.filter((r) => r.stop).length
    assert(stops >= 6 && stops <= 15, `${stops}번`)
  }
})
test('저장했다가 다시 열어도 앞날이 같다', () => {
  for (const turn of [24, 47, 83, 113, 118]) {
    const s = e.fastForward(e.startFamily({ name: '솔' }, 77), turn),
      back = JSON.parse(JSON.stringify(s))
    for (const x of [s, back]) e.fastForward(x, Math.min(119, turn + 7))
    same(back, JSON.parse(JSON.stringify(s)), e.stamp({ turn }))
  }
})
// ── 자동 플레이의 마음(mind.js) ──
const autoKeys = e.autoWays.map((w) => w.key)
// 화면 없이 결말까지 간다. 고를 때마다 see 가 본다.
function autoLife(way, seed, options = {}, see = () => {}) {
  const s = e.startFamily(options, seed),
    policy = e.autoPolicy(way)
  for (let guard = 0; !s.end; guard++) {
    assert(guard < 6000, way + ' 부모가 ' + e.stamp(s) + '에 멈췄다: ' + e.current(s)?.kind)
    const item = e.current(s)
    if (!item) {
      e.weekTick(s)
      continue
    }
    see(s, item)
    e.autoItem(s, item, policy)
  }
  return s
}
const goodWhy = (why, at) => {
  assert(why && [...why].length <= 24, at + ' 까닭: ' + why)
  assert(!/[{}]|undefined|NaN|\/(가|이|를|을|는|은)/.test(why), at + ' 까닭: ' + why)
}
test('자동: 여섯 부모가 저마다 결말까지 가고, 막힌 보기를 고르지 않는다', () => {
  assert.equal(autoKeys.length, 6)
  let mixed = 0
  autoKeys.forEach((way, i) => {
    let stories = 0
    const whys = new Set()
    const s = autoLife(way, 300 + i, { diff: i % 3, girl: i % 2, mom: (i >> 1) % 2 }, (s, item) => {
      if (item.kind === 'story') {
        const v = e.openStory(s, item)
        if (!v) return
        const { i: n, why } = e.autoPick(s, v, way),
          p = v.picks.find((r) => r.i === n)
        assert(p && !p.why, way + ' ' + item.id + ' ' + n)
        goodWhy(why, way + ' ' + item.id)
        whys.add(why)
        stories++
      } else if (item.kind === 'season') {
        const { dir, role, why } = e.autoSeason(s, way)
        assert('study balance like easy save'.includes(dir) && 'near us info work'.includes(role), way + ' ' + dir + ' ' + role)
        goodWhy(why, way + ' 계절')
      } else if (item.kind === 'apply' && e.year(s) === 9) {
        const { ids } = e.autoOther(s, item, way)
        if (new Set(ids.map((id) => e.fitAt(s, e.colleges[id]).level)).size >= 3) mixed++
      }
    })
    assert(stories > 80 && whys.size > 35, `${way} 이야기 ${stories} 까닭 ${whys.size}`)
    assert(s.end.title && s.end.headline)
  })
  // 안정을 한 장도 안 까는 집이 셋에 하나쯤 있다(mind.js 의 dare). 여섯 집만 보므로 하나만 있어도 된 것으로 친다.
  assert(mixed >= 1, '안정과 적정과 소신을 섞은 집 ' + mixed)
})
test('자동: 화면에 나오는 일마다 답이 있고, 모르는 일에는 빈 답을 준다', () => {
  const kinds = 'holiday stageform stageday photo grad uniform move school course recommend apply regular shortlist decisions wait winterStage additional end retake eve notice exam talk route rush interview audition'
  const s = graduate()
  s.board = e.planBoard(s, 'balance')
  s.picks = [0, 1]
  for (const way of [...autoKeys, null])
    for (const kind of kinds.split(' ')) {
      const before = JSON.stringify(s),
        d = e.autoOther(s, { kind, week: 0 }, way)
      if (!['stageform', 'stageday', 'photo', 'move', 'wait'].includes(kind)) goodWhy(d.why, `${way} ${kind}`)
      if (d.result) assert(d.result.title && d.result.body && !/[{}]|undefined/.test(d.result.title + d.result.body), kind)
      assert.equal(JSON.stringify(s), before, kind + '은 묻기만 했는데 집이 바뀌었다')
    }
  for (const kind of ['receipt', 'summer', 'yearend', 'placement', 'term', 'mock', 'deadline', '처음 보는 일']) same(e.autoOther(s, { kind }, 'study'), {})
})
test('자동: 지치거나 통장이 비거나 부부 사이가 나쁘면 어느 부모든 그것부터 챙긴다', () => {
  const calm = { 피로: 25, 스트레스: 20, 신뢰: 72, 부부: 70, 체력: 70, 현금: 2500 }
  const home = e.fastForward(e.startFamily({}, 21), 66)
  const cases = [
    // 어느 방향이든, 고른 대로 세 달을 살면 아이의 피로가 눈에 띄게 풀려야 한다.
    [{ 피로: 84, 스트레스: 78, 체력: 34 }, (d, s) => d.dir !== 'study' && e.seasonDirs(s).find((r) => r.key === (d.once ? 'once' : d.dir)).after.피로 <= 60, '지친 아이'],
    [{ 현금: -420 }, (d) => d.dir === 'save' || d.role === 'work', '빈 통장'],
    [{ 부부: 26 }, (d) => d.role === 'us', '서먹한 부부'],
  ]
  for (const way of autoKeys)
    for (const [bad, ok, name] of cases) {
      const s = Object.assign(copy(home), calm, bad)
      const d = e.autoSeason(s, way)
      assert(ok(d, s), `${name}: ${way} ${JSON.stringify(d)}`)
      goodWhy(d.why, name)
    }
})
test('자동: 같은 집은 늘 같은 것을 고르고, 그때그때 부모는 마음이 바뀐다', () => {
  const read = () => {
    const s = e.startFamily({}, 41),
      policy = e.autoPolicy('heart')
    e.fastForward(s, 70, policy)
    return [...s.history.filter((h, i, all) => !i || h.dir !== all[i - 1].dir).map((h) => h.dir), s.현금, s.신뢰, s.seen]
  }
  const one = read()
  same(one, read())
  assert(new Set(one.slice(0, -3)).size >= 4, one.slice(0, -3).join())
})
test('자동: 화면 없이 돌려도 화면에서처럼 다니던 저녁을 이어 간다', () => {
  const s = e.startFamily({ diff: 1 }, 77),
    policy = e.autoPolicy('study')
  let same = 0
  while (s.turn < 100) {
    const item = e.current(s)
    if (item?.kind === 'season' && s.since) {
      const was = [...s.board],
        d = policy.season(copy(s))
      if (d.dir === s.dir && !d.once) {
        same++
        was.forEach((k, i) => assert(k === 'rest' || [k, 'rest'].includes(d.board[i]), e.stamp(s) + ' ' + k + ' → ' + d.board[i]))
      }
    }
    if (item) e.autoItem(s, item, policy)
    else e.weekTick(s)
  }
  assert(same > 3, '같은 방향을 이어 간 계절 ' + same)
})
test('자동: 소문은 정한 만큼만 맞힌다', () => {
  const right = new Set()
  for (let seed = 1; seed < 13; seed++) {
    const s = e.startFamily({}, seed * 7),
      rumor = e.autoOther(s, { kind: 'notice', week: 0 }, 'balance')
    assert.equal(new Set(rumor.known).size, rumor.grade)
    assert(rumor.known.every((n) => [0, 1, 2].includes(n)))
    right.add(rumor.grade)
  }
  assert(right.size > 1, '늘 같은 개수를 맞힌다')
})
test('자동: 원서는 낼 수 있는 곳에만 낸다', () => {
  for (const seed of [3, 12, 30, 44])
    for (const way of autoKeys) {
      const s = graduate(seed)
      s.turn = 114
      const { ids } = e.autoOther(s, { kind: 'apply', week: 0 }, way)
      assert(ids.length >= 2 && ids.length <= 6 && new Set(ids).size === ids.length, ids.join())
      ids.forEach((id, i) => assert(!e.canApply(s, id, ids.slice(0, i)), way + ' ' + e.colleges[id].title))
      s.turn = 118
      const last = e.autoOther(s, { kind: 'regular', week: 0 }, way).ids
      assert(e.validRegular(s, last), way + ' 정시 ' + last.join())
    }
})
test('자동: 셈으로 끝낸 놀이도 말없이 사라지지 않는다. 결과 한 장이 바로 다음에 나온다', () => {
  for (const kind of 'exam interview audition rush talk route notice'.split(' ')) {
    const s = graduate(),
      item = { kind, week: 0 }
    s.week = 0
    s.sat = kind === 'exam' ? null : s.sat
    s.queue = [item, { kind: 'summer', week: 0 }]
    // 저절로 지나가기를 꺼 둔 집이다. 켜 두면 알림은 흐르는 화면에서 바로 읽힌다.
    assert(e.autoPolicy('balance', { lent: null, pass: false }).item(s, item), kind)
    const [slip, next] = s.queue
    assert.equal(slip.kind, 'receipt', kind)
    assert(slip.title && slip.body && slip.scene, kind)
    assert.equal(next.kind, 'summer', kind)
    if (kind === 'exam') assert(s.sat, '수능 점수')
  }
})
test('자동: 다 떨어진 집도 정시와 추가 모집을 지나 결말까지 간다', () => {
  for (const [i, way] of ['study', 'like', 'save'].entries()) {
    const s = e.fastForward(e.startFamily({ diff: i % 3 }, 500 + i), 116, e.autoPolicy(way)),
      seen = new Set()
    for (let guard = 0; !s.end; guard++) {
      assert(guard < 900, way + ' ' + e.current(s)?.kind)
      const item = e.current(s)
      if (!item) {
        e.weekTick(s)
        continue
      }
      seen.add(item.kind)
      // 발표를 열기 전에 붙은 곳을 모두 지운다. 지독하게 운이 없는 집이다.
      if (item.kind === 'decisions' && !item.calculated && e.year(s) === 9) {
        e.captureOffers(s, !!item.regular)
        Object.assign(s, { offers: [], pending: [], outcomes: s.outcomes.map((r) => ({ ...r, win: false, wait: false, result: '불합격' })) })
        item.calculated = true
      }
      e.autoItem(s, item, e.autoPolicy(way))
    }
    assert(seen.has('regular') && s.end.title, way + ' ' + [...seen].join())
  }
})
test('소리: 악보의 마디가 딱 맞고, 가락이 화음과 부딪히지 않고, 같은 편곡이 금방 되돌아오지 않는다', () => {
  const sound = score()
  for (const name of Object.keys(sound.inner.songs)) {
    assert.deepEqual(miscounted(sound, name), [])
    const r = readScore(sound, name)
    assert(r.tour >= line.tour && r.bars >= line.bars, `${name} ${r.tour.toFixed(0)}초 ${r.bars}마디`)
    assert(r.rub <= line.rub && r.off <= line.off, `${name} ${r.rub.toFixed(1)}% ${r.off.toFixed(1)}%`)
  }
})
test('소리: 없는 소리나 없는 곡을 부르지 않는다', () => {
  const { sfx, bgm } = score().names
  for (const file of gameFiles().filter((f) => f !== 'sound.js')) {
    const text = codeOf(file)
    for (const [, name] of text.matchAll(/\b(?:sfx|hear|noise|sound|ring)\('(\w+)'\)/g)) assert(sfx.includes(name), `${file} ${name}`)
    for (const [, name] of text.matchAll(/\b(?:bgm|music|tune|song)\('(\w+)'\)/g)) assert(bgm.includes(name), `${file} ${name}`)
  }
})
test('소리: 시험, 큰일, 별거 때 그 곡이 나오고 고등학교는 계절 곡이 다르다', () => {
  const text = codeOf('flow.js'),
    tune = runInThisContext('(' + /const seasonTune = (\(z\) => \{[\s\S]*?\n\})/.exec(text)[1] + ')'),
    at = (when, more = {}) => {
      const s = e.fastForward(e.startFamily({}, 9), e.turnOf(when))
      Object.assign(s, { affair: null, scar: null, sat: null, ...more })
      delete s.flags.separate
      return s
    }
  assert.equal(tune(at('초5-4')), 'spring')
  assert.equal(tune(at('중2-4')), 'spring')
  assert.equal(tune(at('고1-5')), 'spring2')
  assert.equal(tune(at('고1-4')), 'exam')
  assert.equal(tune(at('고3-11')), 'exam')
  assert.equal(tune(at('고2-9', { affair: { id: Object.keys(e.affairs)[0], heat: 70, weeks: 1 } })), 'night')
  const far = at('초6-5')
  far.flags.separate = far.turn + 6
  assert(e.on(far, 'separate'))
  assert.equal(tune(far), 'apart')
  // 시험을 다 치른 주부터는 계절 곡이다.
  assert.equal(tune(at('고1-7', { week: 0 })), 'exam')
  assert.equal(tune(at('고1-7', { week: 1 })), 'summer2')
  // 아이의 큰일이 덜 풀린 여름에는 밝은 곡을 안 튼다. 차분한 가을 곡은 한창일 때만 바꾼다.
  const kid = Object.keys(e.affairs).find((k) => e.affairs[k].who === 'child')
  assert.equal(tune(at('초6-6', { affair: { id: kid, heat: 34, weeks: 9 } })), 'night')
  assert.equal(tune(at('초6-6', { affair: { id: kid, heat: 20, weeks: 9 } })), 'summer')
  assert.equal(tune(at('초6-10', { affair: { id: kid, heat: 50, weeks: 9 } })), 'autumn')
})
test('소리: 이야기의 얼굴과 말투에 맞는 곡이 나온다', () => {
  const text = codeOf('flow.js'),
    code = (name) => new RegExp(`const ${name} = (\\([^)]*\\) => \\{[\\s\\S]*?\\n\\})`).exec(text)[1],
    pick = runInThisContext(`(() => { const seasonTune = ${code('seasonTune')}; return ${code('storyTune')} })()`),
    s = e.fastForward(e.startFamily({}, 9), e.turnOf('초6-5'))
  Object.assign(s, { affair: null, scar: null })
  const open = Object.values(e.affairs)[0].open,
    scene = (more) => pick(s, { id: 'x', tone: '', face: '', alarm: 'talk', big: false, crisis: false, warm: false, ...more })
  assert.equal(scene({}), 'spring')
  assert.equal(scene({ crisis: true, face: 'uneasy' }), 'night')
  assert.equal(scene({ crisis: true, face: 'proud' }), 'spring')
  assert.equal(scene({ id: open, face: 'uneasy' }), 'night')
  assert.equal(scene({ crisis: true, face: 'startled' }), 'tense')
  assert.equal(scene({ id: open, face: 'uneasy', alarm: 'phone' }), 'tense')
  assert.equal(scene({ tone: 'tears', face: 'cheer' }), 'warm')
  assert.equal(scene({ tone: 'upset' }), 'spring')
  assert.equal(scene({ tone: 'tears', face: 'quiet' }), 'sad')
  assert.equal(scene({ big: true, face: 'quiet' }), 'night')
  assert.equal(scene({ alarm: 'alert', tone: 'smile' }), 'spring')
})
test('성향: 아이마다 다르고, 단서와 고른 일이 쌓여야 드러나고, 드러난 말이 타고난 것과 맞다', () => {
  const homes = Array.from({ length: 24 }, (_, i) => e.startFamily({}, 700 + i)),
    kind = (s) => e.natures.map((n) => +n.is(s)).join('')
  assert(new Set(homes.map(kind)).size >= 18, '아이들 성향이 너무 비슷하다')
  for (const n of e.natures.filter((n) => n.key !== 'love')) {
    const yes = homes.filter((s) => n.is(s)).length
    assert(yes > 3 && yes < 21, n.key + ' 이/가 한쪽으로 쏠렸다: ' + yes)
  }
  // 모든 방식과 좋아하고 싫어하는 쪽, 네 시기에 단서가 있다.
  for (const mark of Object.keys(e.tastes))
    for (const like of [1, -1])
      for (const st of [0, 1, 2, 3])
        assert(
          e.clueBook.some((r) => r.mark === mark && r.like === like && r.st.includes(st)),
          `${mark} ${like} ${st} 단서가 없다`,
        )
  const s = homes[0],
    n = e.natures.find((n) => n.key === 'drive')
  s.known = {}
  s.clues = {}
  assert.equal(e.seeNature(s), null)
  const one = e.learn(s, n.marks[0])
  assert(one && !one.nature, '한 번 골라 본 것만으로 드러났다')
  const had = s.신뢰
  s.clues[n.marks[1]] = { n: 1, turn: s.turn, say: '' }
  const two = e.learn(s, n.marks[1])
  assert.equal(two.nature.key, 'drive')
  assert.equal(two.nature.name, e.natureWords.drive[+n.is(s)].name)
  assert(s.신뢰 > had && e.natureCount(s) === 1)
  assert.equal(e.learn(s, n.marks[1]), null, '아는 것을 또 배웠다')
})
test('이 아이라서: 다르게 했을 때의 일은 정말 그렇게 될 글이고, 미리 봐도 집이 안 바뀌고, 졸업 때 실제로 겪은 일만 남는다', () => {
  let shown = 0
  for (let i = 0; i < 4; i++) {
    const s = e.startFamily({ girl: i % 2, name: '하람' }, 9100 + i * 7)
    for (let guard = 0; guard < 900 && s.turn < 60; guard++) {
      const item = e.current(s)
      if (!item) {
        e.weekTick(s)
        continue
      }
      const view = item.kind === 'story' && !e.passOf(s, item) && e.openStory(s, item),
        at = view && (view.picks.find((p) => !p.why)?.i ?? 0)
      if (!view || view.only) {
        e.autoItem(s, item)
        continue
      }
      const before = JSON.stringify(s),
        others = e.moments.others(s, item, at, view)
      assert.equal(JSON.stringify(s), before, '미리 보기가 집을 바꿨다: ' + item.id)
      for (const o of others) {
        // 그 보기를 정말 골랐다면 나왔을 글과 한 글자도 다르지 않다.
        const twin = JSON.parse(before),
          mate = twin.queue.find((q) => q.id === item.id),
          pick = e.openStory(twin, mate).picks.find((p) => e.bareSay(p.say) === o.say)
        assert(pick && pick.i !== at, '고른 보기를 다시 보여 줬다: ' + item.id)
        const r = e.choose(twin, mate, pick.i)
        assert.equal(r.then, o.then, item.id)
        assert(!r.slipped, '운에 달린 일을 정해진 것처럼 보여 줬다: ' + item.id)
        shown++
      }
      const r = e.choose(s, item, at)
      e.moments.keep(s, item.id, { ...r, title: view.title })
      e.moments.saw(s, { title: view.title, mine: r.say, say: '다른 말', then: '다른 일이 있었다.' })
    }
    assert(s.moments.length && s.moments.length <= 24 && s.roads.length === 21)
    const rows = e.moments.pick(s)
    assert(rows.length && rows.length <= 3)
    for (const m of rows) assert(s.moments.some((v) => v.t === m.t && v.title === m.title && v.fit === m.fit) && m.why && m.else && !/[{}]/.test(m.why + m.got + m.name))
  }
  assert(shown > 20, '보여 줄 것이 너무 적다: ' + shown)
  // 한 학년에 세 번까지고 고3에는 없다.
  const z = e.startFamily({}, 5),
    row = { title: '', mine: '', say: '', then: '' }
  z.turn = 30
  const seen = [3, 2, 1, 0].map((n) => (e.moments.left(z) === n ? (n && e.moments.saw(z, row), true) : false))
  same(seen, [true, true, true, true])
  z.turn += 12
  assert.equal(e.moments.left(z), 3)
  z.turn = 110
  assert.equal(e.moments.left(z), 0)
  // 밖에서 넣은 저장이 엉망이어도 멈추지 않고, 태그가 될 글자는 빠진다.
  const bad = e.moments.mend({ moments: { a: 1 }, roads: [null, { t: 30, title: '<b class="shop-cloth">', other: 3 }], peeks: 'x', unread: { others: [null, 5] }, end: { because: [null, { t: 1e9 }], natures: [{ key: 'constructor' }, { key: 'love', name: '<i>' }], roads: 7 } })
  same(bad, { moments: [], roads: [{ t: 30, title: 'b class=shop-cloth', say: '', other: '', got: '' }], unread: {}, end: { because: [], natures: [{ key: 'love', name: 'i' }], roads: [] } })
  same(e.moments.mend({ moments: [{ id: 'a', t: 30, mark: '없는 것', fit: 1 }] }).moments, [])
})
test('성향 셋이 나중에 생긴 옛 저장도 늘 같은 아이로 이어지고, 첫째의 성향도 다시 읽는다', () => {
  const s = e.startFamily({}, 321),
    old = copy(s)
  delete old.temper.fresh
  delete old.temper.candor
  same(e.mendSave(copy(old)).temper, s.temper)
  same(e.mendSave(copy(old)).temper, e.mendSave(copy(old)).temper)
  for (const [key, name] of [['bounce', '넘어진날'], ['fresh', '낯선것'], ['candor', '속마음']])
    for (const side of [1, -1])
      for (const st of [0, 1, 2]) assert(e.clueBook.filter((r) => r.mark === name && r.like === side && r.st.includes(st)).length >= 2, key + side + st)
})
test('이름 주사위: 남녀 저마다 백아흔 가지가 넘고, 어떤 이름이든 친구와 첫사랑의 이름이 남는다', () => {
  for (const girl of [0, 1]) {
    const pool = e.givenNames[girl]
    assert(pool.length >= 190 && new Set(pool).size === pool.length && pool.every((n) => /^[가-힣]{1,3}$/.test(n)))
    for (const name of pool) {
      const s = e.startFamily({ girl, name }, 77)
      const cast = [e.buddyName(s), e.crushName(s), e.neighborName(s), e.castName(s, 0), e.castName(s, 1)]
      assert(cast.every((n) => n && n !== name), name + ' ' + cast)
    }
  }
})
test('오래된 아이폰에 채워 주는 기능(older.js)이 원래 기능과 같은 답을 낸다', () => {
  const room = createContext({}),
    lost = 'at findLast findLastIndex toSorted toReversed'.split(' ')
  runInContext(
    `${JSON.stringify(lost)}.forEach((n) => delete Array.prototype[n]); delete String.prototype.at; delete Object.hasOwn`,
    room,
  )
  assert.equal(runInContext('[].at || Object.hasOwn || globalThis.structuredClone', room), undefined)
  runInContext(codeOf('older.js'), room)
  const home = '({ a: [3, 1, null, 2], b: { c: undefined, d: [{ e: 1 }] }, f: new Map([[1, new Set([2])]]) })'
  for (const work of [
    '(h) => [h.a.at(-1), h.a.at(0), h.a.at(9), "가나".at(-1)]',
    '(h) => [h.a.findLast((v) => v > 1), h.a.findLastIndex((v) => v > 1), h.a.findLast((v) => v > 9), h.a.findLastIndex((v) => v > 9)]',
    '(h) => [h.a.toSorted((a, b) => a - b), h.a.toReversed(), h.a, Object.hasOwn(h, "a"), Object.hasOwn(h, "toString")]',
    '(h) => { const z = structuredClone(h); z.a.push(9); z.b.d[0].e = 5; return [h.a, h.b.d, "c" in z.b, z.b.c === undefined, z.f.get(1).has(2)] }',
    '() => { const keys = []; for (const k in [7]) keys.push(k); return keys }',
  ])
    same(runInContext(`(${work})(${home})`, room), runInThisContext(`(${work})(${home})`), work)
})
test('횟수: 친구 사이의 흔한 일은 자주, 심한 따돌림과 괴롭힘은 드물게 온다', () => {
  const homes = Array.from({ length: 400 }, (_, i) => e.startFamily({ girl: i % 2 }, 5000 + i)),
    rare = homes.map((s) => Object.keys(e.affairRare).filter((id) => !e.affairBarred(s, id)))
  assert(rare.every((x) => x.length <= 1), '드문 일이 한 집에 둘 온다')
  const share = rare.filter((x) => x.length).length / homes.length
  const all = Object.values(e.affairRare).reduce((a, b) => a + b, 0)
  assert(Math.abs(share - all) < 0.08 && all < 0.55, '드문 일이 올 수 있는 집: ' + share)
  const planned = homes.slice(0, 80).map((s) => e.planAffairs(s).filter((p) => e.affairFriends.includes(p.id)).length)
  assert(Math.max(...planned) <= 3, '친구 일이 한 판에 네 번 넘게 잡혔다')
  assert(planned.filter(Boolean).length > 56, '친구 일이 없는 집이 너무 많다: ' + planned.filter((n) => !n).length)
})
// 구버전 저장 호환성. 이미 시작한 집에서만 예전 가족 이야기가 남아 있다.
const heirBook = (seed, more = {}, elder = null) => {
  const s = elder ? legacy.family(elder, { name: '가온', girl: seed % 2 }) : e.startFamily({ girl: seed % 2, mom: 1, diff: seed % 3, name: '지우', ...more }, seed)
  e.fastForward(s, 119)
  s.registered = null
  s.junior = e.juniorPlaces(s)[0]
  e.enroll(s, -1)
  return s.end
}
test('구버전 이어짐: 둘째는 첫째의 살림을 이어받고 성향은 넷 넘게 다르며, 그다음 회차에는 그 아이가 부모가 된다', () => {
  for (const seed of [31, 32, 33]) {
    const r = JSON.parse(JSON.stringify(heirBook(seed)))
    assert.equal(legacy.kindOf(r), 'second')
    const chosen = { name: '가온', girl: 1 },
      s = legacy.family(r, chosen),
      z = s.elder
    same(legacy.family(r, chosen), s, '같은 기록을 두 번 이으면 같은 집이어야 한다')
    assert.equal(z.name, r.origin.name)
    assert.equal(s.area, r.origin.area ?? s.area)
    assert.equal(s.현금, z.left.cash)
    assert.equal(s.부부, z.left.bond)
    const old = e.startFamily({ ...r.origin.family }, r.origin.seed)
    assert(Object.keys(old.temper).filter((k) => old.temper[k] !== s.temper[k]).length >= 4, '둘째가 첫째와 너무 닮았다')
    assert(e.heir.check(z), '제대로 만든 앞 회차가 넣은 저장 검사에 걸린다')
    const cost = z.left.cost
    assert.equal(e.heir.upkeep(s), cost)
    s.turn = 90
    assert.equal(e.heir.upkeep(s), 0, '첫째가 졸업했는데 돈을 계속 보낸다')
    const later = heirBook(seed, {}, r)
    assert.equal(legacy.kindOf(later), 'next')
    const child = legacy.family(later, { name: '다온', girl: 0 })
    assert.equal(child.elder.name, '가온')
    assert.equal(child.family.mom, later.origin.family.girl, '딸이 자라면 엄마가 되고 아들이 자라면 아빠가 된다')
    assert.equal(e.heir.upkeep(child), 0)
  }
})
test('구버전 이어짐: 옛 기록도 이어지고, 1회차 집에는 물려받은 것이 하나도 없다', () => {
  const olds = JSON.parse(readFileSync(new URL('./web-album.json', import.meta.url), 'utf8')).filter((r) => r.origin)
  assert(olds.length)
  for (const r of olds) {
    assert.equal(legacy.kindOf(r), 'second')
    const s = legacy.family(r, { name: '가온', girl: 1 })
    assert(e.heir.check(s.elder), r.origin.name)
    e.fastForward(s, 30)
  }
  const plain = e.startFamily({}, 9)
  assert(!plain.elder)
  assert.equal(e.heir.upkeep(plain), 0)
  assert.equal(e.heir.check({ kind: 'second', name: '<b>' }), null)
})
test('다음 세대(stories-y, feed-y): 앞 회차의 아이가 부모가 된 집에만 오고, 방식과 성향이 무엇이든 글이 깨지지 않는다', () => {
  const temper = (k) => Object.fromEntries('social detail reason order sensitive competitive resilient'.split(' ').map((q, i) => [q, !!((k + i) % 2)])),
    elder = { kind: 'next', name: '예린', girl: 1, mom: 1, tie: 'home', far: false, college: '', major: '', hired: false, job: '회사원', area: 2, natures: {}, sib: null },
    styles = [...Object.keys(e.tastes), '']
  for (const [k, style] of styles.entries()) {
    const s = e.startFamily({ girl: k % 2, elder: { ...elder, style, mom: k >> 1 & 1, far: k % 3 === 0, temper: temper(k), sib: k % 2 ? { name: '유찬', girl: 0 } : null } }, 40 + k),
      read = (t) => e.tell(s, typeof t === 'function' ? t(s) : t),
      texts = e.storiesY.flatMap((x) => [x.title, x.text, ...x.pick.flatMap((p) => [p.say, p.then])].map(read))
    for (const t of texts) assert(t && !/[{}]|undefined/.test(t), style + ': ' + t)
    // 멀어진 집에서는 두 분이 다시 오가기 전까지 전화와 반찬이 오가지 않는다.
    if (s.elder.far) {
      const apart = e.linesY.filter((l) => l.if(s))
      assert(apart.length >= 12, style + ' 멀어진 집에 나올 줄이 ' + apart.length + '개뿐이다')
      assert(!apart.some((l) => /주말마다|반찬 통|댁에서|바꿔 드리|보내셨다/.test(l.t)), '명절에만 본다는 집에 오가는 줄이 나온다')
      assert(!e.storiesY.some((x) => ['y-secret', 'y-oldroom', 'y-tattle'].includes(x.id) && x.if(s)), '명절에만 본다는 할머니와 {아이}이/가 따로 얘기한다')
      s.seen['y-far2'] = 60
    }
    const kinds = e.linesY.filter((l) => l.if(s))
    assert(kinds.length >= 30, style + ' 집에 나올 줄이 ' + kinds.length + '개뿐이다')
    assert(kinds.every((l) => !/grandp/.test(l.who || '') === !!s.elder.mom || !/grand/.test(l.who || '')), '할머니와 할아버지가 바뀌었다')
    assert(e.nextMisses(s, { id: 'c-oldreport' }), '앞 회차와 어긋나는 내 성적표 얘기가 온다')
    assert.equal(e.storiesY.some((x) => x.id === 'y-near' && x.if(s)), !s.elder.far)
  }
  for (const kind of [null, 'second']) {
    const s = e.startFamily(kind ? { elder: { ...elder, kind } } : {}, 9)
    assert(!e.storiesY.some((x) => x.if(s)) && !e.linesY.some((l) => l.if(s)) && !e.nextMisses(s, { id: 'c-oldreport' }), '다른 집에 나온다')
  }
})
test('세 번째 집: 내 어릴 적은 앞 회차에서 정말 있었던 대로 나오고, 할머니 얘기가 한 해 넘게 비지 않는다', () => {
  const live = (s, i, retake) => {
    const rows = [],
      lines = [],
      policy = policyOf(Object.keys(ways)[i % 3])
    const run = () => {
      for (let n = 0; n < 9000; n++) {
        const item = e.current(s)
        if (item?.kind === 'end') return
        if (item?.kind === 'season' && e.backThen.row(s)) rows.push({ ...e.backThen.row(s), turn: s.turn })
        if (item) e.autoItem(s, item, policy)
        else for (const l of e.weekTick(s).lines) lines.push({ turn: s.turn, text: l.text })
      }
    }
    run()
    if (retake) (e.startRetake(s, 1), e.issueMonth(s), run())
    const first = s.log.find((l) => l.title === '두 번째 3월')?.body || ''
    leaveSchool(s, i)
    return { s, rows, lines, first, book: JSON.parse(JSON.stringify(s.end)) }
  }
  for (const i of [0, 1, 2]) {
    const one = live(e.startFamily({ girl: i % 2, mom: 1, diff: 1, name: '하람' }, 610 + i), i),
      two = live(legacy.family(one.book, { name: '가온', girl: (i + 1) % 2 }), i, true),
      z = legacy.family(two.book, { name: '다온', girl: i % 2 }),
      was = z.elder.was
    assert.equal(two.s.elder.was, undefined, '첫째는 나와 견주지 않는다')
    assert.equal(z.elder.gap, 9)
    // 견주는 수와 사진 제목은 앞 회차의 기록 그대로다.
    for (const y of two.book.years) {
      const row = was[e.grades.indexOf(y.label)]
      if (y.label === '재수') assert(!row)
      else assert.deepEqual([row.trust, row.tired], [y.trust, y.tired])
    }
    for (const k of two.book.keepsakes) if (k.grade < 10) assert(was[k.grade].photo && k.title.startsWith(was[k.grade].photo.slice(0, 8).replace(/&.*/, '')))
    same(e.heir.check(structuredClone(z.elder)).was, was)
    for (const id of ['c-oldteacher', 'c-oldreport']) assert(e.nextMisses(z, { id }), id)
    assert(e.nextMisses({ ...z, elder: { ...z.elder, gap: 8 } }, { id: 'd-mydream' }), '떨어진 적 없는 대학에 떨어졌다고 한다')
    assert.equal(e.nextMisses(z, { id: 'u-gobus' }), !!z.family.mom, '나를 키운 외할머니가 버스로 두 시간 거리에 산다')
    const three = live(z, i, true),
      mine = three.rows.filter((r) => r.id?.startsWith('mine'))
    assert(mine.length >= 3, `나와 견준 계절이 ${mine.length}번뿐이다`)
    assert.equal(new Set(mine.map((r) => r.text)).size, mine.length, '같은 줄이 두 번 나왔다')
    for (const r of mine) {
      assert(!flaws(r.text + ' ' + r.label).length && !/undefined|NaN|[{}]/.test(r.text + r.label), JSON.stringify(r))
      const row = was[Math.floor(r.turn / 12)]
      assert(+r.from === (r.name === '피곤함' ? row.tired : row.trust), '앞 회차의 수가 아니다: ' + JSON.stringify(r))
    }
    // 피곤하지도 않고 사이가 나쁘지도 않은 수로 지쳤다거나 서먹하다고 적지 않는다.
    for (const r of mine) {
      const kind = Object.keys(e.backThen.mineLines).find((k) => e.backThen.mineLines[k].some((t) => e.tell({ ...three.s, turn: r.turn }, t) === r.text))
      if (['fresher', 'wearier'].includes(kind)) assert(Math.max(+r.from, +r.to) >= 50, JSON.stringify(r))
      if (kind === 'closer') assert(+r.to >= 50, JSON.stringify(r))
      if (kind === 'farther') assert(+r.from >= 50, JSON.stringify(r))
    }
    assert(/나도 재수할 때/.test(three.first) && /{첫째}|하람/.test(two.first) === (two.s.elder.gap === 9), three.first + two.first)
    const own = new Set(e.linesY.map((l) => e.tell(three.s, l.t))),
      at = [24, ...Object.entries(three.s.seen).filter(([id]) => id.startsWith('y-')).map(([, t]) => t), ...three.lines.filter((l) => own.has(l.text)).map((l) => l.turn), 119].sort((a, b) => a - b),
      gap = Math.max(...at.slice(1).map((t, n) => t - at[n]))
    assert(gap <= 12, `다음 세대 얘기가 ${gap}달 비었다`)
  }
  // 나중에 더한 줄은 맨 끝에 있다. 가운데에 끼우면 하던 집의 줄 번호가 밀려 첫 회차의 다음 줄까지 달라진다.
  const late = [...e.linesN, ...e.linesY].filter((r) => r.late)
  // 그 뒤에 더한 줄은 이 줄들보다도 뒤에 있다.
  const from = e.feedLines.indexOf(late[0])
  assert(from > Math.max(...[...e.linesKid2, ...e.linesL.filter((r) => !r.late)].map((r) => e.feedLines.indexOf(r))), '뒤 파일의 줄 번호가 밀린다')
  // 우산 이야기에 더한 줄은 여기서 이미 붙인 줄 뒤에 온다.
  for (const r of e.linesL.filter((r) => r.late)) assert(e.feedLines.indexOf(r) >= from + late.length, '먼저 붙인 줄의 번호가 밀린다')
  same(e.feedLines.slice(from, from + late.length).map((r) => r.t), late.map((r) => r.t))
  // 첫사랑 파일에 나중에 더한 줄은 그보다도 뒤에 있다. main 에 이미 올라간 자리라 번호로 못박는다. 그 뒤에 더한 줄은 이 번호를 밀지 않는다.
  const last = e.linesL.filter((r) => r.late)
  assert(last.length)
  assert.equal(e.feedLines.indexOf(last[0]), 4688, '이미 올라간 줄의 번호가 밀렸다')
  same(e.feedLines.slice(4688, 4688 + last.length).map((r) => r.t), last.map((r) => r.t))
  // 두 번째 수능이 끝난 집과 기숙 학원에 간 집에는 집에서 재수하는 줄이 안 나온다.
  for (const more of [{ sat: {} }, { repeatMode: 3 }]) {
    const z = Object.assign(e.startFamily({ girl: 1, mom: 1, diff: 1, name: '봄', elder: { ...legacy.heirOf(JSON.parse(JSON.stringify(heirBook(31, {}, heirBook(31))))), gap: 9 } }, 5), { turn: 126 }, more)
    assert(!e.linesY.some((l) => l.st?.[0] === 3 && l.act === 'family' && l.if(z)), JSON.stringify(more))
    if (more.sat) assert(!late.some((l) => l.st?.[0] === 3 && l.if(z)), '수능이 끝났는데 재수하는 줄이 나온다')
  }
  // 넣은 저장의 내 어릴 적 기록에는 태그도 이상한 수도 못 들어온다.
  const { was } = e.heir.check({ ...legacy.heirOf(JSON.parse(JSON.stringify(heirBook(31, {}, heirBook(31))))), was: { 2: { photo: '<img src=x>', trust: 5, tired: 6 }, 3: { photo: 1, trust: 1e9, tired: 2 }, 12: {}, __proto__: null } })
  same(was, { 2: { photo: 'img src=x', trust: 5, tired: 6 }, 3: { photo: '' } })
})
const secondHome = { kind: 'second', name: '수아', girl: 1, mom: 1, tie: 'home', far: false, college: '한국대', hired: false, job: '', area: 2, style: '밀기', natures: {}, temper: {} }
test('정기 점검에서 찾은 것: 저녁 약속, 큰집 전화, 기숙사의 밤, 빚, 키, 영어 이름이 앞의 일과 맞는다', () => {
  const s = e.makeFamily({ mom: 1 }, 5),
    say = (id, z = s) => { const x = e.storyOf(id); return e.tell(z, typeof x.text === 'function' ? x.text(z) : x.text) },
    chose = (z, id, i, turn) => { z.seen[id] = turn; (z.storyAnswers ||= {})[id] = { i, turn } }
  // 둘이 번갈아 일찍 오기로 한 석 달에는 텅 빈 밥솥이 기다리고, 끝나면 온다.
  s.turn = 33
  chose(s, 'm-sitter', 1, 32)
  assert.equal(e.pastChoice(s, 'm-sitter'), 1)
  assert(e.storyOf('ho-back-w-rice').waits(s))
  s.turn = 40
  assert(!e.storyOf('ho-back-w-rice').waits(s))
  assert.match(say('f-leader'), /번갈아 일찍 들어오던 세 달/)
  // 큰집에 바로 알린 집은 말을 못 했다고 하지 않는다.
  assert.match(say('w-granny-hurt-kin'), /길을 잃으신 뒤로/)
  chose(s, 'w-granny-open', 1, 39)
  assert.match(say('w-granny-hurt-kin'), /지난번에는 바로 알렸는데/)
  // 기숙사에 있는 아이는 평일 밤에 집 책상에서 잠들지 않는다.
  const d = e.makeFamily({}, 8)
  d.turn = 98
  e.enterHigh(d, 'sci')
  assert(e.dormTerm(d) && e.highMisses(d, e.storyOf('u-report')))
  // 전학한 집은 옛 학교 전교 1등을 새 학교에서 만나지 않는다.
  const v = e.makeFamily({}, 9)
  Object.assign(v, { turn: 99 })
  v.seen['v-top'] = 96
  assert(e.storyOf('v-top-why').if(v))
  v.flags.newSchool = 98
  assert(!e.storyOf('v-top-why').if(v))
  for (const [name, told] of [['Jane', 'Jane이 Jane으로'], ['Kyle', 'Kyle이 Kyle로'], ['Chloe', 'Chloe가 Chloe로'], ['Kate', 'Kate가 Kate로']])
    assert.equal(e.tell(e.makeFamily({ name }, 3), '{아이}이/가 {아이}으로/로'), told)
})
test('둘째 이야기(stories-n, feed-n): 첫 회차와 다음 세대의 집에는 한 편도 한 줄도 안 온다', () => {
  assert(e.storiesN.length >= 24 && e.linesN.length >= 80)
  for (const elder of [null, { ...secondHome, kind: 'next' }]) {
    const s = e.startFamily({ elder }, 21)
    // 첫째 때문에 생기는 깃발까지 켜 두고도 조건이 거짓이어야 한다.
    Object.assign(s.flags, { bigArmy: 999, ownAlbum: 999 })
    for (s.turn = 24; s.turn < 120; s.turn++) {
      for (const x of e.storiesN) assert(x.if && !x.if(s), `${elder?.kind || '첫 회차'} ${s.turn} ${x.id}`)
      for (const l of e.linesN) assert(l.if && !l.if(s), `${elder?.kind || '첫 회차'} ${s.turn} ${l.t}`)
    }
  }
  // 조건만 보지 않고 졸업까지 굴려서도 본다. 둘째 집에서는 앨범 이야기로 시작해 여러 편이 온다.
  const mine = new Set(e.storiesN.map((x) => x.id)),
    lines = e.feedLines.map((l, i) => (e.linesN.includes(l) ? i : -1)).filter((i) => i >= 0),
    policy = policyOf('읽는 공부')
  // 둘째 집 하나에 오는 줄은 7줄에서 20줄 넘게까지 흩어진다(48집 평균 13~14줄). 한 집만 보지 않고 네 집의 평균도 본다.
  const often = []
  for (const [kind, seed] of [[null, 77], ['next', 77], ['second', 77], ['second', 90], ['second', 103], ['second', 116]]) {
    const s = e.startFamily({ ...familyOf(3).options, elder: kind && { ...secondHome, kind } }, seed)
    for (let i = 0; i < 9000 && !s.end; i++) {
      const item = e.current(s)
      if (item?.kind === 'end') break
      item ? e.autoItem(s, item, policy) : e.weekTick(s)
    }
    const came = Object.keys(s.seen).filter((id) => mine.has(id)),
      told = lines.filter((i) => s.feed[i] != null)
    if (kind === 'second') {
      often.push(told.length)
      assert(came.includes('n-album') && came.length >= 7 && told.length >= 6, `둘째 집: ${came.length}편 ${told.length}줄`)
    } else assert(!came.length && !told.length, `${kind || '첫 회차'}: ${came} ${told}`)
  }
  assert(sum(often) / often.length >= 10, '둘째 집의 줄이 드물다 ' + often.join(' '))
})
test('둘째 이야기(stories-n)와 해마다 오는 여덟 편: 첫째의 칸이 비어도 글이 온전하고, 여덟 편은 첫 회차와 글이 다르다', () => {
  const whole = (s, t) => {
      const out = e.tell(s, typeof t === 'function' ? t(s) : t || '')
      assert(!/[{}]|undefined|null|NaN/.test(out), out)
      return out
    },
    read = (s, x) => [x.title, x.text, ...[x.lines || []].flatMap((l) => (typeof l === 'function' ? l(s) : l)).flat(), ...x.pick.flatMap((p) => [p.say, p.then])].map((t) => whole(s, t)),
    again = 'a-assign a-graduation p-name c-goal e-pray e-eve e-graduation u-open'.split(' ').map(e.storyOf),
    elders = [
      { kind: 'second', name: '수아' },
      secondHome,
      { ...secondHome, girl: 0, far: true, college: '', style: '웃기' },
      { ...secondHome, girl: 0, college: '', hired: true, style: '없는 방식' },
      ...Object.keys(e.tastes).map((style) => ({ ...secondHome, style })),
    ],
    first = e.startFamily({}, 31)
  for (const elder of elders) {
    const s = e.startFamily({ elder }, 31)
    for (const turn of [26, 50, 75, 110]) {
      s.turn = first.turn = turn
      for (const on of [0, 1]) {
        if (on) s.flags.bigArmy = s.flags.ownAlbum = turn + 9
        else delete s.flags.bigArmy, delete s.flags.ownAlbum
        for (const x of e.storiesN) read(s, x)
      }
      delete s.flags.bigArmy
      for (const x of again) assert.notEqual(read(s, x)[1], read(first, x)[1], x.id + ' 글이 첫 회차와 같다')
    }
  }
})
test('수첩에 적힌 공부한 저녁은 매주의 출석과 맞고, 중간에 시간표를 바꾸거나 다시 열어도 같다', () => {
  const full = ['academy:0', 'live:1', 'tutor:2', 'study:3', 'online:4', 'self:0', 'hobby:2']
  const old = { history: [{ board: full }], meter: { weeks: 2 }, board: ['study:0', 'hobby:1'] }
  same(e.studyNights(old), { total: 26, estimated: true })
  let s = at(92, 42), expected = 0
  for (let i = 0; i < 4; i++) {
    s.board = i === 3 ? ['study:0', 'online:1', 'rest', 'rest', 'rest', 'rest', 'family'] : [...full]
    s.스트레스 = 94
    s.신뢰 = 15
    const { nights } = e.weekTick(s)
    expected += nights.filter(({ out }) => [0, 1, 2].includes(out)).length
    s = copy(s)
    same(e.studyNights(s), { total: expected, estimated: false })
  }
  assert.equal(s.history.at(-1).studied, expected)
  assert(expected > 8 && expected < 20, '하루 이상 결석하고, 마지막 주보다 앞의 공부가 많았다')
})
// 문자와 살림 줄: 아이가 보내는 문자는 날짜를 멈추지 않고, 답한 만큼만 움직인다
test('문자: 한 판에 스무 번 넘게 오고, 안 읽어도 멈추지 않고, 답 하나는 수치를 1~3 만 움직인다', () => {
  const ids = e.buzzTalks.map((t) => t.id)
  assert.equal(new Set(ids).size, ids.length, '이름이 같은 문자가 있다')
  for (const t of e.buzzTalks)
    for (const p of t.back)
      for (const fx of [p.fx, p.not?.fx])
        for (const [k, n] of e.readEffects(fx || '')) assert(Math.abs(n) <= (k === '현금' ? 5 : 3), t.id + ': ' + fx)
  for (const seed of [71, 72]) {
    const s = e.startFamily({ girl: seed % 2 }, seed)
    e.fastForward(s, 119)
    assert(s.buzz.length >= 20 && s.buzz.length <= 42, '한 판에 온 문자: ' + s.buzz.length)
    assert.equal(new Set(s.buzz.map((r) => r.id)).size, s.buzz.length, '같은 문자가 두 번 왔다')
    assert(!s.queue.some((q) => /buzz/.test(q.kind)), '문자가 날짜를 멈추는 줄에 섰다')
    assert(s.buzz.every((r) => r.said.every(([, text]) => text && !/[{}]|undefined/.test(text))), '이름이 안 풀린 문자가 있다')
  }
})
test('흐르는 줄: 한 판에 같은 글이 두 번 나오지 않고, 똑같은 설명은 반년 안에 다시 안 붙는다', () => {
  const s = e.startFamily({ name: '지호', girl: 0, mom: 1 }, 8),
    seen = new Set(),
    whys = new Map()
  for (let n = 0; s.turn < 84 && n < 4000; n++) {
    const item = e.current(s)
    if (item) {
      e.autoItem(s, item)
      continue
    }
    for (const { act, text, why } of e.weekTick(s).lines) {
      if (act !== 'ask') assert(!seen.has(text), '두 번 나온 글: ' + text)
      seen.add(text)
      if (why) assert(!(s.turn - whys.get(why) < 5), '바로 또 붙은 설명: ' + why)
      whys.set(why, s.turn)
    }
  }
  assert(seen.size > 60)
})
test('문자: 답을 안 하면 한 번 재촉하고 끝나며, 늦게라도 답하면 그때부터 기다리지 않는다', () => {
  const s = e.startFamily({}, 73)
  e.fastForward(s, 62)
  Object.assign(s, { buzz: [], buzzAt: 0, hush: 0, queue: [], affair: null, omen: null })
  s.flags.phone = true
  s.flags.nightTook = false
  let row = null
  for (let i = 0; i < 40 && !row; i++) (row = e.buzz.week(s)), s.week === 3 ? ((s.week = 0), s.turn++) : s.week++
  assert(row, '문자가 안 왔다')
  const said = row.said.length
  const later = JSON.parse(JSON.stringify(s))
  const talk = e.buzz.talkOf(row.id)
  for (let i = 0; i < 12 && !row.shut; i++) s.week === 3 ? ((s.week = 0), s.turn++) : s.week++, e.buzz.week(s)
  assert(row.shut)
  if (talk.late !== false && row.late) assert(row.said.length > said, '재촉이 안 남았다')
  assert.equal(e.buzz.picks(s, row).length, 0, '끝난 얘기에 답할 수 있다')
  const live = e.buzz.waits(later)[0]
  assert(e.buzz.reply(later, live, 0))
  assert.equal(e.buzz.waits(later).length, 0)
  assert.equal(e.buzz.reply(later, live, 1), null, '두 번 답했다')
})
test('살림 줄: 네 집 평균 서른다섯 번 넘게 흐르고 같은 줄이 되풀이되지 않는다', () => {
  const pol = policyOf('골고루'),
    homely = ['partner', 'me', 'friend', 'weekend', 'neighbor', 'grandma', 'weather', 'town', 'vacation', 'school', 'morning', 'sleep', 'money'],
    // 그 집이 이번 주 저녁에 한 일. 살림 얘기와 같은 자리를 나눠 쓴다.
    nightly = ['academy', 'tutor', 'live', 'study', 'online', 'self', 'hobby', 'rest']
  let life = 0,
    evenings = 0,
    clues = 0
  for (const seed of [74, 105, 198, 260]) {
    const s = e.startFamily({ girl: 1 }, seed),
      seen = []
    for (let i = 0; i < 9000 && s.turn < 119; i++) {
      const it = e.current(s)
      if (it) {
        e.autoItem(s, it, pol)
        continue
      }
      for (const l of e.weekTick(s).lines) {
        // 해마다 붙이는 부탁은 몇 해 뒤에 같은 말로 다시 올 수 있다.
        if (l.act !== 'ask') seen.push(l.text)
        if (homely.includes(l.act)) life++
        if (nightly.includes(l.act)) evenings++
        if (l.act === 'clue') clues++
      }
    }
    assert.equal(new Set(seen).size, seen.length, '같은 줄이 두 번 나왔다 ' + seed)
  }
  assert(life / 4 >= 30 && (life + evenings) / 4 >= 35, `살림 줄: ${life / 4}, 저녁 줄까지: ${(life + evenings) / 4}`)
  // 한때 써 둔 저녁 줄 이천삼백 개가 살림 줄에 밀려 거의 안 나왔다. 학원에 보낸 집과 안 보낸 집이 똑같이 읽혔다.
  assert(evenings / 4 >= 2, '저녁에 한 일을 말하는 줄: ' + evenings / 4)
  // 아이를 알아 가는 단서가 다른 줄에 밀려 사라지지 않는다.
  assert(clues / 4 >= 10, '단서 줄: ' + clues / 4)
})
// 첫사랑과 소소한 하루(hearts.js, stories-l.js, stories-s.js)
test('첫사랑: 집마다 줄거리 하나만 이어지고, 고등학교까지 가고, 어떤 상태로 끝나도 결말 한 줄이 있다', () => {
  const plots = Object.keys(e.hearts.plots),
    drawn = new Set(Array.from({ length: 80 }, (_, i) => e.hearts.plotOf(e.makeFamily({}, 900 + i))))
  assert.equal(drawn.size, plots.length, '안 뽑히는 줄거리가 있다')
  for (const id of plots.filter((p) => p !== 'gloves')) {
    const tales = e.storiesL.filter((x) => x.id.startsWith(`l-${id}-`))
    assert(tales.length >= 5 && tales[0].id === e.hearts.plots[id].first, id)
    assert(tales.filter((x) => e.turnOf(x.to) >= 84).length >= 3, id + ': 고등학교에 오는 이야기가 적다')
    const s = e.makeFamily({}, Array.from({ length: 200 }, (_, i) => i).find((n) => e.hearts.plotOf(e.makeFamily({}, n)) === id))
    s.turn = e.turnOf(tales[0].from)
    assert(e.hearts.starts(s, id) && !e.hearts.goes(s, id))
    e.hearts.mark(id, -1)(s)
    assert(!e.hearts.starts(s, id) && !e.hearts.goes(s, id) && !e.hearts.tells(s))
    s.turn += 4
    assert(e.hearts.goes(s, id) && !plots.some((x) => x !== id && (e.hearts.goes(s, x) || e.hearts.starts(s, x))))
    for (const state of ['like', 'dating', 'friend', 'over']) {
      s.heart.state = state
      assert(/[.]$/.test(e.hearts.ending(s)) && !/[{}]|undefined/.test(e.hearts.ending(s)), id + ' ' + state)
    }
    s.flags.movedFar = s.turn
    assert(!e.hearts.goes(s, id), '이사한 뒤에도 이어진다')
  }
  assert.equal(e.hearts.ending(e.makeFamily({}, 3)), '')
})
test('소소한 하루: 8년에 열세 번에서 열여덟 번 오고, 같은 것은 두 번 안 오고, 아이 성격에 따라 결과가 갈린다', () => {
  assert(e.storiesS.length >= 60 && e.storiesS.every((x) => x.small && x.mine))
  const often = []
  for (const seed of [31, 32, 33, 34, 35, 36]) {
    const s = e.startFamily({ girl: seed % 2 }, seed)
    e.fastForward(s, 119)
    const met = e.storiesS.filter((x) => s.seen[x.id] != null)
    often.push(met.length)
    assert(met.length >= 13 && met.length <= 18, '소소한 하루 ' + met.length)
    // 온 달을 적은 뒤에 큰일이 그 이야기를 밀어내는 집이 드물게 있다.
    assert(s.small.length >= met.length && s.small.length <= met.length + 1, `${s.small.length} ${met.length}`)
    const own = met.filter((x) => x.own).map((x) => s.seen[x.id]).sort((a, b) => a - b)
    assert(own.length <= 2 && own.every((t, i) => !i || t - own[i - 1] >= 12), '부모의 하루가 아이의 하루를 밀어냈다')
  }
  assert(sum(often) / often.length >= 14, '소소한 하루가 드물다 ' + often.join(' '))
  const tale = e.storyOf('s-alarm'),
    i = tale.pick.findIndex((p) => p.mark === '규칙' && p.miss),
    s = e.makeFamily({}, 5)
  s.known = {}
  for (const order of [true, false]) {
    s.temper.order = order
    assert.equal(e.pickNow(s, tale, tale.pick[i]).then, order ? tale.pick[i].then : tale.pick[i].miss.then)
  }
  const shown = () => e.openStory(s, { kind: 'story', id: 's-alarm' }).picks.find((p) => p.i === i)
  assert.equal(shown().unsure, 'kid')
  s.known.규칙 = -1
  assert.equal(shown().unsure, false)
})
// 다짐(vows.js)과 이번 주의 집(lastyear.js)
test('다짐: 학년이 끝날 때 받은 쪽지의 조사는 학년 숫자에 맞춘다', () => {
  for (const [turn, grade] of [[35, '초5가'], [47, '초6이'], [71, '중2가'], [107, '고2가']]) {
    const s = e.startFamily({}, 77)
    e.vows.start(s, ['us'])
    s.turn = turn
    s.role = 'near'
    e.vows.month(s)
    assert(e.vows.record(s)[0].why.startsWith(grade), grade)
  }
})
test('다짐: 두 장까지 붙고, 추천 시간표가 다짐을 지키고, 깨질 보기를 미리 알려 주고, 깨지면 종이가 온다', () => {
  const { vows } = e,
    keys = Object.keys(vows.book)
  assert.equal(keys.length, 12)
  for (const k of keys) {
    const v = vows.book[k]
    assert(v.name && v.rule && v.life && v.says.length === 3 && v.last && [1, 2, 3].includes(v.hard), k)
  }
  const s = e.startFamily({ diff: 0 }, 77)
  assert.deepEqual(vows.record(s), [])
  assert.equal(vows.start(s, ['two', 'none', 'work', 'us']).length, 2, '품는 짝을 빼고 두 장')
  s.turn = 60
  for (const dir of Object.keys(e.childDirs)) assert(e.lessonCount(e.planBoard(s, dir)) <= 2, dir)
  assert.equal(vows.card(s, { role: 'work' }).breaks[0], 'work')
  s.board = ['academy:0', 'academy:1', 'academy:2', 'rest', 'rest', 'rest', 'family']
  const cash = s.현금
  vows.look(s)
  assert(vows.mine(s)[0].broke && s.papers[0].kind === 'vow' && s.현금 === cash)
  const [first, second] = vows.record(s)
  assert(!first.kept && first.when === '중2 3월' && second.kept && second.last)
  assert.equal(vows.live(s).length, 1)
  const z = e.startFamily({}, 78)
  vows.start(z, ['marks', 'push'])
  const [x, p] = [e.storiesA, e.storiesB, e.storiesC].flat().flatMap((x) => x.pick.map((p) => [x, p])).find(([x, p]) => p.mark === '밀기' && !vows.mark(z, x, p)?.bad && vows.mark(z, x, p))
  vows.chose(z, x, p, { title: '가', say: '나' })
  assert(!vows.mine(z)[1].broke && vows.mark(z, x, p).bad, '한 번은 되고 두 번째부터 깨진다')
  vows.chose(z, x, p, { title: '가', say: '나' })
  assert(vows.mine(z)[1].broke)
  assert(vows.nagTag(z))
  vows.nag(z, '수학')
  assert(vows.mine(z)[0].broke && !vows.nagTag(z), '성적표 받은 날 저녁을 늘리면 깨진다')
})
test('다짐: 지키려고 하면 지켜지고, 지키는 동안 다짐 줄이 흐른다', () => {
  const s = e.startFamily({ diff: 1 }, 4001),
    pol = e.autoPolicy('balance'),
    seen = []
  e.vows.start(s, ['two', 'table'])
  let guard = 0
  while (!s.end && guard++ < 9000) {
    const it = e.current(s)
    if (it) e.autoItem(s, it, pol)
    else seen.push(...e.weekTick(s).lines.filter((l) => l.act === 'vow').map((l) => l.text))
  }
  assert.deepEqual(s.vows.map((v) => v.broke), [null, null])
  assert(seen.length >= 3 && new Set(seen).size === seen.length, '다짐 줄 ' + seen.length)
  assert(s.end.vows.every((v) => v.kept && !/[{}]|undefined/.test(v.last)))
})
test('이번 주의 집: 월요일마다 바뀌고, 겪은 이야기가 달라도 누구에게나 같은 집이다', () => {
  const at = (text) => e.lastYear.week(Date.parse(text))
  assert.equal(at('2026-12-21T00:00:00+09:00').n, 1)
  assert.equal(at('2026-12-27T23:59:00+09:00').n, 1)
  assert.equal(at('2026-12-28T00:00:00+09:00').n, 2)
  assert.equal(new Set(Array.from({ length: 48 }, (_, i) => e.lastYear.week(Date.parse('2026-12-22T00:00:00+09:00') + i * 7 * 864e5)).map((w) => w.seed)).size, 48)
  const week = at('2026-12-24T09:00:00+09:00'),
    [a, b] = [1, 2].map(() => e.lastYear.settle(Object.assign(e.lastYear.grower(week).grow().z, { weekly: { n: 1 } })))
  assert.deepEqual(a, b)
  assert.deepEqual(a.flags.met, [])
  // 카드로 내밀려고 혼자 굴린 집의 계절 카드는 내가 본 것으로 적히지 않는다.
  const marks = [],
    old = globalThis.meetStory
  globalThis.meetStory = (id) => marks.push([id, e.lastYear.rolling])
  try {
    e.lastYear.grower(week).grow()
  } finally {
    globalThis.meetStory = old
  }
  assert(marks.some(([id]) => id.startsWith('once:')) && marks.every(([, rolling]) => rolling))
  assert.equal(e.lastYear.rolling, false)
  assert.match(readFileSync(new URL('../game/screen/flow.js', import.meta.url), 'utf8'), /function meetStory\(id\) \{[^}]*if \(lastYear\.rolling\) return/)
})
test('집에 남는 물건: 마흔여덟 가지가 다 생길 수 있고, 한 자리에 하나씩만 놓이고, 글이 온전하다', () => {
  const things = e.thingList,
    slots = Object.values(e.homeThings.slotsIn).flat(),
    s = e.makeFamily({}, 11)
  assert.equal(things.length, 48)
  assert.equal(new Set(things.map((t) => t.id)).size, 48)
  const clean = (text, w) => assert(!/[{}]|undefined/.test(text) && text.length >= 20 && text.length <= 120, w + ': ' + text)
  const schools = { 붙은학교: '물빛외고', 떨어진학교: '물빛외고' }
  for (const t of things) {
    assert(t.at.length && t.at.every((a) => slots.includes(a)), t.id + ' 자리')
    assert(t.from || t.come?.from, t.id + ' 은/는 생길 길이 없다')
    for (const f of t.from || []) {
      const [id, i] = f.replace('!', '').split(':')
      if (['trip', 'stage', 'high'].includes(id)) assert(t.come, t.id + ': 언제 왔는지 알리는 줄이 없다')
      else assert(e.storyOf(id) && (i === '*' || e.storyOf(id).pick[i]), t.id + ': 없는 이야기 ' + f)
    }
    for (const text of [...(typeof t.got === 'string' ? [t.got] : Object.values(t.got)), t.come?.t, t.later?.t].filter(Boolean)) clean(e.tell(s, text, schools), t.id)
  }
  s.turn = 60
  s.things = things.map((t, i) => ({ id: t.id, turn: 24 + (i % 30), say: '' }))
  for (const room of ['room', 'living']) {
    const set = e.homeThings.set(s, room)
    assert(set.length >= 4 && set.length <= 5, room + ' ' + set.length)
    assert.equal(new Set(set.map((x) => x.slot)).size, set.length)
  }
  assert(!e.homeThings.set(s, 'room').some((x) => x.id === 'album'))
  assert(e.homeThings.pin(s, 'album') && e.homeThings.set(s, 'room').some((x) => x.id === 'album'))
  delete s.things
  assert.deepEqual(e.homeThings.set(s, 'room'), [])
})
test('같이 사는 동물: 한 집에 많아야 하나, 옛 저장의 고양이도 이어지고, 돈과 스트레스가 달라진다', () => {
  const kinds = new Set()
  for (let seed = 0; seed < 60; seed++) kinds.add(e.homeThings.petFor(e.makeFamily({}, seed)))
  assert.equal(kinds.size, 5)
  for (const [kind, id] of [['cat', 'a-cat'], ['dog', 't-dog'], ['turtle', 't-turtle'], ['hamster', 't-hamster']]) {
    const s = e.makeFamily({}, 7),
      { net } = e.monthMoney(s, true)
    assert.equal(e.homeThings.petOf(s), null)
    assert.equal(e.homeThings.petCost(s) + e.homeThings.petCalm(s), 0)
    assert.equal(e.homeThings.fromStory(s, id, 0, false).pet, kind)
    assert.equal(e.homeThings.petOf(s).kind, kind)
    assert.equal(net - e.monthMoney(s, true).net, e.petKinds[kind].cost)
    assert(e.homeThings.petCalm(s) > 0 && !e.homeThings.fromStory(s, 't-dog', 0, false)?.pet)
    for (const r of e.petLines.filter((r) => r.kind === kind)) assert(!/[{}]|undefined/.test(e.tell(s, r.t)))
  }
  const old = e.makeFamily({}, 9)
  old.flags.cat = true
  delete old.pet
  assert.equal(e.homeThings.petOf(old).name, '진짜')
})
test('친구 넷의 길: 집마다 다른 넷이 뽑히고, 큰일에서 부딪히는 아이와 이름이 겹치지 않고, 한 말대로 어른이 된다', () => {
  const { four, nameOf, kinds, ends, tenYears, bonds } = e.paths,
    drawn = new Set()
  for (let seed = 0; seed < 60; seed++) {
    const s = e.makeFamily({ gender: seed % 2 ? 'girl' : 'boy' }, 700 + seed),
      mine = four(s),
      names = mine.map((k) => nameOf(s, k)),
      foes = [0, 1].map((n) => e.castName(s, n))
    mine.forEach((k) => drawn.add(k))
    assert.equal(new Set(mine).size, 4)
    assert.equal(new Set([...names, s.name]).size, 5, names.join(' '))
    assert(!names.some((n) => foes.includes(n)), names + ' / ' + foes)
    // 앞 회차에서 겪은 길은 다음 회차에 안 온다.
    s.flags.met = mine.map((k) => 'r-' + k)
    assert(four(s).every((k) => !mine.includes(k)))
  }
  assert.equal(drawn.size, kinds.length)
  const s = e.makeFamily({}, 71)
  s.flags.met = []
  const kind = four(s)[0]
  for (const side of ['a', 'b']) {
    s.flags = { met: [], [`pal-${kind}-${side}`]: 90 }
    assert.equal(tenYears(s, {}, 'home').pals[0][1], e.tell(s, ends[kind][side][1]))
  }
  // 아무것도 안 겪은 집과 따로 사는 집에서도 글이 빈칸 없이 나온다.
  for (const tie of Object.keys(e.endings)) {
    assert(bonds[tie], tie + ' 의 10년 뒤가 없다')
    const ten = tenYears(e.makeFamily({}, 9), {}, tie)
    assert(ten.me && ten.kid && !/[{}]|undefined/.test(JSON.stringify([ten.me, ten.body, ten.kid, ten.pals.flat()])), tie)
  }
})
test('친구 넷과 내 얘기: 초5에 넷을 알고 고3 겨울에 어디로 갔는지 듣는다. 다른 이야기는 얼마만 비킨다', () => {
  const s = e.startFamily({ gender: 'girl' }, 41)
  e.fastForward(s, 119)
  const told = Object.keys(s.seen).filter((id) => id.startsWith('r-'))
  assert(s.seen['r-class'] < 36)
  assert(s.seen['r-four'] >= 118 || s.queue.some((q) => q.id === 'r-four'))
  assert(told.length >= 5, told.join(' '))
  // 보통 이야기가 비키기는 하지만 새 이야기가 온 만큼 다 비키지는 않는다(calendar.js 의 owedSeats).
  assert(s.flags.smallSeats > 0 && s.flags.smallSeats <= e.owedSeats(s) && e.owedSeats(s) < e.hearts.seats(s) + e.pathSeats(s), s.flags.smallSeats + ' / ' + e.owedSeats(s))
  const lines = e.linesR.filter((r) => ['pal', 'life'].includes(r.act) && s.feed[e.feedLines.indexOf(r)] != null)
  assert(lines.length >= 5, '흐르는 줄 ' + lines.length)
  assert(lines.every((r) => !r.pal || e.paths.four(s).includes(r.pal)))
})
// 저장을 흉내 낸 자리에서 돌리고 원래대로 되돌린다.
function shelf(first, run) {
  const store = { ...first },
    had = [globalThis.read, globalThis.put]
  globalThis.read = (key, def) => (key in store ? structuredClone(store[key]) : def)
  globalThis.put = (key, v) => void (store[key] = structuredClone(v))
  try {
    return run(store)
  } finally {
    ;[globalThis.read, globalThis.put] = had
  }
}
test('다시 겪는 집: 앞 회차에 겪은 이야기에만 새 보기 하나가 들어오고, 보인 대로 고른 것이 된다', () => {
  shelf({}, (store) => {
    let tried = 0
    for (const [id, row] of Object.entries(e.againPicks)) {
      const story = e.storyOf(id)
      const first = e.makeFamily({}, 31)
      first.round = 1
      // 처음 겪는 집은 원래 보기 그대로다.
      delete store['hakbumo-picks']
      assert.equal(e.recall.picks(first, story), story.pick, id)
      const old = row.over[0]
      e.recall.keep(first, id, old, false, { then: '그날은 셋이 라면을 먹었다. 국물이 남았다.', slipped: false })
      const s = e.makeFamily({}, 32)
      s.round = 2
      if (row.if && !row.if(s, { round: 1, i: old })) continue
      tried++
      const list = e.recall.picks(s, story),
        fresh = list.filter((p) => p.again)
      assert.equal(fresh.length, 1, id)
      assert(list.length <= 3, id)
      // 지난번에 고른 보기는 견줄 수 있게 남는다.
      if (story.pick.length > 2) assert.equal(list[old], story.pick[old], id)
      assert(!/[{}]지난|undefined/.test(fresh[0].say + (typeof fresh[0].then === 'function' ? fresh[0].then(s) : fresh[0].then)), id)
      // 짝이나 아이가 알아서 한 날에는 하던 대로 한다.
      assert.equal(e.recall.picks(s, story, 'child'), story.pick)
      // 이 집에서 한 번 겪고 나면 지난번 얘기를 또 꺼내지 않는다.
      s.seen[id] = 1
      assert.equal(e.recall.picks(s, story), story.pick)
    }
    assert(tried > 60, '새 보기를 시험한 이야기 ' + tried)
  })
})
test('다시 겪는 집: 고른 것 표는 넘치면 오래된 것부터 줄고, 밖에서 온 이상한 줄은 버린다', () => {
  const { trimmed, checked, checkedPages, merged, most } = e.recall,
    big = Object.fromEntries(Array.from({ length: 900 }, (_, n) => ['x-' + n, [[(n % 5) + 2, 1, 0, '가'.repeat(48)], [1, 0, 0, '나'.repeat(48)]]]))
  const cut = trimmed(structuredClone(big))
  assert(JSON.stringify(cut).length <= most)
  assert(Object.values(cut).some((rows) => rows[0][0] === 6 && rows[0][3]), '새 회차의 결과 글이 남는다')
  same(checked({ 'a-b': [[1, 2, 0, '<b>좋았다</b>']], __proto__x: [[1, 1, 0]], 'c-d': [['1', 2, 0]], 'e-f': '글' }), { 'a-b': [[1, 2, 0, 'b좋았다/b']] })
  same(checked(null), {})
  same(checkedPages(['left/bad', 'left/none', 3]), ['left/bad'])
  same(merged({ a: [[2, 0, 0, '이 기기']] }, { a: [[2, 1, 0, '저 기기'], [1, 1, 0]], b: [[1, 0, 0]] }), { a: [[2, 0, 0, '이 기기'], [1, 1, 0]], b: [[1, 0, 0]] })
})
test('졸업 일기: 다른 집이나 고3 이전에 겪은 날은 내 이름으로 나오지 않는다', () => {
  const a = ready({}, {}, { name: '하윤', mom: 1 }), b = ready({}, {}, { name: '정우', mom: 0 })
  Object.assign(a.seen, { 'a-assign': 46, 'h-umbrella': 65 })
  Object.assign(b.seen, { 'e-eve': 116 })
  const one = e.epilogue(a, 3), two = e.epilogue(b, 3)
  const ids = (book) => e.recall.days(book).map((v) => v.key).sort()
  shelf({ 'hakbumo-album': [two, one], 'hakbumo-met': e.diaryDays.map((d) => d.id) }, (store) => {
    assert.deepEqual(ids(one), ['day/a-assign', 'day/h-umbrella'])
    assert.deepEqual(ids(two), ['day/e-eve'])
    assert.deepEqual(ids(), ['day/a-assign', 'day/e-eve', 'day/h-umbrella'])
    assert.match(e.recall.days().find((v) => v.turn === 65).when, /하윤/)
    assert.match(e.recall.days(one)[0].text, /엄마/)
    store['hakbumo-album'] = [two]
    store['hakbumo-lived'] = { days: { 'a-assign': { child: a.name, family: a.family, turn: 46 } } }
    assert.match(e.recall.days().find((v) => v.turn === 46).when, /하윤/)
    assert.equal(e.recall.days({ ...two, diaryDates: { 'a-assign': 180, 'u-open': '30' } }).length, 0)
    assert.equal(e.recall.days({ origin: one.origin }).length, 0)
  })
  assert.deepEqual(e.recall.datesOf({ jumped: 108, seen: { ...a.seen, ...b.seen } }), { 'e-eve': 116 })
  const id = Object.keys(e.diaryPages).find((id) => e.diaryPages[id].good)
  const row = { how: 'good', child: a.name, family: a.family, turn: 48, graduated: false }
  assert.equal(e.recall.page(id, row).locked, true)
  assert(e.recall.page(id, { ...row, graduated: true }).text)
})
test('다시 겪는 집: 첫째의 일기는 한 해에 한두 쪽이고, 같은 쪽이 두 번 나오지 않는다', () => {
  const lived = { affairs: Object.fromEntries(Object.keys(e.affairs).slice(0, 9).map((id, n) => [id, { ['5-1']: { how: n % 2 ? 'good' : 'bad', turn: 30 + n * 9, child: '우진', seed: 5, family: { girl: 0, mom: 1, diff: 1 } } }])) }
  shelf({ 'hakbumo-lived': lived, 'hakbumo-met': e.diaryDays.map((d) => d.id) }, (store) => {
    const s = e.makeFamily({}, 33),
      seen = [],
      years = {}
    s.round = 2
    s.elder = { kind: 'second', name: '우진', girl: 0, mom: 1, round: 1 }
    for (s.turn = 24; s.turn < 120; s.turn++)
      for (let w = 0; w < 4; w++) {
        const slip = e.recall.find(s, null)
        if (!slip) continue
        seen.push(slip.text)
        years[Math.floor(s.turn / 12)] = (years[Math.floor(s.turn / 12)] || 0) + 1
        assert(!/[{}[\]]|undefined/.test(slip.title + slip.when + slip.text), slip.text)
      }
    assert(seen.length >= 8, '일기 ' + seen.length)
    assert.equal(new Set(seen).size, seen.length)
    assert(Object.values(years).every((n) => n <= 2), JSON.stringify(years))
    same(store['hakbumo-diary'], s.diary.read)
    // 첫째가 없는 집에는 일기가 없다.
    const alone = e.makeFamily({}, 33)
    alone.turn = 40
    assert.equal(e.recall.find(alone, null), null)
  })
})
test('사진과 놀이: 사진은 세 장 다 남고, 제일 잘 나온 것이 앨범과 냉장고로 간다', () => {
  const p = e.playDays
  for (let seed = 1; seed < 30; seed++) {
    const s = e.makeFamily({ name: '하람' }, seed)
    s.turn = [41, 65, 83][seed % 3]
    const id = s.turn === 83 ? 'grad' : 'summer'
    e.note(s, '그날', '본문', 'gate', true)
    const r = p.keep(s, { id, place: 'gate', title: '그날', shots: p.autoShots(s, id) })
    assert.equal(s.snaps.at(-1).shots.length, 3)
    assert(r.rec.shots.every((v) => p.kinds[v.k].tier <= p.kinds[r.kind].tier))
    assert.equal(new Set(r.rec.shots.map((v) => v.name)).size, 3)
    assert(!/[{}]|undefined/.test(r.text + r.rec.shots.map((v) => v.name)), r.text)
    same(s.album.at(-1).shot, r.rec.shots[r.best])
    const list = p.pageOf(s, Math.floor(s.turn / 12)),
      kept = p.pin(s, list[1])
    assert.equal(s.keepsakes.filter((k) => k.grade === kept.grade).length, 1)
    p.pin(s, list[0])
    assert.equal(s.keepsakes.length, 1)
    assert.equal(s.keepsakes[0].title, list[0].title)
  }
  const none = e.makeFamily({}, 3)
  assert.equal(p.keep(none, { id: 'summer', place: 'gate', title: '', shots: [] }), null)
})
test('사진과 놀이: 가방에는 꼭 필요한 것이 다 들어가고, 윷말은 바깥길과 지름길로 집에 온다', () => {
  const p = e.playDays,
    s = e.makeFamily({ name: '하람' }, 5)
  for (const [kind, bag] of Object.entries(p.bags)) {
    // 처음부터 들어 있는 물건끼리 겹치지 않는다.
    const packed = {}
    for (const [id, at] of Object.entries(bag.start || {})) {
      assert(p.roomFor(kind, packed, id, at), id)
      packed[id] = at
    }
    const all = {}
    for (const v of bag.items.filter((v) => v.must)) {
      all[v.id] = p.firstRoom(kind, all, v.id)
      assert(all[v.id] >= 0, v.name)
    }
    const good = p.settleBag(s, kind, all),
      bad = p.settleBag(s, kind, bag.start || {})
    assert.equal(good.ready, good.need)
    assert.equal(bad.ready, 0)
    assert(good.fx.length > bad.fx.length)
    assert([...good.lines, ...bad.lines].every((l) => !/[{}]|undefined/.test(l.text)))
    // 다 넣을 수는 없다. 무엇을 뺄지 골라야 하는 놀이다.
    assert(bag.items.reduce((n, v) => n + v.w * v.h, 0) > p.WIDE * p.TALL)
  }
  assert.equal(p.leftTo(1), 19)
  assert.equal(p.leftTo(5), 11)
  assert.equal(p.leftTo(10), 6)
  same(p.walk(5, 3), [5, 21, 22, 23])
  same(p.walk(4, 3), [4, 5, 6, 7])
  same(p.walk(18, 4), [18, 19, 99])
  const m = p.moveYut({ us: [12, 7], them: [14, 14] }, 'us', 12, 2)
  assert(m.caught)
  same(m.board, { us: [14, 7], them: [0, 0] })
  for (const w of [0.1, 0.5, 0.75, 0.95]) near(p.oddsOf(w).reduce((a, b) => a + b, 0), 1)
})
test('다듬기: 고등학교 지망은 낼 수 있는 학교로만 이루어지고, 적힌 확률이 말이 된다', () => {
  for (let area = 0; area < e.towns.length; area++)
    for (let seed = 1; seed < 6; seed++) {
      const s = at(81, seed, { area })
      s.area = s.schoolArea = area
      const plans = e.schoolPlans(s),
        lists = e.schoolOptions(s)
      assert(plans.length >= 2 && plans.length <= 3)
      assert.equal(new Set(plans.map((p) => p.name)).size, plans.length)
      for (const p of plans) {
        p.prefs.forEach((pair, i) => assert(pair.every((n) => lists.at(i - p.prefs.length).includes(n)) && pair[0] !== pair[1], p.name))
        assert(p.odds > 0 && p.odds <= 1.0001, p.name)
        assert(p.min > 0)
      }
      assert(plans.reduce((n, p) => n + (p.buddy ? 1 : 0), 0) <= 1)
    }
})
test('다듬기: 반에서 벌어진 큰일은 방학에 끝나지 않는다', () => {
  let ends = 0
  for (let seed = 1; seed <= 6; seed++) {
    const { options, seed: root } = familyOf(seed),
      s = e.startFamily(options, root),
      plan = policyOf('골고루')
    let last = null
    for (let g = 0; g < 6000 && s.turn < 84; g++) {
      const it = e.current(s)
      const before = s.affair && e.affairs[s.affair.id].within === 'class' ? { id: s.affair.id, weeks: s.affair.weeks } : null
      const shut = e.isVacation(s)
      if (it) {
        e.autoItem(s, it, plan)
        continue
      }
      e.weekTick(s)
      if (before && !s.affair) {
        ends++
        if (shut) last = before
      }
    }
    assert(!last || last.weeks >= 28, last?.id)
  }
})
// 새 그림이 오기 전에도 돌게, 그림이 하나도 없는 집과 다 있는 집을 같이 본다.
const castingRoom = () => {
  const room = createContext({})
  runInContext(codeOf('casting.js'), room)
  return room.casting
}
test('그림: 새 그림이 없으면 장소는 지금 것 그대로이고, 등록되면 글에 맞는 칸으로 바뀐다', () => {
  const c = castingRoom(),
    none = () => false,
    all = () => true,
    o = { month: 6, turn: 70, seed: 3 }
  for (const [place, text, cell] of [
    ['dinner', '치킨을 시켜서 셋이 먹었다.', 'meals:2'],
    ['dinner', '남은 피자가 두 조각이다.', 'meals:3'],
    ['dinner', '갈비찜을 했다.', 'meals:1'],
    ['dinner', '생일이라 케이크에 초를 꽂았다.', 'meals:6'],
    ['moms', '창가에서 커피를 마시며 한참 얘기했다.', 'moments11:5'],
  ]) {
    assert.equal(c.placeOf({ place, text }, o, all), cell, text)
    assert.equal(c.placeOf({ place, text }, o, none), place, text)
  }
  const fruit = (month) => c.placeOf({ place: 'kitchen', text: '둘이 앉아서 귤을 까먹었다.' }, { ...o, month }, all)
  assert.equal(fruit(1), 'moments11:7')
  assert(!/moments11:7|meals:9/.test(fruit(7)))
  for (const key of ['door', 'kitchen', 'living', 'desk', 'shutDoor']) assert(!c.viewOf(key, { text: '비가 온다.', light: 'rain' }, o, none), key)
  // 발밑과 키를 맞추는 셈이 학년마다 있어야 한다. 5~8번 칸은 아들이다.
  for (let y = 2; y < 13; y++)
    for (const girl of [0, 1]) {
      const then = c.bodyOf(y, girl)
      assert(then.tall > 0.55 && then.tall < 0.8 && then.cell >= 0 && then.cell < 8, `${y}`)
      if (!then.still) assert(then.sheet.startsWith(girl ? 'mini-girl' : 'mini-boy'), `${y}`)
      if (then.sheet === 'grow') assert.equal(then.cell > 3, !girl)
    }
  // 초6은 아직 교복을 안 입는다.
  for (const girl of [0, 1]) assert.equal(c.bodyOf(3, girl).sheet, girl ? 'mini-girl1' : 'mini-boy1')
})
test('그림: 큰일의 세로 그림 표에는 있는 큰일만 있고, 칸은 여덟을 다 쓴다', () => {
  const c = castingRoom(),
    cells = new Set()
  for (const id of Object.keys(c.troubles)) assert(e.affairs[id], `없는 큰일 ${id}`)
  for (const id of Object.keys(e.affairs)) if (c.troubleOf(id)) cells.add(c.troubleOf(id))
  assert.equal(cells.size, 8)
  assert.equal(c.troubleOf('없는 일'), 0)
})
// ── 시험 두 장면(examday.js) ──
test('시험 장면: 전날 밤에 선을 넘긴 과목은 등급이 오르고 고등학교 학기 점수에도 남는다', () => {
  let crossed = 0
  for (let seed = 1; seed <= 24; seed++) {
    const s = at(97, seed)
    // 고등학생답게 키워 놓고 본다. 초5 점수 그대로면 거의 다 맨 아래 등급이라 넘을 선이 없다.
    for (const k of e.skills) s[k] = 74 + (seed % 8)
    const plain = copy(s),
      name = e.examName(s)
    s.queue = [{ kind: 'eve', week: 0 }]
    e.autoExamDay(s, s.queue[0], { exam: () => String(seed % 5) })
    const k = s.eve.sub,
      now = e.sitExam(s, name).rows[k],
      was = e.sitExam(plain, name).rows[k]
    assert(s.eve.add >= 2 && s.eve.add <= 5, '더 나오는 몫 ' + s.eve.add)
    assert(now.score >= was.score && now.band <= was.band, `${was.score}점 ${was.band} → ${now.score}점 ${now.band}`)
    if (now.band < was.band) crossed++
    const line = e.gradeLines(s, k, name)[now.band - 1]
    if (now.band < was.band) assert(now.score >= line.at, `${now.score}점인데 ${line.name}은 ${line.at}점부터다`)
    assert.equal(s.marksLog.at(-1).rows[k].plus ?? now.plus, s.eve.add, '번 점수를 적어 둔다')
  }
  assert(crossed > 0, '스물네 집 가운데 한 집은 넘는다')
})
test('시험 장면: 점수를 보기 전의 한마디는 한 번만 값을 치르고, 짐작은 정보와 성향을 알수록 잘 맞는다', () => {
  const rate = (info) => {
    let hit = 0
    for (let seed = 1; seed <= 60; seed++) {
      const s = at(85, seed)
      s.정보 = info
      const rows = e.skills.slice(0, 5).map((sub) => ({ sub, score: 70, diff: 2, avg: 60 })),
        item = { kind: 'marks', slip: { name: '시험', turn: 85, rows, mean: 70, avg: 60, diff: 2 } }
      s.bet = null
      e.autoExamDay(s, item, { exam: () => 'guess' })
      const { guess, out } = s.examDay
      assert(Math.abs(guess - 70) <= 8, '짐작 ' + guess)
      assert.equal(out.how, Math.abs(guess - 70) <= 3 ? 'hit' : guess > 70 ? 'high' : 'low')
      const once = JSON.stringify(s)
      e.autoExamDay(s, copy(item), { exam: () => 'chicken' })
      assert.equal(JSON.stringify(s), once, '한 번 한 말은 다시 못 바꾼다')
      if (out.how === 'hit') hit++
    }
    return hit
  }
  const [low, high] = [rate(0), rate(100)]
  assert(high > low && low > 15, `모르는 집 ${low}번, 잘 아는 집 ${high}번`)
})
test('큰일의 답: 까닭을 둘 알기 전에는 커질지 잦아들지를 알려 주지 않고, 알고 나면 보기마다 맞게 알려 준다', () => {
  const s = e.startFamily({}, 77)
  s.turn = 40
  const [id, def] = Object.entries(e.affairs).find(([key, d]) => d.beats?.length && !['separate'].includes(key) && e.storyOf(d.beats[0].id).pick.some((p) => p.heat))
  const item = { kind: 'story', id: def.beats[0].id, week: s.week, affair: true }
  s.queue = [item]
  s.affair = { id, from: e.weekNo(s) - 6, last: e.weekNo(s) - 3, heat: 50, peak: 60, step: 0, clues: ['하나'] }
  const blind = e.openStory(s, item)
  assert(blind.picks.every((p) => !p.heatShown))
  assert.equal(blind.dig.have, 1)
  s.affair.clues.push('둘')
  s.affair.known = true
  const wise = e.openStory(s, item)
  assert(wise.picks.every((p) => p.heatShown) && wise.dig.known)
})
test('결과의 크기: 작은 것, 보통, 큰 것이 정한 데서 갈리고 위험한 데서 벗어난 날은 크다', () => {
  const s = e.startFamily({}, 78)
  Object.assign(s, { 신뢰: 60, 스트레스: 40, 피로: 40 })
  const size = (moved, more = {}) => e.resultSize(s, { moved, ...more })
  assert.equal(size([['신뢰', 7]]), 'small')
  assert.equal(size([['신뢰', 8]]), 'mid')
  assert.equal(size([['신뢰', -15]]), 'big')
  assert.equal(size([['신뢰', 2]], { affair: { over: 'good' } }), 'big')
  s.스트레스 = 66
  assert.equal(size([['스트레스', -6]]), 'big')
  s.스트레스 = 74
  assert.equal(size([['스트레스', -6]]), 'small')
})
test('승부수: 화면에 적은 확률이 셈에 쓰는 확률이고, 아이를 아는 만큼 잘 통하고, 껐다 켜도 같다', () => {
  const host = [...e.storyBook().all.values()].find((x) => x.id === 's-pen') || [...e.storyBook().all.values()].find((x) => x.mine && x.pick.length > 2),
    row = { over: 1, say: '다 쓴 볼펜을 액자에 넣어 건다', mark: '웃기', ask: '{아이}이/가 액자를 들여다봤다.', win: { fx: '신뢰+9 의욕+5', then: '웃었다.' }, lose: { fx: '신뢰-4 의욕-2', then: '뒤집어 놨다.' } },
    book = e.dares ?? (globalThis.dares ||= {}),
    had = book[host.id]
  book[host.id] = row
  try {
    const odds = (known, trust) => {
      let won = 0
      const all = 400
      let said = 0
      for (let seed = 0; seed < all; seed++) {
        const s = e.startFamily({}, 900 + seed),
          item = { kind: 'story', id: host.id, week: 0 }
        Object.assign(s, { turn: 40, queue: [item], 신뢰: trust })
        s.known = known ? { 웃기: known } : {}
        const v = e.openStory(s, item),
          p = v.picks.find((x) => x.dare)
        assert(p, '승부수가 안 보인다')
        said = p.dare.n
        const twin = copy(s),
          r = e.choose(s, item, p.i)
        assert.equal(e.choose(twin, twin.queue[0], p.i).dare.won, r.dare.won)
        assert.equal(r.moved.find(([k]) => k === '신뢰')[1] > 0, r.dare.won)
        won += r.dare.won
      }
      assert(Math.abs(said - (won / all) * 100) < 8, `적은 확률 ${said}, 통한 몫 ${(won / all) * 100}`)
      return said
    }
    assert.equal(odds(0, 50), 45)
    assert.equal(odds(1, 70), 80)
    assert.equal(odds(-1, 30), 20)
  } finally {
    if (had) book[host.id] = had
    else delete book[host.id]
  }
})
const giftPicksOf = () => e.giftPicks
test('힘: 시킨 저녁이 쌓이면 단계가 오르고 피곤함과 시험이 달라지고, 옛 저장도 열린다', () => {
  const months = (n, board) => Array.from({ length: n }, (_, i) => ({ turn: 24 + i, board: [...board, 'rest', 'rest', 'rest', 'rest', 'rest', 'rest'].slice(0, 7) })),
    s = at(60)
  // 힘이 생기기 전의 저장에는 칸이 없다
  delete s.gifts
  delete s.giftSeen
  s.history = months(8, ['hobby:3'])
  assert.equal(gifts.level(s, 'run'), 0)
  s.history = months(9, ['hobby:3'])
  assert.equal(gifts.count(s, 3), 36)
  assert.equal(gifts.level(s, 'run'), 1)
  const tired = gifts.push(s, '피로')
  s.history = months(24, ['hobby:3', 'hobby:4'])
  assert.equal(gifts.level(s, 'run'), 2)
  assert(gifts.push(s, '피로') < tired && tired < 0)
  assert(gifts.exam(s, 0) > 0 && gifts.exam(s, 2) === 0)
  // 시험에서 더 나온 점수의 절반이 고등학교 성적표에도 남는다
  const term = (z) => {
      const { rows } = e.recordTerm(z)
      return rows[0].score + rows[3].score
    },
    strong = Object.assign(at(88), { history: structuredClone(s.history), gifts: { read: 'a' } }),
    plain = Object.assign(structuredClone(strong), { history: [] })
  assert(term(strong) > term(plain), '성적표에 힘이 안 남는다')
  // 공부만 시킨 집은 얻는 것도 잃는 것도 없다
  s.history = months(24, ['academy:1', 'self:0', 'tutor:2'])
  for (const k of ['피로', '스트레스', '열정', '친구', '집중']) assert.equal(gifts.push(s, k) + 0, 0)
  assert.equal(gifts.tasks(s, 60).length, 0)
})
test('힘: 계절마다 고른 취미가 남고, 두 단계가 되면 어디에 쓸지 한 번만 묻는다', () => {
  const s = at(48),
    board = ['hobby:5', 'hobby:5', 'academy:1', 'rest', 'rest', 'rest', 'family']
  s.history = Array.from({ length: 24 }, (_, i) => ({ turn: 24 + i, board }))
  e.setSeason(s, { ...policyOf('골고루').season(s), board: [...board], hobby: 5 })
  assert.equal(s.hobbyPick, 5)
  assert.equal(e.favoriteHobby(s), 5)
  const ask = [49, 50, 51].flatMap((turn) => gifts.tasks(Object.assign(s, { turn }), turn))
  assert(ask.length > 0)
  const item = { kind: 'gift', week: 1 }
  s.queue = [item]
  const view = gifts.open(s, item)
  assert.equal(view.picks?.length ?? 2, 2)
  gifts.settle(s, item, 'b')
  assert.equal(s.gifts.make, 'b')
  assert.equal(gifts.tasks(s, s.turn).length, 0)
})
test('힘: 아이가 나서는 보기는 힘이 있는 집에서 내가 고를 때만 나온다', () => {
  for (const [id, book] of Object.entries(giftPicksOf()))
    for (const [key, p] of Object.entries(book)) {
      const story = e.storyBook().all.get(id),
        s = at(60),
        hobby = gifts.kinds[key].hobby
      assert(story?.pick[p.over], id)
      s.history = []
      assert(!e.picksOf(s, story).some((x) => x.gift), id)
      s.history = Array.from({ length: 36 }, (_, i) => ({ turn: 24 + i, board: ['hobby:' + hobby, 'hobby:' + hobby, 'rest', 'rest', 'rest', 'rest', 'rest'] }))
      const mine = e.picksOf(s, story)
      assert.equal(mine.length, Math.max(story.pick.length, mine.length))
      if (!p.if || p.if(s)) assert.equal(mine[p.over].gift?.key, key, id)
      assert(!e.picksOf(s, story, 'partner').some((x) => x.gift), id)
    }
})
test('부탁: 3월에 세 장, 별 하나. 작년보다 한 걸음 위이고, 해내면 한 번만 좋아지고 못 해내도 깎이지 않는다', () => {
  const { asks, askTalk } = globalThis
  for (let i = 0; i < 6; i++) {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed),
      met = []
    for (let n = 0; n < 4000 && s.turn < 118; n++) {
      const item = e.current(s)
      if (!item) {
        e.weekTick(s)
        continue
      }
      if (item.kind === 'asks') {
        const list = asks.offers(s)
        met.push(s.turn)
        assert(list.length >= 2, `${s.turn}: ${list.length}장`)
        // 한 사람에 한 장이고, 두 장이 같은 것을 보지 않는다
        assert.equal(new Set(list.map((r) => r.who)).size, list.length)
        assert.equal(new Set(list.map((r) => asks.kinds[r.key].about)).size, list.length)
        for (const r of list) {
          // 횟수로 세는 것은 늘 작년보다 위다. 중1과 고1은 새로 센다. 선이 있는 것은 선을 집마다 옮겨서 맞춘다.
          assert(!['table', 'hobby', 'us', 'black'].includes(r.key) || r.was == null || r.need > r.was || [4, 7].includes(e.year(s)), `${r.key} 작년 ${r.was}, 올해 ${r.need}`)
          assert([1, 2, 3].includes(r.lv) && askTalk.level(r), r.key)
          for (const text of [askTalk.memo(s, r), askTalk.rule(s, r), askTalk.name(s, r)]) assert.deepEqual(flaws(text), [], text)
        }
      }
      const before = s.asks?.done ? null : s.asks
      e.autoItem(s, item, policyOf('골고루'))
      if (item.kind === 'asks') assert(s.asks !== before && !s.queue.includes(item))
    }
    // 초5는 4월, 그 뒤로는 해마다 3월에 한 번이다
    same(met, [25, 36, 48, 60, 72, 84, 96, 108])
    assert.equal(s.askLog.length, 7)
  }
  const s = at(48)
  asks.take(s, 0)
  s.turn = 59
  s.history = []
  const keep = ['신뢰', '열정', '부부', '성실'].map((k) => s[k]),
    done = asks.settle(s)
  if (done.every((r) => !r.ok)) same(['신뢰', '열정', '부부', '성실'].map((k) => s[k]), keep)
  const once = JSON.stringify(s)
  assert.equal(asks.settle(s), done)
  assert.equal(JSON.stringify(s), once)
  // 부탁이 생기기 전의 저장도 그대로 간다
  const old = at(59)
  for (const k of ['asks', 'askLog', 'klass', 'door']) delete old[k]
  asks.month(old)
  assert.equal(asks.now(old), null)
  assert.equal(asks.thanks(old), '')
})
test('부탁: 세 장의 어려움과 상이 다르고, 잊고 살면 셋에 하나쯤만 채워진다', () => {
  const { asks } = globalThis
  let years = 0,
    mixed = 0,
    all = 0,
    met = 0
  for (let i = 10; i < 16; i++) {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed)
    for (let n = 0; n < 4000 && s.turn < 118; n++) {
      const item = e.current(s)
      item ? e.autoItem(s, item, policyOf('골고루')) : e.weekTick(s)
      if (item?.kind === 'asks') {
        years++
        mixed += new Set(s.asks.list.map((r) => r.lv)).size === s.asks.list.length
      }
    }
    for (const r of s.askLog.flatMap((y) => y.list)) {
      all++
      met += r.ok
    }
  }
  assert(mixed / years > 0.75, `어려움이 서로 다른 해 ${mixed}/${years}`)
  assert(met / all > 0.12 && met / all < 0.52, `잊고 살아도 채운 부탁 ${met}/${all}`)
  const s = at(48),
    sizeOf = (fx) => e.readEffects(fx).reduce((n, [, v]) => n + v, 0)
  for (const who of asks.people) for (const lv of [1, 2]) assert(sizeOf(asks.giftOf(s, who, true, lv)) < sizeOf(asks.giftOf(s, who, true, lv + 1)))
})
test('부탁: 마감 직전에도 월별 조건과 달성한 개월 수를 구분하고 현강과 줄여 준 목표를 센다', () => {
  const { asks, askTalk } = globalThis
  const rows = {
    light: '학원·과외 주 2회 이하', rest: '쉬는 저녁 주 2회 이상',
    drive: '의욕 56 이상', bond: '부부 사이 56 이상', tired: '피곤함 56 미만', stress: '스트레스 56 미만',
    us: '우리 둘을 챙긴다', black: '월말 잔액 0원 이상', even: '지난달만큼 남기기',
  }
  for (const [key, name] of Object.entries(rows)) {
    const r = { key, need: 7, per: 2, line: 56, lv: 1 }
    for (const left of [1, 2, 4]) {
      const s = at(60 - left)
      const info = { left, state: left === 1 ? 'tight' : 'on', got: 6, more: 1 }
      const { text, brief } = askTalk.now(s, r, info)
      assert(brief.includes(name) && brief.includes('6/7개월'), brief)
      assert.equal(askTalk.strip(s, r, info), text)
      assert(!/한 달 더|달 안에|undefined|[{}]/.test(brief + text), text)
      assert.match(text, left === 1 ? /이번 달/ : /2월까지/)
      const cut = askTalk.now(s, r, { ...info, cut: 5, got: 4, state: 'cut' })
      assert.match(cut.brief, /4\/5개월/)
      assert.match(cut.text, /목표를 줄였어요/)
    }
    if (asks.kinds[key].field) {
      const hit = (n) => asks.kinds[key].each({ [key]: n }, r)
      assert.equal(hit(56), name.endsWith('이상'))
      assert.equal(hit(55), name.endsWith('미만'))
    }
  }
  const s = at(116), r = { key: 'light', need: 7, per: 2, lv: 1 }
  const { text, brief } = askTalk.now(s, r, { left: 2, state: 'on', got: 6, more: 1 })
  assert.match(text, /1월까지/)
  for (const t of [brief, askTalk.goal(s, r), askTalk.rule(s, r)]) assert.match(t, /학원·과외·현강/)
  assert(!asks.kinds.light.each({ board: ['academy:1', 'tutor:2', 'live:1'] }, r))
  assert(asks.kinds.light.each({ board: ['academy:1', 'tutor:2', 'online:1'] }, r))
  for (const key of ['hobby', 'table']) {
    const at = askTalk.now(s, { key, need: 60 }, { left: 1, state: 'on', got: 32, more: 28 })
    assert.match(at.brief, /32\/60번 · 1월까지/)
    assert.match(at.text, /주 7번/)
  }
})
test('부탁: 다 채워도 목표가 늘지 않는다. 계속 하던 집은 학년 말에 덤을 받는다', () => {
  const { asks, askTalk } = globalThis
  const s = at(25, 1, { mom: true })
  s.history = []
  s.papers = []
  const row = { who: 'child', key: 'hobby', need: 48, lv: 1 }
  asks.take(s, 0, [row])
  assert.match(askTalk.why(s, row), /엄마 가르쳐 줄게/)
  for (let t = 24; t < 36; t++) {
    s.turn = t
    s.history.push({ turn: t, board: ['hobby:3', 'hobby:3', 'rest', 'rest', 'rest', 'rest', 'family'] })
    asks.month(s)
    if (t === 29) {
      const a = asks.now(copy(s))
      assert.equal(a.got, row.need)
      assert.equal(a.more, 0)
      assert.equal(a.state, 'done')
      assert(!a.hot)
      assert.equal(s.asks.up, 96)
      assert.match(a.brief, /약속 지켰어요/)
      assert.doesNotMatch(a.brief + asks.strip(s), /더 하면|지켜야|주에 저녁|남았고/)
      assert.equal(asks.tag(s, 'dir', 'like'), '')
      const paper = s.papers.find((p) => /다 채웠다/.test(p.title))
      assert.match(paper.text, /손등/)
      assert.doesNotMatch(paper.text, /더 하면|더 해|더 부탁/)
    }
  }
  assert.equal(s.papers.filter((p) => /다 채웠다/.test(p.title)).length, 1)
  const [done] = asks.settle(s)
  assert(done.ok && done.far === 96 && done.sub === 3)
  assert.match(askTalk.said(s, done), /운동 96번.*엄마도 배울래/)
  assert.deepEqual(asks.settle(s), [done])
  assert.doesNotMatch(askTalk.fact(s, { ...done, got: 60, far: null }), /모자라|더 하기로/)
  s.turn = 36
  s.hobbyPick = 5
  assert.match(asks.thanks(copy(s)), /운동 배울 거면.*떡볶이/)
  delete s.askLog.at(-1).list[0].sub
  assert.doesNotMatch(asks.thanks(copy(s)), /운동|그림|배울 거면/)
  s.askLog.at(-1).list[0].ok = false
  assert.equal(asks.thanks(s), '')
})
test('부탁: 저축과 과목은 중간에 넘겼어도 마감 때 다시 본다. 고3은 수능 때의 실력으로 닫는다', () => {
  const { asks } = globalThis
  for (const key of ['save', 'subject']) {
    const money = key === 'save', field = money ? '현금' : e.skills[0], s = at(51)
    s.monthStart = s.현금
    s.papers = []
    asks.take(s, 0, [{ key, who: money ? 'partner' : 'teacher', sub: 0, need: money ? 50 : 4, lv: 1 }])
    const before = s[field]
    s[field] += money ? 55 : 5
    asks.month(s)
    assert(s.asks.up)
    const paper = s.papers[0]
    assert.match(paper.text, money ? /55만 원/ : /국어.*5점/)
    assert.deepEqual(flaws(paper.text), [])
    assert.doesNotMatch(paper.title + paper.text, /다 채웠|다 했|다 해|이번 상은/)
    assert.match(asks.now(s).brief, /2월까지 유지/)
    const kept = copy(s)
    s[field] = before
    assert(asks.now(s).more > 0)
    assert(!asks.settle(s)[0].ok)
    assert(asks.settle(kept)[0].ok)
  }
  const s = at(116)
  asks.take(s, 0, [{ key: 'subject', who: 'teacher', sub: 0, need: 4, lv: 1 }])
  s.국어 += 5
  asks.month(s)
  s.국어 -= 10
  assert.equal(asks.now(s).state, 'done')
  assert(asks.settle(s)[0].ok)
})
test('부탁: 운동과 그림을 따로 세고 앞서던 취미가 바뀔 때도 남은 횟수가 맞는다', () => {
  const { asks } = globalThis
  const board = (k, n) => [...Array(n).fill('hobby:' + k), ...Array(7 - n).fill('rest')]
  const s = at(58)
  s.week = 1
  s.history = Array.from({ length: 10 }, (_, i) => ({ turn: 48 + i, board: board(3, 1) }))
  asks.take(s, 0, [{ key: 'hobby', who: 'child', lv: 1, need: 48 }])
  s.hobbyPick = 5
  assert.equal(asks.tag(s, 'dir', 'like'), '')
  s.hobbyPick = 3
  assert.match(asks.tag(s, 'dir', 'like'), /같은 취미/)
  for (const [k, n, short] of [[5, 1, true], [3, 1, false], [5, 6, false]]) {
    const z = copy(s)
    z.board = board(k, n)
    const line = asks.line(z)
    assert.match(line.why, short ? /8번 모자라요/ : /2월까지 채워요/)
    for (; z.turn < 60; z.turn++) z.history.push({ turn: z.turn, board: z.board })
    z.turn = 59
    assert.equal(asks.settle(z)[0].ok, !short)
  }
})
test('부탁: 다 채우면 한 걸음 더, 못 채우게 되면 줄여 준다. 막바지에는 그 사람이 말하고, 예전 저장도 이어진다', () => {
  const { asks, askTalk } = globalThis
  // 가족 저녁을 일주일에 몇 번씩 넣은 집
  const run = (nights, need, until = 60, more = {}) => {
    const s = at(48),
      said = []
    Object.assign(s, { history: [], record: [], queue: [], papers: [], hush: 0 }, more)
    s.asks = { y: 4, star: 0, from: { cash: s.현금, skills: e.skills.map((k) => s[k]) }, list: [{ who: 'child', key: 'table', need, lv: 2 }] }
    for (; s.turn < until; s.turn++) {
      s.week = 1
      const line = asks.line(s)
      if (line) {
        assert.deepEqual(flaws(line.text + ' ' + line.why), [], line.text)
        said.push(line)
      }
      s.board = [...Array(nights(s.turn)).fill('family'), ...Array(7 - nights(s.turn)).fill('rest')]
      s.history.push({ turn: s.turn, board: s.board, role: 'near', cash: 0 })
      asks.month(s)
      const now = asks.now(s)
      if (now) for (const text of [now.text, asks.strip(s) || '-', now.brief || '-']) assert.deepEqual(flaws(text), [], text)
      if (s.turn === 59) break
    }
    return { s, said }
  }
  const good = run(() => 2, 60).s
  assert(good.asks.up > 60 && good.papers.some((p) => /다 채웠다/.test(p.title)))
  assert(good.asks.done[0].ok && good.asks.done[0].up)
  const close = run((t) => (t < 56 ? 1 : 2), 48).said
  assert(close.length >= 1 && close.every((l) => l.act === 'ask' && l.why.includes('/48번')))
  const short = run(() => 1, 60).said
  assert(short.some((l) => /모자/.test(l.text + l.why)), short.map((l) => l.text).join(' / '))
  // 별을 못 채우게 된 해. 학원 줄이기를 일곱 달 놓쳤다.
  const s = at(48)
  Object.assign(s, { history: [], record: [], papers: [] })
  s.asks = { y: 4, star: 0, from: { cash: 0, skills: [] }, list: [{ who: 'child', key: 'light', per: 1, need: 8, lv: 3 }] }
  for (; s.turn < 60; s.turn++) {
    s.board = s.turn < 53 ? Array(7).fill('academy:1') : Array(7).fill('rest')
    s.history.push({ turn: s.turn, board: s.board, role: 'near', cash: 0 })
    asks.month(s)
    if (s.turn === 59) break
  }
  assert(s.asks.cut < 8 && s.asks.done[0].half && !s.asks.done[0].ok && s.asks.done[0].moved)
  assert.deepEqual(flaws(askTalk.fact(s, s.asks.done[0])), [])
  const [adjusted] = s.asks.done
  assert.match(askTalk.said(s, adjusted), /동그라미/)
  assert.match(askTalk.closing(s, [adjusted]), /한 장을 해냈다.*줄인 만큼 해냈다/)
  assert.doesNotMatch(askTalk.closing(s, [adjusted]), /못 채웠다|저녁 수업 끝나면/)
  assert.equal(asks.record(s)[0].list[0].half, true)
  const saved = copy(s)
  saved.turn++
  assert.match(asks.thanks(saved), /동그라미/)
  const before = [s.신뢰, s.열정, s.askLog.length]
  assert.deepEqual(asks.settle(s), [adjusted])
  assert.deepEqual([s.신뢰, s.열정, s.askLog.length], before)
  // 예전 쪽지에만 적힌 결과는 그 학년의 같은 별에만 돌려준다.
  delete saved.askLog[0].list[0].half
  const restored = e.mendSave(copy(saved))
  assert.equal(asks.record(restored)[0].list[0].half, true)
  assert.match(asks.thanks(restored), /동그라미/)
  for (const change of ['학년', '받은 횟수', '자료 없음']) {
    const old = copy(saved)
    if (change === '학년') old.askLog[0].y--
    if (change === '받은 횟수') old.askLog[0].list[0].got--
    if (change === '자료 없음') delete old.asks
    assert(!asks.record(e.mendSave(old))[0].list[0].half)
  }
  // 어려움도 선도 없이 적힌 예전 부탁
  const old = at(50)
  old.asks = { y: 4, star: 0, told: 49, from: { cash: 0, skills: e.skills.map((k) => old[k]) }, list: [{ who: 'child', key: 'drive', need: 4 }, { who: 'teacher', key: 'stress', need: 5 }] }
  assert.deepEqual(flaws(asks.now(old).text), [])
  assert.deepEqual(flaws(askTalk.rule(old, old.asks.list[1])), [])
  old.turn = 59
  assert.equal(asks.settle(old).length, 2)
})
test('부탁: 처음 목표, 다시 정한 약속, 모자랐을 때를 세 사람의 말과 졸업 기록에서 구분한다', () => {
  const { asks, askTalk } = globalThis
  const proud = at(47)
  const reduced = { key: 'rest', who: 'teacher', need: 8, cut: 4, got: 4, half: true, ok: false }
  assert.equal(askTalk.fact(proud, reduced), '다시 정한 네 달을 다 채웠어요')
  assert.equal(askTalk.fact(proud, { ...reduced, got: 6 }), '네 달로 줄였는데 여섯 달이나 해냈어요')
  assert.equal(askTalk.fact(proud, { ...reduced, key: 'table', who: 'child', need: 60, cut: 36, got: 40 }), '36번으로 줄였는데 40번이나 해냈어요')
  proud.신뢰 = 70
  assert.match(askTalk.said(proud, reduced), /선생님, 저희 이제 동그라미죠/)
  proud.신뢰 = 69
  assert.doesNotMatch(askTalk.said(proud, reduced), /동그라미/)
  proud.신뢰 = 80
  proud.cruxMute = true
  assert.doesNotMatch(askTalk.said(proud, reduced), /동그라미/)
  for (const [who, key] of [['child', 'light'], ['partner', 'us'], ['teacher', 'rest']]) {
    for (const [got, ok, half] of [[3, false, false], [4, false, true], [5, false, true], [8, true, false]]) {
      const s = at(118)
      const row = { who, key, star: true, per: 1, need: 8, lv: 3 }
      const yes = key === 'us' ? 'us' : 'near'
      s.asks = { y: 9, star: 0, from: {}, list: [row], ...(!ok && { cut: 4 }) }
      s.history = Array.from({ length: 11 }, (_, i) => ({ turn: 108 + i, board: Array(7).fill(i < got ? 'rest' : 'academy:1'), role: i < got ? yes : 'near' }))
      s.record = []
      s.papers = []
      asks.month(s)
      const [end] = s.asks.done
      const text = s.papers.find((p) => p.title === '올해의 부탁').text
      assert.equal(end.got, got)
      assert.equal(end.ok, ok)
      assert.equal(!!end.half, half)
      assert.equal(!!end.moved, ok || half)
      assert.equal(text.includes('줄인 만큼 해냈다'), half)
      assert.equal(text.includes('못 채웠다'), !ok && !half)
      assert.deepEqual(flaws(text + askTalk.fact(s, end)), [])
      const log = asks.record(s).at(-1).list[0]
      assert.equal(asks.fulfilled(log), ok || half)
      assert.equal(!!log.half, half)
    }
  }
})
test('부탁: 이미 고른 취미를 다시 고르자고 하지 않고, 함께 논 일과 연습한 일을 구분한다', () => {
  const { askTalk } = globalThis
  const s = at(25)
  const row = { key: 'hobby', who: 'child', got: 48, need: 48, ok: true }
  assert.doesNotMatch(askTalk.why(s, row), /하나 정할래/)
  for (const [i, re] of [/놀았어/, /실험/, /운동/, /책 읽은/, /만든 거/].entries()) {
    const done = { ...row, sub: i + 1 }
    assert.match(askTalk.said(s, done), re)
    assert.deepEqual(flaws(askTalk.said(s, done) + askTalk.thanks(s, done)), [])
  }
  assert.doesNotMatch(askTalk.said(s, row), /친구랑 놀기/)
  assert.match(askTalk.said(s, { ...row, got: 44, ok: false }), /아깝다/)
  assert.match(askTalk.said(s, { ...row, got: 0, ok: false }), /한 번도/)
})
test('다짐: 지킨 해마다 상이 커지고, 깨지면 그 상만 끊긴다. 학원 없는 집의 두 계절이 서로 다르다', () => {
  const { vows } = e,
    s = e.startFamily({ diff: 0 }, 91)
  vows.start(s, ['none', 'know'])
  const [none, know] = vows.mine(s)
  assert(/\+4$/.test(vows.prize(s, none)))
  for (const y of [2, 3]) {
    s.turn = y * 12 + 11
    s.papers = []
    vows.month(s)
    assert.equal(vows.years(s, none), y - 1)
    assert(s.papers.some((p) => p.kind === 'note') && s.papers.every((p) => !p.text || !flaws(p.text).length))
  }
  assert(/\+6$/.test(vows.prize(s, none)))
  s.turn = 60
  for (const [a, b] of [['study', 'balance']]) {
    const works = (dir) => e.planBoard(s, dir).filter((k) => /^(self|online|study)/.test(k)).length
    assert(works(a) >= works(b) + 2, works(a) + ' ' + works(b))
  }
  const keep = [s.신뢰, s.자율, s.현금]
  s.board = Array(7).fill('academy:1')
  vows.look(s)
  assert(none.broke && !vows.prize(s, none) && s.papers[0].years === 2 && s.papers[0].lost)
  same([s.신뢰, s.자율, s.현금], keep)
  // 햇수 칸이 없던 저장은 붙인 학년부터 센다
  delete know.years
  assert.equal(vows.years(s, know), 3)
})
test('반 배정: 학교가 안 바뀌는 해에만 있고, 단짝과 같은 반인 해에는 친구 사이가 가는 곳이 높다', () => {
  const { klass } = globalThis
  let same_ = 0,
    all = 0
  for (let seed = 1; seed <= 60; seed++)
    for (const y of [2, 3, 4, 5, 6, 7, 8, 9]) {
      const s = at(y * 12 + 11, seed),
        k = klass.deal(s)
      if (![2, 4, 5, 7, 8].includes(y)) {
        assert.equal(k, null)
        continue
      }
      assert.equal(klass.deal(s), k)
      assert(k.list.length <= 3 && new Set(k.list.map((r) => r.name)).size === k.list.length)
      for (const r of k.list) {
        assert.equal(r.same, r.cls === k.cls)
        assert.deepEqual(flaws(klass.say(s, r)), [])
      }
      assert.equal(klass.push(s), 0)
      s.turn++
      const buddy = klass.buddyIn(s)
      if (!buddy) continue
      all++
      same_ += buddy.same
      assert.equal(klass.push(s), buddy.same ? 4 : -3)
      s.turn += 12
      assert.equal(klass.push(s), 0)
    }
  assert(same_ / all > 0.33 && same_ / all < 0.57, `${same_} / ${all}`)
})
test('반 배정: 작년에 같은 반이던 단짝과 다른 반이던 단짝은 서로 다른 말을 한다', () => {
  const { klass } = globalThis
  for (const y of [5, 8]) {
    const kinds = new Set()
    for (let seed = 1; seed <= 32; seed++) {
      const s = at(y * 12 - 1, seed)
      const before = klass.deal(s).list.find((r) => r.who === 'buddy')
      assert.equal(before.wasSame, undefined)
      s.turn += 12
      const row = klass.deal(s).list.find((r) => r.who === 'buddy')
      assert.equal(row.wasSame, before.same)
      kinds.add([before.same, row.same].join('/'))
      const line = klass.say(s, row)
      assert.match(line, before.same ? row.same ? /지겨워/ : /숙제/ : row.same ? /안 뛰어가도/ : /건너갔거든/)
      const saved = e.mendSave(JSON.parse(JSON.stringify(s)))
      assert.equal(klass.say(saved, klass.deal(saved).list.find((r) => r.who === 'buddy')), line)
      saved.cruxMute = { until: s.turn + 1 }
      assert.doesNotMatch(klass.say(saved, row), /“|웃으면서/)
    }
    assert.equal(kinds.size, 4)
  }
  const home = at(59, 71)
  klass.deal(home).list.find((r) => r.who === 'buddy').name = '다른아이'
  home.turn = 71
  assert.equal(klass.deal(home).list.find((r) => r.who === 'buddy').wasSame, undefined)
  for (const same of [false, true]) {
    const lines = [35, 59, 95].map((t) => klass.say(at(t, 71), { who: 'buddy', same, cls: 2, name: '지우' }))
    assert.equal(new Set(lines).size, 3)
  }
})
test('다음 칸 코앞: 다섯 과목을 합쳐 4점 안일 때만 말하고, 그만큼 올리면 정말 그 칸이다', () => {
  let seen = 0
  for (let i = 0; i < 6; i++) {
    const { options, seed } = familyOf(i),
      s = e.fastForward(e.startFamily(options, seed), 30 + i * 13),
      near = e.nearOf(s)
    if (!near) continue
    seen++
    const z = { ...s, ...Object.fromEntries(e.skills.slice(0, 5).map((k) => [k, s[k] + near.gap / 5])) }
    assert(near.gap <= 4)
    assert.equal(e.rungs[e.rungOf(e.outlook(z).mid)][0], near.name)
  }
  const s = at(60)
  s.registered = 1
  assert.equal(e.nearOf(s), null)
  return `${seen}집`
})
test('이어질 장면: 저장에 잡힌 일만 말하고, 같은 달에는 같은 글이고, 한 번 쓴 글은 다시 안 쓴다', () => {
  const s = at(60, { affair: null, omen: null, affairPlan: [] }),
    due = { id: 'a-bus', turn: 62, from: { title: '중학교 배정', say: '정보', turn: 60 } }
  // 이 칸들이 생기기 전의 저장도 열린다
  delete s.teased
  delete s.half
  s.due = [due]
  const first = tease.after(s, {})
  assert(first && first === tease.after(s, {}))
  assert.equal(tease.of(s).id, 'a-bus')
  const row = tease.row(s)
  assert(row && row === tease.row(s))
  assert.equal(tease.last(s).id, 'a-bus')
  Object.assign(s, { turn: 63, due: [] })
  assert.notEqual(tease.of(s)?.id, 'a-bus')
  assert.equal(tease.last(s), null)
  // 무거운 큰일은 오기 전에 미리 비치지 않는다
  Object.assign(s, { turn: 60, teased: [], affairPlan: [{ id: 'left', turn: 61 }] })
  assert.notEqual(tease.of(s)?.src, 'plan')
  // 반만 한 말은 다 들을 때까지 그대로 있다
  const half = tease.half(s)
  assert(half.say && half.rest.length === 2 && tease.half(copy(s)).id === half.id)
  tease.heard(s)
  assert.equal(s.half, null)
  assert.notEqual(tease.half(s).id, half.id)
})
test('이어질 장면과 승부수의 글: 없는 이야기를 가리키지 않고, 이름이 다 채워지고, 줄거리가 안 끊긴다', () => {
  const s = at(70, { heart: { id: 'pal', from: 60, turn: 62, trust: 0, state: 'like', step: 2, note: '' } }),
    { due, affairs: big, hearts: love, days, halves } = e.soonLines,
    text = (where, t) => {
      const out = e.tell(s, typeof t === 'function' ? t(s) : t)
      assert(out && !/[{}]|undefined|NaN|[가-힣](이\/가|은\/는|을\/를)/.test(out), `${where}: ${out}`)
      assert(out.length < 130, `${where}: 글이 길다 ${out.length}`)
    },
    line = (where, row) => text(where, Array.isArray(row) ? row[0] : row)
  for (const [id, rows] of Object.entries(due)) {
    assert(e.storyOf(id), `없는 이야기 ${id}`)
    rows.forEach((row) => row && line(id, row))
  }
  for (const id of Object.keys(e.affairs)) line(id, big[id])
  for (const [id, row] of Object.entries(love)) line(id, row), assert(e.storyOf(id), id)
  for (const d of days) line(d.id, d.t)
  for (const h of halves) for (const t of [h.say, ...h.rest]) text(h.id, t)
  assert.equal(new Set(halves.map((h) => h.id)).size, halves.length)
  for (const [id, row] of Object.entries(e.dares)) {
    const old = e.storyOf(id)?.pick[row.over]
    assert(old, `승부수를 놓을 자리가 없다 ${id}`)
    for (const k of ['next', 'flag', 'trail']) assert.equal(row[k], old[k], `${id}: 바꾼 보기의 ${k} 가 빠졌다`)
    for (const t of [row.say, row.ask, row.win.then, row.lose.then]) text(id, t)
  }
})
test('고르기: 친구 넷의 갈림길은 언제나 멈추고, 고른 말이 결과 화면과 고3 단톡방에 남는다', () => {
  const { kinds, said, ends, roads, road, chat, four, tags } = e.paths
  for (const id of roads) assert(!e.canPass(e.storyOf(id)), id + ' 가 저절로 지나간다')
  const heard = new Set()
  for (let seed = 0; seed < 40; seed++) {
    const s = e.makeFamily({ girl: seed % 2 }, 300 + seed)
    for (const kind of four(s)) {
      const story = e.storyOf('r-' + kind)
      assert(e.tell(s, road(s, story.id)).includes(e.paths.nameOf(s, kind)[0]), kind)
      for (const [i, p] of story.pick.entries()) {
        const z = { ...s, area: 1, flags: Object.fromEntries(p.flag.split(' ').map((f) => [f, true])) },
          line = chat(z).find(([who]) => who === `{${tags[kind]}}`)[1]
        assert.equal(line, said[kind][i], kind + i)
        assert(!/[{}]|undefined/.test(e.tell(z, line)), line)
        heard.add(line)
      }
      // 갈림길을 못 만난 집은 간 곳만 듣는다.
      assert(['a', 'b'].some((side) => chat(s).some(([, t]) => t === ends[kind][side][0])))
    }
  }
  assert.equal(heard.size, kinds.length * 3)
  assert.equal(road(e.makeFamily({}, 1), 'r-class'), '')
})
test('고르기: 새 이야기가 많아도 졸업식은 어느 집이나 오고, 한 판에 멈추는 수는 290번을 안 넘는다', () => {
  for (const seed of [11, 12, 13]) {
    const s = e.startFamily({ girl: seed % 2 }, seed)
    let stops = 0
    for (let guard = 0; guard < 9000 && e.current(s)?.kind !== 'end'; guard++) {
      const item = e.current(s)
      if (!item) e.weekTick(s)
      else {
        if (!['yearend', 'grow'].includes(item.kind) && !e.passOf(s, item)) stops++
        e.autoItem(s, item)
      }
    }
    assert(s.seen['a-graduation'] != null && s.seen['e-graduation'] != null, '졸업식이 안 왔다 ' + seed)
    assert(stops > 170 && stops <= 290, `${seed}: ${stops}번`)
  }
})
test('해 보기: 자리를 빌린 보기(아이가 나서는 보기, 승부수)를 고르면 그 자리에 있던 보기의 뒷이야기와 약속이 따라오지 않는다', () => {
  // 고등학교 첫날 ‘친구 사귀면 데려와’를 골랐는데 두 주 뒤에 ‘담임 선생님께 전화를 드린다’를 골랐다고 나왔다.
  const borrowed = [
    ...Object.entries(e.giftPicks).flatMap(([id, book]) => Object.entries(book).map(([, p]) => [id, p])),
    ...Object.entries(e.dares),
  ].filter(([id, p]) => e.afterBook[id]?.[p.over])
  assert(borrowed.length > 8, String(borrowed.length))
  let tried = 0
  for (const [id, row] of borrowed) {
    for (let seed = 0; seed < 6; seed++) {
      const s = e.makeFamily({ girl: seed % 2 }, 500 + seed),
        item = { kind: 'story', id, week: s.week }
      // 취미를 넉넉히 한 집으로 만든다.
      s.history = Array.from({ length: 50 }, (_, t) => ({ turn: 24 + t, board: [1, 2, 3, 4, 5].map((k) => 'hobby:' + k) }))
      s.queue = [item]
      const i = e.openStory(s, item).picks.find((p) => (p.gift || p.dare) && !p.why)?.i
      if (i == null) continue
      e.choose(s, item, i)
      tried++
      assert(!(s.after || []).some((x) => x.id === id), id + ' 의 있던 보기 뒷이야기가 따라왔다')
      assert(!(s.rules || []).some((x) => x.id === id), id + ' 의 있던 보기 약속이 붙었다')
    }
  }
  assert(tried > 20, `${tried}번밖에 못 골라 봤다`)
})
// 박자: 고를 일이 비지도 몰리지도 않게 한다(calendar.js 의 keepPace, thinMonth)
test('박자: 고를 일이 다섯 주를 넘게 비지 않고, 한 판에 멈추는 수는 평균 275번, 많은 집도 295번을 안 넘는다', () => {
  const plain = new Set(['season', 'yearend', 'term', 'placement', 'asks', 'photo', 'end', 'notice'])
  let long = 0,
    all = 0
  // 이야기 하나만 더해도 집마다 열 번 넘게 갈린다. 셋만 보면 평균이 우연에 흔들려서 여섯 집을 본다.
  for (const i of [0, 1, 2, 3, 4, 5]) {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed),
      policy = e.autoPolicy(['balance', 'study', 'easy'][i % 3], { lent: null, pass: true })
    let last = e.weekNo(s),
      stops = 0
    for (let guard = 0; guard < 9000 && e.current(s)?.kind !== 'end'; guard++) {
      const item = e.current(s)
      if (!item) {
        e.weekTick(s)
        continue
      }
      // 단계가 오른 날은 읽을 글이 없고 한 번 누르면 끝난다. 몇 번 오는지는 아래 ‘자라는 단계’에서 따로 잰다.
      if (!e.passOf(s, item) && !['yearend', 'receipt', 'talk', 'grow'].includes(item.kind)) {
        stops++
        if (!plain.has(item.kind)) {
          const empty = e.weekNo(s) - last - 1
          assert(empty <= 6 || s.turn >= 116, `${e.stamp(s)}: 고를 일이 ${empty}주 비었다`)
          long += empty > 4 && s.turn < 116
          last = e.weekNo(s)
        }
      }
      e.autoItem(s, item, policy)
    }
    // 집에 따라 열 번쯤은 오르내린다.
    assert(stops > 190 && stops <= 295, `${seed}: ${stops}번`)
    all += stops
  }
  assert(all / 6 <= 275, `평균 ${all / 6}번`)
  assert(long <= 4, `네 주를 넘게 빈 곳이 ${long}군데`)
})
test('자라는 단계: 첫 달에 처음 오르고, 네 달을 넘게 비지 않고, 졸업까지 쉰 번에서 여든 번 오른다', () => {
  for (const i of [0, 1, 2]) {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed),
      policy = e.autoPolicy(['balance', 'study', 'easy'][i], { lent: null, pass: true }),
      ups = []
    for (let guard = 0; guard < 9000 && s.turn < 116; guard++) {
      const item = e.current(s)
      if (!item) {
        const { lv, xp } = s.grow
        e.weekTick(s)
        assert(s.grow.lv === lv && s.grow.xp > xp, '한 주를 보내면 경험치가 는다')
        continue
      }
      const { lv } = s.grow
      e.autoItem(s, item, policy)
      if (item.kind !== 'grow') continue
      assert.equal(s.grow.lv, lv + 1)
      ups.push(e.weekNo(s))
    }
    const gaps = ups.slice(1).map((w, n) => w - ups[n])
    assert(ups[0] - e.START * 4 <= 4, `${seed}: 첫 단계가 ${ups[0] - e.START * 4}주째`)
    assert(ups.length >= 50 && ups.length <= 80, `${seed}: ${ups.length}번`)
    assert(Math.max(...gaps) <= 16, `${seed}: ${Math.max(...gaps)}주 동안 안 올랐다`)
    assert(Object.entries(s.grow.kept).every(([id, n]) => grow.book[id].rank === 3 || n <= 3), '같은 카드는 세 번까지다')
  }
})
test('자라는 단계: 셋은 서로 다르고 다시 열어도 같으며, 아이가 바라는 것을 고르면 의욕과 사이가 더 오른다', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const s = at(40 + seed * 5, seed)
    s.grow = { lv: seed * 4, xp: grow.need(seed * 4) + 5, run: 0, kept: {} }
    const z = copy(s),
      item = { kind: 'grow', week: s.week },
      v = grow.open(s, item)
    assert.equal(new Set(v.cards.map((c) => c.id)).size, 3)
    same(grow.open(z, { kind: 'grow', week: z.week }).cards, v.cards)
    assert(v.cards.every((c) => (c.rank === 3) === v.grown), '큰 카드는 화분이 바뀌는 날에만 나온다')
    s.신뢰 = s.열정 = 50
    s.queue = [item]
    const r = grow.take(s, item, v.wish)
    assert(r.wished && s.신뢰 > 50 && s.열정 > 50 && !s.queue.includes(item))
    assert.equal(s.grow.xp, 5)
  }
})
test('자라는 단계: 잘 풀린 선택이 이어지면 더 쌓이고, 그르친 날에는 끊긴다', () => {
  const s = at(40, 3),
    got = [1, 2, 3, 4].map(() => grow.deed(s, [['신뢰', 6]]))
  assert(got[3] > got[0] && s.grow.run === 4)
  grow.deed(s, [['피로', 6]])
  assert.equal(s.grow.run, 0)
  const old = copy(s)
  delete old.grow
  e.mendSave(old)
  assert(old.grow.lv > 5, '이 칸이 없던 저장도 산 만큼은 자라 있다')
})
test('고등학교의 위기: 다섯이 저마다 세 갈래로 끝나고, 들은 말에 맞게 골라야 풀리고, 못 막은 손해가 남는다', () => {
  for (const [id, turn] of Object.entries({ report: 89, quit: 102, paper: 102, empty: 105, pair: 110 }))
    for (const want of ['good', 'scar', 'lost']) {
      const s = e.makeFamily({ girl: 1, mom: 1, name: '하린', diff: 1 }, 71)
      s.turn = turn
      s.board = e.planBoard(s, 'balance')
      e.issueMonth(s)
      s.goal = { id: e.goalOf(s), turn: 90 }
      s.crux = { id, step: 1, from: e.weekNo(s), at: e.weekNo(s), how: [], score: 0, k: 1, told: null }
      const right = e.crux.side(s, id),
        play = (step, i) => {
          const item = { kind: 'story', id: `hx-${id}-${step}`, week: s.week, mine: true }
          s.queue = [item]
          return e.choose(s, item, i)
        }
      for (let step = 1; step < 5; step++) {
        const pick = e.storyOf(`hx-${id}-${step}`).pick,
          by = pick.map((_, i) => i).sort((a, b) => pick[b].n - pick[a].n)
        assert(play(step, want === 'good' ? by[0] : by[2]), id + step)
      }
      const r = play(5, want === 'lost' ? 1 - right : right)
      assert.equal(r.moved.find(([k]) => k === '신뢰')[1] > 0, want !== 'lost', id + ' 갈림길')
      assert.equal(s.crux.end, want, id)
      assert(play(want, 0))
      assert.equal(s.crux, null)
      assert.equal(s.cruxes[id].end, want)
      assert(e.crux.echo(s, false))
      e.crux.tick(s)
      if (want === 'lost') {
        s.turn = 114
        if (id === 'quit') assert(e.colleges.filter((c) => c.recommended).every((c) => e.canApply(s, c.id, [])))
        if (id === 'pair') assert(e.crux.bars(s, e.colleges[s.goal.id]) && s.flags.parted != null)
        if (id === 'report') assert.equal(s.cruxDrop.left, 2)
        if (id === 'paper') assert(s.cruxMute)
      }
    }
})
test('고등학교의 위기: 단짝과 같은 원서는 수시로 쓸 수 있는 과일 때만 오고, 인사만 하던 단짝은 발표 뒤에 화해하고 나서 놀러 온다', () => {
  const rec = e.colleges.find((c) => c.recommended),
    plain = e.colleges.find((c) => !c.recommended && !c.special)
  for (const [c, recommendations, turn, comes] of [[rec, [], 110, false], [rec, [], 111, false], [rec, [rec.school], 111, true], [plain, [], 110, true]]) {
    const s = Object.assign(at(turn, 71), { goal: { id: c.id, turn: 90 }, recommendations, week: 1, queue: [], affair: null, omen: null, crux: null, cruxes: {}, cruxPlan: [{ y: 9, id: 'pair', from: 110, to: 111 }] })
    delete s.affairEnd
    assert.equal(!!e.crux.start(s), comes, `${c.title} ${turn}`)
  }
  const s = Object.assign(at(115, 71), { goal: { id: plain.id }, week: 3, queue: [], hush: 0, cruxes: { pair: { end: 'scar', turn: 112, from: 110, how: [0, 0, 0, 0, 2] } } })
  assert(e.palSoreNow(s) && e.affairMutes(s).some((m) => m.test('{친구}이/가 저녁을 먹는다')) && !/번호/.test(e.looseEnds.line(s)?.text || ''))
  Object.assign(s, { turn: 117, outcomes: [{ id: plain.id }] })
  assert(/번호 다시 저장했어요/.test(e.looseEnds.line(s).text))
  assert(!e.crux.cold(s) && !e.affairMutes(s).some((m) => m.test('{친구}이/가 저녁을 먹는다')))
})
test('줄기: 큰일이 없는 2학기에 네 걸음 이야기가 차례로 오고, 고른 것이 뒤의 글에 남는다', () => {
  for (const id of Object.keys(e.yarnKeys)) {
    const read = [0, 1, 2].map((i) => {
      const s = at(e.turnOf('초6-9'), 7)
      Object.assign(s, { affair: null, omen: null, nap: null, queue: [], affairs: {}, week: 1 })
      s.yarn = { id, step: 1, at: e.weekNo(s), how: [], told: null }
      const texts = []
      for (let step = 1; step <= 4; step++) {
        const item = { kind: 'story', id: `z2-${id}-${step}`, week: 1 }
        s.queue = [item]
        texts.push(e.openStory(s, item).text)
        assert(e.choose(s, item, i, 'me'), id + step)
        assert.equal(s.yarn.how[step - 1], i)
        assert(s.yarn.told.say)
      }
      return texts
    })
    for (const step of [1, 2, 3]) assert.equal(new Set(read.map((x) => x[step])).size, 3, `${id} ${step + 1}걸음: 앞에서 무엇을 골랐든 글이 같다`)
  }
})
test('통장: 세 달 넘게 마이너스면 사람 장면이 하나 오고, 다 갚은 달에 후련한 날이 한 번 온다', () => {
  const s = at(e.turnOf('초6-4'), 7)
  Object.assign(s, { affair: null, omen: null, nap: null, yarn: null, queue: [], week: 0, 현금: -120 })
  for (const id of ['z2-red-fee', 'z2-red-mart', 'z2-red-mate', 'z2-black', 'h-limit', 'h-broke', 'h-ring']) delete s.seen[id]
  s.streak.red = 2
  assert(!e.purseWeek(s), '두 달 만에 왔다')
  s.streak.red = 5
  for (let n = 0; n < 4 && !s.queue.length; n++) if (!e.purseWeek(s)) s.turn++
  assert(/^z2-red-/.test(s.queue[0]?.id))
  s.seen[s.queue[0].id] = s.turn
  Object.assign(s, { queue: [], turn: s.turn + 2, 현금: 40 })
  s.streak.red = 0
  for (let n = 0; n < 4 && !s.queue.length; n++) if (!e.purseWeek(s)) s.turn++
  assert.equal(s.queue[0]?.id, 'z2-black')
  s.seen['z2-black'] = s.turn
  s.queue = []
  assert(!e.purseWeek(s), '두 번 왔다')
})
test('박자: 옛 저장도 이어지고, 비어 있던 집에는 곧 고를 일이 선다', () => {
  const s = at(54, 7)
  for (const k of ['acted', 'acts', 'rung', 'rungAt', 'rungNews', 'examNews']) delete s[k]
  s.queue = []
  s.week = 1
  let found = null
  for (let n = 0; n < 6 && !found; n++) {
    e.weekTick(s)
    found = s.queue.find((q) => (q.week ?? 0) <= s.week && !e.passOf(s, q) && q.kind !== 'season')
    if (!found) s.queue = []
  }
  assert(found, '여섯 주가 지나도 고를 일이 없다')
})
test('박자: 아이의 소설에 내 말이 나온 날은 직접 대답하고, 중1 때 한 사과도 기억한다', () => {
  const s = at(103, 71), id = 'f-villain', event = e.storyOf(id)
  const item = { kind: 'story', id, week: 0 }
  s.seen['f-mail'] = 53
  s.queue = [item]
  assert(event.if(s))
  for (const lent of [null, true, false]) assert.equal(e.passOf(s, item, lent), null)
  assert.equal(e.openStory(s, item).picks.filter((p) => !p.why).length, 3)
  const read = (i) => e.tell(s, event.pick[i].then)
  assert.match(read(0), /혼자 밥을 먹는/)
  s.flags['mail-sorry'] = true
  assert.match(read(0), /사과했다/)
  assert.match(read(1), /새 글이 안 올라온다/)
  assert.match(read(2), /내 말이 또 악당 대사가 됐다/)
  s.crux = { id: 'paper', step: 4, how: [1, 0, 2] }
  assert(!event.if(s) && e.crux.clashes(s, id))
  s.crux = null
  s.cruxMute = { until: 104 }
  assert(!event.if(s) && e.crux.clashes(s, id))
})
test('박자: 큰돈이 들거나 마음이 크게 움직이는 일은 저절로 지나가지 않는다', () => {
  assert(!e.canPass(e.storyOf('b-shot')), '키 크는 주사')
  for (const story of e.storyBook().all.values())
    if (e.canPass(story)) for (const p of story.pick) assert(!e.readEffects(p.fx).some(([k, n]) => k === '현금' && n <= -40), story.id)
  const s = at(60, 5)
  let seen = 0
  for (const story of e.storyBook().all.values()) {
    if (!e.canPass(story)) continue
    const item = { kind: 'story', id: story.id, week: s.week },
      way = e.passOf(s, item)
    if (way?.pick == null) continue
    seen++
    const chips = e.openStory(s, item).picks.find((p) => p.i === way.pick).chips
    for (const c of chips) assert(c.key === '현금' ? c.n >= -50 : e.stirOf([c.key, c.n]) < 8, `${story.id} ${c.key} ${c.n}`)
  }
  assert(seen > 60, String(seen))
})
test('박자: 붐비는 달에서는 다음 달에 와도 되는 이야기만 다음 달로 옮긴다', () => {
  const s = at(88, 3),
    ids = [...e.storyBook().all.values()].filter((x) => !x.at && !x.day && x.week == null && !x.months && !x.crisis && x.from && x.to && !e.canPass(x) && e.turnOf(x.from) <= 88 && e.turnOf(x.to) > 90).slice(0, 5).map((x) => x.id)
  Object.assign(s, { affair: null, due: [], queue: ids.map((id) => ({ kind: 'story', id, week: null })) })
  s.queue.push({ kind: 'rush', week: 1 })
  e.thinMonth(s, '')
  assert.equal(s.queue.length, 3)
  assert(s.queue.some((q) => q.kind === 'rush'))
  assert.equal(s.due.length, 3)
  assert(s.due.every((d) => d.turn === 89))
})
test('박자: 가라앉았던 새벽 폰이 다시 온 주에는 신난 이야기가 뒤로 물러난다', () => {
  const s = at(79, 4, { girl: 0 })
  s.queue = [{ kind: 'story', id: 'c-jacket', week: 2 }]
  s.week = 1
  s.omen = s.affair = null
  s.nap = { id: 'night', from: e.weekNo(s) - 20, last: e.weekNo(s) - 12, at: e.weekNo(s) - 10, until: e.weekNo(s) - 1, heat: 44, first: 50, peak: 60, step: 2, count: 2, told: {}, shape: 'again' }
  e.affairWeek(s)
  assert.equal(s.affair?.id, 'night')
  assert(!s.queue.some((q) => q.id === 'c-jacket'), '큰일이 한창인데 끼어들었다')
})
test('박자: 멈추지 않는 시험도 점수가 흐르는 줄로 나오고, 배치표 자리가 바뀌면 한 줄로 알린다', () => {
  let sat = 0,
    told = 0,
    moved = 0
  for (const i of [1, 2, 3]) {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed),
      policy = e.autoPolicy('balance', { lent: null, pass: true })
    let was = null
    while (s.turn < 116) {
      const item = e.current(s)
      if (item) {
        e.autoItem(s, item, policy)
        continue
      }
      const beat = e.weekTick(s)
      sat += beat.slips.filter((x) => x.kind === 'exam' && !/모의/.test(x.name)).length
      for (const l of beat.lines) {
        if (l.marks != null) {
          told++
          assert(/\d+점/.test(l.text) && !flaws(l.text).length, l.text)
        }
        if (l.rung != null) {
          moved++
          assert(/이름표/.test(l.text) && !flaws(l.text).length && !/까닭|undefined/.test(l.text), l.text)
          assert.equal(e.ladder(s).now, l.rung, '말한 자리와 배치표가 다르다')
        }
      }
      // 배치표의 자리는 달이 바뀔 때만 옮겨 간다.
      if (s.rung == null) continue
      const now = e.ladder(s).now
      if (was != null && now !== was) assert.equal(s.week, 0, `${e.stamp(s)} ${s.week}`)
      was = now
    }
  }
  assert(sat > 10 && told >= sat - 1, `${sat}번 봤는데 ${told}번 나왔다`)
  assert(moved > 1, String(moved))
})
// 앨범에 지난 집의 기록이 있는 것처럼 꾸미고 결말 하나를 만든다. 엔진만 읽는 시험에는 앨범이 없다.
function endingAfter(shelf, s, id = -1) {
  const was = globalThis.read
  globalThis.archiveKey = 'hakbumo-album'
  globalThis.read = (k, def) => (k === 'hakbumo-album' ? shelf : def)
  try {
    return e.epilogue(s, id)
  } finally {
    globalThis.read = was
    delete globalThis.archiveKey
  }
}
const homeText = (r) => [r.scene, r.before, r.since, r.ten.me, r.ten.kid].filter(Boolean).join(' ').split(/(?<=[.!?”])\s+/)
const overlap = (a, b) => {
  const had = new Set(b),
    size = (l) => l.reduce((n, t) => n + t.length, 0)
  return size(a.filter((t) => had.has(t))) / size(a)
}
test('결말: 같은 이름의 결말을 내리 세 번 받아도 우리 집 글이 절반 넘게 겹치지 않고, 옛 기록(told 없음)이 있어도 다른 글이 온다', () => {
  // 이름이 같아야 글만 견줄 수 있다.
  const s = copy(at(119, 5, { name: '하람' })),
    ends = []
  // 8년을 산 집에는 겪은 큰일과 자주 고른 방식이 있다.
  Object.assign(s, { offers: [], registered: -1, affairs: { cut: 'good', night: 'bad', floor: 'good' }, style: { 함께: 40, 묻기: 30, 돈: 12 } })
  for (let i = 0; i < 3; i++) {
    const z = Object.assign(copy(s), { seed: s.seed + i })
    ends.push(endingAfter(ends, z))
  }
  assert.equal(new Set(ends.map((r) => r.tie)).size, 1, '세 집의 결말이 달라서 견줄 수 없다')
  for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) assert(overlap(homeText(ends[b]), homeText(ends[a])) <= 0.5, homeText(ends[b]).join(' '))
  const old = structuredClone(ends[0])
  for (const k of ['told', 'since', 'before']) delete old[k]
  assert.notEqual(endingAfter([old], copy(s)).scene, e.tell(s, e.endings[old.tie][1]), '옛 기록이 받은 글이 또 왔다')
  // 남의 저장에서 온 이상한 값에도 멈추지 않는다.
  assert(endingAfter([{ tie: 'home', told: 'x' }, null, {}], copy(s)).scene)
})
test('결말: 십 년 뒤에도 그 집 이야기가 이어지고 같은 결말을 다시 만나면 다른 장면이 나온다', () => {
  const H = e.homeLater, all = new Set(), ties = Object.keys(e.endings)
  same(Object.keys(H.anotherTen).sort(), [...ties].sort())
  const s = ready({ trust: 70 }, { name: '지우' })
  const read = globalThis.read
  let shelf = []
  globalThis.archiveKey = 'hakbumo-album'
  globalThis.read = (k, def) => k === 'hakbumo-album' ? shelf : def
  try {
    for (const tie of ties) {
      shelf = []
      const v = { m: { self: 60 }, tie, cold: e.afterYears.distant(tie), c: e.colleges[0], home: { hobby: () => 0 }, first: { text: e.endings[tie][1] }, ahead: '' }
      for (const text of [e.paths.bonds[tie], H.anotherTen[tie]]) {
        H.recall()
        const kid = H.page(s, v).kid
        assert.equal(kid, e.tell(s, text))
        assert(!flaws(kid).length && !all.has(kid), kid)
        all.add(kid)
        shelf.push({ tie, told: H.told() })
      }
      H.recall()
      assert(!all.has(H.page(s, v).kid))
    }
    assert.equal(all.size, 2 * ties.length)
  } finally {
    globalThis.read = read
    delete globalThis.archiveKey
    H.recall()
  }
})
test('결말: 모든 결말에 처음 집의 다른 글, 둘째 집의 글, 다음 세대 집의 글이 있고 어느 것도 이름표가 남지 않는다', () => {
  const H = e.homeLater,
    ties = Object.keys(e.endings)
  for (const book of [H.again, H.second, H.grownUp]) same(Object.keys(book).sort(), [...ties].sort())
  // 큰일이 새로 생기면 결말의 한 줄도 같이 적어야 한다.
  same(Object.keys(e.affairs).filter((id) => !H.affair[id]?.good || !H.affair[id]?.bad), [])
  const first = at(119, 5, { name: '하람' }),
    r = endingAfter([], copy(first))
  const homes = [first]
  let up = r
  for (const girl of [0, 1]) {
    const z = Object.assign(legacy.family({ ...up, money: { cash: 100, debt: 0 } }, { girl }), { turn: 119 })
    homes.push(z)
    up = endingAfter([], copy(z))
  }
  for (const s of homes)
    for (const tie of ties)
      for (const mine of [0, 1]) {
        const far = e.afterYears.distant(tie),
          z = Object.assign(copy(s), { seed: s.seed + mine, affairs: Object.fromEntries(Object.keys(e.affairs).map((id) => [id, mine ? 'good' : 'bad'])) }),
          v = H.page(z, { m: { self: 60 }, tie, cold: far, c: e.colleges[0], home: { hobby: () => 0.2 }, first: { text: e.endings[tie][1], place: '' }, ahead: '' }),
          text = [v.scene, v.before, v.since, v.me, v.kid].join(' ')
        assert(!/[{}]|undefined|이\/가|은\/는/.test(text) && !flaws(text).length, text)
        if (e.afterYears.apart(tie) || tie === 'sameroof') assert(!v.since.includes(e.tell(z, '{짝}')), '따로 지내는 집인데 ' + v.since)
      }
})
test('결말: 모든 결말에 그 집에서 있던 일로 까닭 한 줄이 나오고, 수도 이름표도 남지 않는다', () => {
  const H = e.homeLater,
    marks = Object.keys(H.did)
  same(marks.sort(), Object.keys(H.ways).sort())
  for (const options of [{ name: '지우', girl: 1, mom: 1 }, { name: '하람', girl: 0, mom: 0 }, { name: 'Jay', girl: 0, mom: 1 }])
    for (const tie of Object.keys(e.endings))
      for (const mark of marks)
        for (const [hated, pushy, near, trust, flag] of [[0, 0, 0.5, 70, ''], [1, 0, 0.05, 30, 'rooms'], [0, 1, 0.05, 40, 'separate'], [0, 0, 0.2, 60, 'partAfter']]) {
          const s = Object.assign(at(119, 5, options), { style: { [mark]: 20 }, record: memory(95, { trust }) })
          s.history = Array.from({ length: 95 }, () => ({ role: near < 0.15 ? 'work' : 'near' }))
          if (flag) s.flags[flag] = true
          const text = H.why(s, { tie, m: { self: trust, bond: 40 }, c: null, home: { near, share: () => 0.2, sick: hated, burnt: pushy, apart: flag === 'separate' }, hated, pushy })
          assert(text.length > 20 && text.length < 120, `${tie}/${mark}: ${text}`)
          assert(!/[{}0-9]|undefined/.test(text) && !flaws(text).length, `${tie}/${mark}: ${text}`)
        }
  // 자주 고른 방식이 다르면 까닭도 달라야 한다.
  const s = at(119, 5, { name: '하람' })
  const why = (mark) => H.why(Object.assign(copy(s), { style: { [mark]: 9 } }), { tie: 'table', m: { self: 70, bond: 60 }, home: { near: 0.2, share: () => 0 } })
  assert.notEqual(why('웃기'), why('쉬게'))
  // 졸업 기록에 남아 앨범에서도 읽는다.
  assert.equal(typeof e.epilogue(ready({}), 0).why, 'string')
})
test('결말: 장마다 앞뒤가 맞는다. 대학에 안 간 아이, 전해 듣기만 하는 집, 사이가 나쁜 부부에게 어긋나는 글이 없다', () => {
  // 대학에 안 간 아이가 ‘내가 다닌 학교’ 얘기를 하지 않는다. 전문대에 간 아이는 한다.
  const s = ready({})
  s.goal = { id: 3 }
  s.seen['u-dream-bus'] = 110
  const echoes = (more) => Array.from({ length: 24 }, (_, seed) => e.seniorYear.echo({ ...copy(s), ...more, seed }, -1))
  assert(!echoes().some((t) => t.includes('다닌 학교')))
  assert(echoes({ junior: e.juniorPlaces(s)[0] }).some((t) => t.includes('다닌 학교')))
  assert(new Set(echoes()).size === 3, '꿈꾸던 대학 얘기가 늘 같은 말이다')
  // 멀어진 집과 {짝}한테만 전화하는 집에서는 명함 첫 장을 받거나 자취방을 치워 주지 않는다.
  let far = 0
  for (let seed = 0; seed < 24; seed++) {
    const z = ready({ trust: 49, other: 72 + (seed % 3) * 6, bond: seed % 2 ? 60 : 20, stress: 40 + seed }, { seed, 자율: 40 }),
      r = e.epilogue(z, 0)
    if (!['uneven', 'distance', 'trophy'].includes(r.tie)) continue
    far++
    assert(!/명함|월급|표 나왔어/.test(r.grownWords), r.tie + ' ' + r.grownWords)
    assert(!/치워 준다|번호 키로|바로 전화해서/.test(r.echo), r.tie + ' ' + r.echo)
  }
  assert(far >= 6, String(far))
  // 말도 잘 안 하는 부부가 월급날마다 과일을 먹지 않는다.
  const cold = ready({ bond: 25 }, { affairs: { debt: 'good' }, style: { 함께: 9 } })
  for (let seed = 0; seed < 12; seed++) {
    const r = e.epilogue({ ...copy(cold), seed }, 0)
    assert(!(r.since + r.ten.last).includes('과일을 먹는다'), r.since)
  }
})
test('결말: 까닭 한 줄은 몇 번 안 한 일을 자주 했다고 적지 않고, 멀어진 집은 아이를 가까이서 보는 글을 받지 않는다', () => {
  // 철마다 공부로 밀었지만 밀어붙이는 말은 거의 안 고른 집
  const H = e.homeLater,
    s = Object.assign(at(119, 5, { name: '하람' }), { style: { 함께: 30, 밀기: 1 } }),
    home = { near: 0.2, share: (...keys) => keys.reduce((n, k) => n + (s.style[k] || 0), 0) / 31 },
    why = (tie) => H.why(s, { tie, m: { self: 40, bond: 60 }, home, hated: false, pushy: true })
  for (const tie of ['repair', 'distance', 'trophy', 'uneven']) assert(why(tie).includes('공부부터') && !why(tie).includes('밀어붙였다'), why(tie))
  s.style.밀기 = 12
  assert(why('repair').includes('밀어붙였다'), why('repair'))
  // 붙은 학교가 있는데 안 간 집은 원서가 다 떨어진 집이 아니다.
  Object.assign(s, { outcomes: [{}], offers: [{}] })
  assert(!why('table').includes('떨어진'), why('table'))
  s.offers = []
  assert(why('table').includes('떨어진'), why('table'))
  // 10년 뒤의 내 몸 얘기와 첫사랑 얘기
  for (const flag of ['r-race', '']) {
    const z = Object.assign(copy(s), { 체력: 20, flags: flag ? { [flag]: true } : {} })
    assert(e.paths.tenYears(z, {}, 'home').body.includes('하람'))
    const far = e.paths.tenYears(z, {}, 'distance', true).body
    assert(far && !far.includes('하람'), far)
  }
  // 소수점과 ‘!!’에서는 문장이 끊기지 않는다. 결말 장을 넘길 때 ‘2. 4등급’이 되던 것이다.
  same(e.recall.sentences('평균 2.4등급이다. 됐어!! 끝.'), ['평균 2.4등급이다.', '됐어!!', '끝.'])
})
test('구버전 이어짐: 한 집은 손주까지 셋으로 끝나고, 나 자신이 형제로 적히지 않고, 부모 이름을 아이한테 안 권한다', () => {
  let s = at(119, 5, { name: '하람' })
  const kinds = []
  const book = () => ({ ...endingAfter([], copy(s)), money: { cash: 300, debt: 100 } })
  for (let n = 2; n <= 3; n++) {
    s.round = n - 1
    const r = book(),
      z = legacy.family(r, { girl: n % 2 })
    assert(!legacy.ended(r))
    kinds.push(z.elder.kind)
    assert.equal(z.elder.round, n - 1)
    assert(e.heir.check(structuredClone(z.elder)), '넣은 저장에서 이어짐이 끊긴다')
    if (z.elder.kind === 'second') {
      assert.equal(z.elder.sib, null, '부모가 첫째의 형제로 적혔다')
      assert.equal(z.elder.own, '')
    } else assert.equal(z.elder.sib.name, s.elder.name)
    assert.notEqual(z.name, s.name)
    s = Object.assign(z, { turn: 119 })
  }
  same(kinds, ['second', 'next'])
  const last = book()
  assert.equal(legacy.kindOf(last), '')
  assert(legacy.ended(last))
  assert.equal(legacy.heirOf(last), null)
  assert.equal(legacy.family(last, { girl: 1 }), null)
  // 손주의 동생까지 이어지던 때의 저장. 하던 집은 그대로 열리고 졸업하면 끝난다. 나 자신이 형제로 적힌 것은 지운다.
  const old = { ...legacy.family(endingAfter([], at(119, 5, { name: '하람' })), { girl: 1 }).elder, own: '수아', sib: { name: '수아', girl: 1 } }
  const kept = e.heir.check(old)
  assert.equal(kept.sib, null)
  assert.equal(kept.own, '수아')
  s.elder = kept
  assert(legacy.ended(book()))
  // 앨범에 처음부터 이어질 것이 없던 기록은 끝난 것으로도 치지 않는다.
  assert(!legacy.ended({}))
})
test('이어짐: 새로운 집에는 졸업시킨 아이와 성격이 다른 아이가 온다', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const r = { origin: { seed, family: { girl: seed % 2, mom: 1, diff: seed % 3 }, area: 2 } },
      was = e.makeFamily(r.origin.family, seed),
      now = e.makeFamily({ girl: 1, mom: 0, diff: 1 }, e.heir.apart(r, 1766600000000 + seed))
    assert(Object.keys(was.temper).filter((k) => was.temper[k] !== now.temper[k]).length >= 4, String(seed))
    assert.notEqual(now.affinity, was.affinity)
  }
  assert.equal(e.heir.apart(undefined, 5), 5)
})
test('이어짐: 번호 없는 옛 기록도 서로 구분하고, 망가진 기록 때문에 새 집을 못 만드는 일이 없고, 물려받은 이름에 태그가 없다', () => {
  const old = (seed) => ({ origin: { seed, family: { girl: 1, mom: 1, diff: 1 } } })
  assert.notEqual(e.heir.idOf(old(3)), e.heir.idOf(old(4)))
  assert(/^[\w-]{1,80}$/.test(e.heir.idOf(old(1766600000000))))
  assert.equal(e.heir.idOf({ ...old(3), runId: 'a' }), 'a')
  assert.equal(e.heir.apart({ origin: { seed: 3, family: { girl: 1, mom: 1, diff: 9 } } }, 77), 77)
  const z = legacy.family(heirBook(31), { name: '가온', girl: 1 }).elder
  assert.equal(e.heir.check({ ...z, name: '<h3>하람</h3>' }).name, 'h3하람/h3')
})
test('큰일의 보기: 아이 성격을 모르면 어느 쪽이든 똑같이 움직이는 것만 미리 적는다', () => {
  const s = e.startFamily({ diff: 1, name: '하람' }, 2)
  let seen = 0
  for (const def of Object.values(e.affairs))
    for (const id of e.pagesOfAffair(def)) {
      const raw = e.storyOf(id)
      if (!raw?.pick.some((p) => p.miss)) continue
      const view = e.openStory(s, { kind: 'story', id })
      for (const v of view.picks) {
        if (v.unsure !== 'kid') continue
        const p = raw.pick.find((q) => q.miss && e.tell(s, q.say) === v.say)
        if (!p) continue
        const a = e.effectChips(s, p.fx),
          b = e.effectChips(s, p.miss.fx ?? p.fx)
        seen++
        for (const c of v.either) assert(a.some((x) => x.key === c.key && x.n * c.n > 0) && b.some((x) => x.key === c.key && x.n * c.n > 0), `${id} ${c.key}`)
      }
    }
  assert(seen > 10, String(seen))
})
test('원서: 보통 해에는 작년 선 이름표를 그대로 쓰고, 지원자가 몰리거나 준 해에는 그해 붙는 비율로 다시 붙인다', () => {
  const s = graduate(),
    all = e.colleges.filter((c) => !c.special)
  let moved = 0,
    calm = 0
  for (const id of all.map((c) => e.colleges.indexOf(c)).slice(0, 60)) {
    const c = e.colleges[id],
      now = e.fitThisYear(s, c, 3, null)
    if (!e.tideNews(s) && !e.quietAt(s, c)) {
      assert.equal(now, null)
      calm++
      continue
    }
    moved++
    assert(now.odds >= 0 && now.odds <= 1 && now.level >= 0 && now.level <= 3)
    near(now.odds, e.riskIn(s, [[c, 3, null]]).many)
    assert.equal(now.level, Math.min(e.fitOdds.filter((p) => now.odds >= p).length, e.floorCap(null)))
  }
  assert.equal(moved + calm, Math.min(60, all.length))
})
// 고를 일이 비던 달의 이야기(stories-u.js)
test('빈 달 이야기: 스물여덟 편이 모두 멈춰서 고르는 일이고, 고른 보기마다 뒤에 흐르는 줄이나 뒷이야기가 있다', () => {
  const own = e.storiesU.filter((x) => !x.chain),
    backs = e.storiesU.filter((x) => x.chain)
  assert(own.length >= 28 && backs.length >= 5, `${own.length}편, 뒷이야기 ${backs.length}편`)
  assert(own.filter((x) => e.turnOf(x.from) >= 96).length >= 14 && own.filter((x) => e.turnOf(x.from) < 96).length >= 14)
  for (const x of own) {
    assert(x.mine && x.pick.length === 3, x.id)
    x.pick.forEach((p, i) => assert(p.next || e.afterBook[x.id]?.[i], `${x.id} ${i + 1}번째 보기 뒤에 아무 일도 없다`))
  }
  for (const b of backs) assert(e.storiesU.some((x) => x.pick.some((p) => p.next?.startsWith(b.id + ':'))) && e.soonLines.due[b.id]?.length === 2, b.id)
})
test('빈 달 이야기: 고른 일이 몇 달 뒤에 돌아오고, 그때가 언제였는지 달 수로 부른다', () => {
  const pick = (s, id, i) => {
    const item = { kind: 'story', id, week: s.week }
    s.queue = [item]
    e.choose(s, item, i)
  }
  // 수시를 안 쓰겠다는 집은 기말고사 앞 6월에 담임 선생님이 부르신다. 3월에 정했으면 한 달을 더 기다린다.
  const s = at(108, 7)
  pick(s, 'u-nosusi', 0)
  assert.equal(s.due.find((d) => d.id === 'u-nosusi-late')?.turn, 110)
  const late = e.storyOf('u-nosusi-late')
  assert(!late.if({ ...s, turn: 110 }) && late.if({ ...s, turn: 111 }) && !late.if({ ...s, turn: 112 }))
  // 6월에 정한 원서 여섯 장은 원서를 쓰기 바로 전에 다시 나온다.
  const z = at(111, 7)
  pick(z, 'u-june', 0)
  const x = z.after.find((r) => r.id === 'u-june')
  assert(x && x.at - x.from >= 10, '두 달도 안 돼서 돌아온다')
  z.after = [{ ...x, at: e.weekNo(z), from: e.weekNo(z) - 11 }]
  z.hush = 0
  z.affair = null
  const line = e.afterLine(z)
  assert(line?.text.includes('냉장고'), JSON.stringify(line))
  assert.equal(line.ago, '세 달 전')
  // 밤에 차 안에서 말을 기다렸는데 안 통한 집에는 그 일에 맞는 줄이 온다.
  const row = e.afterBook['u-nightcar'][0]
  assert.notEqual(row.t({ flags: {} }), row.t({ flags: { 'u-carquiet': true } }))
  // 두 달 전에 고친 과목 이름은 성적이 바뀌어도 그대로다.
  const f = at(100, 7)
  pick(f, 'u-fake', 2)
  const said = f.flags.fakeSubject,
    text = e.storyOf('u-fake-true').text
  assert(said && text(f).includes(said + ' 성적표'))
  assert(!/undefined/.test(text({ flags: {} })))
})
test('처음 만났을 때와 견준 줄은 되풀이되지 않고, 우리 둘을 챙긴 계절에는 짝이 집안일을 맡는다', () => {
  const live = (seed, role, girl = 1) => {
    const s = e.startFamily({ name: '하람', girl, mom: 1 }, seed),
      policy = { ...e.plainPolicy, season: () => ({ dir: 'balance', role }) },
      rows = [],
      lines = []
    while (s.turn < 108) {
      const item = e.current(s)
      if (item?.kind === 'season') {
        const r = e.backThen.row(s)
        if (r) rows.push({ ...r, turn: s.turn })
      }
      if (item) e.autoItem(s, item, policy)
      else for (const l of e.weekTick(s).lines) lines.push({ turn: s.turn, text: l.text })
    }
    return { s, rows, lines }
  }
  let then = 0,
    done = 0,
    helped = 0
  for (const seed of [11, 12, 13, 14]) {
    const us = live(seed, 'us', seed % 2),
      near = live(seed, 'near', seed % 2)
    for (const { rows } of [us, near]) {
      const text = rows.map((r) => r.text)
      assert.equal(new Set(text).size, text.length, '같은 줄이 두 번 나왔다')
      for (const r of rows) assert(!flaws(r.text + ' ' + r.label).length && !/undefined|NaN/.test(JSON.stringify(r)), JSON.stringify(r))
    }
    then += near.rows.filter((r) => r.kind === 'then').length
    assert(!near.rows.some((r) => r.kind === 'favor'), '안 챙겼는데 짝이 집안일을 맡았다')
    done += us.rows.filter((r) => r.kind === 'favor').length
    // 같은 일도 꼴이 여럿이라 그 가운데 하나가 흐르면 돌아온 것이다.
    helped += e.afterBook.favor.filter((r) => [r, ...r.forms].some((f) => us.lines.some((l) => l.text === e.tell(us.s, f.t)))).length
  }
  assert(then >= 8, `네 집에서 ${then}번 견줬다`)
  assert(done >= 8, `네 집에서 짝이 ${done}번 맡았다`)
  assert(helped >= done * 0.4, `맡은 ${done}번 가운데 ${helped}번만 흐르는 줄로 돌아왔다`)
  // 첫 실력을 안 적어 둔 옛 저장도 그대로 이어진다.
  const old = e.startFamily({ name: '하람', girl: 0, mom: 1 }, 15)
  delete old.flags.first
  while (old.turn < 60) {
    const item = e.current(old)
    item ? e.autoItem(old, item, e.plainPolicy) : e.weekTick(old)
  }
  assert.notEqual(e.backThen.row(old)?.kind, 'then')
})
test('아들은 교복을 맞추기 전 겨울에 안경 맞춘 이야기가 꼭 나오고, 딸에게는 안 온다', () => {
  for (const seed of [21, 22, 23, 24, 25, 26])
    for (const girl of [0, 1]) {
      const s = e.startFamily({ name: '하람', girl, mom: 1 }, seed),
        // 안경 맞춘 날의 꼴은 집마다 다르다. 어느 꼴이든 한 번이다.
        texts = [e.backThen.specs, ...e.backThen.specs.forms].map((r) => e.tell(s, r.t))
      let told = 0
      while (s.turn < 48 && e.current(s)?.kind !== 'uniform') {
        const item = e.current(s)
        if (item) e.autoItem(s, item, e.plainPolicy)
        else told += e.weekTick(s).lines.filter((l) => texts.includes(l.text)).length
      }
      assert.equal(told, girl ? 0 : 1, `${seed}번 집 ${girl ? '딸' : '아들'} ${told}번`)
    }
})
test('첫 시험과 견준 말은 한 학년에 한 번이고 점수가 아니라 평균과의 차이로 적는다', () => {
  const s = { marksLog: [{ turn: 55, mean: 70, avg: 72 }], flags: {} }
  const say = (turn, mean, avg) => e.backThen.exam(s, { turn, mean, avg })
  assert.equal(say(55, 70, 72), '')
  assert.equal(say(61, 71, 72), '', '조금 오른 것까지 말하지 않는다')
  assert.equal(say(61, 78, 72), '중1 첫 시험 평균은 전교 평균보다 2점 낮았어요. 이번에는 6점 높아요.')
  assert.equal(say(61, 78, 72), '중1 첫 시험 평균은 전교 평균보다 2점 낮았어요. 이번에는 6점 높아요.', '화면을 다시 열어도 그대로다')
  assert.equal(say(64, 80, 72), '')
  assert(say(73, 80, 72))
})
test('발표가 막힌 자리: 아이 성향과 사이에 따라 통하는 것이 다르고, 아는 만큼만 단서가 나온다', () => {
  const y = e.yearDays
  const kid = (temper, 신뢰 = 65, turn = 55) => {
    const s = at(turn, 7)
    Object.assign(s.temper, temper)
    return Object.assign(s, { 신뢰, known: {} })
  }
  const went = (s) => y.cares.map((c) => y.careTold(s, c.key).went).join()
  assert.equal(went(kid({ social: true, order: false })), 'hit,so,miss')
  assert.equal(went(kid({ social: true, order: true })), 'so,hit,miss')
  assert.equal(went(kid({ social: false, order: true })), 'miss,miss,hit')
  assert.equal(went(kid({ social: true, order: true }, 30)), 'miss,miss,hit')
  const s = kid({ social: false })
  assert.equal(y.careClue(s), '')
  s.known.나서기 = -1
  assert(y.careClue(s) && y.careAuto(s) === 'away')
  for (const turn of [55, 91])
    for (const act of e.stageDayOf({ turn }).acts)
      for (let seed = 0; seed < 8; seed++) same(flaws(y.talkScene(Object.assign(kid({}, 65, turn), { seed }), act)), [])
  for (const mood of [kid({ social: true, order: false }), kid({ social: true, order: true }), s])
    for (const c of y.cares) {
      const r = y.careTold(mood, c.key)
      same(flaws(r.now + r.later), [])
    }
})
test('친구 이름: 새 집에서는 우리 아이와 첫 글자가 다르고, 옛 저장에서는 부르던 이름 그대로다', () => {
  for (const [name, girl] of [['채은', 1], ['지우', 0], ['하윤', 1], ['민서', 0], ['서준', 0], ['유진', 1], ['건우', 0]])
    for (let seed = 0; seed < 40; seed++) {
      const s = e.makeFamily({ name, girl }, seed)
      s.turn = 60
      const names = () => ['친구이름', '옛친구', '그애이름', '이웃이름'].map((tag) => e.tell(s, `{${tag}}`))
      const before = names()
      assert(before.every((n) => n && n[0] !== name[0]), name + ' ' + before)
      s.flags.newSchool = 40
      s.flags.parted = 50
      s.flags.moved = 45
      assert(names().every((n) => n && n[0] !== name[0]), name + ' ' + names())
      const old = e.makeFamily({ name, girl }, seed)
      delete old.flags.names
      const was = e.tell(old, '{친구이름}')
      assert.equal(e.tell(e.mendSave(JSON.parse(JSON.stringify(old))), '{친구이름}'), was)
    }
})
test('중국집 그림은 등록한 뒤에, 중국집에 간 글에만 쓴다', () => {
  const c = castingRoom(),
    at = (text, has) => c.placeOf({ place: 'snack', text }, {}, (n) => has && n === 'noodles')
  assert.equal(at('중국집에서 짬뽕을 먹었다.', true), 'noodles:1')
  assert.equal(at('중국집에서 짬뽕을 먹었다.', false), 'snack')
  assert.equal(at('중국집에 시켜서 늦게 먹었다.', true), 'snack')
})

// ── 큰일의 네 가지 꼴 ──
// 시간과 다투는 일, 편이 갈리는 일, 아이가 스스로 푸는 일(engine/forms.js). 나머지는 까닭을 찾는 일이다.
const formHome = (id, n = 0) => {
  const s = suited(copy(at0), id, n)
  Object.assign(s, { affair: null, affairs: {}, affairEnd: undefined, queue: [{ kind: 'story', id: e.affairs[id].open, week: 1, affair: true }], due: [], week: 1 })
  return s
}
// 적힌 차례로 i 번째 보기를 고른다.
const takePick = (s, i) => e.choose(s, e.current(s), i)
test('큰일의 꼴: 네 꼴이 다 있고, 꼴이 있는 일은 보기마다 무엇이 되는지 적혀 있다', () => {
  const count = { why: 0, clock: 0, side: 0, wait: 0 }
  for (const { id, def } of bigOnes) {
    count[def.form || 'why']++
    if (!def.form) continue
    for (const page of [def.open, ...def.beats.map((b) => b.id), ...def.extra]) {
      const story = e.storyOf(page)
      assert(story, `${id}: ${page} 가 없다`)
      story.pick.forEach((_, i) => assert(e.bigForms.markOf(page, i) !== null || def.form !== 'clock', `${page} ${i + 1}번째 보기에 며칠인지 안 적었다`))
      assert(story.pick.some((_, i) => e.bigForms.markOf(page, i) != null), `${page}: 꼴의 표시가 하나도 없다`)
    }
  }
  assert(Object.values(count).every((n) => n >= 5), JSON.stringify(count))
})
test('큰일의 꼴: 시간과 다투는 일은 고른 만큼 날이 줄고, 할 일을 다 하면 넘기고 날이 다 가면 못 넘긴다', () => {
  for (const { id, def } of bigOnes.filter((b) => b.def.form === 'clock')) {
    const s = formHome(id),
      view = e.openStory(s, e.current(s)),
      p = view.picks.find((v) => v.form.does.length),
      r = takePick(s, p.i)
    assert.equal(s.affair.days, def.way.days - p.form.d, id)
    same([r.affair.step.days, r.affair.step.have], [s.affair.days, s.affair.got.length], id)
    // 할 일마다 그 일이 되는 보기가 어딘가에는 있다. 마지막 날에는 무엇이 남았든 할 수 있다.
    for (const [n] of def.way.todo.entries()) {
      const z = copy(s)
      z.affair.got = def.way.todo.map((_, k) => k).filter((k) => k !== n)
      z.affair.days = 1
      z.queue = [{ kind: 'story', id: def.way.last, week: 1, affair: true }]
      const last = e.openStory(z, e.current(z))
      assert.equal(last.picks.filter((v) => v.form.does.length === 1).length, 2, `${id} 마지막 날`)
      takePick(z, last.picks.find((v) => v.form.does.length).i)
      assert.equal(z.affair.got.length, def.way.todo.length, id)
    }
    const good = copy(s),
      late = copy(s)
    Object.assign(good.affair, { got: def.way.todo.map((_, k) => k), last: 0 })
    Object.assign(late.affair, { got: [], days: 0, last: 0 })
    for (const z of [good, late]) {
      z.queue = []
      e.affairWeek(z)
    }
    same([good.queue[0]?.id, late.queue[0]?.id], [def.good, def.bad], id)
  }
})
test('큰일의 꼴: 다른 일이나 시험 때문에 이야기가 못 온 주에는 마감까지 남은 날이 안 준다', () => {
  for (const { id } of bigOnes.filter((b) => b.def.form === 'clock')) {
    const s = formHome(id)
    takePick(s, 0)
    s.affair.from = s.affair.last = e.weekNo(s) - 1
    s.queue = [{ kind: 'report', week: s.week }]
    s.stops = []
    const busy = copy(s),
      free = copy(s)
    free.queue = []
    e.affairWeek(busy)
    e.affairWeek(free)
    same([busy.affair.days, free.affair.days], [s.affair.days, Math.max(0, s.affair.days - 7)], id)
    // 두 주나 밀렸으면 다른 일이 있어도 온다.
    const late = copy(s)
    late.affair.from = late.affair.last = e.weekNo(s) - 2
    e.affairWeek(late)
    assert.ok(late.queue.some((q) => q.affair), id)
  }
})
test('큰일의 꼴: 큰일이 벌어진 동안 고른 다른 이야기는 그 큰일을 움직이지 않는다', () => {
  for (const form of ['clock', 'side', 'wait']) {
    const s = formHome(bigOnes.find((b) => b.def.form === form).id)
    takePick(s, 0)
    s.affair.last -= 3
    const was = JSON.stringify(s.affair)
    s.queue = [{ kind: 'story', id: 'b-door', week: s.week }]
    assert.equal(takePick(s, 0).affair, null, form)
    assert.equal(JSON.stringify(s.affair), was, form)
  }
})
test('큰일의 꼴: 한쪽 말만 들으면 다른 쪽이 서운해하고, 그 사람이 찾아온다', () => {
  for (const { id, def } of bigOnes.filter((b) => b.def.form === 'side')) {
    const s = formHome(id)
    let to = null
    const view = e.openStory(s, e.current(s))
    to = view.picks.find((v) => v.form.to === 0 || v.form.to === 1)
    takePick(s, to.i)
    const other = 1 - to.form.to
    assert.equal(s.affair.sore[other], 1, id)
    const quiet = copy(s)
    quiet.affair.sore = [0, 0]
    assert(e.bigForms.drift(s) > e.bigForms.drift(quiet), id + ': 서운한 사람이 있어도 똑같다')
    s.queue = []
    s.affair.last = 0
    s.affair.from = e.weekNo(s) - 3
    s.affair.heat = 60
    e.affairWeek(s)
    assert.equal(s.queue[0]?.id, def.way.hurt[other], id)
    takePick(s, 1)
    same(s.affair.sore, [0, 0], id + ': 둘 다 챙겼는데 안 풀렸다')
  }
})
test('큰일의 꼴: 맡기면 덜 잦아들지만 아이 힘이 자라고, 내가 나서면 많이 잦아들지만 아이 힘이 준다', () => {
  for (const { id, def } of bigOnes.filter((b) => b.def.form === 'wait')) {
    const s = formHome(id)
    takePick(s, 0)
    const own = e.storyOf(def.way.own)
    Object.assign(s.affair, { grow: 2, heat: 50, last: 0 })
    const heat = (z, i) => e.pickNow(z, own, own.pick[i]).heat
    assert(heat(s, 0) < 0 && heat(s, 0) > own.pick[0].heat, id)
    assert(heat(s, 2) < own.pick[2].heat, id)
    const hard = copy(s)
    hard.affair.heat = e.bigForms.tooMuch + 4
    assert(heat(hard, 0) > 0, id + ': 너무 힘든데도 맡기면 낫는다')
    s.queue = []
    e.affairWeek(s)
    assert.equal(s.queue[0]?.id, def.way.own, id + ': 힘이 자랐는데 스스로 해 보지 않는다')
    const mine = copy(s)
    takePick(s, 0)
    takePick(mine, 2)
    same([s.affair.grow, mine.affair.grow], [3, 1], id)
    assert(e.bigForms.drift(s) < e.bigForms.drift(mine), id)
    // 지금 나서기는 한 번만 된다.
    const was = mine.affair.heat
    assert(e.bigForms.stepIn(mine).text)
    assert(mine.affair.heat < was && e.bigForms.stepIn(mine) === null, id)
  }
})
test('큰일의 꼴: 꼴을 적기 전에 시작한 큰일은 까닭을 찾는 일로 이어지고 끝난다', () => {
  for (const { id, def } of bigOnes.filter((b) => b.def.form)) {
    const s = suited(copy(at0), id)
    Object.assign(s, { queue: [], due: [], affairs: {}, affair: { id, from: e.weekNo(s) - 6, last: e.weekNo(s) - 3, heat: 58, first: 60, peak: 66, step: 1, shape: 'deep', count: 1, clues: ['하나'] } })
    const view = e.openStory(s, { kind: 'story', id: def.beats[0].id, week: 1, affair: true })
    assert(view.look === null && view.picks.every((p) => !p.form), id)
    e.fastForward(s, s.turn + 9, e.plainPolicy)
    assert(!s.affair || s.affair.id !== id, id + ': 끝나지 않았다')
    assert(['good', 'bad', 'moved', 'gone'].includes(s.affairs[id]) || s.nap?.id === id, `${id} ${s.affairs[id]}`)
  }
})
test('큰일의 꼴: 한 집에서 이어서 오는 큰일은 거의 꼴이 다르고, 앞의 두 아이가 겪은 큰일은 셋째 아이에게 드물게 온다', () => {
  const form = (p) => e.affairs[p.id].form || 'why'
  let near = 0,
    pairs = 0,
    again = 0,
    all = 0
  for (const { s, plan } of calendars) {
    plan.forEach((p, i) => i && (pairs++, (near += form(p) === form(plan[i - 1]))))
    assert(new Set(plan.map(form)).size >= 3, plan.map((p) => p.id).join())
    // 두 번 키운 집. 셋째 아이의 달력을 뽑는다.
    const second = copy(s)
    second.flags.met = plan.map((p) => e.affairs[p.id].open)
    second.seed = (s.seed || 1) + 7
    const two = e.planAffairs(second),
      third = copy(second)
    third.flags.met = [...second.flags.met, ...two.map((p) => e.affairs[p.id].open)]
    const list = e.planAffairs(third),
      old = list.filter((p) => third.flags.met.includes(e.affairs[p.id].open))
    all += list.length
    again += old.length
  }
  assert(near / pairs < 0.25, `꼴이 같은 일이 이어서 온 자리 ${Math.round((near / pairs) * 100)}%`)
  assert(again / all < 0.12, `셋째 아이에게 또 온 일 ${Math.round((again / all) * 100)}%`)
})
// 고르기 전에 보이는 것(calendar.js 의 veiled, hideMood, halfWay, staleNow 와 tools/one_answer.mjs)
test('물음표: 아이 마음만 한 이야기에 하나까지 가리고, 돈과 점수와 피곤함과 배우자는 늘 보이고, 알고 나면 화살표가 보인다', () => {
  const s = e.startFamily({ diff: 1, name: '하람' }, 4242)
  Object.assign(s, { 현금: 1500, turn: 60, known: {}, natures: {} })
  const mood = ['신뢰', '열정', '스트레스', '성실', '집중', '자율', '친구']
  let seen = 0
  for (const [id, story] of e.storyBook().all) {
    const view = e.openStory(s, { kind: 'story', id }),
      hid = view?.picks.filter((p) => p.hidden) || []
    assert(hid.length <= 1, id + ': 물음표가 둘 이상이다')
    if (!hid.length) continue
    seen++
    const [p] = hid,
      mark = story.pick[p.i].mark
    assert((p.hidden.chips.length || story.pick[p.i].miss) && p.hidden.chips.every((c) => mood.includes(c.key)), id + ' ' + p.hidden.chips.map((c) => c.key))
    assert(p.hidden.say.startsWith('하람이가') && !p.chips.some((c) => c.key === '신뢰' || c.key === '열정'), id)
    s.known = { [mark]: 1 }
    const open = e.openStory(s, { kind: 'story', id }).picks.find((q) => q.i === p.i)
    assert(!open.hidden, id + ': 알고 나서도 물음표다')
    s.known = {}
  }
  assert(seen > 150, '물음표가 나오는 이야기 ' + seen)
  // 새로 시작한 첫 달에는 가리지 않는다. 보는 법부터 익혀야 한다.
  s.turn = 24
  assert(!e.openStory(s, { kind: 'story', id: 's-fan' }).picks.some((p) => p.hidden))
})
test('물음표를 고르면 좋아하는지 알게 되고, 옛 저장도 그대로 이어지고, 같은 방식만 거듭하면 덜 와닿는다', () => {
  const start = () => Object.assign(e.startFamily({ diff: 1, name: '하람' }, 4242), { 현금: 1500, turn: 30, known: {}, natures: {}, 신뢰: 50, 열정: 50 })
  for (const social of [true, false]) {
    const s = start()
    s.temper.social = social
    // 옛 저장에는 요즘 고른 방식이 안 적혀 있다.
    delete s.lately
    const item = ask(s, { id: 's-fan' }),
      p = e.openStory(s, item).picks.find((v) => v.hidden),
      r = e.choose(s, item, p.i)
    assert.equal(p.mark, '함께')
    assert(r.learned.guessed && r.learned.like === (social ? 1 : -1) && r.learned.about.need === e.natureNeed, JSON.stringify(r.learned))
    same(s.lately, ['함께'])
    if (!social) continue
    const gain = (lately) => {
      const z = copy(s)
      z.lately = lately
      z.신뢰 = 50
      const it = ask(z, { id: 's-fan' }),
        view = e.openStory(z, it).picks.find((v) => v.i === p.i)
      assert.equal(!!view.stale, lately.length > 1)
      const done = e.choose(z, it, p.i)
      assert.equal(done.causes[0].by, lately.length > 1 ? 'stale' : 'like')
      return z.신뢰
    }
    assert(gain(['돈']) > gain(['함께', '돈', '함께']), '거듭해도 덜 와닿지 않는다')
  }
})
test('고르기 전에 답이 보이는 이야기: 보통 집에서 스물에 하나를 넘지 않고, 보기 둘이 똑같은 이야기는 없다', () => {
  const s = e.startFamily({ diff: 1, name: '하람' }, 4242)
  Object.assign(s, { 현금: 1500, turn: 60 })
  const found = { 답: [], 기움: [], 같음: [] }
  let all = 0
  for (const [id, story] of e.storyBook().all) {
    // 이 파일의 앞쪽 시험이 지어 넣은 이야기는 뺀다.
    if (e.isLight(story) || id.startsWith('test-')) continue
    const view = e.openStory(s, { kind: 'story', id })
    if (!view) continue
    all++
    found[verdict(view)]?.push(id)
  }
  same(found.같음, [], '똑같은 보기')
  assert(found.답.length <= 1, '답이 보인다: ' + found.답)
  assert(found.기움.length < all * 0.05, `기운 이야기 ${found.기움.length}편: ${found.기움}`)
})
test('힘든 때: 기말고사에서 점수가 크게 오른 아이한테는 첫 시험 충격이 오지 않는다', () => {
  const first = e.spells.first.if
  assert(first({ marksLog: [] }), '첫 중간고사 뒤에는 올 수 있어야 한다')
  assert(first({ marksLog: [{ diff: 13 }, { diff: -2 }] }))
  assert(!first({ marksLog: [{ diff: -2 }, { diff: 13 }] }))
})
test('결말: 수시에 다 떨어지고 붙은 집과 추가 합격 전화를 받은 집은 10년 뒤 장에 그 얘기가 남고, 다른 집은 남은 큰일이 온다', () => {
  const s = at(119, 5, { name: '하람' }),
    id = 0,
    end = (more) => endingAfter([], Object.assign(copy(s), { offers: [id], registered: id, admission: '정시', submissions: [{ group: '2028학년도 수시' }], affairs: { floor: 'good', notes: 'good', cut: 'bad' } }, more), id).ten.last
  assert(/추가 합격/.test(end({ outcomes: [{ id, result: '추가 합격' }] })))
  assert(/수시/.test(end({ outcomes: [{ id, result: '최초 합격' }] })))
  const other = end({ admission: '수시', outcomes: [{ id, result: '최초 합격' }] })
  assert(other && !/수시|추가 합격/.test(other) && !/[{}]/.test(other), other)
  // 옛 저장에는 결과표가 없을 수 있다.
  assert.equal(typeof end({ outcomes: undefined, submissions: undefined, affairs: {} }), 'string')
})
test('학예회 신청서: 집마다 다른 셋이 오고, 앞 판에서 본 종목은 뒤로 가고, 이미 적어 낸 종목은 남는다', () => {
  const day = (seed, flags = {}) => e.stageDayOf({ turn: 31, seed, flags }),
    keys = (d) => d.acts.map((a) => a.key),
    seen = {}
  for (let seed = 1; seed <= 400; seed++) {
    const d = day(seed * 97)
    assert.equal(d.acts.length, 3)
    assert.equal(new Set(d.acts.map((a) => a.stat)).size, 3)
    assert(d.acts.some((a) => a.hob) && d.acts.filter((a) => a.name.includes('{친구}')).length < 2)
    for (const k of keys(d)) seen[k] = (seen[k] || 0) + 1
    // 늘 오던 콩트를 본 집에는 다음 판에 콩트가 안 온다.
    const met = keys(d).map((k) => 'stage:' + k)
    assert(!keys(day(seed * 97 + 5, { met })).some((k) => met.includes('stage:' + k)))
    const stagePick = { turn: 30, key: 'skit' }
    assert(keys(day(seed * 97, { stagePick })).includes('skit'))
    assert(keys(day(seed * 97, { met: ['stage:skit'], stagePick })).includes('skit'))
  }
  assert(Object.keys(seen).length === 10 && Math.max(...Object.values(seen)) < 400 * 0.5, JSON.stringify(seen))
})
test('무대 신청서: 저녁마다 해 온 취미로 설 수 있는 집에서만 멈추고, 나머지는 아이가 적어 온다', () => {
  const live = (hobby) => {
    const s = e.fastForward(e.startFamily({ name: '하람', girl: 1 }, 31), 54)
    s.affair = null
    s.hush = 0
    s.history.forEach((h) => (h.board = (h.board || []).filter((k) => !k.startsWith('hobby:')).concat(hobby)))
    return s
  }
  const act = e.stageDayOf(live([])).acts.find((a) => a.hob)
  assert(e.stageEarned(live(['hobby:' + act.hob])), '해 온 취미로 설 수 있는데 저절로 지나간다')
  assert(!e.stageEarned(live([])), '해 온 것이 없는데 멈춘다')
})
test('부탁: 같은 사람이 같은 까닭으로 다시 말할 때는 지난번과 다른 말로 한다', () => {
  const s = e.startFamily({ name: '하람', girl: 1 }, 32),
    row = { who: 'teacher', key: 'stress', lv: 2, need: 8 },
    ask = () => globalThis.askTalk.near(s, row, { kind: 'close', got: 7, more: 1, left: 4, by: 1, can: 4, cut: 0 }).text
  assert.notEqual(ask(), ask())
})
test('은행사거리: 폰이 없는 아이는 남의 휴대폰으로 전화하고, 폰이 있는 아이는 제 휴대폰으로 한다', () => {
  const s = Object.assign(at(25, 5, { name: '하람' }), { area: 7 }),
    text = () => e.openStory(s, { kind: 'story', id: 'z-jung-bank' }).text
  assert(/빌려서/.test(text()) && !/배터리/.test(text()), text())
  s.flags.phone = true
  assert(/배터리/.test(text()), text())
})
test('거실 독서실: 공부해 보고 싶다던 아이한테 차려 주면 말을 들어준 것으로 센다', () => {
  const { glad } = e.onceDirs.find((d) => d.key === 'desk')
  assert.equal(glad({ wishDir: 'study' }), true)
  assert.equal(glad({ wishDir: 'like' }), false)
})
test('마지막 글 읽기: 눈치 줄은 그날 아이가 한 일을 지어내지 않고, 첫 시험을 지난번과 견주지 않는다', () => {
  const s = e.startFamily({ diff: 1, name: '하람' }, 4242)
  Object.assign(s, { turn: 60, known: {}, natures: {} })
  let good = 0,
    bad = 0
  // 결과 글과 성격이 어긋나는 보기를 책에서 찾아 실제로 골라 본다.
  for (const story of e.storyBook().all.values())
    for (const [i, p] of story.pick.entries()) {
      if (good > 40 && bad > 40) break
      const z = copy(s)
      if (!p.mark || !e.halfWay(z, story, p) || (typeof story.if === 'function' && !story.if(z))) continue
      const item = { kind: 'story', id: story.id, week: 0 }
      z.queue = [item]
      // 사이가 이미 좋은 집에서도 좋아한 날에 사이가 내려가거나 서운한 날에 올라가지 않는다.
      if (bad % 2) Object.assign(z, { 신뢰: 88, 열정: 88 })
      const r = e.choose(z, item, i)
      if (!r?.learned?.half) continue
      for (const [k, n] of r.causes[0].moved) assert(r.learned.nature || r.affair || (r.moved.find((m) => m[0] === k)?.[1] || 0) * n <= 0, story.id + ' ' + JSON.stringify([r.moved, r.causes]))
      r.learned.like > 0 ? good++ : bad++
      assert(r.learned.text.includes(r.learned.like > 0 ? '이번에는 안 통했지만' : '이번에는 괜찮았지만'), story.id + ' ' + r.learned.text)
    }
  assert(good > 5 && bad > 5, good + ' ' + bad)
  const rows = ['국어', '수학'].map((sub, k) => ({ sub, score: 70 + k * 9, diff: null })),
    line = e.examNewsLine(copy(s), { name: '1학기 중간고사', turn: 60, mean: 75, diff: null, rows })
  assert(!/지난번/.test(line.text) && /75점/.test(line.text), line.text)
})
// 봄과 고2 11월, 고3 1월의 이야기(stories-v.js)
test('봄 이야기: 열여섯 편이 모두 멈춰서 고르는 일이고, 고른 보기마다 뒤에 흐르는 줄이나 뒷이야기가 있다', () => {
  const own = e.storiesV.filter((x) => !x.chain),
    backs = e.storiesV.filter((x) => x.chain)
  assert(own.length >= 16 && backs.length >= 7, `${own.length}편, 뒷이야기 ${backs.length}편`)
  for (const x of e.storiesV) {
    assert(x.mine && x.pick.length === 3, x.id)
    x.pick.forEach((p, i) => assert(p.next || e.afterBook[x.id]?.[i], `${x.id} ${i + 1}번째 보기 뒤에 아무 일도 없다`))
  }
  for (const b of backs) assert(own.some((x) => x.pick.some((p) => p.next?.startsWith(b.id + ':'))) && e.soonLines.due[b.id]?.length === 2, b.id)
})
test('마지막 어린이날: 열 집에 여섯 집쯤, 초6 5월 첫째 주에 한 번 오고, 그날 고른 것이 고3 1월에 종이로 나온다', () => {
  let came = 0
  for (let seed = 1; seed <= 24; seed++) {
    const s = at(38, seed),
      weeks = e.scheduledTasks(s, 38).filter((q) => q.id === 'v-lastday').map((q) => q.week)
    assert(!weeks.length || (weeks.length === 1 && weeks[0] === 0), weeks.join())
    came += weeks.length
    assert(!e.scheduledTasks(s, 26).concat(e.scheduledTasks(s, 50)).some((q) => q.id === 'v-lastday'))
  }
  assert(came >= 8 && came <= 21, came + '집')
  const box = e.storyOf('v-box'),
    from = (flags) => box.text({ flags })
  const texts = [{ kidsRide: true }, { kidsOut: true }, { kidsHouse: true }, {}].map(from)
  assert.equal(new Set(texts).size, 4)
  assert(/입장권/.test(texts[0]) && /5월/.test(texts[3]))
  for (const p of box.pick) for (const flags of [{}, { kidsHouse: true, suneungNote: true }]) assert(!/undefined/.test(typeof p.then === 'function' ? p.then({ flags }) : p.then))
})
test('고3 1월: 붙은 집과 결과를 기다리는 집은 서로 다른 이야기를 하나씩 본다', () => {
  const s = Object.assign(at(118, 7), { sat: { mean: 60 }, offers: [], registered: null, submissions: [], junior: null }),
    may = (z) => ['v-box', 'v-busan'].filter((id) => e.storyOf(id).if(z))
  delete s.flags.hired
  assert.deepEqual(may(Object.assign(copy(s), { registered: 0 })), ['v-box'])
  assert.deepEqual(may(s), ['v-busan'])
  assert.deepEqual(may(Object.assign(copy(s), { flags: { ...s.flags, hired: true } })), [])
})
// 돈과 별, 사진(다듬기)
test('5만 원이 넘는 돈은 묻지 않고 나가지 않는다: 저절로 지나간 일과 흐르는 줄 모두', () => {
  for (let seed = 1; seed < 5; seed++) {
    const { options, seed: n } = familyOf(seed),
      s = e.startFamily(options, n),
      pol = policyOf('읽는 공부')
    for (let g = 0; s.turn < 100 && g < 6000 && !s.end; g++) {
      const item = e.current(s)
      if (!item) {
        e.weekTick(s)
        continue
      }
      const r = item.kind === 'story' && e.passOf(s, item)
      if (r) assert(!e.openStory(s, item).picks.find((p) => p.i === r.pick)?.chips.some((c) => c.key === '현금' && c.n < -5), item.id)
      e.autoItem(s, item, pol)
    }
  }
  // 흐르는 줄. 수술비는 날짜를 잡는 날 값을 듣고, 빚은 첫 안내문에 달마다 낼 돈이 적혀 있고, 밀린 월급은 쓴 돈이 아니라 못 받은 돈이다.
  const told = [118, 70, 100, 86, 57, 43, 36, 22],
    rows = [...e.feedLines, ...Object.values(e.affairs).flatMap((a) => a.lines || [])]
  for (const r of rows) {
    const n = +(typeof r.fx === 'string' && r.fx.match(/현금-(\d+)/)?.[1])
    assert(!(n > 5) || told.includes(n), r.fx + ' ' + (typeof r.t === 'string' ? r.t.slice(0, 40) : ''))
  }
})
test('보기의 돈: 약속에 달마다 드는 돈이 고르기 전에 보인다', () => {
  const s = at(60, 11),
    view = e.openStory(s, { kind: 'story', id: 'h-cup' }),
    i = view?.picks.find((p) => p.rule && p.ruleWon)
  assert(i && i.ruleWon === 6, JSON.stringify(view?.picks.map((p) => [p.rule, p.ruleWon])))
})
test('통장 안 줄이기: 이번 달에 써도 되는 돈을 넘기는 보기만 놓친다고 하고, 돈을 더 벌면 덜 놓친다', () => {
  const s = at(40, 5)
  Object.assign(s, { 현금: 1000, monthStart: 1000, meter: null, history: s.history.filter((h) => h.turn < 36) })
  s.asks = { y: 3, star: 0, list: [{ who: 'partner', key: 'even', lv: 2, need: 5 }], from: { cash: 1000, skills: [50, 50, 50, 50, 50, 50] } }
  const net = e.monthMoney(s).net,
    room = Math.max(0, Math.floor(net))
  if (net >= 0) {
    assert.equal(asks.slip(s, room), null)
    assert.equal(asks.slip(s, room + 1).room, room)
  } else assert.equal(asks.slip(s, 100), null, '벌써 못 채우는 달에는 보기를 탓하지 않는다')
  assert.equal(asks.slip(s, 0), null)
  const lost = (plan, price) => asks.leak(s, plan, price)
  assert(lost({ role: 'work' }) <= lost({ role: 'us' }))
  assert(lost({ role: 'work' }, 900) >= 1)
  const before = JSON.stringify(s)
  lost({ role: 'near' }, 30)
  assert.equal(JSON.stringify(s), before, '미리 세는 것은 집을 건드리지 않는다')
  s.asks.list[0].key = 'table'
  assert.equal(asks.slip(s, 500), null, '통장 부탁이 아니면 말하지 않는다')
})
test('정시 발표는 졸업식이 있는 주보다 늦게 온다', () => {
  const s = Object.assign(at(119, 7), { admission: '정시' })
  e.issueMonth(s)
  const all = s.queue.filter((q) => q.kind === 'decisions')
  assert(all.length && all.every((q) => q.week >= 1), JSON.stringify(all))
})
test('부탁받은 사진: 해마다 찍어 올 것이 다르고, 둘 다 찍으면 더 가까워진다', () => {
  const p = e.playDays,
    days = [[41, 'summer'], [65, 'summer'], [83, 'grad']].map(([turn, id]) => [at(turn, 9), id]),
    named = days.map(([s, id]) => p.wantsOf(s, id).list.map((w) => w.name).join())
  assert.equal(new Set(named).size, 3)
  for (const [s, id] of days) {
    const shot = (w) => ({ k: w.kinds[0], m: w.body ? 'b5' : 'kids', x: 0, y: 0 }),
      list = p.wantsOf(s, id).list,
      gain = (shots) => {
        const z = Object.assign(copy(s), { snaps: [], 신뢰: 40 })
        return [p.keep(z, { id, place: 'gate', title: '그날', shots }), z]
      }
    const [both, z] = gain(list.map(shot)),
      [none] = gain([{ k: 'yawn', m: 'sleepy', x: 0, y: 0 }])
    assert(both.moved.find(([k]) => k === '신뢰')[1] > (none.moved.find(([k]) => k === '신뢰')?.[1] || 0))
    assert.deepEqual(z.snaps[0].shots.map((v) => v.ask), list.map((w) => w.name))
    assert.notEqual(both.text, none.text)
  }
})
// ── 높은 자리의 셈 ──
test('높은 자리: 75 아래에서는 크게 오르고, 75를 넘으면 뚝 줄고, 90 위에서는 한 번에 2를 못 넘긴다. 내려갈 때는 그대로다', () => {
  const s = at(66),
    shift = (key, from, n) => ((s[key] = from), e.applyEffects(s, key + (n > 0 ? '+' : '') + n)[0][1])
  for (const key of ['신뢰', '부부', '열정', '자율', '성실', '집중', '친구']) {
    assert(shift(key, 55, 8) === 8 && shift(key, 66, 8) >= 6, `${key} 낮은 데서 ${shift(key, 66, 8)}`)
    assert(shift(key, 78, 8) < 5 && shift(key, 78, 8) >= 2, `${key} 78에서 ${shift(key, 78, 8)}`)
    assert(shift(key, 92, 8) < 2 && shift(key, 92, 8) > 0, `${key} 92에서 ${shift(key, 92, 8)}`)
    assert.equal(shift(key, 92, -8), -8)
    // 둘로 나눠 받아도 한 번에 받은 것과 비슷하다. 높은 데로 건너뛰는 길이 없다.
    s[key] = 72
    e.applyEffects(s, key + '+4')
    e.applyEffects(s, key + '+4')
    const twice = s[key]
    s[key] = 72
    e.applyEffects(s, key + '+8')
    assert(Math.abs(twice - s[key]) < 0.3, `${key} 두 번 ${twice}, 한 번 ${s[key]}`)
  }
})
test('높은 자리: 보기의 화살표가 가리킨 수와 실제로 움직인 수가 같다', () => {
  for (const from of [50, 70, 80, 88, 95])
    for (const n of [2, 5, 9]) {
      const s = Object.assign(at(66), { 신뢰: from, 자율: from, 열정: from }),
        story = tale(`high${from}-${n}`, { who: 'home', pick: [['올린다', { fx: `신뢰+${n} 스스로+${n} 의욕+${n}` }], ['둔다', {}]] }),
        item = ask(s, story),
        chips = e.openStory(s, item).picks.find((p) => p.i === 0).chips,
        was = e.snapshot(s)
      e.choose(s, item, 0)
      for (const c of chips) {
        const real = s[c.key] - was[c.key]
        assert(real > 0 && Math.abs(real - c.n) <= 0.6, `${c.key} ${from}에서 +${n}: 화살표 ${c.n}, 실제 ${real}`)
      }
    }
})
test('높은 자리: 안 챙기면 매주 내려오고, 챙기면 덜 내려오고, 사춘기에 더 내려온다. 75 아래에서는 셈이 그대로다', () => {
  for (const key of Object.keys(e.holdRate)) {
    const s = Object.assign(at(66), { role: 'info', dir: 'study', board: Array(7).fill('rest'), touch: {} })
    s[key] = 75
    assert.equal(e.letGo(s, key), 0)
    s[key] = 90
    const loose = e.letGo(s, key),
      cared = e.letGo({ ...s, role: key === '부부' ? 'us' : 'near', dir: 'like', board: ['self:1', 'self:0', 'family', 'family', 'hobby:2', 'hobby:2', 'rest'], touch: { [key]: e.weekNo(s) } }, key)
    assert(loose > 0.3 && cared > 0 && cared < loose / 2, `${key} 그냥 ${loose}, 챙기면 ${cared}`)
    assert(loose > e.letGo({ ...s, turn: 30 }, key), key + ': 사춘기에 더 내려온다')
    // 이 칸이 없던 저장
    delete s.touch
    assert(e.letGo(s, key) > 0)
  }
})
test('부부 사이: 우리 둘을 챙긴다만 고른 집보다 가족 저녁과 이야기에서도 챙긴 집이 더 오른다', () => {
  const grow = (more) => {
    const s = Object.assign(at(66), { 부부: 50, role: 'us', slides: {}, board: ['self:1', 'self:0', 'self:2', 'rest', 'rest', 'rest', 'rest'] }, more)
    for (let i = 0; i < 6; i++) {
      e.passWeek(s, false)
      s.week < 3 ? s.week++ : (s.turn++, (s.week = 0))
    }
    return s.부부 - 50
  }
  const card = grow({}),
    more = grow({ board: ['self:1', 'self:0', 'self:2', 'family', 'family', 'rest', 'rest'], touch: { 부부: 66 * 4 + 5 } })
  assert(more > card + 1, `카드만 ${card}, 더 챙기면 ${more}`)
})
test('높은 자리: 사이가 좋아진 소식은 한 번만 알린다', () => {
  const s = Object.assign(at(66), { 신뢰: 84, 피로: 30, 스트레스: 30, 친구: 60, 체력: 70, 현금: 900 }),
    said = e.edgeNote(s)
  assert(/사이가 요즘 참 좋다/.test(said.why) && said.whyTone === 'good' && !/[{}]/.test(said.why), JSON.stringify(said))
  s.week = 3
  assert(!e.edgeNote(s)?.why?.includes('사이가 요즘 참 좋다'), '같은 말을 또 한다')
})
test('높은 자리: 아이의 좋은 소식이 겹치면 나중에 말하고, 다급한 일은 바로 알려 준다', () => {
  for (const [key, first] of [['신뢰', /근데 있잖아/], ['열정', /나도 해 볼래/], ['자율', /했어/], ['부부', /눈만 마주쳐도/]]) {
    const s = Object.assign(at(39), { 신뢰: 62, 자율: 63, 열정: 61, 부부: 65, 피로: 29, 스트레스: 30, 친구: 56, 체력: 61, 현금: 942, [key]: 85 })
    for (const line of [{ back: '첫봄에 했던 말' }, { lucky: true }, { act: 'ask' }, { face: 'cry' }]) {
      assert.equal(e.edgeNote(s, [line]), null)
      assert.equal(s.flags['edge_높은' + key], undefined)
    }
    const high = e.edgeNote(s, [{ face: 'home' }])
    assert.equal(high.whyTone, 'good')
    assert.match(high.why, first)
    s.turn += 18
    const later = e.edgeNote(s)
    assert.equal(later.whyTone, 'good')
    assert.notEqual(later.why, high.why)
    assert.doesNotMatch(high.why + later.why, /해야|이틀|있어야|다시|[{}]/)
    s.turn += 18
    assert.equal(e.edgeNote(s), null)
  }
  const risk = Object.assign(at(39), { 열정: 85, 피로: 68, 스트레스: 32 })
  assert.equal(e.edgeNote(risk, [{ lucky: true }]).whyTone, 'bad')
})
test('배치표 불: 방금 본 시험이 크게 올랐으면 두 달은 불이 꺼졌다고 하지 않는다', () => {
  const told = (diff, ago) => {
    const s = Object.assign(at(98), { 정보: 60, lampTold: -9 })
    s.lamp = 9
    s.marksLog = [{ turn: 98 - ago, name: '중간고사', rows: [], diff }]
    e.checkLamps(s)
    return !!s.lampNews && s.lampNews.turn === 98
  }
  assert(!told(6, 1), '오른 다음 달에 불이 꺼졌다고 한다')
  assert(told(6, 3), '세 달이 지났는데도 말하지 않는다')
  assert(told(-4, 1), '떨어진 시험 뒤에는 바로 말한다')
})
test('원서를 다 낸 뒤에는 원서 종이를 고쳤다는 뒷줄이 안 나온다', () => {
  for (const line of e.afterBook['u-june']) {
    assert(line.if({ turn: 113, week: 3 }) && line.if({ turn: 114, week: 1 }), line.t)
    assert(!line.if({ turn: 114, week: 2 }) && !line.if({ turn: 115, week: 0 }), line.t)
  }
})
// 2월에 뒤집은 이름표에서 단짝과 반이 갈린 집과 같은 반이 된 집
const seated = (turn, same) => {
  const s = at(turn)
  s.klass = { turn, y: Math.floor(turn / 12), cls: 2, list: [{ who: 'buddy', name: e.buddyName(s), same, cls: same ? 2 : 5 }] }
  assert.equal(globalThis.klass.buddyIn(s)?.same, same)
  return s
}
test('반 배정: 단짝과 반이 갈린 해에는 옆자리 이야기에 다른 아이가 나오고, 한 반이어야 하는 줄과 큰일이 안 온다', () => {
  const far = seated(50, false),
    near = seated(50, true)
  assert.notEqual(e.tell(far, '{반친구}'), e.tell(far, '{친구}'))
  assert.equal(e.tell(near, '{반친구}'), e.tell(near, '{친구}'))
  for (const id of ['three', 'cut']) {
    assert(!e.affairs[id].when(far), id + ': 반이 갈렸는데 온다')
    assert(e.affairs[id].when(near), id + ': 한 반인데 안 온다')
  }
  const acts = [...new Set(e.feedLines.map((r) => r.act))].filter((act) => ['life', 'pal', 'play', 'study', 'rest'].includes(act))
  for (const act of acts)
    for (let i = 0; i < 40; i++) {
      const was = new Set(Object.keys(far.feed))
      if (!e.feedLine(far, act)) break
      const r = e.feedLines[Object.keys(far.feed).find((k) => !was.has(k))]
      if (r) assert(!(String(r.t).includes('{친구}') && r.place === 'classroom'), String(r.t))
    }
})
test('흐르는 줄: 새 판에서 줄 번호가 밀려도 본 줄이 다시 안 나오고, 번호만 적힌 옛 저장도 이어진다', () => {
  const s = at(50),
    first = e.feedLine(s, 'life'),
    i = Object.keys(s.feed)[0]
  assert(first && s.feedSaid[e.feedMark(e.feedLines[i])] === 50)
  // 번호가 다 밀린 저장: 글로 적어 둔 것만 믿는다
  const moved = Object.assign(copy(s), { feed: {} }),
    // 번호만 있던 저장
    old = copy(s)
  delete old.feedSaid
  for (const z of [moved, old])
    for (let n = 0; n < 60; n++) {
      const line = e.feedLine(z, 'life')
      if (!line) break
      assert.notEqual(line.text, first.text)
    }
  assert.equal(old.feedSaid[e.feedMark(e.feedLines[i])], 50)
})
test('흐르는 줄: 스마트폰이 없는 중학생이 카톡을 보냈다는 줄은 안 나온다', () => {
  const s = at(50)
  delete s.flags.phone
  assert(!e.on(s, 'phone'))
  for (const act of ['life', 'pal'])
    for (let n = 0; n < 80; n++) {
      const line = e.feedLine(s, act)
      if (!line) break
      if (!['meOnly', 'moms', 'partnerOnly'].includes(line.who)) assert(!new RegExp(s.name + '[^.]*(카톡|단톡방|이모티콘)').test(line.text) || /폰이 없|스마트폰 없/.test(line.text), line.text)
    }
})
test('하던 대로 고르기: 아이 의욕이 크게 꺾이는 보기를 알아서 고르지 않는다', () => {
  const s = at(50),
    pick = (i, n) => ({ i, say: String(i), mark: '묻기', like: 0, chips: [{ key: '열정', n }] })
  for (let id = 0; id < 20; id++) assert.equal(e.usualPick(s, { id: 'x' + id }, { picks: [pick(0, -6), pick(1, 1)] }).i, 1)
})
test('회장 선거: 새 학년에는 옛 상대가 아직 회장이라는 뒷줄이 안 나온다', () => {
  const rows = e.affairs.vote.wake.good.filter((r) => /회장/.test(String(r.t)) && /\{상대\}/.test(String(r.t)) && r.if)
  assert(rows.length)
  for (const r of rows) assert(!r.if({ ...at(50), affairEnd: 47 * 4, turn: 50 }), String(r.t))
})
test('졸업식: 초6에 단짝과 반이 갈린 집에서는 단짝이 같은 반 상을 받지 않는다', () => {
  const grad = e.storyOf('a-graduation'),
    all = (s) => e.tell(s, grad.text(s)) + e.tell(s, grad.pick[1].then(s))
  assert.match(all(seated(47, true)), /급식상을 받은/)
  for (const s of [seated(47, false), Object.assign(seated(47, false), { affair: { id: 'cut', heat: 30 } })]) {
    assert.doesNotMatch(all(s), /급식상/)
    assert.match(all(s), /다른 반인/)
  }
  // 반을 안 정한 옛 저장
  assert.match(all(at(47)), /급식상/)
})
test('큰일이 다 풀리기 전에는 앞뒤와 상관없는 신난 줄이 안 나온다', () => {
  const contest = e.feedLines.find((r) => /장기 자랑/.test(String(r.t)))
  assert(contest && e.sunny(contest), '장기 자랑에 나간 줄을 신난 줄로 보지 않는다')
  for (const heat of [70, 45, 34]) {
    const s = Object.assign(at(50), { affair: { id: 'skip', heat, from: 180, last: 190, used: [] } })
    s.seen['r-class'] = 25
    assert(e.affairLow(s))
    assert.equal(e.paths.line(s), null, heat + ': 친구들 소식이 끼어든다')
    for (const act of ['pal', 'life', 'friend', 'school', 'weekend'])
      for (let n = 0; n < 30; n++) {
        const was = new Set(Object.keys(s.feed))
        if (!e.feedLine(s, act)) break
        const r = e.feedLines[Object.keys(s.feed).find((k) => !was.has(k))]
        if (r) assert(!e.sunny(r), heat + ': ' + r.t)
      }
  }
  // 거의 풀린 뒤에는 다시 나온다.
  assert(!e.affairLow(Object.assign(at(50), { affair: { id: 'skip', heat: 20 } })))
})
test('배경: 글에 나온 자리가 따로 있는 줄은 거실 대신 그 자리를 보여 준다', () => {
  const casting = castingRoom(),
    look = (place, who, text, light = '') => casting.placeOf({ place, who, text, light, run: true }, { turn: 60, month: 6, now: 1, seed: 1 }, () => true),
    some = (place, who, text, light) => new Set(Array.from({ length: 40 }, (_, turn) => casting.placeOf({ place, who, text, light, run: true }, { turn, month: 6, now: 1, seed: 1 }, () => true)))
  assert.equal(look('living', 'me', '욕실 의자에 앉혀 놓고 머리를 감겨 줬다.'), 'house:8')
  assert.equal(look('living', 'me', '빨래가 다 되기를 20분이나 기다렸다.', 'day'), 'house:7')
  assert(some('living', 'couple', '주말에 누가 갈지를 두고 말다툼을 했다.', 'night').has('house:9'))
  assert(!some('living', 'couple', '거실에 앉아 주말에 누가 갈지를 두고 말다툼을 했다.', 'night').has('house:9'))
  assert.equal(look('living', 'me', '거실에서 양치를 하다가 혼이 났다.'), 'living')
  // 이름표가 붙은 장면과 멈춰서 고르는 장면은 적힌 자리 그대로다.
  assert.equal(casting.placeOf({ place: 'living', who: 'me', title: '머리를 감았다', text: '머리를 감았다.' }, { turn: 60, month: 6, now: 1 }, () => true), 'living')
})
// 첫사랑 사이에 고르는 일과 가족 여행(stories-w.js), 오랜만에 나온 친구(klass.js)
const loving = (turn, id, state = 'like', more = {}) => Object.assign(at(turn), { affair: null, omen: null, heart: { id, from: turn - 14, turn: turn - 6, trust: 0, state, step: 2, note: '', ...more } })
test('첫사랑의 고르는 일: 좋아하는 아이가 없는 집과 끝난 집에는 안 온다', () => {
  const tales = e.storiesW.filter((x) => x.id.startsWith('w-love-'))
  assert(tales.length >= 7)
  for (let turn = 60; turn < 96; turn++) {
    const none = Object.assign(at(turn), { heart: null }),
      over = loving(turn, 'library', 'over'),
      gone = loving(turn, 'silent')
    gone.flags.newSchool = turn - 1
    for (const x of tales) for (const s of [none, over, gone]) assert(!x.if(s), x.id + ' ' + turn)
  }
})
test('첫사랑의 고르는 일: 앞의 일에서 세 달은 띄우고, 고른 것은 말문만 움직인다', () => {
  const s = loving(74, 'silent'),
    x = e.storyOf('w-love-grade')
  assert(x.if(s))
  assert(!x.if(loving(74, 'silent', 'like', { turn: 72 })))
  const was = { ...s.heart },
    item = { kind: 'story', id: x.id, week: s.week }
  s.queue.unshift(item)
  assert(e.choose(s, item, 1))
  assert.equal(s.heart.trust, was.trust - 1)
  for (const k of ['id', 'turn', 'step', 'state']) assert.equal(s.heart[k], was[k], k)
  assert.equal(s.heart.side, 74)
  assert(!e.storyOf('w-love-moms').if(s), '같은 달에 또 온다')
  s.turn = 77
  assert(e.storyOf('w-love-moms').if(s))
})
test('첫사랑의 고르는 일: 보기마다 몇 주 뒤에 돌아오는 줄이 있고 이름표가 다 바뀐다', () => {
  for (const x of e.storiesW) {
    const rows = e.afterBook[x.id]
    assert.equal(rows?.length, x.pick.length, x.id)
    for (const s of [...Object.keys(e.hearts.plots).filter((id) => id !== 'gloves').flatMap((id) => [loving(86, id), loving(86, id, 'dating')])])
      for (const t of [x.title, x.text, ...x.pick.flatMap((p) => [p.say, p.then, p.miss?.then || '']), ...rows.map((r) => r.t)]) assert.doesNotMatch(e.tell(s, t), /[{}]|undefined|\[object/, x.id)
  }
})
test('첫사랑의 고르는 일: 중2에 첫사랑이 있던 집은 고1까지 여섯 번 넘게 고른다', () => {
  const counts = []
  for (let i = 0; i < 40 && counts.length < 6; i++) {
    const s = e.startFamily({ girl: i % 2, diff: i % 3, name: '재이' }, 3000 + i * 31)
    if (!['silent', 'pal'].includes(e.hearts.plotOf(s))) continue
    while (s.turn < 96) {
      const item = e.current(s)
      if (item) e.autoItem(s, item)
      else e.weekTick(s)
    }
    // 이사나 전학으로 끊긴 집은 뺀다.
    if (e.hearts.state(s) === 'gone' || !s.heart || s.heart.from > 60) continue
    counts.push(Object.entries(s.seen).filter(([id, t]) => /^(l|w-love)-/.test(id) && t >= 60).length)
  }
  assert(counts.length >= 4, '첫사랑이 이어진 집이 ' + counts.length)
  assert(counts.reduce((a, b) => a + b) / counts.length >= 6, counts.join())
})
test('가족 여행: 고른 여름에는 여행지의 일이 꼭 하나 오고, 해마다 다르고, 사진이 남는다', () => {
  // 통장이 빈 여름에는 여행을 못 고른다. 여름마다 여유가 있던 집으로 본다.
  for (const [seed, options] of [[7, {}], [6, { girl: 1, mom: 1 }], [9, { diff: 2 }]]) {
    const s = e.startFamily(options, seed),
      came = []
    const policy = { ...e.plainPolicy, holiday: (z, open) => open.find((h) => h.i === 4) || open[0] }
    while (s.turn < 104) {
      const item = e.current(s)
      if (!item) {
        e.weekTick(s)
        continue
      }
      e.autoItem(s, item, policy)
      if (String(item.id).startsWith('w-trip-')) {
        assert.equal(e.month(s), 8)
        came.push(item.id)
        assert(s.album.some((r) => r.turn === s.turn && r.title === e.tell(s, e.faceTale(s, e.storyOf(item.id)).title)), item.id + ' 사진이 앨범에 없다')
      }
    }
    assert.equal(came.length, s.holidayHistory.filter((h) => h.kind === 4).length)
    assert(came.length > 1)
    assert.equal(new Set(came).size, came.length, came.join())
  }
})
test('가족 여행: 안 간 집에는 안 오고, 고른 것이 여름 사진의 말이 되고, 따로 사는 집은 둘이 간다', () => {
  const s = at(101)
  assert(!e.scheduledTasks(s).some((q) => /^w-trip-/.test(q.id)))
  s.holiday = { kind: 4, turn: 101, text: '앞의 말', title: '가족 여행' }
  const item = e.scheduledTasks(s).find((q) => /^w-trip-/.test(q.id))
  assert(item)
  s.queue.unshift({ ...item, week: s.week })
  assert(e.choose(s, s.queue[0], 0))
  assert.notEqual(s.holiday.text, '앞의 말')
  assert.doesNotMatch(s.holiday.text, /[{}]/)
  const apart = at(101)
  apart.flags.separate = true
  assert.equal(e.tripTale(apart), 'w-trip-two')
  // 여행 이야기는 달력만 부른다.
  assert(e.storiesW.filter((x) => x.id.startsWith('w-trip-')).every((x) => x.day))
})
test('흐르는 줄: 네 달 넘게 안 나온 친구는 누구인지 붙이고, 얼마 전에 나온 친구는 이름만 부른다', () => {
  const s = at(90),
    tag = e.paths.tags[e.paths.four(s)[0]],
    line = `{${tag}}이/가 빵을 샀다.`,
    name = e.tell(s, `{${tag}}`)
  s.named = { [name]: 85 }
  assert.equal(e.tell(s, globalThis.klass.again(s, line)), '초등학교 때 같은 반이던 ' + e.tell(s, line))
  s.named = { [name]: 86 }
  assert.equal(globalThis.klass.again(s, line), line)
  s.named = { [name]: 60 }
  // 벌써 꾸미는 말이 있거나 아이가 한 말이면 안 붙인다.
  for (const t of [`강릉에 사는 {${tag}}이/가 왔다.`, `“{${tag}}이/가 왔어.”`]) assert.equal(globalThis.klass.again(s, t), t)
  globalThis.klass.spoke(s, e.tell(s, line))
  assert.equal(s.named[name], 90)
  // 적어 둔 것이 없는 옛 저장. 단짝은 자주 나오던 아이라 붙이지 않는다.
  delete s.named
  assert.equal(globalThis.klass.again(s, '{친구}이/가 왔다.'), '{친구}이/가 왔다.')
  assert.equal(globalThis.klass.again(s, '{아이}이/가 잤다.'), '{아이}이/가 잤다.')
})
// ── 그 집에만 나오는 카드(onlys.js) ──
test('이번 계절에만 카드: 여덟 해 내내 같은 카드는 한 번만 내밀고, 다섯 장과 아이가 바란 것과 지난번 방향은 남는다', () => {
  let seasons = 0,
    dealt = 0,
    told = 0,
    due = 0
  const kinds = new Set()
  for (const i of [0, 4, 9, 13]) {
    const { options, seed } = familyOf(i),
      s = e.startFamily({ ...options, area: undefined }, seed),
      met = new Set(),
      policy = e.autoPolicy(i % 2 ? 'heart' : 'balance'),
      plain = policy.season
    let picked = null,
      heard = 0
    // 새 카드가 나오면 언제나 그것을 고르는 집
    policy.season = (z) => {
      const rows = e.seasonDirs(z),
        only = rows.filter((r) => r.only),
        fresh = only.find((r) => r.only.fresh)
      if (picked) {
        const end = e.onceEnd(z)
        assert(end, picked.key + ': 끝의 한마디가 없다')
        assert.equal(end.name, e.tell(z, picked.name))
        assert.doesNotMatch(end.text, /[{}]|undefined|NaN/)
        assert.equal(z.album.find((n) => n.only === picked.key).body, end.text)
        due += picked.flow.length
        told += heard
      }
      picked = null
      heard = 0
      assert.equal(rows.length, 5)
      assert(only.length <= 2)
      for (const key of ['study', z.wishDir, ...(z.since ? [z.dir] : [])]) assert(rows.some((r) => r.key === key), `${e.stamp(z)} ${key} 카드가 빠졌다`)
      for (const r of only) {
        assert(!met.has(r.only.key), r.only.key + ' 카드가 두 번 나왔다')
        met.add(r.only.key)
        if (r.only.fresh) kinds.add(r.only.key)
      }
      seasons++
      dealt += !!only.length
      if (!fresh) return { ...plain(z), once: '' }
      picked = fresh.only
      return { dir: picked.base, once: picked.key, role: z.role, board: fresh.board }
    }
    for (let n = 0; n < 9000 && s.turn < 114; n++) {
      const item = e.current(s)
      if (item) e.autoItem(s, item, policy)
      else heard += (e.weekTick(s)?.lines || s.lines || []).filter((l) => picked && String(l.back || '').endsWith(', ' + e.tell(s, picked.name))).length
    }
    for (const k in s.once) assert(!(s.passedBy || []).some((r) => r.key === k), k + ': 고른 카드가 지나친 카드에도 있다')
  }
  assert(dealt / seasons > 0.7, `카드가 나온 계절 ${dealt}/${seasons}`)
  assert(kinds.size >= 20, `새 카드 ${kinds.size}가지`)
  assert(told / due > 0.9, `흐른 줄 ${told}/${due}`)
})
test('이번 계절에만 카드: 고르기 전에 보인 값만큼 그 자리에서 움직이고, 물건을 파는 카드는 돈이 들어온다', () => {
  for (const c of e.onceDirs.filter((c) => c.fresh)) {
    const s = at(c.span[0], 7),
      z = copy(s),
      seen = Object.fromEntries(e.applyEffects(z, e.onceSay(z, c, 'fx')))
    const { moved } = e.settleOnce(s, c.key, [c])
    for (const [k, n] of moved) if (k !== '현금') near(n, seen[k], c.key + ' ' + k)
    const cash = Object.fromEntries(moved)['현금'] || 0
    near(cash, -(c.price || 0), c.key + ' 현금')
    // 어느 카드나 얻는 것과 잃는 것이 있다.
    assert(c.good && c.bad)
    assert.equal(s.after.filter((x) => x.id === 'only-' + c.key).length, c.flow.length)
  }
  assert(e.onceDirs.some((c) => c.price < 0))
  // 카드에 적어 준 숫자가 고른 뒤에 뜨는 숫자와 같다.
  const s = at(60, 3)
  s.since = { ...e.snapshot(s), turn: 57 }
  const card = e.onceOffers(s)[0]
  assert(card)
  const told = e.onceMoves(s, card),
    { moved } = e.setSeason(s, { once: card.key, dir: card.base })
  same(moved.filter(([k]) => k !== '현금').sort(), told.sort())
})
test('이번 계절에만 카드: 기숙사 아이와 따로 사는 집에는 그 집에 맞는 것만 오고, 옛 저장도 이어진다', () => {
  const dorm = e.onceDirs.filter((c) => c.dorm),
    apart = e.onceDirs.filter((c) => c.apart)
  assert(dorm.length && apart.length)
  const s = at(66)
  for (const c of dorm) assert(!e.onceFits(s, c))
  for (const c of apart) assert(!e.onceFits(s, c))
  s.flags.separate = 90
  for (const c of e.onceDirs.filter((c) => c.pair)) assert(!e.onceFits(s, c), c.key)
  // 새 카드가 생기기 전의 저장에는 once 와 passedBy 에 정해진 카드만 있거나, 아예 없다.
  for (const old of [{ once: { swim: 30 }, passedBy: [{ key: 'cook', turn: 33 }] }, { once: undefined, passedBy: undefined }]) {
    const z = at(60)
    Object.assign(z, old)
    delete z.flags.onceEnd
    assert.equal(e.onceEnd(z), null)
    e.closeOnce(z)
    assert.equal(e.seasonDirs(z).length, 5)
    assert(e.setSeason(z, { dir: 'balance' }))
  }
})
// ── 고3 봄과 여름의 큰일과 꿈꾸던 대학 (senior.js) ──
const senior = globalThis.seniorYear ?? e.seniorYear,
  seniorIds = Object.keys(e.affairs).filter((id) => e.affairs[id].senior)
test('고3 큰일: 셋이 서로 다른 꼴이고, 앞 달력에는 안 들어가고, 절반쯤의 집에 많아야 하나 온다', () => {
  assert.equal(seniorIds.length, 3)
  assert.equal(new Set(seniorIds.map((id) => e.affairs[id].form)).size, 3)
  for (const { plan } of calendars) assert(plan.every((p) => !seniorIds.includes(p.id)))
  let came = 0
  const kinds = new Set()
  for (let n = 0; n < 200; n++) {
    const s = at(108, 7000 + n * 13, { diff: n % 3 })
    s.recommendations = n % 2 ? [e.colleges.find((c) => c.recommended).school] : []
    let got = ''
    for (s.turn = 108; s.turn <= 113 && !got; s.turn++) for (s.week = 0; s.week < 4 && !got; s.week++) got = senior.pick(s, (id) => e.affairMay(s, id) && e.affairs[id].when(s))
    if (!got) continue
    came++
    kinds.add(got)
    s.affairs = { [got]: 'good' }
    for (s.turn = 108; s.turn <= 113; s.turn++) assert.equal(senior.pick(s, () => true), '', '두 번째 일이 온다')
  }
  assert(came >= 80 && came <= 130, came + '집')
  assert.equal(kinds.size, 3)
})
test('고3 큰일: 제일 늦게 시작해도 원서를 내는 주 전에 끝난다', () => {
  const autos = e.autoPolicy('balance')
  for (const id of seniorIds) {
    const def = e.affairs[id],
      turn = e.affairTurns(at0, id).at(-1),
      s = e.fastForward(e.startFamily({ name: '지우' }, 4242), turn)
    delete s.flags.separate
    delete s.flags.jobless
    // 다른 일로 밀려서 제일 늦게 열린 집
    while (e.weekNo(s) < senior.latest) e.current(s) ? e.autoItem(s, e.current(s), autos) : e.weekTick(s)
    Object.assign(s, { omen: null, affair: null, nap: null, affairPlan: [], affairs: {}, recommendations: [e.colleges.find((c) => c.recommended).school], truths: { [id]: Object.keys(def.truths || {})[0] } })
    s.queue = [{ kind: 'story', id: def.open, week: s.week, affair: true }]
    while (s.affairs[id] == null && s.turn < 118) e.current(s) ? e.autoItem(s, e.current(s), autos) : e.weekTick(s)
    assert(e.weekNo(s) < 114 * 4 + 2, `${id}: ${s.turn}달 ${s.week}주에 끝났다`)
    assert(['good', 'bad'].includes(s.affairs[id]), id + s.affairs[id])
  }
})
test('고3 큰일: 원서 얘기를 피하는 일은 6월 넷째 주에 단발 이야기가 잡혀 있어도 열리고, 이어지는 이야기는 밀지 않는다', () => {
  const plain = (id) => {
    const s = Object.assign(at(111, 5), { week: 3, affair: null, crux: null, due: [], affairs: {}, omen: { id: 'susi', from: 444, until: 446, used: [0], asked: 0 } })
    s.queue = [{ kind: 'story', id, week: 3 }]
    e.openAffair(s)
    return s
  }
  const open = plain('s-legshake')
  assert.equal(open.queue[0]?.id, 'w-susi-open')
  assert(open.due.some((d) => d.id === 's-legshake' && d.turn === 112) && !open.queue.some((q) => q.id === 's-legshake'))
  const kept = plain('w-debt-letter')
  assert.deepEqual([kept.queue.map((q) => q.id), kept.due.length], [['w-debt-letter'], 0])
})
test('고3 큰일: 끝에서 고른 것이 9월 원서에서 쓸 수 있는 곳, 점수, 장학금, 담임의 말을 바꾼다', () => {
  const s = graduate()
  Object.assign(s, { turn: 114, sat: null, picks: [], offers: [] })
  const free = e.colleges.filter((c) => !e.canApply(s, c.id, [])),
    withFlag = (flag) => {
      const z = copy(s)
      z.flags[flag] = 999
      return z
    }
  assert.equal(senior.desk(s).length, 0)
  const four = withFlag('fourOnly'),
    list = []
  for (const c of e.colleges) if (!e.canApply(four, c.id, list)) list.push(c.id)
  assert.equal(list.length, 4)
  assert(e.teacherPicks(four).length <= 4)
  const gone = withFlag('recGone'),
    rec = free.find((c) => c.recommended)
  assert(rec && e.canApply(gone, rec.id, []).includes('추천'))
  const doc = free.find((c) => c.kind === '종합')
  assert(e.earlyScore(withFlag('selfWrote'), doc) > e.earlyScore(s, doc))
  assert(e.earlyScore(withFlag('momWrote'), doc) < e.earlyScore(s, doc))
  // 어느 동네에 살아도 집에서 다닐 데와 국립대만으로 쓸 곳이 남는다.
  for (let area = 0; area < e.towns.length; area++) {
    const home = Object.assign(withFlag('homeOnly'), { area }),
      open = e.colleges.filter((c) => !e.canApply(home, c.id, []))
    assert(open.length >= 6, e.towns[area][0] + ' ' + open.length)
    assert(open.every((c) => c.national || c.free || e.offerCosts(home, c).local))
    for (const c of open) {
      const line = senior.teacher(home, c)
      assert.match(line, e.offerCosts(home, c).local ? /통학/ : c.free ? /등록금/ : /국립대/)
    }
  }
  const paid = e.colleges.find((c) => !c.free && c.field !== 2 && !c.national)
  assert.equal(e.offerCosts(withFlag('feeSet'), paid).aid - e.offerCosts(s, paid).aid, Math.min(40, e.offerCosts(s, paid).fee - e.offerCosts(s, paid).aid))
  for (const flag of ['fourOnly', 'recGone', 'selfWrote', 'momWrote', 'homeOnly', 'feeSet']) {
    const lines = senior.desk(withFlag(flag))
    assert.equal(lines.length, 1, flag)
    same(flaws(lines[0]), [], flag)
    // 재수하는 해에는 작년 일로 막지 않는다.
    const again = Object.assign(withFlag(flag), { turn: 126 })
    assert.equal(senior.desk(again).length + senior.bonus(again, doc) + senior.aid(again), 0, flag)
  }
})
test('이어짐: 결석, 도시락, 통장, 특강, 전학은 뒤에 오는 글이 앞일과 어긋나지 않는다', () => {
  // 무단결석이 남은 아이는 5월에도 9월에도 추천을 못 받는다.
  const s = graduate()
  s.turn = 110
  assert(e.canBeRecommended(s))
  s.cruxes = { quit: { end: 'lost', turn: 92 } }
  assert(!e.canBeRecommended(s))
  // 여름 석 달짜리 도시락을 9월에도 ‘한 달째’라고 하지 않고, 수능이 있는 11월부터는 오지 않는다.
  const lunch = e.storyOf('o-lunch')
  const told = [112, 113, 114, 116].map((turn) => ({ ...s, turn }))
  assert.equal(new Set(told.slice(0, 3).map((z) => e.tell(z, lunch.text))).size, 3)
  same(told.map((z) => !!lunch.if(z)), [true, true, true, false])
  // 몇 달 전에 넘은 금액은 지금 든 돈으로 말하고, 언제 넘었는지 모르는 옛 저장도 그렇게 한다.
  const bank = (say, sayAt) => e.fundLine({ ...s, seen: {}, hush: 0, 대학통장: 643, fund: { each: 10, from: 36, book: [], missed: 0, told: {}, say, ...(sayAt != null && { sayAt }) } })
  assert(!bank('at500', 109).text.includes('643'))
  for (const old of [100, null]) assert(bank('at500', old).text.includes('643만 원'))
  assert.equal(bank('gift', 100), null)
  // 윈터스쿨을 겪은 겨울에는 특강 셋이 오지 않는다. 전학한 집의 새 반에는 이웃집 엄마가 없다.
  const winter = { ...s, turn: 105, board: Array(7).fill('academy:1'), seen: {} }
  assert(e.storyOf('u-three').if(winter) && !e.storyOf('u-three').if({ ...winter, seen: { 'd-winter': 103 } }))
  const six = { ...s, turn: 43, seen: {}, flags: { newSchool: 35 } }
  assert(!e.storyOf('a-wrong-chat').if(six) && !e.classMom(six).includes('이웃'))
  assert.equal(e.classMom({ ...six, flags: { newSchool: 35, moved: 35 } }), '{이웃} 엄마')
})
test('꿈꾸던 대학: 추천을 놓치면 다시 꺼내고, 정한 대로 아이가 원서 한 장을 말하고, 결말에 한 줄이 남는다', () => {
  const s = graduate(),
    c = e.colleges.find((x) => x.recommended && e.suits(s, x))
  Object.assign(s, { turn: 112, sat: null, goal: { id: c.id, turn: 85, near: c.id }, recommendations: [], outcomes: [], offers: [], conversations: [] })
  s.mock = [marks(3, 80)]
  assert.equal(senior.lost(s), 'rec')
  const bus = e.storyOf('u-dream-bus'),
    said = e.tell(s, bus.pick[0].then)
  assert(bus.if(s))
  // 정시 군과 작년 백분위는 대학 표에 적힌 그대로다.
  assert(said.includes(c.group + '군') && said.includes(String(Math.round(c.pct))), said)
  assert.equal(senior.lost({ ...s, recommendations: [c.school] }), '')
  const near = senior.sister(s)
  if (near) {
    assert(near.school === c.school || near.major === c.major)
    assert(!near.recommended && near.cut <= c.cut + 2)
    assert.equal(e.canApply(s, near.id, []), '')
    assert.equal(e.childCard({ ...copy(s), turn: 114, flags: { ...s.flags, dreamSide: 999 } }, false).id, near.id)
  }
  const winter = Object.assign(copy(s), { turn: 118, sat: marks(3, 80) })
  winter.flags.dreamWinter = 999
  assert.equal(e.childCard(winter, true).id, c.id)
  // 수시에 붙은 집은 정시를 못 쓰니 1월 이야기도 안 온다.
  assert(!e.storyOf('u-dream-winter').if({ ...winter, offers: [3] }))
  assert.equal(senior.echo(winter, c.id), '')
  winter.seen['u-dream-bus'] = 112
  winter.admission = '정시'
  assert(e.applicationEcho(winter, c.id).includes('정시'))
  assert(e.applicationEcho(winter, -1).includes(c.school))
})
test('원하던 대학의 다른 과에 들어가면 합격한 과와 떨어진 과를 구별하고 학교를 못 갔다고 하지 않는다', () => {
  const goal = e.colleges[12], final = e.colleges[14]
  for (const won of [true, false]) {
    const s = ready({}, {
      queue: [], week: 0, goal: { id: goal.id, turn: 84 }, outcomes: [{ id: goal.id, win: won }],
      registered: final.id, offers: won ? [goal.id, final.id] : [final.id],
    })
    assert.equal(e.dreamEnd(s), won ? 'won' : 'near')
    e.collegeNights(s)
    const item = e.current(s)
    assert.equal(item.id, won ? 'q2-dream-won' : 'q2-dream-lost')
    const v = e.openStory(s, item)
    assert(v.text.includes(goal.major) && v.text.includes(final.major), v.text)
    assert(e.choose(s, item, 0))
    const line = e.applicationEcho(s, final.id)
    assert(line.includes(goal.major) && !/못 간 거|안 갔잖아/.test(line), line)
  }
})
test('등록한 밤과 2월의 대답이 함께 남는다. 같은 대학의 두 학과도 구분해 졸업 뒤에 열다섯 가지로 돌아본다', () => {
  for (const [kid, mine] of [[3, 7], [12, 14]]) {
    const lines = new Set()
    for (const [how, held, who] of [
      ['gave', false, 'kid'], ['yielded', true, 'kid'], ['agreed', false, 'mine'], ['forced', false, 'forced'], ['forced', true, 'forced'],
    ]) {
      const final = who === 'kid' ? kid : mine,
        s = ready({}, { queue: [], week: 0, offers: [kid, mine], registered: final, admission: '정시' }, { mom: +(kid === 12) }),
        id = 'q2-night-' + who
      e.keepNight(s, { mine, kid, final, how, held })
      e.collegeNights(s)
      assert(!s.queue.length)
      e.weekTick(s)
      const item = e.current(s)
      assert.equal(item?.id, id)
      const view = e.openStory(s, item)
      if (e.colleges[kid].school === e.colleges[mine].school) {
        for (const at of s.offers) assert(view.text.includes(e.colleges[at].title), view.text)
        assert(e.kidReason(s, kid, mine).includes(e.colleges[kid].major))
      }
      const before = e.nightEcho(s, final)
      assert(before && !e.nightEcho(s, -1))
      for (const p of view.picks) {
        const z = copy(s)
        assert(e.choose(z, item, p.i))
        assert.equal(z.collegeNight.reply, p.say)
        const restored = e.moments.mend(e.mendSave(JSON.parse(JSON.stringify(z)))),
          line = e.epilogue(restored, final).chosen
        assert(line && line !== before && line.includes(e.tell(z, e.storyOf(id).pick[p.i].nightLine)), line)
        assert(!/[{}]|undefined|으로\/로/.test(line), line)
        lines.add(line)
        // 옛 저장이나 실제로 고르지 않은 말은 등록한 밤까지만 돌아본다.
        delete z.collegeNight.reply
        assert.equal(e.nightEcho(z, final), before)
        z.collegeNight.reply = '고른 적 없는 말'
        assert.equal(e.nightEcho(z, final), before)
        assert(!e.nightEcho({ ...restored, turn: 131 }, final))
      }
      assert.equal(s.collegeNight.reply, undefined)
    }
    assert.equal(lines.size, 15)
  }
})
test('형편: 넉넉한 집은 학원을 셋 다녀도 달마다 남고, 빠듯한 집은 셋이면 모자라고 하나도 아슬아슬하다', () => {
  const net = (diff, turn, board) => {
    const s = e.makeFamily({ diff }, 5)
    s.turn = turn
    e.issueMonth(s)
    Object.assign(s, { board: [...board], meter: null })
    return e.monthMoney(s, true).net
  }
  const three = ['academy:1', 'rest', 'academy:2', 'rest', 'academy:4', 'self:1', 'rest'],
    single = ['academy:1', 'rest', 'self:2', 'rest', 'self:4', 'self:1', 'rest']
  for (const turn of [60, 88, 100, 110]) {
    const [rich, both, tight] = [0, 1, 2].map((diff) => net(diff, turn, three))
    assert(rich >= 15, `넉넉한 집 ${turn}: ${rich}`)
    assert(rich > both && both > tight, `${turn}: ${[rich, both, tight]}`)
    assert(tight < 0, `빠듯한 집 ${turn}: ${tight}`)
    const [r1, , t1] = [0, 1, 2].map((diff) => net(diff, turn, single))
    assert(r1 >= 60 && t1 <= 45, `학원 하나 ${turn}: ${[r1, t1]}`)
  }
})
test('고3 큰일: 그 일이 있는 집은 원서를 내기 전까지 바쁜 달로 쳐서 소소한 하루가 비킨다', () => {
  const s = at(111, 9)
  s.affair = null
  s.affairs = {}
  s.queue = []
  for (const id of ['u-dream-bus', 'u-dream-way']) delete s.seen[id]
  assert(!e.seniorYear.full(s))
  assert(e.seniorYear.full({ ...s, affairs: { rival: 'good' } }))
  assert(e.seniorYear.full({ ...s, seen: { ...s.seen, 'u-dream-bus': 110 } }))
  assert(!e.seniorYear.full({ ...s, turn: 114, affairs: { rival: 'good' } }))
})
// 해마다 3월에 키를 잰 집. tired 는 그 여덟 해 내내의 피곤함이다.
function measuredHome(seed, girl, tired) {
  const s = e.makeFamily({ girl }, seed)
  s.heights = []
  s.record = []
  for (let t = 24; t < 120; t++) {
    s.turn = t
    if (t % 12 === 0) e.heightMark(s)
    s.record.push({ turn: t, tired })
  }
  return s
}
test('키: 우리 아이는 평균보다 2cm쯤 크고, 많이 벌어져도 6cm 안팎이다', () => {
  const adult = [174.1, 161.5]
  for (const girl of [0, 1]) {
    const gaps = Array.from({ length: 200 }, (_, i) => measuredHome(i * 13 + 1, girl, 45).heights.at(-1).cm - adult[girl])
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
    assert(mean > 1.2 && mean < 2.8, `가운데 ${mean}`)
    assert(Math.min(...gaps) > -5.5 && Math.max(...gaps) < 9.5, `${Math.min(...gaps)} ${Math.max(...gaps)}`)
  }
})
test('키: 푹 쉰 아이가 더 크지만 여덟 해를 합쳐 3cm 를 넘지 않고, 줄어드는 해는 없다', () => {
  for (let seed = 1; seed < 40; seed++) {
    const [well, plain, worn] = [15, 45, 80].map((tired) => measuredHome(seed, seed % 2, tired))
    const last = (s) => s.heights.at(-1).cm
    assert(last(well) > last(plain) && last(plain) >= last(worn), `${seed}`)
    assert(well.heights.reduce((sum, r) => sum + (r.care || 0), 0) <= 3.01)
    for (const s of [well, plain, worn])
      s.heights.slice(1).forEach((r, i) => assert(r.cm > s.heights[i].cm, `${seed}: ${s.heights[i].cm} > ${r.cm}`))
    // 까닭은 더 크거나 덜 큰 해에만 적힌다.
    assert(well.heights[1].why && worn.heights[1].why && !plain.heights[1].why)
  }
})
test('키: 2월에 미리 본 키와 3월에 잰 키가 같고, 예전에 재 둔 키에서 이어진다', () => {
  const s = measuredHome(9, 0, 20)
  Object.assign(s, { turn: 59, heights: s.heights.filter((r) => r.grade <= 4), record: s.record.filter((r) => r.turn < 59) })
  const soon = e.yearDays.yearEnd(s).now
  s.record.push({ turn: 59, tired: 90 })
  s.turn = 60
  assert.equal(e.heightMark(s).cm, soon)
  // 예전 방식으로 잰 작은 아이도 재 둔 키에서 한 해 치만 큰다.
  const old = measuredHome(9, 0, 45)
  old.heights = [{ grade: 4, turn: 48, cm: 150, diff: 5, line: '' }]
  old.turn = 60
  const next = e.heightMark(old)
  assert(next.cm > 150 && next.cm < 162, `${next.cm}`)
})
test('두 번 떨어진 승진 심사도 가을부터 다음 해 12월까지 달력에 뜨고 월급이 한 번만 오른다', () => {
  // 두 해 모두 야근하지 않고 탈락하는 집. 결과를 미리 넣지 않고 심사에서 고른 대로 다음 이야기를 기다린다.
  const s = at(e.turnOf('중2-8'))
  let seed = 1
  while (seed < 1000 && (e.roll({ ...s, seed }, 'rise/1', 0) < 0.4 || e.roll({ ...s, seed }, 'rise/2', 0) < 0.55)) seed++
  assert(seed < 1000)
  const z = at(s.turn, seed)
  z.queue = []
  e.choose(z, ask(z, e.storyOf('r-rise')), 1)
  for (const [date, id, answer] of [['중2-12', 'r-rise-miss', 0], ['중3-9', 'r-rise-again', 1], ['중3-12', 'r-rise-end', 0]]) {
    const turn = e.turnOf(date)
    assert(z.due.some((d) => d.id === id && d.turn === turn), id)
    z.turn = turn
    e.issueMonth(z)
    const item = z.queue.find((v) => v.id === id)
    assert(item, id)
    z.week = item.week
    z.queue = [item]
    const v = e.openStory(z, item)
    assert(v.echo?.when && v.echo.say && !flaws(v.echo.when + v.echo.say).length, id)
    if (id === 'r-rise-miss') {
      assert.equal(v.echo.say, '하던 대로 하고 저녁은 집에서 먹는다')
      const old = e.openStory(z, { ...item, from: 'r-rise' }).echo
      assert.equal(old.when, v.echo.when)
      assert.equal(old.title, '올해 승진 대상자')
      assert(!old.say)
      assert.equal(e.openStory(z, { ...item, from: 'missing-key' }).echo, null)
    }
    assert(v.picks.some((p) => p.i === answer && !p.why))
    e.choose(z, item, answer)
    assert.equal(z.seen[id], turn)
  }
  assert(!z.flags.riseWin)
  const before = z.salary[0]
  e.closeMonth(z)
  assert.equal(z.salary[0], before + 12)
  e.closeMonth(z)
  assert.equal(z.salary[0], before + 12)
})
test('월급: 해마다 3월에 오르고 생활비도 늘고, 승진은 발표를 들은 달에 한 번만 오른다', () => {
  for (const diff of [0, 1, 2]) {
    const s = e.startFamily({ name: '채은', girl: 1, mom: 0, diff, area: 2 }, 31),
      pay = e.sum(s.salary),
      policy = e.autoPolicy('balance')
    let guard = 0
    while (s.turn < 37 && guard++ < 900) {
      const item = e.current(s)
      if (item) e.autoItem(s, item, policy)
      else e.weekTick(s)
    }
    const up = e.sum(s.salary) - pay
    assert(up >= 11 && up <= 60, `${diff}: ${up}`)
    // 승진한 집
    Object.assign(s, { turn: 70, week: 0, queue: [] })
    delete s.flags.raise
    delete s.flags.raise2
    Object.assign(s.flags, { rise: 1, riseWin: true })
    // 1월 말에는 승진분만, 2월 말에는 3월에 오르는 월급과 생활비가 더해진다. 발표를 또 봐도 승진분은 한 번뿐이다.
    const before = [...s.salary],
      living = s.living,
      [mine, other, prices] = [[13, 8, 17], [9, 6, 12], [7, 4, 8]][diff]
    for (const [turn, add, more, cost] of [[71, 38, 0, 0], [72, 38 + mine, other, prices], [73, 38 + mine, other, prices]]) {
      s.seen['r-rise-win'] = s.turn
      e.closeMonth(s)
      assert.deepEqual([s.turn, ...s.salary, s.living], [turn, before[0] + add, before[1] + more, living + cost])
    }
  }
})
// ── 성향에 맞는 일이 조금 더 자주 ──
// 표(story/leans.js)와 줄의 lean 칸을 잠깐 바꿔 끼우고 일이 끝나면 되돌린다.
function withLeans({ stories = {}, affairs = {}, line = () => undefined }, work) {
  const tables = [[e.storyLeans, stories], [e.affairLeans, affairs]],
    was = tables.map(([t]) => ({ ...t })),
    lines = e.feedLines.map((r) => r.lean),
    fill = (t, rows) => {
      for (const id of Object.keys(t)) delete t[id]
      Object.assign(t, rows)
    }
  tables.forEach(([t, rows]) => fill(t, rows))
  e.feedLines.forEach((r, i) => (r.lean = line(r, i)))
  try {
    return work()
  } finally {
    tables.forEach(([t], k) => fill(t, was[k]))
    e.feedLines.forEach((r, i) => (lines[i] === undefined ? delete r.lean : (r.lean = lines[i])))
  }
}
test('기울기: 맞으면 크고 반대면 작고, 두드러진 둘은 더 세고, 0.5와 2.2 사이다', () => {
  const kids = Array.from({ length: 300 }, (_, i) => e.makeFamily({ girl: i % 2 }, 40000 + i * 13)),
    pairs = new Set()
  for (const s of kids) {
    const bold = e.boldNatures(s)
    same(bold, e.boldNatures(copy(s)))
    assert.equal(new Set(bold).size, 2)
    pairs.add([...bold].sort().join())
    assert.equal(e.leanOf(s, undefined), 1)
    for (const [key, nature] of Object.entries(e.leanNature)) {
      const [yes, no] = [key, '-' + key].map((w) => e.leanOf(s, w)).sort((a, b) => b - a)
      assert.equal(e.leanOf(s, s.temper[key] ? key : '-' + key), yes)
      if (bold.includes(nature)) assert(yes > 1.6 && no < 0.7, key)
      else same([yes, no], [1.6, 0.7])
    }
    for (const words of ['social sensitive', '-order love2', 'love1 love4', '-resilient -competitive'])
      for (const force of [e.leanStory, e.leanAffair]) assert(e.leanOf(s, words, force) >= 0.5 && e.leanOf(s, words, force) <= 2.2, words)
  }
  assert.equal(pairs.size, (e.natures.length * (e.natures.length - 1)) / 2, '두드러진 둘의 짝')
})
test('기울기: 적힌 이야기와 큰일은 다 있고, 적힌 말은 다 아는 말이다', () => {
  const known = (words) => words.split(' ').every((w) => /^love[0-5]$/.test(w) || w.replace(/^-/, '') in e.leanNature) && words.split(' ').length <= 2
  for (const [id, words] of Object.entries(e.storyLeans)) assert(e.storyOf(id) && known(words), `${id}: ${words}`)
  for (const [id, words] of Object.entries(e.affairLeans)) assert(e.affairs[id] && known(words), `${id}: ${words}`)
  for (const r of [...e.feedLines, ...e.onceDirs]) if (r.lean != null) assert(known(r.lean), `${r.lean}: ${r.t || r.key}`)
})
test('기울기: 성향이 맞는 아이에게 이야기와 줄과 큰일이 더 자주 오고, 반대인 아이에게도 온다', () => {
  const book = e.storyBook(),
    kids = Array.from({ length: 400 }, (_, i) => e.startFamily({ girl: i % 2, area: i % e.towns.length }, 61000 + i * 17)),
    more = (name, got, low, high) => {
      const rate = (side) => got[side][0] / got[side][1],
        n = rate('yes') / rate('no')
      assert(got.no[0] > 0, name + ': 반대인 아이에게는 안 왔다')
      assert(n > low && n < high, `${name}: ${n.toFixed(2)}배`)
    },
    tally = () => ({ yes: [0, 0], no: [0, 0] }),
    count = (got, s, hit, all = 1) => ((got[s.temper.social ? 'yes' : 'no'][0] += hit), (got[s.temper.social ? 'yes' : 'no'][1] += all))
  // 이달에 섞어 뽑는 이야기 한 편
  const half = (list) => Object.fromEntries(list.filter((_, i) => i % 2).map((id) => [id, 'social']))
  const stories = half(book.pool.map((r) => r.e.id)),
    pool = tally()
  withLeans({ stories }, () => {
    for (const s of kids)
      for (const turn of [40, 66, 90]) {
        const got = e.poolPick({ ...s, turn, queue: [] }, [], 'lean')
        if (got) count(pool, s, +!!stories[got.id])
      }
  })
  more('섞어 뽑는 이야기', pool, 1.1, 2.2)
  // 달이 정해진 이야기가 이 집에 오나
  const plain = [...book.fixed.values()].flat().filter((x) => !x.must && !x.arc && !x.big && x.odds == null && !e.followsUp(x) && !e.everyHome.includes(x.id) && !e.firstTime.includes(x.id)),
    fixed = tally(),
    must = [...new Set([...book.fixed.values()].flat())].filter((x) => x.must || e.everyHome.includes(x.id))
  withLeans({ stories: Object.fromEntries([...plain, ...must].map((x) => [x.id, 'social'])) }, () => {
    for (const s of kids.slice(0, 120)) {
      for (const x of plain.slice(0, 40)) count(fixed, s, +e.comesTo(s, x))
      for (const x of must) assert.equal(e.storyLean(s, x), 1, x.id + ': 꼭 오는 이야기에 기울기가 들었다')
    }
  })
  more('달이 정해진 이야기', fixed, 1.4, 2.4)
  // 흐르는 줄
  const lines = tally()
  withLeans({ line: (r, i) => (i % 2 ? 'social' : undefined) }, () => {
    for (const s of kids)
      for (const act of ['rest', 'weekend', 'school', 'self']) {
        const z = { ...copy(s), turn: 64, feed: {}, feedSaid: {} }
        if (e.feedLine(z, act)) count(lines, s, +(Object.keys(z.feed)[0] % 2 === 1))
      }
  })
  more('흐르는 줄', lines, 1.1, 2.2)
  // 큰일 달력
  const big = tally(),
    affairs = half(Object.keys(e.affairs).filter((id) => !e.affairs[id].senior))
  withLeans({ affairs }, () => {
    for (const s of kids) {
      const plan = e.planAffairs(s)
      count(big, s, plan.filter((p) => affairs[p.id]).length, plan.length)
    }
  })
  more('큰일', big, 1.04, 1.7)
})
test('기울기: 한 판에 멈추는 횟수는 기울기가 없을 때와 3퍼센트 안에서 같다', () => {
  const stopsOf = (i) => {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed),
      policy = e.autoPolicy(['balance', 'study', 'easy'][i % 3], { lent: null, pass: true })
    let stops = 0
    for (let guard = 0; guard < 9000 && e.current(s)?.kind !== 'end'; guard++) {
      const item = e.current(s)
      if (item) {
        if (!['yearend', 'grow'].includes(item.kind) && !e.passOf(s, item)) stops++
        e.autoItem(s, item, policy)
      } else e.weekTick(s)
    }
    return stops
  }
  const homes = Array.from({ length: 10 }, (_, i) => i),
    now = e.sum(homes.map(stopsOf)),
    was = withLeans({}, () => e.sum(homes.map(stopsOf)))
  assert(Math.abs(now / was - 1) < 0.03, `${was}번에서 ${now}번`)
})
test('기울기: 하던 집의 큰일 달력은 그대로 이어지고, 다시 열어도 같은 일이 온다', () => {
  for (const name of Object.keys(webSaves)) {
    const s = reopen(name)
    liveOn(s, Math.min(s.turn + 2, 118))
    s.affairPlan ||= e.planAffairs(s)
    const plan = copy(s.affairPlan),
      open = () => e.mendSave(JSON.parse(JSON.stringify(s)))
    withLeans({ affairs: Object.fromEntries(Object.keys(e.affairs).map((id) => [id, 'social'])) }, () => same(open().affairPlan, plan, '하던 집의 달력이 바뀌었다'))
    const [a, b] = [open(), open()]
    same(liveOn(a, Math.min(s.turn + 8, 118)), liveOn(b, Math.min(s.turn + 8, 118)), name)
    same([a.queue, a.feed, a.affairPlan], [b.queue, b.feed, b.affairPlan], name)
  }
})
// ── 이야기 앞의 놀이 (plays.js) ──
// 아이의 큰일 하나를 겪고 이제 잘 끝나는 이야기만 남은 집
function eased(id = 'left', seed = 5, says = [-6, -14, 5, -8]) {
  const s = at(56, seed),
    def = e.affairs[id]
  s.week = 1
  s.queue = []
  s.affair = { id, from: e.weekNo(s) - 10, last: e.weekNo(s) - 2, heat: 10, first: 60, peak: 82, step: 0, form: def.form, grow: 0, sore: [0, 0], turns: [], says: [] }
  says.forEach((n, i) => {
    const say = '해 준 일 ' + i
    s.affair.turns.push({ say, n })
    s.affair.says.push({ id: def.beats[i % def.beats.length].id, turn: 50 + i, title: '그날 ' + i, say, n, near: i ? 'kitchen' : 'store' })
  })
  const item = { kind: 'story', id: def.good, week: 1, affair: id }
  s.queue.push(item)
  return [s, item]
}
test('놀이: 앞에 선 놀이는 한 번만 하고, 숫자도 한 번만 움직이고, 끝나면 같은 이야기가 열린다', () => {
  for (const kind of e.eventPlays.all()) {
    const def = e.eventPlays.of(kind)
    assert(def.name && typeof def.front === 'function' && typeof def.auto === 'function', kind)
  }
  const [s, item] = eased(),
    before = JSON.stringify(s)
  assert.equal(e.eventPlays.front(s, item), 'thanks')
  assert.equal(JSON.stringify(s), before, '물어보기만 해도 바뀌었다')
  const was = s.신뢰
  assert(e.eventPlays.auto(s, item))
  assert(s.신뢰 > was)
  const now = JSON.stringify(s)
  assert(!e.eventPlays.auto(s, item))
  same(e.eventPlays.close(s, item, { fx: '신뢰+6' }), [])
  assert.equal(JSON.stringify(s), now, '두 번 받았다')
  assert.equal(e.eventPlays.front(s, item), null)
  assert.equal(s.queue[0], item)
  // 저장했다 다시 열어도 또 시작하지 않는다.
  const again = e.mendSave(JSON.parse(JSON.stringify(s)))
  assert.equal(e.eventPlays.front(again, again.queue[0]), null)
  // 없어진 놀이가 적힌 저장도 멈추지 않는다.
  assert.equal(e.eventPlays.front(s, { kind: 'story', id: 'a-graduation', play: { kind: '없는 놀이' } }), null)
  same([0.04, 0.55, 0.97].map(e.eventPlays.tenth), [0.1, 0.6, 0.9])
  assert.equal(e.eventPlays.odds(0.6), '열 번에 여섯 번')
})
test('큰일이 끝난 뒤에는 남은 일만 보이고, 오래 끈 사정과 부모가 답한 날을 구별한다', () => {
  const s = at(61, 9)
  for (const [id, def] of Object.entries(e.affairs)) {
    if (def.form !== 'clock') continue
    const todo = def.way.todo
    for (let mask = 0; mask < (1 << todo.length); mask++) {
      const got = todo.map((_, i) => i).filter((i) => mask & (1 << i))
      const a = { id, form: 'clock', got }
      const text = e.bigForms.reason(s, a, got.length === todo.length ? 'good' : 'bad')
      assert.doesNotMatch(text, /[{}]|undefined|가지밖에/)
      todo.forEach((row, i) => assert.equal(text.includes(e.tell(s, row)), !got.includes(i), id + ' ' + mask))
      assert.equal(e.bigForms.reason(s, a, 'moved'), '')
    }
  }
  const talk = { id: 'talk', turns: [{ say: e.storyOf('w-talk-hurt-me').pick[2].say, n: 8 }] }
  assert.match(e.bigForms.reason(s, talk, 'bad'), /문밖에서 그렇게 물었다.*아무 대답도 없었다/)
  assert.doesNotMatch(e.bigForms.reason(s, { ...talk, slid: 20 }, 'bad'), /카드|잘못한 거|문밖에서/)
  assert.doesNotMatch(e.bigForms.reason(s, { id: 'talk', turns: [{ say: '이야기를 듣는다', n: 1 }] }, 'bad'), /문밖에서|쪽을 고른/)
})
test('놀이: 큰일이 풀리는 날의 정답은 끝나는 화면이 적는 까닭과 같고, 내가 고른 것이 셋은 있어야 열린다', () => {
  for (const id of ['left', 'newkid', 'three', 'punch', 'cut'])
    for (let seed = 0; seed < 6; seed++) {
      const says = [0, 1, 2, 3, 4].map((i) => Math.round(e.randomAt(seed, id + i) * 24) - 18).map((n) => n || -3)
      const [s, item] = eased(id, seed, says),
        list = e.thanksPlay.cards(s)
      if (!list) continue
      assert.equal(e.eventPlays.front(s, item), 'thanks', id)
      assert(list.length >= 3 && list.length <= 4 && list.filter((r) => r.right).length === 1)
      assert(e.bigForms.reason(s, s.affair, 'good').includes(list.find((r) => r.right).say), id)
      const said = [e.thanksPlay.remark(s, list), e.thanksPlay.hint(s, list)]
      assert(said[0] && said[1])
      same(said.flatMap(flaws), [])
      for (const how of ['first', 'late', 'miss']) {
        const r = e.thanksPlay.result(s, how)
        same([r.title, r.body, r.album].flatMap((t) => flaws(e.tell(s, t))), [])
        e.applyEffects(s, r.fx)
      }
    }
  assert.equal(e.eventPlays.front(...eased('left', 5, [-6, -9])), null, '고른 것이 둘뿐이다')
  assert.equal(e.eventPlays.front(...eased('ai')), null, '날짜가 정해진 일은 까닭이 다르다')
  const [old, item] = eased()
  delete old.affair.says
  assert.equal(e.eventPlays.front(old, item), null, '예전 저장')
  // 한 판에 두 번까지
  const [s] = eased()
  s.flags.plays = { thanks: { turn: 40, count: 2 } }
  assert.equal(e.eventPlays.front(s, s.queue[0]), null)
  // 큰일을 겪는 동안 저절로 지나간 일은 카드가 되지 않는다.
  const [live] = eased()
  live.affair.says = []
  const beat = e.affairs.left.beats.map((b) => e.storyOf(b.id)).find((x) => x.pick[0].heat)
  e.affairChoice(live, beat, { heat: -9 }, '제목', '한 일', true, -1)
  same(live.affair.says, [])
  e.affairChoice(live, beat, { heat: -9 }, '제목', '한 일', false, -1)
  assert.equal(live.affair.says[0].say, '한 일')
})
test('놀이: 첫사랑의 단서는 한 장이 한 명만 빼고, 서로 다른 두 장이면 맞는 애만 남는다', () => {
  const secrets = { eraser: /지우개|우유/, pal: /\{친구\}(만|을\/를) 보/, library: /도시락/, silent: /피아노|반주|합창/, gloves: /지우개/ }
  for (const [plot, p] of Object.entries(e.crushPlay.plots)) {
    if (secrets[plot]) assert(!secrets[plot].test(JSON.stringify({ ...p, line: String(p.line) })), plot + ' 의 뒤 이야기를 먼저 말했다')
    for (let seed = 0; seed < 12; seed++) {
      const s = at({ eraser: 40, pal: 55, refuse: 64, library: 74, silent: 51, gloves: 63 }[plot], seed, { girl: seed % 2, name: ['', '서아', '은우'][seed % 3] })
      s.신뢰 = seed % 4 ? 50 : 72
      if (seed % 3 === 1) s.flags.parted = s.turn - 3
      if (seed % 5 === 2) s.flags.separate = s.turn + 5
      if (seed % 6 === 5 && plot !== 'gloves') (s.affairs ||= {}).leak = 'good'
      const item = { kind: 'story', id: p.story, week: s.week }
      assert.equal(e.eventPlays.front(s, item), 'love', plot)
      assert.equal(e.passOf(s, item), null, plot + ' 앞의 놀이를 못 하고 지나간다')
      const play = e.crushPlay.start(s, p.story),
        cards = e.crushPlay.cards(s, play),
        names = e.crushPlay.who(s, play).map((v) => v.name)
      same(play, e.crushPlay.start(e.mendSave(JSON.parse(JSON.stringify(s))), p.story), '다시 열면 이름이 바뀐다')
      assert.equal(new Set([...names, s.name, e.tell(s, '{친구이름}'), e.tell(s, '{이웃이름}')]).size, 6, names.join())
      assert.equal(cards.length, s.affairs?.leak ? 3 : 4)
      assert(cards.some((c) => c.out === 'odd') && cards.some((c) => c.out === 'far'))
      // 어느 셋을 봐도 한 명, 둘만 봐도 둘 이하로 좁혀진다.
      for (const a of cards)
        for (const b of cards)
          if (a !== b) {
            assert(e.crushPlay.left(s, play, [a.key, b.key]).length < 3, plot)
            for (const c of cards) if (c !== a && c !== b) same(e.crushPlay.left(s, play, [a.key, b.key, c.key]), ['yes'], plot)
          }
      for (const a of cards) for (const b of cards) if (a.out !== b.out) same(e.crushPlay.left(s, play, [a.key, b.key]), ['yes'], plot)
      const texts = [...cards.flatMap((c) => [c.name, c.text, c.caught, ...(c.more ? [c.more] : [])]), ...['title', 'ask', 'rule', 'line'].map((k) => e.crushPlay.text(s, play, k))]
      for (const guess of play.order)
        for (const how of ['quiet', 'say', 'caught']) {
          const r = e.crushPlay.result(s, { ...play, guess, seen: ['photo', 'call', 'dinner'] }, how)
          texts.push(e.tell(s, r.title), e.tell(s, r.body))
          e.applyEffects(copy(s), r.fx)
        }
      same(texts.flatMap(flaws), [], plot)
    }
  }
})
test('계절: 아이가 말로 바란 취미와 취미 칸에 얼굴이 붙는 취미가 같다', () => {
  let named = 0
  for (let seed = 1; seed <= 30; seed++)
    for (const turn of [27, 51, 90])
      for (let wish = 0; wish <= 5; wish++) {
        const s = at(turn, seed)
        Object.assign(s, { wish, wishDir: 'like' })
        const text = e.openSeason(s).wish.text,
          row = e.talkLines('wish').find((r) => e.tell(s, r.t) === text)
        assert(row, text)
        if (!row.hobby) continue
        named++
        assert(!wish || row.hobby.includes(wish), `${wish}: ${text}`)
      }
  assert(named > 50, `취미를 말한 계절 ${named}`)
  // 무엇을 하고 싶은지 말한 줄에는 어느 취미인지가 적혀 있다.
  for (const r of e.talkLines('wish')) if (r.dir === 'like' && /요리|버스|요요|축구|농구|기타|웹툰|만화|로봇/.test(r.t)) assert(r.hobby, r.t)
})
test('놀이: 첫사랑을 알아낸 날이 그 뒤의 말문을 한 번만 바꾼다', () => {
  const lean = (n) => {
    const s = at(40, 3)
    s.flags.plays = { love: { turn: 40, lean: n } }
    const { pick } = e.storyOf('l-eraser-half')
    pick[0].leave(s)
    const first = s.heart.trust
    pick[0].leave(s)
    return [first, s.heart.trust]
  }
  same(lean(0), [1, 2])
  same(lean(1), [2, 2])
  same(lean(-1), [0, 1])
})
test('부모가 따로 정하는 하루는 그 집에서 가능한 일만, 계절을 시작할 때 한 번만 적용한다', () => {
  const paths = e.parentDays, normal = at(24), away = at(120), apart = at(54)
  away.repeatMode = 3
  apart.flags.separate = 999
  const names = (s, key) => paths.options(s, key).map((d) => d.key)
  same(names(normal, 'near'), ['walk', 'snack'])
  same(names(away, 'near'), ['parcel', 'listen'])
  same(names(apart, 'us'), ['bench', 'seam'])
  same(names(normal, 'us'), ['tea', 'invite'])
  same(names(normal, '__proto__'), [])
  assert(!paths.get(away, 'near', 'walk') && !paths.get(apart, 'us', 'tea'))
  for (const day of Object.values(paths.book)) {
    const s = copy([normal, away, apart].find((h) => paths.get(h, day.role, day.key)))
    assert(s, day.key)
    const z = copy(s), p = { dir: 'balance', role: day.role }
    e.setSeason(z, p)
    e.applyEffects(z, day.fx)
    e.setSeason(s, { ...p, parentDay: day.key })
    for (const k of [...e.bodyKeys, '현금', '정보']) near(s[k], z[k], day.key + '/' + k)
    assert.equal(s.since.parentDay, day.key)
    assert.equal(s.album.filter((r) => r.title === day.name).length, 1)
    const mine = (x) => x.id === 'only-parent-' + day.key
    assert.equal(s.after.filter(mine).length, 1)
    assert.equal(e.afterLine(s, mine), null)
    s.week += 2
    const line = e.afterLine(s, mine)
    assert(line && line.text && !flaws(line.text).length, day.key)
    assert.equal(e.afterLine(s, mine), null)
  }
})
test('부모가 정한 하루의 줄과 짝의 대답은 한 집에서 되풀이되지 않고, 지난번 얘기는 전에 한 집에만 나오고, 집과 회차마다 차례가 다르다', () => {
  const { book } = e.parentDays
  const live = (d, seed, met = []) => {
    const s = at(24, seed), out = { lines: [], says: [] }
    Object.assign(s, { after: [], count: {}, history: [], queue: [] })
    s.flags = { met, ...(['bench', 'seam'].includes(d.key) ? { separate: 999 } : {}) }
    if (['parcel', 'listen', 'voice', 'pass'].includes(d.key)) s.school = e.highs.sci.name
    for (let turn = ['parcel', 'listen', 'voice', 'pass'].includes(d.key) ? 87 : 27; turn < 118; turn += 3) {
      s.turn = turn
      s.week = 0
      out.says.push(e.parentDays.answer(s, d))
      e.parentDays.take(s, d)
      s.history.push({ turn, parentDay: d.key, role: d.role })
      for (s.week = 2; s.week < 12; s.week++) {
        const n = s.after.find((x) => x.id === 'only-parent-' + d.key)?.i,
          line = e.afterLine(s, (x) => x.id === 'only-parent-' + d.key)
        if (line) out.lines.push([n, line.text])
      }
    }
    return out
  }
  for (const d of Object.values(book)) {
    assert.equal(d.after.length, e.afterBook['only-parent-' + d.key].length)
    assert(d.after.length >= 8 && d.reply.length >= 4, d.key)
    assert(d.reply.filter((r) => !r.again).length >= 2, d.key)
    for (const r of [...d.reply, ...d.after]) if (/지난번|저번/.test(r.t)) assert(r.again || r.after != null, r.t)
    for (let seed = 1; seed < 7; seed++) {
      const { lines, says } = live(d, seed), said = says.filter(Boolean)
      assert(lines.length >= 5, d.key + ' ' + lines.length)
      assert.equal(new Set(lines.map((l) => l[0])).size, lines.length, d.key + ' 줄이 되풀이된다')
      assert.equal(new Set(said).size, said.length, d.key + ' 대답이 되풀이된다')
      assert(!/지난번|저번/.test(says[0] + lines[0][1]), d.key + ' 처음인데 지난번이라고 한다')
      // 앞 회차에서 본 줄은 안 본 줄을 다 본 다음에 온다.
      const seen = lines.slice(0, 3).map((l) => 'day:' + d.key + l[0])
      assert(!seen.includes('day:' + d.key + live(d, seed + 50, seen).lines[0][0]), d.key + ' 앞 회차의 줄이 먼저 온다')
    }
    assert(new Set(Array.from({ length: 12 }, (_, seed) => live(d, seed + 1).lines[0][0])).size > 1, d.key + ' 첫 줄이 어느 집이나 같다')
  }
  // 밖에서 만나기로 하고 두 주 사이에 짝이 돌아온 집
  const back = at(54)
  back.flags.separate = 999
  back.after = []
  e.parentDays.take(back, book.bench)
  back.week += 2
  delete back.flags.separate
  assert.equal(e.afterLine(back, (x) => x.id === 'only-parent-bench'), null)
})
test('흐르는 줄: 앞의 아이 때 본 줄은 뒤로 미루고, 새로 본 줄은 적어 둔다', () => {
  const marks = [], old = globalThis.meetStory
  let same = 0
  globalThis.meetStory = (id) => marks.push(id)
  try {
    for (let seed = 1; seed < 9; seed++) {
      const s = at(50, seed), first = () => {
        const z = copy(s)
        z.feed = {}
        z.feedSaid = {}
        e.feedLine(z, 'life')
        return 'line:' + Object.keys(z.feedSaid)[0]
      }
      s.flags.met = []
      const one = first()
      assert.equal(marks.at(-1), one)
      s.flags.met = [one]
      same += first() === one
    }
  } finally {
    globalThis.meetStory = old
  }
  assert.equal(same, 0)
})
test('부모가 정한 하루도 다시 정하기로 돌리고, 내버려 두면 다음 계절에는 따라오지 않는다', () => {
  const s = e.startFamily({ name: '솔' }, 4), policy = policyOf('골고루')
  while (e.current(s)?.kind !== 'season') e.current(s) ? e.autoItem(s, e.current(s), policy) : e.weekTick(s)
  const p = { dir: 'balance', role: 'near', parentDay: 'walk', board: [...s.board] },
    item = e.current(s), before = [s.체력, s.신뢰, s.album.length, s.after?.length || 0]
  e.holdSeason(s, item, p)
  e.setSeason(s, p)
  const z = JSON.parse(JSON.stringify(s))
  assert(e.undoSeason(z, e.current(z)))
  same([z.체력, z.신뢰, z.album.length, z.after?.length || 0], before)
  assert.equal(e.current(z).pick.parentDay, 'walk')
  const y = copy(z)
  e.setSeason(y, { ...p, role: 'info' })
  assert(!y.since.parentDay)
  const auto = copy(z)
  try {
    globalThis.auto = { picking: true }
    e.setSeason(auto, p)
    assert(!auto.since.parentDay)
  } finally {
    delete globalThis.auto
  }
  e.fastForward(z, 34, { ...policy, season: (h) => h.turn < 30 ? p : policy.season(h) })
  same(z.history.filter((h) => h.parentDay).map((h) => h.turn), [24, 27])
  assert.equal(z.album.filter((r) => r.title === e.parentDays.book.walk.name).length, 1)
  assert.equal(e.parentDays.memory(z)?.count, 2)
  assert(e.afterYears.scenes(z, 'home').some((r) => r.say === e.parentDays.book.walk.say))
})
test('다시 정하기: 껐다 켠 뒤에도 수치와 돈과 시간표가 정하기 전으로 돌아오고, 그 일이 끝나면 없어진다', () => {
  let s = at(48, 7),
    item
  s.queue.unshift((item = { kind: 'season', week: 0 }))
  const before = copy(s),
    board = e.planBoard(s, 'study')
  e.holdSeason(s, item, { at: 'dir', dir: 'study', role: 'work', board })
  const r = e.setSeason(s, { dir: 'study', role: 'work', board: [...board], keep: true })
  assert(r && s.seasonAt === 48, '정한 것이 없다')
  s = copy(JSON.parse(JSON.stringify(s)))
  item = s.queue[0]
  assert(item.settled && item.undo && !item.undo.queue[0].undo)
  assert(e.undoSeason(s, item))
  assert(!s.queue[0].settled && !s.queue[0].undo && s.queue[0].pick.dir === 'study')
  s.queue[0] = { kind: 'season', week: 0 }
  same(s, JSON.parse(JSON.stringify(before)))
  s.queue.shift()
  e.weekTick(s)
  assert(!JSON.stringify(s).includes('"undo"'))
})
test('다음 회차: 부모의 얼굴은 이어진 나이대로이고, 앞에서 본 계절 카드와 상장과 편지는 뒤로 밀린다', () => {
  const { parentLook } = castingRoom(),
    faces = (elder, mom) => [2, 6, 7, 9].map((y) => [true, false].map((mum) => parentLook({ elder, family: { mom } }, mum, y)[0]).join('')).join(' ')
  // 학년마다 [엄마 아빠]. y 젊은, o 흰머리, g 앞 회차의 아이
  assert.equal(faces(null, 1), 'yy yy yo oo')
  assert.equal(faces({ kind: 'second' }, 1), 'oo oo oo oo')
  assert.equal(faces({ kind: 'next' }, 1), 'gy gy go oo')
  assert.equal(faces({ kind: 'next' }, 0), 'yg yg yo oo')
  // 축제 객석의 부모도 같은 곳에 물어본다. 화면이 저마다 나이를 세면 무대와 객석의 얼굴이 달라진다.
  assert.match(readFileSync(new URL('../game/screen/yearly.js', import.meta.url), 'utf8'), /parentAge = \(me\) => casting\.parentLook\(/)
  // 고민: 앞에서 본 것을 적어 두면 그 철에 남은 다른 고민이 먼저 온다. 표가 없어도 탈이 없다.
  let kept = 0
  for (let seed = 1; seed <= 40; seed++) {
    const s = e.startFamily({}, seed)
    s.turn = 63
    const first = e.forks.now(s).id
    s.flags.met = ['fork:' + first]
    const next = e.forks.now(s).id
    assert.equal(e.forks.now(copy(s)).id, next)
    kept += next === first
    delete s.flags.met
    assert.equal(e.forks.now(s).id, first)
  }
  assert(kept <= 8, '본 고민이 또 온 집 ' + kept)
  // 초5 여름. 모든 집에 수영 대회를 주지 않는다. 본 카드보다 처음 보는 대안이 먼저다.
  const swims = (met) =>
    Array.from({ length: 60 }, (_, seed) => {
      const s = e.startFamily({}, seed + 1)
      s.turn = 27
      s.flags.met = met
      return e.onceOffers(s).some((c) => c.key === 'swim')
    }).filter(Boolean).length
  const firstSwim = swims([])
  assert(firstSwim >= 10 && firstSwim <= 40, '처음 수영 대회가 온 집 ' + firstSwim)
  assert.equal(swims(['once:swim']), 0, '새 카드가 있는데 수영 대회가 또 왔다')
  const again = swims(e.onceDirs.map((c) => 'once:' + c.key))
  assert(again > 0 && again < firstSwim, '다 본 뒤 수영 대회가 또 온 집 ' + again)
  // 상장과 편지. 받을 만한 상이 넉넉한 집에서 본다.
  for (let seed = 0; seed < 12; seed++) {
    const s = ready({ trust: 85 }, { seed, name: '서윤' })
    Object.assign(s, { style: { 웃기: 3, 묻기: 3, 함께: 3, 정보: 3 }, 현금: 9000, 부부: 85, 체력: 30, 예민: 60 })
    const one = e.epilogue(copy(s), -1)
    s.flags.met = [...one.awards.map((a) => 'award:' + a.id), 'letter:' + one.letter.kind]
    const two = e.epilogue(copy(s), -1)
    assert(!two.awards.some((a) => one.awards.some((b) => b.id === a.id)), '받은 상장을 또 준다')
    assert.equal(two.awards.length, 3)
    assert(one.letter.kind === 'drawer' || two.letter.kind !== one.letter.kind, '같은 편지가 또 온다')
    same(e.epilogue(copy(s), -1), two)
  }
})
test('결말의 기억: 책상 밑에서 함께 본 만화 한 컷이 십 년 뒤에도 그 집 것인 채로 돌아온다', () => {
  const play = (s, turn, id, i) => {
    s.turn = turn
    const item = { kind: 'story', id, week: 0 }
    s.queue = [item]
    e.openStory(s, item)
    return e.choose(s, item, i).then
  }
  const pages = [/손전등/, /장래 희망/, /지우개만/], echoes = new Set()
  for (const [i, page] of pages.entries()) {
    const s = e.startFamily({ name: '하린', mom: 1, girl: 1 }, 22)
    play(s, 25, 'ho-r-desk', i)
    delete s.flags.springPick
    assert.match(play(s, 35, 'ho-back-r-desk', 1), page)
    const z = e.mendSave(JSON.parse(JSON.stringify(s)))
    z.turn = 119
    for (const far of [false, true]) {
      const echo = e.afterYears.echo(z, far)
      assert.match(echo.text, page)
      assert.match(echo.text, far ? /다음 것도 보여 줄래/ : /다음 편은 언제 나와/)
      assert(!flaws(echo.text).length && !/[{}]|undefined/.test(echo.text))
      echoes.add(echo.text)
    }
    delete z.seen['ho-r-desk']
    assert.match(e.afterYears.echo(z, false).text, /만화를 보는 내 옆모습/)
    assert.doesNotMatch(e.afterYears.echo(z, true).text, /손전등|장래 희망|지우개만/)
    z.flags.first.spring[1] = 0
    assert.match(e.afterYears.echo(z, false).text, /결혼/)
  }
  assert.equal(echoes.size, 6)
})
test('결말의 기억: 첫 봄에 고른 대사와 날짜가 졸업 십 년 뒤까지 가고 사이에 따라 다른 장면이 된다', () => {
  const keys = Object.keys(e.afterYears.spring)
  assert.equal(keys.length, 7)
  for (const [name, mom, girl] of [['나윤', 0, 1], ['지우', 1, 0], ['Jay', 1, 1]]) {
    const texts = new Set()
    for (const key of keys) {
      for (const i of [0, 1]) {
        const s = e.startFamily({ name, mom, girl }, 22)
        s.turn = key === 'support' ? 54 : 35
        const item = { kind: 'story', id: 'ho-back-' + key, week: 0 }
        s.queue = [item]
        s.flags.springPick = 1
        const v = e.openStory(s, item)
        assert(e.choose(s, item, i))
        const z = e.mendSave(JSON.parse(JSON.stringify(s)))
        z.turn = 119
        for (const far of [false, true]) {
          const shot = e.afterYears.echo(z, far)
          assert.equal(shot.title, v.title)
          assert.equal(shot.say, v.picks.find((p) => p.i === i).say)
          assert.equal(shot.t, s.turn)
          assert(!flaws(shot.text).length && !/[{}]|undefined/.test(shot.text), shot.text)
          texts.add(shot.text)
        }
        assert.equal(e.afterYears.echo({ ...z, short: true }, false), null)
        assert.equal(e.afterYears.echo({ ...z, seen: {} }, false), null)
        assert.equal(e.afterYears.echo({ ...z, flags: { first: { spring: ['constructor', i] } } }, true), null)
      }
    }
    assert.equal(texts.size, keys.length * 4)
  }
  for (const trust of [15, 85]) {
    const s = ready({ trust, other: trust })
    s.seen['ho-back-p-wash'] = 34
    s.flags.first = { spring: ['p-wash', 0] }
    const r = e.epilogue(s, 0)
    same(r.ten.echo, e.afterYears.echo(s, trust < 40))
    same(e.moments.mendEnd(copy(r)).ten.echo, r.ten.echo)
    // 자동으로 넘긴 첫봄 대신 직접 골랐던 수능 날의 말을 돌려준다.
    s.flags.first.springAuto = true
    assert.equal(e.afterYears.echo(s, false), null)
    s.flags.examDay = { turn: 116, word: 'wave', said: '말없이 손을 흔든다', end: 'bag' }
    const done = e.epilogue(e.mendSave(copy(s)), 0)
    assert.equal(done.ten.echo.t, 116)
    assert.equal(done.ten.echo.say, s.flags.examDay.said)
    same(e.moments.mendEnd(copy(done)).ten.echo, done.ten.echo)
  }
})
test('결말의 기억: 고3부터 직접 한 아침 약속은 그날 저녁에 지켰는지와 십 년 뒤 사이에 따라 달라진다', () => {
  const s = ready({ trust: 86 }, { name: '민준' })
  s.turn = 108
  e.lastYear.settle(s)
  s.turn = 119
  s.flags.first = { spring: ['r-desk', 1] }
  s.seen['ho-back-r-desk'] = 37
  const day = s.flags.examDay = { word: 'promise', said: '“시험 끝나면 네 얘기부터 들을게.”', turn: 116 }
  const all = new Set()
  for (const end of ['ask', 'listen', 'bag']) {
    day.end = end
    for (const far of [false, true]) {
      const echo = e.afterYears.echo(e.lastYear.own(s), far)
      assert.equal(echo.t, 116)
      assert.equal(echo.say, day.said)
      assert(!flaws(echo.text).length)
      all.add(echo.text)
    }
    const r = e.epilogue(s, 2)
    assert(r.short)
    assert.equal(r.ten.echo.say, day.said)
    same(e.moments.mendEnd(copy(r)).ten.echo, r.ten.echo)
  }
  assert.equal(all.size, 6)
  day.turn = 128
  assert(!e.afterYears.echo(e.lastYear.own(s), false))
  s.turn = 131
  day.word = 'usual'
  day.said = '“작년 생각은 하지 마.”'
  assert.match(e.afterYears.echo(e.lastYear.own(s), false).text, /작년/)
  s.flags.examDay = { word: 'wave', end: 'bag' }
  assert(!e.afterYears.echo(e.lastYear.own(s), false))
  assert.equal(e.epilogue(s, 2).credits.gate, null)
})
test('수능 날 교문: 손을 흔든 아이의 상장과 아침 약속의 뒷말이 실제 선택에 맞는다', () => {
  const s = ready({ trust: 85 }, { name: '민준' })
  s.turn = 108
  e.lastYear.settle(s)
  s.turn = 119
  const d = s.flags.examDay = { turn: 116, word: 'wave', said: '말없이 손을 흔든다', end: 'bag' }
  const paper = () => e.awardsOf(e.lastYear.own(copy(s))).find((a) => a.id === 'gate').text
  assert.match(paper(), /돌아봤는데/)
  assert(!paper().includes('못 돌아봤'))
  d.said = '“시험 끝나면 네 얘기부터 들을게.”'
  d.word = 'promise'
  const all = new Set()
  for (d.end of ['ask', 'listen', 'bag']) {
    const t = paper()
    assert.equal(t.includes('수학부터'), d.end === 'ask')
    assert.equal(t.includes('약속을 지켰'), d.end === 'listen')
    all.add(t)
  }
  assert.equal(all.size, 3)
  d.said = ''
  assert(!paper().includes('붕어빵'))
})
test('수능 날 교문: 직접 싼 가방과 두 번의 만남이 졸업할 때 남고, 예전 기록에는 꾸미지 않는다', () => {
  const s = ready({ trust: 85 }, { name: '하람', turn: 131 })
  const first = { turn: 116, word: 'wave', said: '말없이 손을 흔든다', end: 'ask' }
  const now = s.flags.examDay = { ...first, turn: 128, end: 'bag', previous: first }
  const ways = ['first', 'other', 'tug']
  const texts = new Set()
  assert(!e.afterYears.reunion(s))
  for (const [bag, name] of e.afterYears.bags.entries()) {
    delete first.reunion
    for (const met of ways) {
      now.reunion = { bag, met }
      const text = e.afterYears.reunion(s)
      assert(text.includes(name) && !flaws(text).length)
      texts.add(text)
    }
    for (const before of ways) for (const met of ways) {
      now.reunion = { bag, met }
      for (const other of [bag, (bag + 1) % 3]) {
        first.reunion = { bag: other, met: before }
        const text = e.afterYears.reunion(s)
        assert.equal(text.includes('두 번 다 ' + name), bag === other)
        assert(text.includes(name) && text.includes(e.afterYears.bags[other]) && !flaws(text).length)
        texts.add(text)
      }
    }
  }
  assert.equal(texts.size, 9 + 54)
  const r = e.epilogue(e.mendSave(copy(s)), 2)
  assert.equal(r.credits.reunion, e.afterYears.reunion(s))
  assert.equal(e.moments.mendEnd(copy(r)).credits.reunion, r.credits.reunion)
  first.said = ''
  assert(!e.afterYears.reunion(s).includes('처음엔'))
  for (now.reunion of [null, { bag: -1, met: 'first' }, { bag: 0, met: 'unknown' }, { bag: '2', met: 'tug' }]) assert(!e.afterYears.reunion(s))
  now.reunion = { bag: 0, met: 'tug' }
  now.said = ''
  assert(!e.afterYears.reunion(s))
})
test('결말의 기억: 두 번의 수능 날 귀갓길과 그동안 쌓인 사이가 자막 뒤의 장면을 가른다', () => {
  const all = new Set()
  for (const far of [false, true]) {
    const trust = far ? 18 : 89
    const s = ready({ trust, other: trust, bond: 60 }, { name: '민준', turn: 131 })
    const first = { turn: 116, word: 'usual', said: '“평소처럼만 해.”' }
    const day = s.flags.examDay = { turn: 128, word: 'usual', said: '“작년 생각은 하지 마.”', previous: first }
    for (first.end of ['ask', 'listen', 'bag']) {
      for (day.end of ['ask', 'listen', 'bag']) {
        const saved = e.mendSave(copy(s))
        const { firstGate, gate, cookie } = e.epilogue(saved, 2).credits
        assert.equal(firstGate.grade, 9)
        assert.equal(firstGate.word, first.said)
        assert.equal(gate.grade, 10)
        assert.equal(gate.word, day.said)
        assert.equal(/말없이 가방/.test(gate.end), day.end === 'bag')
        assert.equal(cookie, e.afterYears.secondWalk(s, far))
        assert(cookie && !flaws(cookie).length, cookie)
        all.add(cookie)
      }
    }
    assert.equal(e.afterYears.secondWalk({ ...s, jumped: 120 }, far), '')
    first.said = ''
    assert.equal(e.epilogue(s, 2).credits.firstGate, null)
    assert.equal(e.afterYears.secondWalk(s, far), '')
    delete day.previous
    assert.equal(e.epilogue(s, 2).credits.firstGate, null)
  }
  assert.equal(all.size, 18)
})
test('우리 집의 첫 봄: 세 선택의 뒷이야기가 다르고, 두 번째 선택은 고등학생이 돼서도 딱 한 번 기억한다', () => {
  const starts = e.storiesHo.filter((x) => /^ho-[rwp]-/.test(x.id))
  assert.equal(starts.length, 6)
  const memories = new Set()
  for (const x of starts) {
    const openings = new Set()
    for (const [i, p] of x.pick.entries()) {
      const s = e.startFamily({ name: '하린', mom: 1, girl: 1, diff: 'rwp'.indexOf(x.id[3]) }, i + 10)
      s.turn = 25
      s.queue = []
      s.현금 = 300
      assert(e.choose(s, ask(s, x), i)?.later, x.id)
      const [id, delay] = p.next.split(':')
      assert(s.due.some((d) => d.id === id && d.turn === 25 + Number(delay)))
      const z = e.mendSave(JSON.parse(JSON.stringify(s)))
      do {
        z.turn++
        e.issueMonth(z)
        assert(z.turn < 44, id)
      } while (!z.queue.some((q) => q.id === id))
      assert.equal(z.queue.filter((q) => q.id === id).length, 1)
      const item = z.queue.find((q) => q.id === id),
        view = e.openStory(z, item)
      assert.equal(view.echo.say, e.tell(s, p.say))
      assert(!e.passOf(z, item) && !flaws(view.text).length)
      if (x.id === 'ho-p-drone') assert([9, 10, 11].includes(e.month(z)))
      openings.add(view.text)
      assert.equal(view.picks.length, 2)
      for (const { i: choice } of view.picks) {
        const h = copy(z)
        h.queue = [copy(item)]
        h.week = item.week
        const chosen = e.choose(h, h.queue[0], choice)
        assert(chosen && !flaws(chosen.then).length)
        const reply = h.after.find((row) => row.id === id)
        assert.equal(reply.i, choice)
        h.turn = Math.floor(reply.at / 4)
        h.week = reply.at % 4
        const line = e.afterLine(h, (row) => row.id === id)
        assert(line && !flaws(line.text).length, id)
        const saved = e.mendSave(JSON.parse(JSON.stringify(h)))
        Object.assign(saved, { turn: 84, week: 0, since: { turn: 81 }, role: 'near', 신뢰: 70 })
        e.backThen.open(saved)
        const memory = e.backThen.row(saved)
        assert.equal(memory?.id, 'spring', id)
        assert(!flaws(memory.text).length)
        memories.add(memory.text)
        saved.turn += 9
        e.backThen.open(saved)
        assert.notEqual(e.backThen.row(saved)?.id, 'spring')
      }
    }
    assert.equal(openings.size, 3, x.id)
  }
  assert.equal(memories.size, 12)
})
test('우리 집의 첫 봄: 교육비 신청을 미루다 놓친 날도 이 년 뒤 아이가 기억한다', () => {
  const openings = new Set(),
    memories = new Set()
  for (let n = 0; n < 30 && openings.size < 3; n++) {
    const s = e.startFamily({ name: '지우', diff: 2, girl: 0, mom: 0 }, n + 1),
      story = e.storyOf('a-support')
    s.queue = []
    const first = e.choose(s, ask(s, story), n === 0 ? 0 : 1)
    assert(first.later)
    const z = e.mendSave(JSON.parse(JSON.stringify(s)))
    z.turn += 24
    e.issueMonth(z)
    const item = z.queue.find((q) => q.id === 'ho-back-support'),
      view = e.openStory(z, item)
    assert(!flaws(view.text).length)
    assert(view.text.includes(n === 0 ? '로봇반' : first.then.includes('주민센터') ? '날짜 놓쳤' : '친구가 먼저'))
    openings.add(view.text)
    for (const { i } of view.picks) {
      const h = copy(z)
      h.week = item.week
      h.queue = [copy(item)]
      const result = e.choose(h, h.queue[0], i)
      assert(result && !flaws(result.then).length)
      assert(h.after.some((row) => row.id === item.id && row.i === i))
      Object.assign(h, { turn: 84, week: 0, since: { turn: 81 }, role: 'near', 신뢰: 70 })
      e.backThen.open(h)
      const memory = e.backThen.row(h)
      assert.equal(memory?.id, 'spring')
      assert(!flaws(memory.text).length)
      memories.add(memory.text)
    }
  }
  assert.equal(openings.size, 3)
  assert.equal(memories.size, 2)
})
test('큰일: 입원 날짜를 잡은 집은 바쁜 달이어도 다음 주에 병실 장면이 온다', () => {
  for (const i of [0, 1]) {
    const s = at(101, 71)
    s.queue = []
    s.truths = { sick: 'polyp' }
    s.affair = { id: 'sick', from: e.weekNo(s) - 4, last: e.weekNo(s) - 2, heat: 50, peak: 50, step: 2, count: 1, says: [], shape: '' }
    e.choose(s, ask(s, e.storyOf('w-sick-date')), i)
    s.week++
    s.stops = [9]
    s.queue = [{ id: 'r-rise', kind: 'story', week: s.week }]
    e.affairWeek(s)
    assert.equal(s.queue[0].id, 'w-sick-ward')
  }
})
test('같은 부탁을 여러 번 넘겨도 아이가 똑같은 말을 되풀이하지 않는다', () => {
  const s = at(30, 71)
  s.wishDir = 'like'
  const said = [0, 1, 2, 3, 4].map((i) => {
    s.turn = 30 + i * 6
    // 화면이 미리 읽은 말과 정한 뒤의 말이 같다. 미리 읽는 것은 세지 않는다.
    const seen = [e.forks.hurt(s), e.forks.hurt(s)],
      told = e.forks.hurt(s, true)
    assert.deepEqual(seen, [told, told])
    return told
  })
  assert.equal(new Set(said).size, said.length, said.join())
})
test('배치표 붙이는 이야기를 못 본 집에는 초5 7월에 배치표가 무엇인지 한 번 나온다', () => {
  for (const chart of [undefined, 26]) {
    const s = at(e.START + 4, 71)
    s.queue = []
    if (chart) s.flags.chart = chart
    const said = [0, 1, 2, 3].flatMap((week) => ((s.week = week), e.otherLines(s, [], false))).filter((l) => /대학 배치표/.test(l.text))
    assert.equal(said.length, chart ? 0 : 1)
    // 어느 꼴로 붙이든 무슨 종이인지, 이름표와 하트 자석이 무엇인지 다 말한다.
    for (const t of e.hangSays) assert(/일곱 칸/.test(t) && /이름표/.test(t) && /하트 자석/.test(t) && /냉장고/.test(t), t)
  }
})
test('큰일: 할머니 검사 결과가 다른 일이나 결말에 밀리지 않는다', () => {
  const s = at(101, 1462)
  s.queue = []
  e.choose(s, ask(s, e.storyOf('w-granny-open')), 0)
  assert.equal(s.affair.id, 'granny')
  Object.assign(s.affair, { step: 2, count: 2, from: e.weekNo(s) - 20, last: e.weekNo(s) - 4, heat: 8, due: 1, sore: [0, 3] })
  for (const id of ['w-granny-test', 'w-granny-kid']) s.seen[id] = s.turn - 1
  e.affairWeek(s)
  assert.equal(e.current(s)?.id, 'w-granny-result')
  e.choose(s, e.current(s), 0)
  assert(e.on(s, 'grannyHome'))
  s.week++
  e.affairWeek(s)
  assert([e.affairs.granny.good, e.affairs.granny.bad].includes(e.current(s)?.id))
})
test('이어짐: 희망퇴직한 짝은 새 회사 첫 월급날까지 쉬는 중이고, 월급도 그때까지 반만 들어온다', () => {
  const s = at(89),
    pay = e.monthMoney(s).salary[1]
  s.seen['f-threepm'] = 80
  s.flags.jobless = 85
  s.due = [{ id: 'f-newcard', turn: 91 }]
  assert(e.on(s, 'jobless'))
  assert(e.monthMoney(s).salary[1] < pay)
  Object.assign(s.flags, { movedFar: 88, moved: 88 })
  assert.doesNotMatch(e.storyOf('h-far-office').text(s), /자리를 옮겨 줬다/)
  assert(!e.storyOf('r-mate-up').if(s))
  s.due = []
  assert(!e.on(s, 'jobless'))
})
test('이어짐: 전학 간 학교에는 옛 학교에서 부딪힌 아이가 없고, 남해 집은 기차를 안 탄다', () => {
  for (let seed = 1; seed < 30; seed++) {
    const s = at(60, seed),
      names = () => [0, 1].map((n) => e.castName(s, n))
    s.seen[e.affairs.cast.open] = 30
    s.affair = { id: 'cast' }
    const old = names()
    s.affair = null
    s.affairs = { cast: 'good' }
    s.현금 = 9000
    assert(e.relocate(s, s.area === 5 ? 0 : 5, false))
    s.turn += 6
    s.affair = { id: 'bet' }
    s.seen[e.affairs.bet.open] = s.turn
    const now = names()
    assert(now[0] !== now[1] && !now.some((n) => old.includes(n)), `${old} / ${now}`)
  }
  const s = at(102),
    day = e.storyOf('r-branch').pick[2]
  s.area = 5
  assert.doesNotMatch(day.then(s), /기차/)
  // 당일로 다녀오는 집에는 지사 숙소에서 자는 줄이 안 온다.
  e.putFlags(s, day.flag)
  s.seen['r-branch'] = 100
  assert(!e.feedLines.some((r) => /지사 숙소/.test(r.t) && r.if(s)))
})
test('이어짐: 못 간 대학 이야기를 한 날에 고른 말과 졸업하고 하는 말이 맞는다', () => {
  const story = e.storyOf('q2-dream-lost'),
    goal = e.colleges.find((c) => c.major === '국어국문'),
    other = e.colleges.find((c) => c.school !== goal.school && c.field !== goal.field)
  const says = [0, 1, 2].map((i) => {
    const s = at(118, 31)
    Object.assign(s, { goal: { id: goal.id, turn: 85 }, conversations: [], outcomes: [], offers: [other.id], registered: other.id })
    s.queue = []
    e.choose(s, ask(s, story), i)
    // 끝까지 들어 준 집에만 들어 줬다고 하고, 깃발이 없는 옛 저장은 예전 말을 한다.
    if (i === 0) {
      assert.match(e.applicationEcho(s, other.id), /말 안 했으면|듣기만|라면|들어 준/)
      delete s.flags.dreamHeard
      assert.match(e.applicationEcho(s, other.id), /말 안 했으면/)
    }
    return e.applicationEcho(s, other.id)
  })
  assert.equal(new Set(says).size, 3)
  assert(says.every((t) => t.includes(goal.school) && !flaws(t).length), says.join(' / '))
  assert(says[0].includes('말 안 했으면') && !says[2].includes('말 안 했으면'))
})
test('이어짐: 절교한 단짝은 첫사랑의 끝줄에서 새 단짝 이름으로 바뀌지 않는다', () => {
  for (const state of ['dating', 'friend', 'like']) {
    const s = at(119, 31)
    s.heart = { id: 'pal', from: 58, turn: 78, trust: 0, state, step: 3, note: '' }
    const old = e.tell(s, '{친구}'),
      before = e.hearts.ending(s)
    assert(before.includes(old), before)
    s.flags.parted = 100
    const line = e.hearts.ending(s)
    assert(line.includes(old) && !line.includes(e.tell(s, '{친구}')), line)
    assert(!line.includes('셋은') && !line.includes('볼 때마다'), line)
  }
})
test('이어짐: 큰일에서 끝내 틀어진 아이가 다음 큰일에 처음 보는 아이로 나오지 않고, 옛 저장의 이름은 그대로다', () => {
  const shown = (s, id) => {
    s.lastAffair = id
    return [e.castName(s, 0), e.castName(s, 1)]
  }
  for (let seed = 0; seed < 40; seed++) {
    const s = e.makeFamily({ gender: seed % 2 ? 'girl' : 'boy' }, 3000 + seed),
      met = []
    s.affairs = {}
    for (const [i, id] of ['copy', 'talk', 'lost', 'newkid', 'insult', 'bet'].entries()) {
      s.turn = 30 + i * 10
      s.seen[e.affairs[id].open] = s.turn
      const pair = shown(s, id)
      assert.notEqual(pair[0], pair[1])
      assert(!met.some((x) => pair.includes(x.pair[0])), id + ' ' + pair)
      met.push({ id, pair })
      s.affairs[id] = 'bad'
      // 뒤에 다른 일이 와도 지난 일에 나온 이름은 안 바뀐다.
      for (const x of met) assert.deepEqual(shown(s, x.id), x.pair)
      if (met.length > 3) break
    }
    const old = { ...s, flags: { ...s.flags, names: 1 } },
      older = { ...s, flags: {} }
    assert(shown(old, 'talk').every(Boolean) && shown(older, 'talk').every(Boolean))
  }
})
test('이어짐: 큰일을 다섯 번 겪어도 앞에 나온 아이 이름이 처음 보는 아이한테 다시 붙지 않고, 하던 집의 이름은 그대로다', () => {
  for (let seed = 0; seed < 60; seed++) {
    const s = e.makeFamily({ girl: seed % 2 }, 4000 + seed),
      old = { ...copy(s), flags: { ...s.flags, names: 3 } },
      seen = [],
      kept = ['예나', '지유', '수아', '민서', '가은', '유진', '서영', '다은', '혜원', '지호', '현준', '승민', '태윤', '재민', '윤호', '성빈', '건우', '정후']
    s.affairs = {}
    old.affairs = {}
    for (const [i, id] of ['copy', 'talk', 'lost', 'newkid', 'insult'].entries())
      for (const z of [s, old]) {
        z.turn = 30 + i * 10
        z.seen[e.affairs[id].open] = z.turn
        z.lastAffair = id
        const pair = [e.castName(z, 0), e.castName(z, 1)]
        if (z === old) assert(pair.every((n) => kept.includes(n)), id + ' ' + pair)
        else {
          assert(!pair.some((n) => seen.includes(n) || n[0] === s.name[0]), id + ' ' + pair)
          seen.push(...pair)
        }
        z.affairs[id] = 'good'
      }
  }
})
test('이어짐: 단짝과 서먹한 채로 배정된 날에는 둘이 소리를 지르지 않고, 그날 말을 튼다', () => {
  const page = (put) => {
    const s = Object.assign(at(46, 7), put)
    s.week = 3
    return e.openStory(s, { kind: 'story', id: 'a-assign', week: 3 })
  }
  for (let seed = 1; seed < 12; seed++) {
    const sore = page({ seed, affairs: { leak: 'bad' }, palSore: 46 * 4 + 9 }),
      still = page({ seed, affair: { id: 'leak', heat: 50, peak: 60, from: 170, last: 180, step: 1, count: 1, got: [], turns: [] } })
    assert.match(sore.text, /서먹하던 둘인데/)
    assert.match(still.text, /요즘 둘이 서먹해서/)
    for (const x of [sore, still]) assert(!/소리를 지르/.test(x.text) && !flaws(x.text).length, x.text)
  }
})
test('부탁: 고3 담임은 수능 전에 1월까지 남은 달을 세지 않고, 수능이 끝나면 재우라고 전화하지 않는다', () => {
  const { askTalk } = globalThis
  for (const [key, line] of [['tired', 55], ['rest', 0], ['subject', 0]])
    for (const kind of ['tight', 'late'])
      for (let seed = 1; seed < 20; seed++) {
        const s = at(115, seed),
          row = { who: 'teacher', key, lv: 2, need: 8, per: 2, sub: 0, line: line || undefined },
          tell = () => askTalk.near(s, row, { kind, got: 5, more: 3, left: 4, by: 1, can: 4 })
        s.flags.askNear = {}
        const text = tell().text
        assert(/수능 볼 때까지/.test(text) && !/네 달/.test(text) && !flaws(text).length, text)
        assert.equal(/밤새우게/.test(text), key === 'tired' && kind === 'tight', text)
        s.flags.askNear = {}
        s.sat = { type: '수능' }
        assert.equal(tell(), null)
      }
})
test('이어짐: 앞에서 고른 말과 겪은 장면이 큰일의 끝 글에 남는다', () => {
  const page = (id, kind, truth, turn, put = {}) => {
      const s = at(turn)
      s.truths = { [kind]: truth }
      s.affair = { id: kind, heat: 50, peak: 60, from: e.weekNo(s) - 20, last: e.weekNo(s) - 3, step: 1, count: 1, got: [], turns: (put.said || []).map((say) => ({ say, n: -5 })) }
      Object.assign(s.seen, { [e.affairs[kind].open]: turn - 5, ...put.seen })
      for (const f of put.flags || []) s.flags[f] = true
      return e.openStory(s, ask(s, e.storyOf(id))).text
    },
    differs = (id, kind, truth, turn, put) => {
      const texts = [page(id, kind, truth, turn), page(id, kind, truth, turn, put)]
      assert.notEqual(texts[0], texts[1], id)
      for (const t of texts) assert(!flaws(t).length, t)
      return texts
    }
  // 화요일에 입원한다고 한 집은 병실 장면이 안 왔어도 혹을 뗀 집이다.
  assert(differs('w-sick-bad', 'sick', 'surgery', 99, { flags: ['sickIn'], seen: { 'w-sick-date': 97 } })[0].includes('떼기로 한'))
  differs('w-talk-bad', 'talk', 'added', 67, { flags: ['talkShun'] })
  differs('w-talk-hurt-me', 'talk', 'said', 67, { flags: ['talkMoms'] })
  differs('w-newkid-bad', 'newkid', 'night', 67, { seen: { 'w-newkid-one': 66 } })
  differs('w-meme-good', 'meme', 'both', 58, { said: ['담임 선생님께 단톡방 화면을 보내 드린다'] })
  differs('w-floor-good', 'floor', 'ours', 74, { said: ['“저희도 자고 있었어요”라고 답장을 붙인다'] })
})
test('이어짐: 학교를 그만두겠다며 안 나가는 동안에는 시험 전날 밤도 무대도 학교 이야기도 오지 않고, 점수는 흐르는 줄로 나온다', () => {
  for (const seed of [3, 11, 24]) {
    const s = e.makeFamily({ name: '하린' }, seed)
    s.turn = 103
    s.board = e.planBoard(s, 'balance')
    s.crux = { id: 'quit', step: 4, from: e.weekNo(s) - 4, at: e.weekNo(s), how: [1, 1, 1], score: 0, k: 1, told: null }
    e.issueMonth(s)
    assert(!s.queue.some((q) => q.kind === 'eve'))
    assert(e.affairHushes(s, e.storyOf('d-baby')) && !e.affairHushes(s, e.storyOf('r-pal-night')))
    s.queue = s.queue.filter((q) => q.kind === 'stageday')
    assert.equal(s.queue.length, 1)
    // 다음 장면이 이 달을 넘기지 않게 붙잡아 둔다.
    const said = []
    for (let i = 0; i < 4; i++) {
      s.crux.at = e.weekNo(s)
      said.push(...e.weekTick(s).lines.map((l) => l.text))
      s.queue = s.queue.filter((q) => q.kind === 'stageday')
    }
    assert(said.some((t) => t.includes('시험만 보고 바로 집에 왔다')) && said.some((t) => t.includes('날인데 하린이는 학교에 안 갔다')), said.join('\n'))
    assert(s.marksLog.at(-1).turn === 103 && !s.marksLog.at(-1).stop)
  }
})
test('이어짐: 벌써 망했다며 그만두겠다는 말은 성적이 나쁘거나 떨어진 아이만 하고, 시험을 새로 봐도 그 말이 안 바뀐다', () => {
  const sides = [1, 5].map((band) =>
    Array.from({ length: 12 }, (_, seed) => {
      const s = e.makeFamily({}, seed + 40)
      Object.assign(s, { turn: 102, week: 0, queue: [], cruxPlan: [{ y: 8, id: 'quit', from: 102, to: 103 }] })
      s.marksLog = [{ turn: 100, rows: Array.from({ length: 5 }, () => ({ score: 100 - band * 10, band })) }]
      assert(e.crux.start(s))
      const was = e.crux.side(s, 'quit')
      s.marksLog.push({ turn: 103, rows: Array.from({ length: 5 }, () => ({ score: 70, band: 3 })) })
      assert.equal(e.crux.side(s, 'quit'), was)
      return was
    }),
  )
  assert(sides[0].every((n) => n === 0) && sides[1].includes(1) && sides[1].includes(0))
  // 등급이 그대로면 점수가 조금 내려가도 망했다고 하지 않는다.
  const log = (...marks) => ({ marksLog: marks.map(([score, band], i) => ({ turn: 97 + i * 3, rows: Array.from({ length: 5 }, () => ({ score, band })) })) })
  assert(!e.crux.slump(log([95, 1], [90, 1])) && e.crux.slump(log([85, 1], [80, 2])))
})
test('이어짐: 수능만 보기로 한 집은 학교 시험에 목표를 안 걸고, 원서를 쓰기 전에 마음을 바꾼 줄이 온다', () => {
  const eve = (flags) => {
    const s = at(112, 7)
    Object.assign(s.flags, flags)
    e.autoExamDay(s, { kind: 'eve' })
    return s
  }
  assert(eve({}).examGoal, '여느 집은 목표를 건다')
  assert(!eve({ jeongsi: true }).examGoal, '버린 시험에 목표를 건다')
  const s = at(114, 7)
  s.week = 0
  assert.equal(e.seniorYear.turnLine(s), null)
  s.flags.jeongsi = true
  assert(e.tell(s, e.storyOf('d-consult').text).includes('수시를 안 쓴다는데도'))
  assert(e.weekLines(s, []).some((l) => l.text.includes('몇 장은 써 볼게')), '까닭 없이 수시를 쓴다')
  assert(!e.csatOnly(s) && e.seniorYear.turned(s))
  assert.equal(e.seniorYear.turnLine(s), null)
})
test('이어짐: 수능을 본 고3의 겨울에는 숙제와 다음 시험 줄이 안 나온다', () => {
  const s = at(118, 7)
  s.sat = {}
  for (const t of ['{아이}이/가 숙제를 다 했단다.', '{이웃} 엄마가 {아이} 학원은 어디 다니냐고 물었다.', '{친구}이/가 이번 시험을 아주 잘 봤다고 한다.']) {
    assert(e.amiss(s, t), t)
    assert(!e.amiss({ ...s, sat: null, turn: 113 }, t), t)
  }
  assert(!e.amiss(s, '찢어진 정시 종이가 {아이} 문제집 사이에 끼워져 있다.'))
})
test('이어짐: 방학과 봄방학 아침에는 학교에 가느라 뛰는 줄이 안 나오고, 문자는 폰이 있는 집에만 보낸다', () => {
  const hurry = e.feedLines.concat(e.linesKid2, e.linesKid)
    .filter((r) => r.act === 'morning' && /지각할|버스를 놓쳤|지금 나가면|현관이 난리|학교에 간다고|학교까지|왜 안 깨웠냐고 소리/.test(String(r.t)))
  assert(hurry.length >= 7, '아침 줄을 못 찾았다')
  for (const r of hurry) {
    for (const [turn, week] of [[34, 1], [46, 0], [47, 2], [58, 3]]) {
      const s = at(turn, 7)
      s.week = week
      assert(e.amiss(s, String(r.t)), turn + '/' + week + ' ' + r.t)
    }
    const term = at(26, 7)
    term.week = 1
    assert(!e.amiss(term, String(r.t)), r.t)
  }
  // 막차에서 떠올린 아이한테 문자를 보내려면 아이에게 폰이 있어야 한다.
  const last = e.feedLines.find((r) => String(r.t).startsWith('막차 옆자리')),
    s = at(32, 7)
  s.role = 'work'
  s.own = { ...s.own, phone: undefined, folder: undefined }
  delete s.own.phone
  delete s.own.folder
  assert(!last.if(s) && last.if({ ...s, turn: 62 }))
})
test('이어짐: 학교 대신 배움터에 다니는 동안에는 교실에서 벌어진 줄이 나오지 않는다', () => {
  const s = at(56, 1)
  const lines = ['모의재판에서 {아이}이/가 변호사를 맡았는데 이겼다.', '역사 시간에 짝끼리 답을 맞춰 보는데 {아이}이/가 공책을 못 폈단다.', '{아이} 짝이 바뀌었다.', '배구 서브가 안 들어간다고 {아이}이/가 점심시간마다 연습했다.']
  for (const t of lines) assert(!e.amiss(s, t), t)
  s.affairs = { ...s.affairs, skip: 'bad' }
  s.seen['w-skip-bad'] = 53
  assert(e.awaySchool(s))
  for (const t of lines) assert(e.amiss(s, t), t)
  assert(!e.amiss(s, '사회 학원 모의재판에서 {아이}이/가 판사를 맡았다.'))
})
test('이어짐: 집 여덟 곳을 읽고 고친 것이 그대로 있다', () => {
  // 모임이 갈라진 동안에는 {이웃} 엄마에게 묻지 않고, 다시 말을 튼 뒤에는 묻는다.
  const s = at(54)
  assert.equal(e.classMom(s), '{이웃} 엄마')
  s.affairs = { ...s.affairs, moms: 'bad' }
  assert.equal(e.classMom(s), '반 엄마')
  s.seen['w-moms-later'] = 53
  assert.equal(e.classMom(s), '{이웃} 엄마')
  // 졸업식을 마친 주에 내일 준비물을 찾지 않는다.
  const g = at(47, 1)
  assert(e.schoolToday(g))
  g.seen['a-graduation'] = 47
  assert(!e.schoolToday(g))
  // 친구 저녁을 챙긴 집에는 저녁을 혼자 먹는 친구 얘기가 또 오지 않는다.
  assert(e.yarnKeys.meal(at(50)))
  const m = at(50)
  m.seen['a-snack-tab'] = 40
  m.storyAnswers = { ...m.storyAnswers, 'a-snack-tab': { turn: 40, i: 2 } }
  assert(!e.yarnKeys.meal(m))
  // 오디션을 말린 아이는 점심 방송을 하지 않는다.
  const mic = e.storyOf('b-mic')
  assert(mic.if(at(62)))
  assert(!mic.if({ ...at(62), forks: { heart3: { turn: 60, i: 1 } } }))
  // 팔에 깁스를 한 아이는 요리를 하지 않는다.
  assert(e.affairs.cast.clash.includes('h-cook'))
  // 달이 정해진 이야기
  assert.equal(e.storyOf('a-snail').week, 2)
  assert(!e.storyOf('i-socks').months.includes(8))
  assert.equal(e.storyOf('s-holiday').week, 0)
  // 다시 가까워진 부부에게 말없이 윷을 치우는 줄이 오지 않는다.
  const cold = e.afterBook['only-fork-cold1']
  assert(cold[1].if({ ...at(52), 부부: 30 }) && !cold[1].if({ ...at(52), 부부: 70 }))
  // 서랍을 열어 봤던 부모는 열어 본 적이 없다고 하지 않는다.
  const shoes = e.storyOf('z2-shoes-1'),
    w = at(54)
  w.temper.candor = true
  assert.match(shoes.text(w), /열어 본 적도 없는데/)
  w.seen['w-lost-drawer'] = 50
  assert.doesNotMatch(shoes.text(w), /열어 본 적도 없는데/)
  // 교실에서 벌어지는 일은 방학에 오지 않는다.
  for (const id of ['w-cut-own', 'w-newkid-own', 'w-leak-own', 'w-vote-own']) assert(e.storyOf(id).if(at(51, 1)) && !e.storyOf(id).if(at(46, 1)), id)
  // 자전거로 다니던 아이에게 여태 차로 데려다줬다고 하지 않는다.
  const bike = at(49, 1)
  bike.seen['b-bike'] = 48
  assert.match(e.middleBus.start(bike), /자전거로 다니다가/)
  // 처음 버스를 타 보는 날에는 여태 어떻게 다녔는지부터 말한다.
  assert.match(e.middleBus.practice(at(48, 1)), /첫 주는 차로 데려다줬다/)
  assert.match(e.middleBus.practice(at(49, 1)), /여태 차로 데려다줬다/)
})
test('이어짐: 거실 책장 뒤에서 자는 집에는 안방이 나오지 않고, 폰을 사는 줄보다 폰을 보는 줄이 먼저 오지 않는다', () => {
  const s = at(64, 7)
  s.flags.small = true
  for (const t of [
    '새벽 두 시에 {아이}이/가 베개를 안고 안방 문 앞에 서 있다.',
    '자려고 누웠는데 {아이}이/가 안방에 와서 묻는다.',
    '안방 문을 퉁퉁 치면서 지나간다.',
    '셋 다 안방으로 도망쳐서 문틈을 막고 잤다.',
    '하필 안방 변기는 어제 막혔다.',
    '방으로 가던 {아이}이/가 안방 앞에 섰다.',
    '안방이 조용하다. 안방은 왜. 안방을 치웠다. 안방 서랍에 넣었다.',
  ]) {
    const told = e.tell(s, t)
    assert(!told.includes('안방') && !/뒤으로|뒤이|뒤을|뒤은|뒤 앞/.test(told), told)
    assert(e.tell({ ...s, flags: { ...s.flags, small: undefined } }, t).includes('안방'))
  }
  assert(e.tell(s, '장마에 할머니 댁 안방 천장이 내려앉았다.').includes('안방'))
  // 폰이 없던 집은 중2 첫 두 달 안에 사고, 그 줄이 나오기 전에는 폰이 없는 것으로 친다.
  let bought = 0
  for (let seed = 1; seed <= 12; seed++) {
    const z = e.startFamily({}, seed * 53)
    e.fastForward(z, 60)
    if (e.on(z, 'phone') || e.on(z, 'folder')) continue
    assert(!e.hasSmart(z) && !e.hasCell(z), '사기 전에 폰이 있다')
    e.fastForward(z, 62)
    assert(e.hasSmart(z))
    if (e.on(z, 'phone')) bought++
  }
  assert(bought > 0, '폰을 사는 줄이 안 나왔다')
})
test('이어짐: 목표를 건 시험은 넘었는지 못 넘었는지로 한 번만 적고, 웃는 글과 우는 글이 나란히 남지 않는다', () => {
  for (let seed = 1; seed <= 8; seed++) {
    const s = e.startFamily({}, seed * 37)
    e.fastForward(s, 88)
    s.week = e.examWeek(s)
    s.queue = []
    s.bet = null
    e.examAims.set(s, e.examAims.offer(s), 'easy')
    e.weekTick(s)
    const top = s.log[0]
    e.autoExamDay(s, s.queue.find((q) => q.kind === 'marks'))
    const now = s.log.slice(0, s.log.indexOf(top)).filter((r) => /점수 나온 날|목표를 넘은 날|아깝게 놓친 날/.test(r.title))
    // 아깝게 놓친 날에는 그날 밤에 어떻게 했는지가 한 줄 더 붙는다.
    assert.equal(now.length, now.some((r) => r.title === '아깝게 놓친 날') ? 2 : 1, now.map((r) => r.body).join(' / '))
  }
})
test('이어짐: 휴대폰이 없는 아이가 제 휴대폰으로 문자를 보냈다고 하지 않는다', () => {
  // 제 폰이 없다는 말이나 남의 폰을 빌렸다는 말이 줄마다 있다.
  for (const r of e.buzzWords.lines.filter((r) => r.none)) assert(/폰(이|도) 없|남의 폰|빌린 폰|폰을? 빌려/.test(r.t), r.t)
  for (const st of [0, 1]) assert(e.buzzWords.lines.some((r) => r.none && r.st.includes(st)), '폰 없는 집에도 할 말이 있다')
})
test('되풀이: 배치표 자리는 고등학교 전에는 한 해에 한 번, 고등학교에서는 여섯 달에 한 번까지만 말하고, 부탁과 배치표 줄은 같은 말을 다시 하지 않는다', () => {
  // 꾸준히 자라서 이름표가 한 자리에만 있는 집도 있다. 세 집 가운데 둘에서는 움직여야 한다.
  let moves = 0
  for (const i of [1, 4, 9]) {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed),
      policy = e.autoPolicy('balance', { lent: null, pass: true }),
      said = new Set()
    let last = -99,
      lamp = -99
    while (s.turn < 116) {
      const item = e.current(s)
      if (item) {
        e.autoItem(s, item, policy)
        continue
      }
      const turn = s.turn
      for (const l of e.weekTick(s).lines) {
        if (l.act !== 'lamp' && l.act !== 'ask') continue
        assert(!said.has(l.text) && !/고3 때|모자라|의욕 높은|적자 없는/.test(l.text), l.text)
        said.add(l.text)
        if (l.act !== 'lamp') continue
        assert.notEqual(lamp, turn, '한 달에 배치표 얘기가 둘이다')
        lamp = turn
        if (l.rung == null) continue
        assert(turn - last >= (turn < 84 ? 12 : 6), `${last} ${turn}`)
        last = turn
      }
    }
    moves += last > 0
  }
  assert(moves >= 2, '배치표 줄이 거의 안 나온다')
})
test('되풀이: 고1 여름부터 시험 하나에 남는 기록은 둘까지다. 끝난 지 오래된 약속은 이제 와서 말하지 않는다', () => {
  const s = e.startFamily({}, 37)
  let count = {}
  const kept = new Set()
  while (s.turn < 113) {
    const item = e.current(s)
    if (item) e.autoItem(s, item, e.plainPolicy)
    else e.weekTick(s)
    for (const r of s.log) {
      if (kept.has(r)) continue
      kept.add(r)
      if (s.turn < 88) continue
      if (/^(시험 전날 밤|점수 나온 날|목표를 넘은 날|아깝게 놓친 날)$/.test(r.title)) count[s.examNotes.turn] = (count[s.examNotes.turn] || 0) + 1
    }
  }
  assert(Object.keys(count).length > 3 && Object.values(count).every((n) => n <= 2), JSON.stringify(count))
  const [first] = e.homeRules
  s.hush = 0
  for (const [at, told] of [[s.turn - 1, true], [s.turn - 32, false], [undefined, false]]) {
    s.ruleSaid = []
    s.rules = []
    s.ruleEnd = { id: first.id, pick: first.pick, at }
    assert.equal(!!e.ruleLine(s), told, String(at))
  }
})
test('이어짐: 배움터에 다니는 동안 교실 이야기와 고등학교 위기는 기다리고, 돌아오면 다시 온다', () => {
  const s = at(76, 7)
  Object.assign(s, { week: 2, turn: 78 })
  const tale = e.storyOf('d-baby')
  assert(!e.awaySchool(s) && !e.affairHushes(s, tale), '옛 저장의 이야기를 막는다')
  s.seen['w-skip-bad'] = 77
  assert(e.awaySchool(s) && e.affairHushes(s, tale) && !e.affairHushes(s, e.storyOf('r-pal-night')))
  assert(e.amiss(s, '{아이}이/가 급식에 나온 빵을 싸 왔다.') && !e.amiss(s, '{아이}이/가 라면을 끓여 먹었다.'))
  assert(!e.crux.start({ ...s, turn: 90, week: 0, seen: { 'w-skip-bad': 89 }, cruxPlan: [{ y: 7, id: 'quit', from: 90, to: 91 }] }))
  // 8월에 정한 아이는 2학기에만 다닌다.
  assert(!e.awaySchool({ ...s, turn: 86 }) && !e.affairHushes({ ...s, turn: 86 }, tale))
})
test('이어짐: 학교에 못 가는 아침이 한창이면 교실 이야기와 수련회 가방이 오지 않고, 잦아들면 다시 온다', () => {
  const s = at(50, 5)
  const sweat = e.storyOf('s-sweat'),
    photos = e.storyOf('b-photos340')
  assert(!e.affairHushes(s, sweat), '큰일이 없는데 막는다')
  s.affair = { id: 'skip', from: 200, last: 200, heat: 66, first: 66, peak: 66, step: 0 }
  assert(['s-sweat', 'b-insa', 'r-dad'].every((id) => e.affairHushes(s, e.storyOf(id))))
  assert(!e.affairHushes({ ...s, affair: { ...s.affair, heat: 34 } }, sweat))
  // 가방 싸는 날을 달초에 잡아 둔 뒤에 큰일이 터졌다.
  s.queue = [{ kind: 'camp', week: 2 }, { kind: 'season', week: 0 }]
  e.hushQueue(s)
  assert.deepEqual([...s.queue].map((q) => q.kind), ['season'])
  // 못 간 해에는 다녀온 사진도 없다. 간 집에는 온다.
  const june = { ...s, turn: 51, affair: null, flags: { ...s.flags } }
  delete june.flags.campBag
  assert(e.playDays.hides(june, photos))
  june.flags.campBag = { turn: 50, missed: [], lines: [] }
  assert(!e.playDays.hides(june, photos))
})
test('이어짐: 큰일에 밀려 늦게 온 뒷이야기는 글 속의 달수도 늦은 만큼 적는다', () => {
  const s = at(76, 7),
    open = (late) => e.openStory(s, { kind: 'story', id: 'c-mistake', from: { turn: s.turn - 2 - late, i: 0 } })
  const words = (v) => v.title + ' ' + v.text
  assert(words(open(0)).includes('두 달') && !words(open(3)).includes('두 달') && words(open(3)).includes('다섯 달'), words(open(3)))
  // 앞에서 고른 달을 모르는 옛 저장은 적힌 그대로 둔다.
  assert(words(e.openStory(s, { kind: 'story', id: 'c-mistake' })).includes('두 달'))
})
test('이어짐: 두 번 절교해도 앞의 단짝은 그때 그 아이로 남고, 옛 저장에서는 부르던 이름 그대로다', () => {
  const s = at(50, 7),
    first = e.tell(s, '{친구}')
  s.flags.parted = 50
  s.turn = 60
  const second = e.tell(s, '{친구}')
  assert(first !== second && e.tell(s, '{멀어진친구}') === first)
  e.partNow(s)
  s.turn = 70
  same(s.flags.partedBefore, [50])
  assert.equal(e.friendAt(s, 45), first)
  assert.equal(e.friendAt(s, 55), second)
  assert.equal(e.tell(s, '{멀어진친구}'), second)
  assert(![first, second].includes(e.tell(s, '{친구}')))
})
test('이어짐: 친구와 틀어지는 큰일을 앞에서 겪은 집은 다음 것의 가운데 이야기를 하나 덜 겪고 끝을 본다', () => {
  let less = 0
  for (const big of bigOnes.filter((b) => e.affairFights.includes(b.id)))
    beforeBig().forEach((homes) => {
      const other = e.affairFights.find((id) => id !== big.id),
        walk = (met) => {
          const home = copy(homes[big.id])
          for (const id of e.affairFights) {
            delete home.affairs[id]
            delete home.seen[e.affairs[id].open]
          }
          if (met) {
            home.affairs[other] = 'good'
            home.seen[e.affairs[other].open] = home.turn - 12
          }
          home.longHigh = 'none'
          home.omen = { id: big.id, shape: 'deep' }
          let most = 0
          const s = endure(home, big, offCards(big.def.help), reads, (kind, z) => z.affair && (most = e.affairMost(z.affair)))
          assert(['good', 'bad'].includes(s.affairs[big.id]), big.id + ' 이/가 안 끝났다')
          return most
        },
        [once, again] = [walk(false), walk(true)]
      assert.equal(again, once > (big.def.short ? 1 : 2) && once < 9 ? once - 1 : once, big.id)
      less += again < once
    })
  assert(less > 5, '덜 겪은 집 ' + less)
})
test('이어짐: 같은 고비를 또 겪으며 같은 보기를 골라도 제목이 바뀐 고비까지 다음 글이 나온다', () => {
  const s = at(60, 7)
  s.count = {}
  const story = e.storyOf('h-broke'),
    p = story.pick.at(-1),
    first = e.tell(s, p.then)
  s.log.unshift({ turn: s.turn, title: e.tell(s, story.title), body: e.tell(s, p.say) + ' → ' + first })
  s.count['h-broke'] = 1
  assert.notEqual(e.tell(s, story.title), s.log[0].title)
  assert.notEqual(e.tell(s, p.then), first, '두 번째에도 첫 글이 나온다')
})
test('이어짐: 휴대폰을 사 주기로 하고 미루는 동안에는 전화를 받고 뛰어나가는 큰일이 안 온다', () => {
  for (const id of ['b-firstphone', 'b-folder']) {
    const s = at(48, 7),
      due = e.storyOf('b-phone-due'),
      wait = e.storyOf(id).pick.find((p) => p.next?.startsWith('b-phone-due'))
    delete s.flags.phone
    e.putFlags(s, wait.flag)
    // 약속한 날이 오는 달까지 휴대폰이 없다. 그날 무엇을 골라도 휴대폰은 생긴다.
    for (; s.turn <= 48 + Number(wait.next.split(':')[1]); s.turn++) assert(!e.hasSmart(s) && !e.affairs.boss.when(s), id + ' ' + s.turn)
    assert(due.pick.every((p) => p.flag === 'phone'))
  }
  // 새 깃발이 없는 옛 저장의 중학생은 전처럼 휴대폰이 있다고 친다.
  assert(e.affairs.boss.when({ ...at(50, 7), flags: { phone: true } }))
})
test('이어짐: 폰이 없는 초등학생은 남의 폰이나 집 태블릿을 쓰고, 끝까지 미룬 집도 중2에는 폰을 산다', () => {
  const s = at(40, 7),
    text = (z, id) => {
      const e1 = e.storyOf(id)
      return e.tell(z, typeof e1.text === 'function' ? e1.text(z) : e1.text)
    },
    has = { ...s, flags: { ...s.flags, phone: true } }
  delete s.flags.phone
  delete s.flags.folder
  assert(text(s, 's-doorcode').includes('모르는 번호') && !text(has, 's-doorcode').includes('모르는 번호'))
  assert(text(s, 's-fare').includes('빌려') && !text(has, 's-fare').includes('빌려'))
  assert(text(s, 'ho-w-rice').includes('태블릿'))
  assert(!e.storyOf('s-subway').if({ ...s, area: 0, turn: 57 }), '폰 없는 아이가 지하철에서 전화한다')
  Object.assign(s, { turn: 60, week: 1, queue: [], due: [], omen: null, affair: null, scar: null, hush: 0, holiday: null })
  s.seen['b-phone-due'] = 56
  assert(e.phoneLine(s).text.includes('전단지'))
  assert(e.hasCell(s) && e.on(s, 'phone') && e.phoneLine(s) === null, '두 번 산다')
})
test('이어짐: 앞에서 겪은 일을 모르는 채로 적지 않는다', () => {
  const s = at(29, 7),
    text = (z, id) => e.storyOf(id).text(z)
  // 첫 여름의 여행은 7월에 벌써 적힌다. 그걸 지난 여행으로 세지 않는다.
  Object.assign(s, { area: 5, holidayHistory: [{ turn: 28, kind: 4 }] })
  assert(!e.coastTrip(s).includes('이번에도'))
  assert(e.coastTrip({ ...s, turn: 41, holidayHistory: [{ turn: 28, kind: 4 }, { turn: 40, kind: 4 }] }).includes('이번에도'))
  assert(!e.storyOf('a-vacation-bag').if({ ...s, holiday: { kind: 4, turn: 29 } }))
  // 단톡방에서 나간 뒤에는 {이웃} 엄마가 우리 부엌에 서 있지 않는다.
  Object.assign(s, { hush: 0, count: {}, omen: null, affair: { id: 'moms', heat: 20, from: e.weekNo(s) } })
  const mine = { id: 'a-chart', i: 2, at: e.weekNo(s), from: e.weekNo(s) - 2, title: '' }
  s.after = [{ ...mine }]
  assert.equal(e.afterLine(s), null)
  s.affair = null
  assert(e.afterLine(s))
  // 육상부 얘기를 겪은 아이는 숨이 차서 못 뛰는 애가 아니다.
  assert(text(s, 's-longrun').includes('숨이 차는') && !text({ ...s, seen: { 'v-track': 49 } }, 's-longrun').includes('숨이 차는'))
  // 집을 나갔다 온 달에는 영화를 보러 가지 않는다.
  const z = at(60, 7)
  z.queue = [{ kind: 'story', id: 'b-movie', week: 2 }]
  z.due = []
  z.seen['h-runaway'] = 60
  e.storyOf('h-runaway').pick[0].leave(z)
  assert(!z.queue.length && z.due[0].id === 'b-movie' && !e.storyOf('b-movie').if({ ...z, turn: 61 }) && e.storyOf('b-movie').if({ ...z, turn: 62 }))
})
test('이어짐: 결혼기념일은 10월, 할머니 생신은 8월, 아이 생일은 10월에만 온다', () => {
  const days = [[/결혼기념일(을 둘 다|이 지난주)/, 10], [/할머니 생신에 |할머니 생신 하루/, 8], [/\{아이\} 생일에 /, 10], [/(^|[^가-힣}] ?)내 생일(인 걸|에 )/, 6]]
  for (const [words, m] of days) {
    const rows = e.feedLines.filter((r) => words.test(r.t))
    assert(rows.length, String(words))
    for (const r of rows) assert(r.months?.includes(m) && r.months.length <= 3, r.t)
  }
  same(e.storyOf('f-anniversary').months, [10])
  // 한 달에 두 번 말하지 않는다. 새로 생긴 칸이 없는 저장에서도 묻는다.
  const s = at(79, 5),
    line = e.feedLines.findIndex((r) => /결혼기념일을 둘 다/.test(r.t))
  s.queue = []
  assert(!e.weddingTold(s))
  s.feed[line] = 79
  assert(e.weddingTold(s))
  s.turn = 91
  assert(!e.weddingTold(s))
})
test('이어짐: 때와 앞에서 고른 일에 따라 글이 갈리고, 표시가 없는 저장은 예전 글이 나온다', () => {
  const s = at(78, 5),
    text = (id, turn, more = {}) => e.tell(Object.assign(s, { turn }, more), e.storyOf(id).text),
    then = (id, i) => e.tell(s, e.storyOf(id).pick[i].then)
  s.seen['f-shampoo'] = 60
  assert(/시험이 끝나면/.test(text('f-date', 67)) && !/시험이 끝나면/.test(text('f-date', 70)))
  assert(/첫 시험/.test(text('r-sci', 86)) && /1학기 시험/.test(text('r-sci', 92)))
  // 중3은 기말고사가 11월 첫 주에 끝나 있다.
  s.현금 = 500
  delete s.flags.separate
  delete s.flags['r-bread']
  assert(!e.storyOf('r-trip').if(Object.assign(s, { turn: 80 })) && e.storyOf('r-trip').if(Object.assign(s, { turn: 75 })))
  assert(/재수하는 거야/.test(text('r-rise-again', 78)))
  s.flags.easyDesk = true
  assert(/자료실/.test(text('r-rise-again', 78)) && !/컵라면/.test(then('r-rise-again', 0)))
  assert(!/라면/.test(then('r-rise-late', 0)))
  s.flags.riseRamen = true
  assert(/라면/.test(then('r-rise-late', 0)))
  assert(!/한 칸만/.test(text('d-laundry', 114)))
  s.flags.oneBox = true
  assert(/한 칸만/.test(text('d-laundry', 114)))
  // 수능 다음 날에 그린 별은 언제 그렸든 수능이 지나서 돌아온다.
  for (const turn of [114, 115, 116]) {
    const k = at(turn, 5)
    Object.assign(k, { week: 0, after: [], heart: { id: 'eraser', state: 'dating' }, hush: 0, affair: null })
    e.afterChoice(k, e.storyOf('l-eraser-exam'), 0, false, '')
    let when = null
    for (let w = e.weekNo(k); w < 118 * 4 && when == null; w++) {
      Object.assign(k, { turn: Math.floor(w / 4), week: w % 4 })
      if (e.afterLine(k)) when = w
    }
    assert.equal(when, 116 * 4 + 3, turn + '')
  }
})
test('이어짐: 책을 어떻게 했는지와 이어폰 얘기를 어디까지 털어놨는지가 다음 장면에 남는다', () => {
  const s = at(99, 5)
  s.crux = { id: 'paper', step: 4, how: [1, 2], track: 0, side: 0 }
  const form = () => e.tell(s, e.storyOf('hx-paper-4').text)
  assert.match(form(), /대답도 안 기다리고/)
  for (const [i, phrase] of [/새벽에 읽던 책/, /책등이 죄다 벽/, /내가 이겼는데/].entries()) {
    s.crux.how[2] = i
    assert.match(form(), phrase)
  }
  const lost = Object.assign(at(75, 5), { affair: { id: 'lost', form: 'clock', got: [0, 2], turns: [] }, truths: { lost: 'took' } })
  const letter = () => e.tell(lost, e.storyOf('w-lost-last').text)
  lost.seen['w-lost-late'] = 74
  lost.storyAnswers = { 'w-lost-late': { turn: 74, i: 0 } }
  assert.match(letter(), /한번 껴 보고 싶었다고.*문자로/)
  lost.truths.lost = 'clean'
  assert.doesNotMatch(letter(), /껴 보고|문자로/)
  lost.truths.lost = 'took'
  lost.storyAnswers['w-lost-late'].i = 1
  assert.match(letter(), /내가 본 건 아닌데/)
  lost.affair.got = [0, 1]
  assert.match(letter(), /통화 버튼/)
})
test('이어짐: 진로 칸 싸움 뒤 석 달 동안은 존댓말로 답하고 다음 큰일이 와도 처음 말을 놓은 날이 한 번 나온다', () => {
  const s = Object.assign(at(104, 5), {
    week: 2, due: [],
    crux: { id: 'paper', step: 6, end: 'lost', from: 408, at: 418, how: [0, 0, 2, 0, 0], score: 0, k: 1 },
    queue: [{ kind: 'story', id: 'v-tonight', week: 2 }, { kind: 'story', id: 'd-gosam', week: 3 }],
  })
  e.crux.chose(s, 'paper', 'lost', 0, 0, '', '')
  assert.deepEqual(s.queue.map((q) => q.id), ['d-gosam'])
  assert(!s.due.some((q) => q.id === 'v-tonight'))
  for (const id of ['u-nightcar', 'h-asked', 'h-lie']) assert(e.crux.clashes(s, id))
  const read = (id, i, n = 0) => {
    const story = e.faceStory(e.storyOf(id), n)
    return e.pickNow(s, story, story.pick[i])
  }
  for (const n of [0, 1, 2]) {
    const tv = read('d-gosam', 2, n)
    assert.equal(tv.face, 'quiet')
    assert.match(e.tell(s, tv.then), /목요일에 그거요/)
    assert.match(e.tell(s, read('d-gosam', 0, n).then), /아직 따뜻해요/)
    assert.match(e.tell(s, read('d-gosam', 1, n).then), /저 때문에요/)
  }
  assert.match(e.tell(s, read('d-winter-call', 1).then), /“네.”/)
  assert.match(e.tell(s, e.storyOf('h-cup').text), /가방을 내려/)
  assert.match(e.tell(s, read('h-cup', 0).then), /끓여도 돼요/)
  assert(e.feedOf('hush').find(([r]) => r.t.includes('여섯 시 반에 깨워 줘'))?.[2].talks)
  assert(!e.crux.firstWord(s))
  s.turn = s.cruxMute.until
  e.crux.tick(s)
  assert.equal(read('d-gosam', 2).face, 'home')
  assert.match(e.tell(s, e.storyOf('h-cup').text), /“어, 왔어/)
  assert.match(e.tell(s, read('h-cup', 0).then), /끓이면 안 돼/)
  assert.doesNotMatch(e.tell(s, read('d-gosam', 2).then), /목요일에 그거요/)
  assert(!e.crux.clashes(s, 'u-nightcar'))
  s.crux = { id: 'empty', step: 1 }
  assert.match(e.crux.firstWord(s).text, /물 좀/)
  assert(!e.crux.firstWord(s))
})
test('이어짐: 큰일에서 고른 말이 뒤의 글과 편지에 그대로 남고, 표시가 없는 저장은 예전 글이 나온다', () => {
  const s = at(107, 5),
    text = (id, z = s) => e.tell(z, e.storyOf(id).text),
    pick = (id, i) => e.storyOf(id).pick[i]
  // 진로 칸 싸움에서 문 밑에 쪽지를 넣은 집은 편지에서도 쪽지 얘기를 한다.
  s.cruxes = { paper: { end: 'lost', turn: 106, from: 104, reply: 0 } }
  assert.equal(pick('hx-paper-lost', 1).flag, 'paperNote')
  assert(e.tell(s, e.crux.echo(s, false)).includes('매일 밤 문 앞에서'))
  s.flags.paperNote = true
  assert(e.tell(s, e.crux.echo(s, false)).includes('쪽지'))
  // 말을 안 하는 아이가 대학 구경을 가자고 하지 않는다. 이달에 벌써 잡혀 있던 것도 빠진다.
  assert(!e.storyOf('u-campus').if(s))
  const off = Object.assign(at(106, 5), { crux: { id: 'paper', step: 6, end: 'lost', from: 416, at: 424, how: [0, 0, 0, 0, 0], score: 0, k: 1 } })
  off.queue = [{ kind: 'story', id: 'u-campus', week: 3 }]
  const dream = { kind: 'story', id: 'd-mydream', week: off.week }
  off.queue.push(dream, { kind: 'story', id: 'h-name', crisis: true, week: 3 })
  e.crux.chose(off, 'paper', 'lost', 0, 0, '', '')
  assert(off.cruxMute && !off.queue.length)
  assert.deepEqual(off.due.map((q) => [q.id, q.turn]), [['d-mydream', 107]])
  // 바로 다음 순서가 대학 책자였던 옛 저장에서도 아이가 말을 먼저 걸지 않는다.
  const old = e.mendSave(JSON.parse(JSON.stringify({ ...off, queue: [dream, { kind: 'story', id: 'h-name', crisis: true, week: 3 }, { kind: 'notice', week: 1 }], due: [] })))
  assert.equal(old.queue.length, 1)
  assert.equal(old.queue[0].kind, 'notice')
  assert.equal(old.due[0].id, dream.id)
  assert.equal(e.mendSave(JSON.parse(JSON.stringify(old))).due.length, 1)
  assert(e.affairHushes(old, e.storyOf(dream.id)))
  old.turn = old.cruxMute.until
  e.crux.tick(old)
  assert(!e.affairHushes(old, e.storyOf(dream.id)))
  // 선생님이 반 전체에 말씀하신 집
  const meme = { ...s, turn: 57, affair: { id: 'meme', form: 'clock', got: [0, 2], turns: [] } }
  assert(!/담임|선생님/.test(text('w-meme-last', meme)))
  meme.affair.turns = [{ say: pick('w-meme-new', 1).say, n: -5 }]
  assert(/선생님이 말씀하신 뒤로/.test(text('w-meme-last', meme)) && !/자기는 아니라고/.test(text('w-meme-last', meme)))
  // 바로 앞의 전날 밤에 재운 집
  assert(!/일찍 재웠는데/.test(text('d-cleanup')) && /일찍 재웠는데/.test(text('d-cleanup', { ...s, eve: { turn: s.turn, pick: 'sleep' } })))
  // 같은 대학을 쓰기로 한 단짝과 화해한 집이 그 대학을 안 썼으면 그 말을 하고, 단짝이 어떻게 됐는지도 적는다.
  const g = graduate()
  Object.assign(g, { goal: { id: 0 }, recommendations: e.colleges.map((c) => c.school), cruxes: { pair: { end: 'good', turn: 112, from: 110 } }, picks: [], outcomes: [{ id: 6 }], offers: [6], registered: 6 })
  delete g.flags.parted
  assert(/같이 쓰자던/.test(text('q2-dream-lost', g)))
  g.picks = [0]
  assert(/도 떨어졌다/.test(text('q2-dream-lost', g)))
  g.cruxes.pair.end = 'scar'
  assert(!/도 떨어졌다/.test(text('q2-dream-lost', g)))
})
test('이어짐: 약속을 지킨 날에 시험을 망쳤다는 글이 같이 남지 않고, 학교를 쉬는 아이의 시험은 그 형편대로 적는다', () => {
  const slip = () => ({ turn: 103, name: '중간고사', stop: true, mean: 70, avg: 60, diff: -4, bet: { sub: 0, goal: 70 }, rows: ['국어', '수학', '영어', '사회', '과학'].map((sub, k) => ({ sub, score: k ? 68 : 78, avg: 60, diff: k ? -6 : 4, band: 3 })) })
  const day = (crux = null) => {
    const s = Object.assign(at(103, 7), { week: 3, crux, bet: null, betLog: [], log: [], examNotes: null, examDay: null, marksLog: [slip()] })
    e.autoExamDay(s, { kind: 'marks', slip: s.marksLog[0] }, { exam: (_, when) => (when === 'word' ? 'chicken' : 'forgive') })
    return s.log.map((r) => [r.title, r.body])
  }
  assert.deepEqual(day().map((r) => r[0]), ['약속 지킨 날'])
  const away = { id: 'quit', step: 4, from: 400, at: 404, how: [0, 0, 0], score: 0, k: 1 }
  assert(day(away)[0][1].includes('책상에 엎어 놨다'))
  const s = Object.assign(at(103, 7), { crux: away, log: [], examNotes: null, eve: null, bet: { turn: 103, sub: 0, goal: 70 } })
  e.autoExamDay(s, { kind: 'eve' }, { exam: () => '0' })
  assert(s.log[0].body.includes('약속한 시험만'), s.log[0].body)
})
test('이어짐: 목표보다 잘 본 날에는 건 목표가 아니라 받은 등급을 말한다', () => {
  const said = []
  for (let seed = 0; seed < 40; seed++) {
    const s = Object.assign(at(103, 7), { seed, log: [], goalLog: [] }),
      goal = { turn: 103, type: 'avg', want: 13, hard: seed % 2 > 0 },
      slip = { turn: 103, name: '중간고사', rows: ['국어', '수학', '영어', '사회', '과학'].map((sub) => ({ sub, score: 90, avg: 60, band: 2 })) }
    said.push(e.examAims.pay(s, slip, goal).then)
  }
  assert(said.some((t) => t.includes('2.0등급')) && said.some((t) => t.includes('2.6등급')))
  assert(!said.some((t) => /2\.6등급(을 받|이야\?| 나왔어|을 정말 받아)/.test(t)), said.join('\n'))
})
test('이어짐: 결말의 지나친 카드는 겪은 일과 어긋나지 않고, 키는 해마다 같은 까닭으로 컸다고 하지 않는다', () => {
  const passed = (key, turn, more = {}) => {
    const s = at(119, 7)
    Object.assign(s, more, { passedBy: [{ key, turn }] })
    return e.passedLines(s).map((r) => r.text).join()
  }
  const boards = (board) => ({ history: [39, 40, 41].map((turn) => ({ turn, board })) })
  assert(passed('lastsummer', 39, boards(['academy:1'])).includes('수업을 다 빼 주지는 못했다'))
  assert.equal(passed('lastsummer', 39, boards(['self:1', 'rest'])), '')
  // 파견을 가 있는 석 달은 헤어진 것이 아니다. 진짜로 따로 사는 집에는 그대로 나온다.
  const card = e.onceOf('twohouse'),
    away = at(51, 7)
  away.flags.separate = 54
  assert(e.onceFits(away, card) && passed('twohouse', 51).includes('서로 먼저'))
  away.seen['h-post'] = away.flags.posted = 50
  assert(!e.onceFits(away, card))
  assert.equal(passed('twohouse', 51, { seen: away.seen, flags: { ...away.flags } }), '')
  for (const [i, turn, word] of [[0, 90, '고2가 되어서야'], [0, 102, '조명'], [1, 90, '조명']]) assert(passed('clubhead', turn, { forks: { lead2: { turn: 96, i } } }).includes(word))
  assert(!passed('bedtime', 114, { forks: { end3: { turn: 114, i: 2 } } }).includes('넘겨서'))
  // 편히 지낸 여덟 해. 밤을 새운 해에는 까닭을 안 적는다.
  const kid = at(24, 7)
  kid.record = Array.from({ length: 96 }, (_, i) => ({ turn: 24 + i, tired: 20 }))
  kid.seen[e.affairs.night.open] = 62
  for (kid.turn = 24; kid.turn < 120; kid.turn += 12) e.heightMark(kid)
  const why = kid.heights.map((r) => r.why)
  assert(why.some(Boolean) && !why[4] && why.every((t, i) => !t || t !== why[i - 1]), why.join(' / '))
})
test('이어짐: 대학 통장 없이 받은 돈으로도 졸업하고, 못 쓴 원서와 안 간 면접을 떨어졌다고 하지 않는다', () => {
  const s = graduate()
  Object.assign(s, { fund: null, 대학통장: 30 })
  assert.equal(e.settleTuition(s, { need: 400, fee: 410, aid: 10 }).from, 30)
  // 고3부터 하는 판의 결말용 사본에서도 친구 이름을 짓는 법이 남는다.
  const short = at(119, 7)
  Object.assign(short, { jumped: 108, before: { flags: { ...short.flags } } })
  assert.equal(e.lastYear.own(short).flags.names, short.flags.names)
  const lost = e.storyOf('q2-dream-lost')
  Object.assign(s, { goal: { id: 0 }, cruxes: { pair: { end: 'lost', turn: 113, from: 111 } }, picks: [], outcomes: [{ id: 6 }], offers: [6], registered: 6 })
  s.flags.parted = 113
  assert(e.tell(s, lost.text).includes('제 손으로 뺀') && !e.tell(s, lost.text).includes('지갑'))
  s.flags.dreamPaper = true
  assert(e.tell(s, lost.text).includes('지갑'))
  // 논술이면 생각해 보겠다던 집에도 왜 내신으로 쓰는지 한 줄이 온다.
  const z = at(114, 7)
  z.week = 0
  z.flags.essayFirst = true
  assert(e.weekLines(z, []).some((l) => l.text.includes('여섯 장이잖아')))
  assert.equal(e.seniorYear.turnLine(z), null)
})
test('위기: 다른 큰일이 끝나고 두 달은 쉬었다가 오고, 때를 놓칠 달에는 세 주만 쉬고 온다', () => {
  const home = (turn, ago) => {
    const s = e.startFamily({ girl: 1, mom: 1, diff: 1, area: 0 }, 5)
    Object.assign(s, { turn, week: 0, queue: [], affair: null, omen: null, cruxPlan: [{ y: 7, id: 'quit', from: 90, to: 91 }] })
    s.affairEnd = e.weekNo(s) - ago
    return s
  }
  assert(!e.crux.start(home(90, 5)))
  assert(e.crux.start(home(90, 9)))
  assert(e.crux.start(home(91, 5)))
  assert(!e.crux.start(home(91, 2)))
})
test('빈 주: 이달에 올 이야기, 소소한 하루, 섞어 뽑는 이야기를 돌아가며 먼저 본다', () => {
  const book = e.storyBook(),
    got = { roam: 0, small: 0, pool: 0 }
  let n = 0
  for (let i = 0; i < 240; i++) {
    const s = at([40, 54, 66, 76, 90][i % 5], 300 + i, { area: i % e.towns.length })
    s.queue = []
    const item = e.paceStory(s, [])
    if (!item) continue
    n++
    const x = e.storyOf(item.id)
    got[x.small ? 'small' : book.pool.some((r) => r.e === x) ? 'pool' : 'roam']++
  }
  assert(n > 200, n + '번')
  for (const [way, k] of Object.entries(got)) assert(k / n > 0.15, `${way} ${k}/${n}`)
})
test('보통 이야기: 한 달에만 묶여 있던 것은 올 수 있는 달과 올 확률이 있고, 벌써 바쁜 집에도 온다', () => {
  const ids = 'a-first-period a-chuseok b-summer-off b-report b-blue b-blue-mine b-borrow b-smoke b-witness c-may c-vac c-uniform c-oldteacher c-night-ride d-myplan c-noise d-bet d-grade-lie d-lasttrip d-yearend'.split(' '),
    roam = new Map(e.storyBook().roam.map((r) => [r.e.id, r]))
  for (const id of ids) assert(roam.has(id) && !roam.get(id).e.at && roam.get(id).b >= roam.get(id).a && roam.get(id).e.odds > 0, id)
  // 철이 정해진 뒷이야기는 그 달까지 기다린다.
  assert.deepEqual([e.storyOf('c-vac2').months, e.storyOf('d-myplan-june').months], [[3], [6]])
  // 한 해 내내 많이 고른 집의 조용한 5월. 이달이 지나면 못 오는 이야기는 온다.
  let came = 0
  for (let i = 0; i < 150; i++) {
    const s = e.makeFamily({ area: i % e.towns.length }, 900 + i)
    // 다른 이야기는 다 지나갔고 비켜 줄 자리도 다 비켜 준 집으로 둔다. 아래에서 보는 것은 바쁜 집이라고 거르는 셈뿐이다.
    Object.assign(s, { turn: 74, acts12: Array(12).fill(3), seen: Object.fromEntries([...e.storyBook().all.keys()].filter((id) => id !== 'c-may').map((id) => [id, 20])) })
    Object.assign(s.flags, { gaveSeats: 999, smallSeats: 999 })
    assert(e.yearHeavy(s))
    e.issueMonth(s)
    came += s.queue.some((q) => q.id === 'c-may')
  }
  assert(came > 40, came + '집')
})
test('고등학교 배정: 첫 줄에 적은 학교로 간 집은 밀렸다고 하지 않고, 서울 밖에는 밀렸다는 말이 없다', () => {
  const told = { top: 0, next: 0, late: 0 }
  for (let i = 0; i < 260; i++) {
    const area = i % e.towns.length,
      s = at(83, 40 + i, { area }),
      pairs = e.schoolOptions(s).map((names) => names.slice(0, 2)),
      near = i % 3 === 0
    if (near) s.flags.nearSchool = true
    assert(e.assignSchool(s, pairs))
    const text = s.log.find((r) => r.title === s.school + ' 배정').body,
      top = pairs[0][0] === s.school
    assert.equal(/1지망이 됐다/.test(text), top || (e.cityZone(area) && /1지망이 됐다/.test(text) && pairs.some((p) => p[0] === s.school)), text)
    if (/밀리고/.test(text)) assert(e.cityZone(area) && !top, text)
    if (/처음부터 여기 가고 싶었다/.test(text)) assert(near && s.commute === 12, text)
    told[top ? 'top' : /밀리고/.test(text) ? 'late' : 'next']++
  }
  assert(told.top && told.next && told.late, JSON.stringify(told))
})
test('추가 합격: 등록한 데가 없던 집에 전화가 두 통 오면 취소했다고 하지 않는다', () => {
  const call = (registered, pending) => {
    const s = e.startFamily({}, 9)
    Object.assign(s, { turn: 117, week: 2, registered, pending, offers: registered == null ? [] : [registered], outcomes: pending.map((id) => ({ id, result: '예비' })), queue: [{ kind: 'wait', week: 2 }] })
    e.autoItem(s, s.queue[0], e.autoPolicy('balance'))
    return s.log[0].body
  }
  const ids = e.colleges.map((c) => c.id),
    texts = ids.slice(1).flatMap((id) => [call(null, [ids[0], id]), call(null, [id, ids[0]])])
  assert(texts.every((t) => !/취소/.test(t)) && texts.some((t) => /두 통 왔다/.test(t)))
  assert(!/두 통|취소/.test(call(null, [ids[0]])))
  assert(ids.slice(1).some((id) => /먼저 등록한 대학은 취소/.test(call(ids[0], [id]) + call(id, [ids[0]]))))
})
test('꼭 오는 날: 앞의 아이 때 본 사람에게는 첫머리가 다르고 고를 것은 같다', () => {
  for (const id of ['v-lastday', 'a-bus', 'r-four', 'c-goal', 'd-survey', 'e-pray', 'e-eve']) {
    const x = e.storyOf(id),
      s = e.startFamily({}, 21),
      text = (met) => e.tell(s, x.text({ ...s, flags: { ...s.flags, met } }))
    assert.notEqual(text([id]), text([]), id)
    assert.equal(text(undefined), text([]), id)
    assert.deepEqual([flaws(text([id])), flaws(text([]))], [[], []], id)
  }
})
test('집마다 다른 첫 장면: 꼴이 고르게 갈리고, 고른 뒤에는 안 바뀌고, 앞 집에서 본 꼴은 뒤로 가고, 옛 저장은 처음 꼴이다', () => {
  const ids = ['a-chart', 'a-assign', 'p-name', 'e-eve', 'a-bus', 'c-first-day', 'a-phone', 'd-gosam', 'c-grade3', 'a-red', 'c-justkids', 'a-basic', 'a-cat', 'a-album', 'i-sample', 'h-hand', 'u-errand', 'v-first', 'w-trip-wave',
      'z2-red-mart', 'z2-red-mate', 'w-trip-phone', 'm-grad', 'h-info-1', 'h-gone', 'a-console', 's-buscard', 'a-used-sale', 'h-answer', 'h-fridge', 'm-back', 's-subtitle', 'v-lastday', 'v-track', 'v-days', 'v-days-end', 'u-open'],
    // 꼴이 둘뿐인 이야기
    pair = ['a-album', 'u-errand', 'v-first', 'w-trip-wave', 'v-days', 'v-days-end'],
    // 꼴이 넷인 이야기와, 어느 집이나 겪어서 다섯인 이야기
    four = ['a-phone'],
    five = ['a-assign', 'p-name', 'a-bus']
  for (const id of ids) {
    const raw = e.storyOf(id),
      all = pair.includes(id) ? [0, 1] : four.includes(id) ? [0, 1, 2, 3] : five.includes(id) ? [0, 1, 2, 3, 4] : [0, 1, 2],
      seen = all.map(() => 0),
      item = { kind: 'story', id, week: 0 },
      home = (seed, met) => {
        const s = at(e.turnOf([raw.at || raw.from || '중1-3'].flat()[0]), seed)
        Object.assign(s, { queue: [item] })
        delete s.seen[id]
        delete s.faced
        s.flags.met = met
        return s
      },
      face = (s) => all.find((n) => e.faceStory(raw, n).title === e.faceTale(s, raw).title)
    assert.equal(raw.faces.length, all.length - 1, id)
    // 꼴이 많으면 그만큼 더 뽑아 본다. 어느 꼴이나 제 몫의 반은 와야 한다.
    for (let i = 0; i < 30 * Math.max(3, all.length); i++) seen[face(home(700 + i * 31, []))]++
    assert(Math.min(...seen) >= 15, id + ' ' + seen)
    const s = home(731, []),
      n = face(s),
      title = e.openStory(s, item).title
    assert(e.choose(s, item, 0), id)
    assert.equal(s.faced[id], n, id)
    s.seed += 5
    assert.equal(e.openStory(s, item).title, title, id)
    // 다른 꼴을 다 본 사람에게는 남은 꼴이 온다.
    for (const left of all) {
      const met = [id, ...all.filter((k) => k !== left).map((k) => e.faceMark(id, k))]
      for (let i = 0; i < 4; i++) assert.equal(face(home(700 + i * 31, met)), left, id)
    }
    const old = home(731, [])
    old.seen[id] = old.turn
    assert.equal(face(old), 0, id)
  }
})
test('이어짐: 휴직한 세 달에는 회사에 안 나가고, 바늘 시계는 한 번만 사고, 할머니가 와 계신 동안 할아버지 댁 이야기는 기다린다', () => {
  const s = at(66, 7),
    sick = e.storyOf('w-sick-bad'),
    desk = '일요일 밤 아홉 시가 되니 셋 다 월요일이 싫다고 누워 있다. 나는 내일 입을 셔츠도 다려야 한다.'
  Object.assign(s, { affair: null, omen: null, queue: [{ kind: 'story', id: 'w-sick-bad', week: 0, affair: 'sick' }, { kind: 'story', id: 'r-rise', week: 2 }] })
  sick.pick[0].flag.split(' ').forEach((f) => e.putFlags(s, f))
  sick.pick[0].leave(s)
  assert.deepEqual(s.queue.map((q) => q.id), ['w-sick-bad'])
  for (let n = 0; n < 4; n++, s.turn++) {
    assert.equal(e.amiss(s, desk), n < 3, n + '달')
    assert.equal(e.leaveMisses(s, e.storyOf('r-branch')), n < 3)
    assert(!e.amiss(s, '{짝}이/가 회사에서 화분을 얻어 왔다. 물은 결국 내가 준다.') && !e.leaveMisses(s, sick))
  }
  // 물건으로 산 시계와 이야기로 산 시계는 서로를 안다.
  const z = at(e.turnOf('고3-10'), 7),
    clock = e.thingList.find((t) => t.id === 'clock')
  Object.assign(z, { queue: [], things: [] })
  delete z.seen['d-clock']
  assert(clock.come.if(z))
  z.queue = [{ kind: 'story', id: 'd-clock', week: 1 }]
  assert(!clock.come.if(z))
  z.things = [{ id: 'clock', turn: z.turn - 1, say: '' }]
  delete z.flags.met
  for (let seed = 1; seed < 60; seed++) assert(!e.storyOf('d-clock').if({ ...z, seed }), '시계를 또 산다')
  let bought = 0
  for (let seed = 1; seed < 60; seed++) bought += !!e.storyOf('d-clock').if({ ...z, seed, things: [], 부부: 70 })
  assert(bought > 5, '시계 이야기가 거의 안 온다 ' + bought)
  // {짝}네 부모님
  const p = at(92, 7),
    stairs = e.storyOf('r-stairs')
  Object.assign(p, { affair: null, omen: null, affairs: {} })
  p.seen['r-licence'] = 80
  assert(stairs.if(p) && e.tell(p, stairs.text).includes('두 분이 일주일째'))
  assert(!stairs.if({ ...p, affair: { id: 'granny' } }) && !e.storyOf('r-licence').if({ ...p, affairs: { granny: 'good' } }))
  p.affairs.granny = 'good'
  assert.equal(/할머니만 두고/.test(e.tell(p, stairs.text)), e.grannyIll(p))
})
test('이어짐: 겪은 일과 사는 집에 따라 장소와 앨범 말이 바뀌고, 옛 저장에서는 예전 말이 나온다', () => {
  const s = at(114, 7),
    street = (commute) => e.openStory(Object.assign(s, { commute }), { id: 'hx-pair-5' })
  assert.equal(street(12).place, 'street')
  assert(!street(12).text.includes('정류장'))
  assert.equal(street(28).place, 'busStop')
  // 선생님이 이 아이만 혼내던 집은 떠들어서 죄송하다고 쓰지 않고, 중학교 때 꺼낸 앨범에도 그때 쓴 말이 있다.
  const { grad } = e.yearDays,
    kid = at(43, 7),
    n = grad.lines(kid).findIndex((w) => w.key === 'teacher')
  const plain = grad.lines(kid)[n].text
  kid.affairs = { ...kid.affairs, scold: 'good' }
  assert.notEqual(grad.lines(kid)[n].text, plain)
  grad.take(kid, 0, n)
  assert.equal(grad.kept(kid).text, grad.lines(kid)[n].text)
  kid.flags.grad = { turn: 43, face: 'home', key: 'teacher' }
  assert.equal(grad.kept(kid).text, plain)
})
test('이어짐: 재수하는 아이가 그만두고 싶어 하던 5월과 7월이 한 번씩 보이고, 기숙 학원에 있으면 안 보인다', () => {
  const said = (mode) => {
    const s = at(120, 7),
      rows = []
    s.repeatMode = mode
    for (s.turn = 120; s.turn < 128; s.turn++) for (s.week = 0; s.week < 4; s.week++) if (e.backThen.slumpLine(s)) rows.push(s.turn)
    return rows
  }
  assert.deepEqual(said(0), [122, 124])
  assert.deepEqual(said(2), [122, 124])
  assert.deepEqual(said(3), [])
})
test('이어짐: 몇 해 뒤에 끝나는 일은 그 주가 될 때까지 기다렸다가 한 번만 나온다', () => {
  const s = at(62, 7)
  s.after = []
  e.storyOf('m-grad').pick[0].leave(s)
  assert.equal(s.after[0].at, 89 * 4)
  assert.equal(e.afterLine(s), null)
  s.turn = 89
  s.week = 1
  assert(e.afterLine(s).text.includes('대학원을 마쳤다'))
  assert.equal(e.afterLine(s), null)
})
const homeOf = (i) => ((h) => e.startFamily(h.options, h.seed))(familyOf(i))
test('지친 사람 알림: 나, 짝, 아이가 위험한 데로 가면 까닭과 바꿀 것을 말하고, 너무 자주 묻지 않는다', () => {
  const home = e.fastForward(e.startFamily({ name: '지우' }, 9), e.turnOf('중1-5'))
  Object.assign(home, { affair: null, scar: null, omen: null, week: 1, queue: [], 체력: 60, 예민: 20, 배우자: 70, 피로: 40, 스트레스: 40, 열정: 60 })
  home.flags.care = null
  assert.equal(e.care.due(home), null, '다 편한 집에 묻는다')
  // 어떤 값이든 권하는 것마다 글이 있고, 이름표가 남지 않는다.
  for (const [key, talk] of Object.entries(e.careTalk)) {
    const who = { 체력: 'me', 예민: 'me', 배우자: 'partner' }[key] || 'child'
    assert(talk.head && talk.etc?.length && e.careNumber[key], key)
    for (const o of e.care.ways(home, who, key)) {
      assert(e.careWays[o.id], key + ' ' + o.id)
      if (o.board) assert(o.board.filter((k, i) => k !== home.board[i]).length <= 2, '저녁 하나보다 많이 바꾼다')
    }
  }
  // 여덟 집을 끝까지 돌려 얼마나 자주 묻는지 센다.
  const who = new Set()
  let asked = 0
  for (let i = 0; i < 8; i++) {
    const s = homeOf(i),
      policy = policyOf(Object.keys(ways)[i % 6]),
      at = []
    for (let n = 0; n < 9000 && !s.end && s.turn < 119; n++) {
      const item = e.current(s)
      if (item) {
        e.autoItem(s, item, policy)
        continue
      }
      const d = e.care.due(s)
      if (d) {
        assert(d.ways.length && d.ways.length <= 3)
        assert(e.careTalk[d.key][d.why] || e.careTalk[d.key].etc)
        e.care.done(s, d.who)
        at.push(e.weekNo(s))
        who.add(d.who)
      }
      e.weekTick(s)
    }
    assert(at.length <= 16, `한 판에 ${at.length}번 묻는다`)
    assert(at.every((w, k) => !k || w - at[k - 1] >= 8), '여덟 주 안에 또 묻는다')
    asked += at.length
  }
  assert(asked >= 8 && who.has('me') && who.has('child'), `여덟 집에서 ${asked}번, ${[...who]}`)
})
test('회복: 지쳤던 몸이 돌아오면 그 말과 숫자가 한 줄로 온다', () => {
  let told = 0
  for (let i = 0; i < 6; i++) {
    const s = homeOf(i),
      policy = policyOf(Object.keys(ways)[i % 6])
    for (let n = 0; n < 9000 && !s.end && s.turn < 119; n++) {
      const item = e.current(s)
      if (item) {
        e.autoItem(s, item, policy)
        continue
      }
      for (const l of e.weekTick(s).lines) {
        if (!l.healed) continue
        told++
        assert(/\d+에서 \d+(으로|로) /.test(l.note) && !/[{}]/.test(l.note), l.note)
      }
    }
  }
  assert(told >= 18, `여섯 집에서 ${told}번`)
})
test('돌아보는 한 문장: 나빠진 것과 좋아진 것을 이어 말하고, 학년마다 남고, 졸업 기록에 들어간다', () => {
  const heads = new Set()
  for (let i = 0; i < 6; i++) {
    const s = homeOf(i),
      policy = policyOf(Object.keys(ways)[i % 6])
    for (let n = 0; n < 9000 && s.turn < 119; n++) {
      const item = e.current(s)
      if (item?.kind === 'yearend') {
        const r = e.tally.year(s)
        for (const part of [r.head, r.me, r.partner, r.child]) {
          const text = e.tally.plain(part)
          assert(!/[{}]|undefined|\w\/\w/.test(text), text)
          if (part.length === 2) assert(part[0].good === part[1].good ? /고$/.test(part[0].text) : /지만$/.test(part[0].text), text)
          if (part.length) assert(/다\.$/.test(text), text)
        }
        if (r.head.length) heads.add(e.tally.plain(r.head))
      }
      item ? e.autoItem(s, item, policy) : e.weekTick(s)
    }
    assert(s.tally.lines.length >= 6, `해마다 한 줄이 ${s.tally.lines.length}개`)
    for (const id of [3, -1]) {
      const r = e.epilogue(s, id)
      // 학년을 닫는 화면을 안 본 자동 진행에서도 해마다 한 줄이 남는다.
      assert(r.yearLines.length >= 7, `결말에 ${r.yearLines.length}줄`)
      assert( /^(대학|한 해|취직).*(지만|고) .*다\.$/.test(r.sum), r.sum)
    }
  }
  assert(heads.size >= 30, `서로 다른 문장이 ${heads.size}개`)
  // 옛 저장에는 적어 둔 것이 없다. 그해에는 말하지 않고 다음 달부터 센다.
  const old = e.fastForward(e.startFamily({}, 9), e.turnOf('중1-5'))
  delete old.tally
  assert.equal(e.tally.year(old), null)
  e.tally.keep(old)
  e.tally.mark(old)
  assert(e.tally.year(old))
})
test('남해 집: 아파트를 두고 쓴 글이 마당 있는 집의 말로 읽히고 조사가 맞는다', () => {
  const s = e.startFamily({ area: 5 }, 9),
    flat = e.startFamily({ area: 1 }, 9)
  assert.equal(e.tell(s, '{짝}이/가 베란다로 피했다. 베란다가 춥다.'), e.tell(s, '{짝}') + (e.tell(s, '{짝}') === '남편' ? '이' : '가') + ' 마당으로 피했다. 마당이 춥다.')
  assert(e.tell(flat, '베란다로 피했다.').includes('베란다로'))
  // 회사 엘리베이터는 그대로다.
  assert.equal(e.tell(s, '엘리베이터 앞에서 후배가 전화를 하고 있었다.'), '엘리베이터 앞에서 후배가 전화를 하고 있었다.')
  for (const x of gameFiles().flatMap((f) => codeOf(f).match(/.{0,2}베란다[가-힣]{0,3}/g) || [])) assert(!/베란다|마당(로|가|를|는|와|랑)(?![가-힣])/.test(e.tell(s, x)), e.tell(s, x))
})
test('정기 점검에서 찾은 것: 방학에 학교 장면이 안 오고, 필통과 아랫집은 앞에서 안 것을 안다', () => {
  const at = (turn, week, k = 5) => Object.assign(e.makeFamily({ mom: 1 }, k), { turn, week }),
    say = (z, t) => e.tell(z, typeof t === 'function' ? t(z) : t)
  // 여름방학, 겨울방학, 종업식 뒤에는 학교에서 쓰러졌다는 전화도 보건실 전화도 오지 않는다.
  for (const [turn, week] of [[28, 3], [29, 1], [34, 3], [35, 3]]) {
    const s = at(turn, week)
    assert(!e.schoolToday(s))
    s.streak.tired = 9
    s.count['h-nosebleed'] = s.count['h-early'] = 1
    assert.doesNotMatch(say(s, e.storyOf('h-collapse').text), /학교 계단/)
    for (const id of ['h-early', 'h-nap']) assert(!e.storyOf(id).crisis(s), `${id} ${turn}.${week}`)
    assert(!e.storyOf('w-copy-hurt-you').if(s))
    assert.doesNotMatch(say(s, [e.storyOf('h-fight').pick[1].then].flat()[0]), /학교에 늦/)
  }
  assert.match(say(at(26, 1), e.storyOf('h-collapse').text), /학교 계단/)
  assert(e.storyOf('w-copy-hurt-you').if(at(26, 1)))
  // 학교 대신 배움터에 다니는 집에는 학교 얘기로 이어지는 다섯 걸음 이야기가 시작되지 않는다.
  const away = at(42, 0)
  away.seen['w-skip-bad'] = 40
  assert(e.awaySchool(away))
  assert.equal(e.startYarn(away), false)
  // 카드값에 보탤 용돈 봉투가 기다리는 집은 신발값이 모자라는 이야기를 같이 겪지 않는다.
  const envelope = at(28, 0)
  assert(e.yarnKeys.shoes(envelope))
  envelope.due.push({ id: 'a-envelope', turn: 31 })
  assert(!e.yarnKeys.shoes(envelope))
  // 옆집 소리를 두 집이 같이 들은 뒤에는 아주머니가 그 일을 안다.
  const floor = at(40, 1)
  floor.truths = { ...floor.truths, floor: 'next' }
  assert.match(say(floor, e.storyOf('w-floor-lift').text), /층수만 보신다/)
  floor.seen['w-floor-note'] = 39
  ;(floor.storyAnswers ||= {})['w-floor-note'] = { i: 0, turn: 39 }
  assert.match(say(floor, e.storyOf('w-floor-lift').text), /두 집이 같이 들었는데도/)
  assert.doesNotMatch(say(floor, e.storyOf('w-floor-good').text), /그동안 우리 집인 줄만/)
  // 통장이 마이너스가 된 지 몇 달인지는 집마다 다르다.
  for (const id of ['z2-red-mart', 'z2-red-mate']) assert.doesNotMatch(say(floor, e.storyOf(id).text), /두 달째|몇 달째/)
})
test('정기 점검에서 찾은 것: 고3과 재수 해의 글이 끊은 학원, 재수 학원비, 작년에 겪은 일을 틀리게 알지 않는다', () => {
  const at = (turn, week, k = 5) => Object.assign(e.makeFamily({ mom: 1 }, k), { turn, week }),
    say = (z, t) => e.tell(z, typeof t === 'function' ? t(z) : t)
  // 계절을 정하면서 학원을 다 끊으면, 달 첫머리에 줄을 선 ‘학원을 다 끊겠다고 한다’는 빠지고 뒤에도 안 온다.
  for (const choice of [{ once: 'solo' }, { dir: 'study', role: 'near', board: ['self:1', 'self:0', 'self:2', 'rest', 'rest', 'rest', 'rest'] }]) {
    const s = at(108, 0),
      story = { kind: 'story', id: 'd-quitall', week: 2 }
    s.board = ['academy:1', 'academy:2', 'academy:0', 'self:1', 'rest', 'rest', 'rest']
    assert(e.fits(s, e.storyOf('d-quitall')))
    s.queue = [{ kind: 'season', week: 0 }, story]
    e.setSeason(s, choice)
    if (choice.once) assert.equal(s.once.solo, 108)
    assert(!s.queue.includes(story), JSON.stringify(choice))
    if (!choice.once) continue
    s.board = ['academy:1', 'academy:2', 'academy:0', 'self:1', 'rest', 'rest', 'rest']
    assert(!e.storyOf('d-quitall').if(s))
  }
  // 재수 학원에 다니는 해에는 끊을 학원이 없다고 하지 않는다.
  const broke = (z) => say(z, e.storyOf('h-broke').text)
  for (const mode of [1, 2]) {
    const s = at(119, 3)
    e.startRetake(s, mode)
    assert.match(broke(s), /재수 학원비, 마이너스.*줄일 수가 없다/)
    assert.doesNotMatch(broke(s), /끊을 학원도|처음부터 안 보냈다/)
    s.turn = 129
    assert.match(broke(s), /끊을 학원도 없다/)
  }
  // 기숙 학원에 들어간 첫 달에는 휴가 나온 줄이 안 흐른다.
  for (const l of e.feedLines.filter((l) => /기숙 학원/.test(String(l.t)) && /휴가 나[온와]|휴가가 끝난/.test(String(l.t)) && l.act === 'weekend')) assert(l.months && !l.months.includes(3), String(l.t))
  // 작년 전날 밤에 부엌에 나와 있던 집에만 그 얘기를 한다.
  const eve = at(128, 2),
    slept = () => say(eve, e.storyOf('e-eve2').pick[0].then)
  assert.doesNotMatch(slept(), /작년에는/)
  eve.seen['e-eve'] = 116
  assert.match(slept(), /작년에는/)
  eve.faced = { 'e-eve': 2 }
  assert.doesNotMatch(slept(), /작년에는/)
  // 다른 과를 가겠다고 싸운 집에는 오래 하고 싶어 하던 간호대 체험이 안 온다.
  const dizzy = at(104, 1)
  dizzy.seen['f-latecomer'] = 70
  assert(e.storyOf('f-dizzy').if(dizzy))
  dizzy.cruxes = { paper: { end: 'scar', turn: 104 } }
  assert(!e.storyOf('f-dizzy').if(dizzy))
  // 졸업식이 지난 뒤에 밀려 온 날에는 졸업을 기다리지 않는다.
  const part = e.storyOf('e-until-after').pick[1]
  assert.match(say(at(118, 0), part.say) + say(at(118, 0), part.then), /졸업하면.*졸업식 날/)
  assert.doesNotMatch(say(at(120, 1), part.say) + say(at(120, 1), part.then), /졸업/)
})
test('정기 점검에서 찾은 것: 따돌림, 이어폰, 야간 대학원의 요일, 마당 있는 집을 뒤의 글이 안다', () => {
  const at = (turn, week, k = 5) => Object.assign(e.makeFamily({ mom: 1 }, k), { turn, week }),
    say = (z, t) => e.tell(z, typeof t === 'function' ? t(z) : t),
    chose = (z, id, i, turn) => { z.seen[id] = turn; (z.storyAnswers ||= {})[id] = { i, turn } }
  // 단톡방 일을 겪는 아이는 요즘 넷이랑 신나게 논다고 하지 않는다. 피자 세 판은 뒤에서 다시 나오므로 그대로 있다.
  const left = at(32, 1),
    photo = e.storyOf('r-class')
  assert.match(say(left, photo.text), /요즘 같이 노는 넷/)
  left.affair = { id: 'left' }
  left.seen['a-left-out'] = 31
  assert.doesNotMatch(say(left, photo.text) + say(left, photo.pick[0].then), /요즘 같이|연필깎이|딸기/)
  assert.match(say(left, photo.pick[1].then), /다들 피자만 봤다.*피자 세 판/)
  // 이어폰을 판 집은 바닷가에서 이어폰을 나눠 끼지 않는다.
  const sea = at(65, 1),
    song = () => say(sea, e.storyOf('w-trip-phone').pick[0].then)
  assert.match(song(), /이어폰 한쪽/)
  sea.affairs = { ...sea.affairs, bet: 'good' }
  assert.doesNotMatch(song(), /이어폰/)
  // 짝이 화요일과 목요일에 대학원에 가면 그 저녁을 짝에게 부탁하지 못하고, 내가 팀장이면 짝이 다른 날 간다.
  const grad = at(45, 1)
  chose(grad, 'm-grad', 0, 39)
  assert(e.storyOf('f-leader').pick[2].no(grad))
  assert.doesNotMatch(say(grad, e.storyOf('f-leader').text), /남은 반찬/)
  assert(!e.storyOf('f-leader').pick[2].no(at(45, 1)))
  const lead = at(44, 1)
  assert.match(say(lead, e.storyOf('m-grad').pick[0].then), /화요일하고 목요일/)
  lead.flags.raise = true
  assert.match(say(lead, e.storyOf('m-grad').pick[0].then), /월요일하고 수요일/)
  // 남해의 마당 있는 집에는 엘리베이터가 없다.
  const yard = Object.assign(e.makeFamily({ area: 5 }, 5), { turn: 35 })
  yard.temper = { ...yard.temper, social: 1, detail: 0 }
  assert.match(say(yard, e.storyOf('i-parcel').pick[1].then), /대문 앞에서/)
})
// 보기에 붙는 표시를 화면 없이 읽는다. flow.js 에서 그 자리만 떼어 오고, 그림과 단추는 글만 남긴다.
function pickMarks(s, id) {
  const code = codeOf('flow.js'),
    part = code.slice(code.indexOf('const likeFace = '), code.indexOf('// 선택지에 손을 올리면')) + /const notYet = [\s\S]*?\nfunction surely[\s\S]*?\n\}/.exec(code)[0],
    draw = runInThisContext(`((s, document, innerWidth, lying, icon, quoted, bareText, btn, current, chipRow) => { ${part}; return { setPickHints, weighPicks, hardPick, topMarks, pickButton } })`),
    pen = { getContext: () => ({ measureText: (t) => ({ width: t.length * 9 }) }) },
    bare = (html) => html.replace(/<[^>]*>/g, ' ').replace(/ +/g, ' '),
    f = draw(s, { createElement: () => pen }, 390, () => false, () => '', (t) => t, bare, (body) => body, () => s.queue[0], () => ''),
    item = { kind: 'story', id, week: 0 }
  s.queue = [item]
  const v = e.openStory(s, item)
  f.setPickHints(v)
  f.weighPicks(v.picks, f.hardPick(v))
  return (i) => {
    const p = v.picks.find((p) => p.i === i)
    return { brief: bare(f.topMarks(p).html), all: bare(f.pickButton(p, null, 1)) }
  }
}
test('정기 점검에서 찾은 것: 자세히를 두 번 눌러도 밀려 올라온 답을 고르지 않는다', () => {
  const code = codeOf('flow.js'),
    [, body] = /document\.addEventListener\(\s*'click',\s*(\(e\) => \{[\s\S]*?\n    \}),\s*true,/.exec(code)
  let now = 5000
  const flow = { skipped: -1e4, tapped: -1e4, opened: -1e4, since: 0, warp: 1 },
    hear = runInThisContext(`((flow, performance, tapOn, view, $) => ${body})`)(flow, { now: () => now }, () => true, 'story', () => ({ open: false })),
    press = (kind, detail = 1) => {
      let held = false
      hear({ detail, target: { closest: (q) => q.includes(kind) }, preventDefault: () => (held = true), stopPropagation() {} })
      return !held
    }
  assert(press('.fl-pick'))
  assert(press('.fl-detail'))
  now += 250
  assert(!press('.fl-pick'), '이어 누른 손이 답을 골랐다')
  assert(press('.fl-detail'), '자세히는 바로 다시 접을 수 있다')
  assert(press('.fl-pick', 0), '키보드로 고르는 것은 막지 않는다')
  now += 700
  assert(press('.fl-pick'))
})
test('정기 점검에서 찾은 것: 지친 집의 짧은 줄에도 달마다 나갈 돈과 잘못됐을 때 드는 돈이 남는다', () => {
  const home = (turn) => Object.assign(e.startFamily({ mom: 1, girl: 1, area: 0, name: '하린', diff: 1 }, 20261226), { turn, 체력: 30, 예민: 20, 현금: 900 })
  assert.match(pickMarks(home(30), 'a-game-pay')(0).brief, /내 체력.*28만 원/)
  assert.match(pickMarks(home(42), 'w-hakwon-teacher')(1).brief, /내 체력.*달마다 16만 원/)
  assert.match(pickMarks(home(60), 'h-return')(0).brief, /내 체력.*달마다 6만 원/)
})
test('정기 점검에서 찾은 것: 지친 집의 짧은 줄에도 이미 아는 아이 반응이 남는다', () => {
  const s = e.startFamily({ mom: 1, girl: 1, area: 0, name: '하린', diff: 1 }, 11),
    st = e.storyOf('b-ankle')
  Object.assign(s, { turn: e.turnOf([st.at || st.from].flat()[0]), 체력: 28, 현금: 900 })
  s.known[st.pick[1].mark] = -1
  assert.equal(e.likes(s, st.pick[1].mark), -1)
  assert.match(pickMarks(s, 'b-ankle')(1).brief, /내 체력.*1만 원.*싫어할 거예요/)
})
test('정기 점검에서 찾은 것: 결과가 갈리는 보기는 체력이 더 많이 빠지는 쪽을 알린다', () => {
  const home = (id, seed, energy) => {
    const s = e.startFamily({ mom: 1, girl: 1, area: 0, name: '하린', diff: 1 }, seed),
      st = e.storyOf(id)
    Object.assign(s, { turn: e.turnOf([st.at || st.from].flat()[0]), 체력: energy, 현금: 900 })
    if (s.turn >= 84) s.school = '은평고'
    return s
  }
  // 고른 뒤의 체력이 적힌 수보다 낮아지는 집이 없다. u-report 는 성격에 안 맞을 때 더 많이 빠진다.
  for (const [id, i] of [['u-wall', 0], ['u-boiler', 0], ['u-report', 2]])
    for (const seed of [11, 12, 13, 14, 15, 16]) {
      const s = home(id, seed, 30),
        said = pickMarks(s, id)(i).all.match(/체력이 (\d+)까지 떨어(?:질 수 있어요|져요)/)
      assert(said, `${id} ${seed} 경고가 없다`)
      e.choose(s, s.queue[0], i)
      assert(s.체력 >= +said[1] - 0.5, `${id} ${seed} ${said[1]} / ${s.체력}`)
    }
  // 덜 빠지는 쪽이 27 이어도 더 빠지는 쪽이 25 밑이면 알린다.
  assert.match(pickMarks(home('u-wall', 11, 40), 'u-wall')(0).all, /23까지 떨어질 수 있어요/)
})
test('정기 점검에서 찾은 것: 승부수도 내 체력이 위험해지면 알린다', () => {
  const dare = Object.assign(e.startFamily({ mom: 1, girl: 1, area: 0, name: '하린', diff: 1 }, 20261226), { turn: 62, 체력: 26, 현금: 900 })
  const i = e.openStory(dare, { kind: 'story', id: 's-author', week: 0 }).picks.find((p) => p.dare).i
  assert.match(pickMarks(dare, 's-author')(i).all, /체력이 23까지 떨어질 수 있어요/)
  dare.체력 = 60
  assert.doesNotMatch(pickMarks(dare, 's-author')(i).all, /체력이 \d+까지/)
})
// 네 걸음 이야기의 마지막 글. how 는 앞의 세 걸음에서 고른 보기다.
function yarnEnd(id, how) {
  const s = Object.assign(e.makeFamily({ mom: 1 }, 100), { turn: 32 })
  s.yarn = { id, step: 4, how }
  return e.tell(s, e.storyOf(`z2-${id}-4`).text(s))
}
test('정기 점검에서 찾은 것: 할머니 신발의 마지막 글은 레고를 안 판 집에도 신발을 벗어 놓으신 날을 적는다', () => {
  for (const how of [[0, 1, 0], [1, 1, 1], [2, 1, 2], [0, 0, 0], [0, 2, 0]]) assert.match(yarnEnd('shoes', how), /시장에서.*벗어 놓으신/)
})
test('정기 점검에서 찾은 것: 회사 숙제의 마지막 글은 별표를 어디에 쳤는지 적는다', () => {
  assert.match(yarnEnd('work', [1, 0, 0]), /별표를 친 지도도 있다/)
})
// 폰과 단톡방: at 과 달리 깃발을 바로 얹은 집
const phoneHome = (turn, flags = {}) => {
    const z = Object.assign(e.makeFamily({ area: 1 }, 5), { turn, week: 1 })
    Object.assign(z.flags, flags)
    return z
  },
  phoneSay = (z, t) => e.tell(z, typeof t === 'function' ? t(z) : t)
test('폰이 없거나 단톡방에서 나온 아이는 물총 대회를 반 단톡방에 올리지 않는다', () => {
  const water = e.storyOf('u-water'),
    game = (z) => phoneSay(z, water.text) + phoneSay(z, water.pick.find((p) => /넷만/.test(p.say)).then),
    left = phoneHome(40, { phone: true })
  assert.match(game(left), /반 단톡방에 올렸더니.*단톡방에서 누구만/)
  left.seen['w-meme-bad'] = 39
  assert.doesNotMatch(game(left), /단톡방/)
  // 학년이 바뀌면 새 반이다.
  left.seen['w-meme-bad'] = 33
  assert.match(game(left), /단톡방/)
  for (const flags of [{}, { folder: true }]) assert.doesNotMatch(game(phoneHome(40, flags)), /단톡방/)
})
test('사진 놀림으로 반 사진을 무서워한 학년에는 이마를 내놓고 웃는 단체 사진이 오지 않는다', () => {
  const s = phoneHome(44),
    bangs = e.storyOf('s-bangs')
  assert(e.fits(s, bangs))
  for (const id of ['w-meme-shoot', 'w-meme-bad']) {
    s.seen = { [id]: 44 }
    assert(!e.fits(s, bangs), id)
  }
  s.seen = {}
  s.affair = { id: 'meme', heat: 20 }
  assert(e.affairHushes(s, bangs))
})
test('워터파크에 간 아이가 없는 폰으로 문자를 보내지 않는다', () => {
  const pool = e.storyOf('u-pool').pick[0],
    screen = e.afterBook['u-pool'][0].t,
    own = new RegExp(phoneHome(53).name + '이? 휴대폰')
  assert.match(phoneSay(phoneHome(52), pool.say), /폰으로 두 시간마다/)
  assert.doesNotMatch(phoneSay(phoneHome(52, { folder: true }), pool.say), /폰/)
  assert.match(phoneSay(phoneHome(53, { phone: true }), screen), own)
  for (const flags of [{}, { folder: true }]) assert.doesNotMatch(phoneSay(phoneHome(53, flags), screen), own)
})
test('폰 없는 집에는 제 휴대폰을 보거나 문자를 보내거나 단톡방에 쓰는 글이 오지 않는다', () => {
  const s = phoneHome(56),
    dinner = e.storyOf('s-party').pick.find((p) => /외식/.test(phoneSay(s, p.say)))
  assert.match(phoneSay(s, e.storyOf('f-busy').pick[0].then), /모르는 번호로/)
  assert.doesNotMatch(phoneSay(s, dinner.then), /폰/)
  for (const flags of [{}, { folder: true }]) assert.doesNotMatch(phoneSay(phoneHome(50, flags), e.afterBook['ho-back-support'][1].t), /그 아래에 덧붙였다/)
  const arrived = e.affairs.skip.wake.good.find((r) => /문자까지/.test(String(r.t))).t
  assert.match(phoneSay(s, arrived), /담임 선생님이 문자를 주셨다/)
  assert.doesNotMatch(phoneSay(s, arrived), /문자까지 보내 줬다/)
  assert(!e.slides.bond.over.find((r) => /누워서 휴대폰만/.test(r.t)).if?.(s) && e.slides.bond.over.some((r) => /누워서 휴대폰만/.test(r.t) && r.if))
  for (const words of [/베개 밑에 넣는다/, /볼 밑에 휴대폰/, /책상 위에는 휴대폰만/, /셋 다 휴대폰을/, /출석만 찍고 나온/, /카톡이 63개/, /‘일어남\?’/]) {
    const row = e.feedLines.find((r) => words.test(r.t))
    assert(row.if && !row.if(s), String(words))
  }
  for (let i = 0; i < 6; i++) {
    const cold = Object.assign(phoneHome(56), { 신뢰: 30 }),
      rows = [30, 60, 60, 60, 60].map((score) => ({ sub: 0, score, diff: -20 }))
    cold.count['exam/cold'] = i
    assert.doesNotMatch(e.examNewsLine(cold, { name: '기말고사', rows, mean: 54, diff: -20, turn: 56 }).text, /휴대폰/)
  }
})
test('못 오게 된 뒷이야기는 계절 끝에 예고하지 않는다', () => {
  const s = Object.assign(phoneHome(35, { phonepromise: true }), {
    affair: null, omen: null, affairPlan: [], teased: [],
    due: [{ id: 'a-red', turn: 36, from: { title: '전화', say: '약속', turn: 30 } }],
  })
  assert.equal(tease.of(s)?.id, 'a-red')
  // 사진 놀림을 못 막아 단톡방에서 나온 집과 따돌림을 겪은 집에는 이 이야기가 다시 안 온다.
  for (const affairs of [{ meme: 'bad' }, { left: 'good' }]) assert.notEqual(tease.of({ ...s, affairs })?.id, 'a-red')
  assert.equal(tease.of({ ...s, affairs: { meme: 'good' } })?.id, 'a-red')
})
test('태블릿으로 단톡방을 보던 아이는 저만 단톡방에 없다고 하지 않고, 없는 휴대폰의 케이스도 찾지 않는다', () => {
  const s = phoneHome(37),
    line = () => e.storyOf('a-phone').lines(s).at(-1)[1]
  s.temper = { ...s.temper, detail: false, social: true }
  assert.match(line(), /나만 단톡방에 없잖아/)
  s.seen['w-meme-open'] = 28
  assert.doesNotMatch(line(), /단톡방/)
  assert(!/휴대폰 케이스/.test(JSON.stringify(e.hearing.rows['w-meme-open'])) && /충전기/.test(JSON.stringify(e.hearing.rows['w-meme-open'])))
})
// 과학고와 영재학교 아이는 학기 중에 기숙사에 살고 둘째 주와 넷째 주에만 집에 온다.
const dormHome = (turn, week = 0, k = 7) => Object.assign(e.makeFamily({ mom: 1, name: '도현' }, k), { turn, week, school: e.highNames.sci }),
  readAt = (z, t) => e.tell(z, typeof t === 'function' ? t(z) : t)
test('기숙사: 아이가 집에 있어야 하는 어른 이야기는 집에 오는 주로 옮기고, 빈 주에도 당겨 오지 않는다', () => {
  for (const [id, turn] of [['d-laundry', 114], ['v-ai', 96], ['f-rooftop', 96], ['h-echo', 86], ['l-secret-meet', 99], ['e-pray', 115], ['s-reunion', 100], ['s-glasses', 100]])
    for (const week of [0, 2]) {
      const s = dormHome(turn)
      s.queue = [{ kind: 'story', id, week }]
      e.dormShift(s)
      assert(!e.dormWeek({ ...s, week: s.queue[0].week }), `${id} ${s.queue[0].week}주`)
    }
  // 빈 주를 채우는 자리도 같은 표를 본다.
  for (let k = 0; k < 120; k++) {
    const s = Object.assign(dormHome(96, 0, 100 + k), { queue: [], lastStop: 0 }),
      item = e.paceStory(s, [])
    assert(!item || !e.homeWeek.has(item.id), item?.id)
  }
})
test('기숙사: 토요일마다 동네에서 가르치는 카드와 평일 아침 등굣길 이야기는 안 온다', () => {
  const card = e.onceDirs.find((c) => c.key === 'teach')
  assert(card.home)
  for (let k = 0; k < 40; k++) assert(!e.onceOffers(dormHome(102, 0, k)).some((c) => c.key === 'teach'))
  assert(e.highMisses(dormHome(92, 3), e.storyOf('z-mok-park')))
})
test('기숙사: 과학고 아이는 과학고에 간 친구를 딴 세상 일처럼 말하지 않는다', () => {
  const s = dormHome(88, 1),
    local = Object.assign(dormHome(88, 1), { school: '' })
  for (const id of ['r-sci', 'r-sci-back']) assert(e.highMisses(s, e.storyOf(id)) && !e.highMisses(local, e.storyOf(id)), id)
  s.turn = 86
  assert(!e.linesR.find((l) => l.t.includes('다니는 과학고는 기숙사라')).if(s))
})
test('기숙사: 집에서 보낸 문자를 기숙사에 가서 재촉하지 않고, 기숙사에서 보낸 문자를 집에 와서 재촉하지 않는다', () => {
  const nag = (from, to, id) => {
    const s = Object.assign(dormHome(to, 0), { flags: { phone: 80 } }),
      t = e.buzzTalks.find((x) => x.id === id)
    s.buzz = [{ id: t.id, turn: from, week: from * 4, at: t.at, from: s.name, said: [[0, '…']], sent: 1, back: null }]
    return e.buzz.week(s), s.buzz[0]
  }
  const talk = e.buzzTalks.find((x) => x.late !== false && x.dorm).id
  assert.equal(nag(89, 90, talk).late, undefined)
  assert(nag(89, 90, talk).shut)
  assert.equal(nag(115, 116, talk).late, undefined)
  // 같은 데 있으면 예전처럼 재촉한다.
  assert(nag(90, 91, talk).late)
})
test('기숙사: 날마다 집에서 다니는 아이의 말을 하지 않고, 일반고 집의 글은 그대로다', () => {
  const s = dormHome(98, 1),
    local = Object.assign(dormHome(98, 1), { school: '' })
  for (const [id, i, words] of [['r-stairs', 0, /학교 가는/], ['m-back', 2, /저녁은 거의 배달/], ['l-refuse-bus', 1, /십 분 빨라졌다/], ['l-eraser-forgot', 0, /다시 같이 집에/], ['h-fight', 1, /학교에 늦을 뻔/], ['d-banner', 1, /기숙사에 사는 옆 반/]]) {
    const then = [e.storyOf(id).pick[i].then].flat()[0]
    assert.doesNotMatch(readAt(s, then), words, id)
    assert.match(readAt(local, then), words, id)
  }
  const foam = e.stageDays.flatMap((d) => d.acts).find((a) => a.key === 'foam')
  assert.doesNotMatch(foam.win, /늦게 오더니/)
  assert(!e.buzzTalks.find((t) => t.id === 'senddraft').dorm)
  // 기숙사에서 온 사진과 전화는 기숙사에 있는 동안에만 온다.
  const photo = e.afterBook['only-fork-dorm3'][1]
  assert(photo.if(dormHome(115, 1)) && !photo.if(dormHome(116, 1)) && !photo.if(dormHome(106, 1)))
  assert.equal(e.afterBook['only-fork-home3']?.[0]?.if, undefined)
})
test('기숙사: 담임 선생님은 집에서 재워 줬다고 하지 않고 주말에 재워 줬다고 한다', () => {
  const row = (key, more) => ({ key, y: 8, who: 'teacher', need: 8, got: 7, ...more }),
    ask = (s, r) => globalThis.askTalk.near(s, r, { kind: 'close', got: 7, more: 1, left: 4, by: 1, can: 4, cut: 0 }).text
  const s = dormHome(102, 1),
    local = Object.assign(dormHome(102, 1), { school: '' })
  for (const r of [row('tired'), row('subject', { sub: 2 })]) {
    assert.match(ask(s, r), /주말에도? /)
    s.flags.askNear = null
    assert.match(ask(local, r), /집에서도? /)
    local.flags.askNear = null
  }
  assert.doesNotMatch(globalThis.askTalk.said(s, row('tired', { ok: true })), /집에서 잘 재워/)
})
test('따로 살기로 한 말: 재수하면 왜 미뤘는지 한 번 말하고, 끝내 같이 산 집의 결말에도 그 얘기가 남는다', () => {
  const s = Object.assign(e.makeFamily({ mom: 1 }, 5), { turn: 121, week: 1, repeatMode: 0, queue: [] })
  assert.equal(e.looseEnds.line(copy(s)), null)
  s.flags.partAfter = 118
  s.seen['e-until-after'] = 118
  assert.match(e.looseEnds.line(s).text, /두 번째 수능이 끝날 때까지 미뤘다/)
  assert.equal(e.looseEnds.line(s), null)
  // 사이가 나아져서 같이 사는 집
  const near = ready({ trust: 80 })
  near.부부 = 80
  near.flags.partAfter = 118
  const r = endingAfter([], near)
  assert(!e.afterYears.apart(r.tie), r.tie)
  assert.match(r.why, /다시 꺼내지 않았다/)
})
test('파견과 별거: 짝이 집에 없는 달의 급한 고비와 냉장고 약속은 짝이 집에 있는 것처럼 말하지 않는다', () => {
  const s = Object.assign(e.makeFamily({ mom: 1 }, 5), { turn: 104, week: 2 }),
    away = copy(s)
  away.flags.separate = 109
  const doze = e.storyOf('h-doze'),
    early = e.storyOf('h-early')
  assert.match(readAt(s, doze.pick[1].risk.then), /세차를 하러/)
  assert.doesNotMatch(readAt(away, doze.pick[1].risk.then), /세차를 하러/)
  assert.doesNotMatch(readAt(away, doze.pick[2].then), /운전은 .*다 했고/)
  assert.doesNotMatch(readAt(away, early.pick[1].then[1]), /저녁에 들어와서는/)
  const rule = (z, id) => ((z.ruleEnd = { id, pick: 0, at: z.turn }), e.ruleLine(z))
  for (const id of ['d-gosam', 'd-hongsam']) {
    assert(rule(copy(s), id).text)
    assert.equal(rule(copy(away), id), null)
  }
})
test('따로 뽑는 줄도 앞의 판에서 본 것은 뒤로 미루고, 고른 꼴은 껐다 켜도 같다', () => {
  // 자리마다 꼴이 넉넉하다.
  for (const id of ['uniform', 'favor']) for (const r of e.afterBook[id]) assert(r.forms?.length >= 3, `${id} 꼴이 모자란다: ${r.t}`)
  assert(e.backThen.specs.forms.length >= 3)
  assert(e.buzzWords.lines.filter((r) => r.none && r.st.includes(0)).length >= 10)
  for (const [key, r] of Object.entries(e.giftLines)) assert(r.first.length >= 6 && r.up[1].length >= 5, key)
  const marks = [], old = globalThis.meetStory
  globalThis.meetStory = (id) => marks.push(id)
  try {
    // 옛 저장에 적힌 자리 번호(i: 2)는 그 자리의 꼴 가운데 하나로 읽힌다. 네 판을 하면 네 가지가 나온다.
    const row = e.afterBook.uniform[2],
      seen = []
    for (let k = 0; k <= row.forms.length; k++) {
      const s = e.makeFamily({ area: 6 }, 900 + k)
      Object.assign(s, { turn: 60, week: 1 })
      s.flags.met = [...marks]
      s.after = [{ id: 'uniform', i: 2, at: e.weekNo(s), from: e.weekNo(s) - 52, title: '중학교 교복 맞춘 날', ago: '초6 2월' }]
      const copy = structuredClone(s),
        text = e.afterLine(s).text
      assert.equal(e.afterLine(copy).text, text, '껐다 켜니 다른 줄이 나왔다')
      assert([row, ...row.forms].some((r) => e.tell(s, r.t) === text))
      seen.push(s.flags.forms.uniform2)
    }
    assert.deepEqual([...seen].sort(), [...row.forms.keys(), row.forms.length], '본 꼴이 다시 나왔다')
    // 짝이 맡는 집안일은 앞의 판에서 안 맡은 것부터다.
    const met = e.backThen.favors.slice(1).map((f) => 'line:' + e.feedMark({ act: 'favor', t: f.name })),
      us = e.makeFamily({ area: 6 }, 5)
    Object.assign(us, { turn: 27, since: { turn: 24 }, 부부: 60 })
    us.history = [24, 25, 26].map((turn) => ({ turn, role: 'us' }))
    us.flags.met = met
    e.backThen.open(us)
    assert.deepEqual(us.flags.favors, [0])
    // 내리막, 폰이 없는 아이의 말도 안 본 것이 먼저다.
    const shelf = e.slides.couple.start,
      s = e.makeFamily({ area: 6 }, 7)
    s.flags.met = shelf.slice(1).map((r) => 'line:' + e.feedMark({ act: 'slide/couplestart', t: r.t }))
    s.turn = 30
    assert.equal(e.unseenRow(s, 'slide/couplestart', shelf, []), shelf[0])
  } finally {
    old === undefined ? delete globalThis.meetStory : (globalThis.meetStory = old)
  }
})
test('두 번째 아이를 키울 때 흐르는 줄은 거의 다 처음 보는 줄이다', () => {
  const old = globalThis.meetStory
  let marks = []
  globalThis.meetStory = (id) => marks.includes(id) || marks.push(id)
  let again = 0,
    all = 0
  try {
    for (const area of [4, 6]) {
      marks = []
      const read = new Set()
      for (const round of [0, 1]) {
        const s = e.startFamily({ name: '하람', girl: area % 4 ? 1 : 0, mom: round, area }, area * 97 + round * 31)
        s.flags.met = [...marks]
        const lines = []
        while (s.turn < 72) {
          const item = e.current(s)
          if (item) (item.id && globalThis.meetStory(item.id), e.autoItem(s, item, e.plainPolicy))
          else lines.push(...e.weekTick(s).lines.map((l) => l.text?.replaceAll('남편', '아내').replaceAll('아빠', '엄마')).filter(Boolean))
        }
        if (round) {
          again += lines.filter((t) => read.has(t)).length
          all += lines.length
        }
        lines.forEach((t) => read.add(t))
      }
    }
  } finally {
    old === undefined ? delete globalThis.meetStory : (globalThis.meetStory = old)
  }
  assert(all > 180, `흐르는 줄이 줄었다: ${all}`)
  assert(again <= 14, `두 번째 판의 ${all}줄 가운데 ${again}줄이 본 줄이다`)
})
test('사이가 좋은 집: 석 달 넘게 가까우면 지친 주에 아이가 먼저 나서고, 한 학년에 한 번뿐이다', () => {
  const close = (turn, more = {}, near = 80, weeks = 14) => {
    const s = Object.assign(at(turn, 7), { affair: null, omen: null, nap: null, hush: 0, queue: [], week: 1, 신뢰: near, 체력: 60, 예민: 20, 스트레스: 40, ...more })
    s.streak.close = weeks
    return s
  }
  for (const [key, bad, high] of [['체력', 38], ['예민', 48, true], ['스트레스', 62, true]]) for (const turn of [32, 56, 92]) {
    const s = close(turn, { [key]: bad }), line = e.beside.line(s)
    assert(line?.text && !/[{}]|undefined|NaN/.test(line.text + line.note), key + turn)
    assert(high ? s[key] < bad : s[key] > bad, key + ' 가 좋아지지 않았다')
    assert(line.note.includes(String(bad)) && line.note.includes(String(Math.round(s[key]))) && line.note.includes('덕분에'))
    s[key] = bad
    assert.equal(e.beside.line(s), null, '같은 학년에 두 번 왔다')
    s.turn += 12
    const next = e.beside.line(s)
    assert(next && next.text !== line.text, '다음 해에 같은 장면이 왔다')
  }
  assert.equal(e.beside.line(close(56, { 체력: 38 }, 60)), null, '사이가 보통인 집에 왔다')
  assert.equal(e.beside.line(close(56, { 체력: 38 }, 80, 4)), null, '가까워진 지 얼마 안 된 집에 왔다')
  assert.equal(e.beside.line(close(56)), null, '아무도 안 지친 주에 왔다')
  const pick = (near) => e.openStory(close(28, {}, near), { kind: 'story', id: 'a-cat' }).picks
  assert(pick(80).some((p) => p.close && !p.why) && !pick(30).some((p) => p.close))
})
test('새 줄기 둘: 헌책 주인과 서명 끝에 남는 것이 앞에서 고른 것에 따라 다르고, 뒤의 해에 한 번 떠올린다', () => {
  const run = (id, how, last, turn = e.turnOf('초6-9')) => {
    const s = at(turn, 7),
      out = []
    Object.assign(s, { affair: null, omen: null, nap: null, affairs: {}, week: 1 })
    s.yarn = { id, step: 1, at: e.weekNo(s), how: [], told: null }
    for (const [n, i] of [...how, last].entries()) {
      const item = { kind: 'story', id: `z2-${id}-${n + 1}`, week: 1 }
      s.queue = [item]
      const { text } = e.openStory(s, item),
        { then } = e.choose(s, item, i, 'me')
      assert.doesNotMatch(text + then, /[{}]|undefined|NaN/, id)
      assert(text.length <= 170 && then.length <= 170, `${id} ${n + 1} ${text.length} ${then.length}`)
      out.push({ text, then })
    }
    return out
  }
  const signs = {
    book: { 2: [/국을 떠/, /문구점 사장님/, /도서관을 청소/], 1: [/내 글씨가 아닌데/, /답장을 한 장씩/, /라면 국물/] },
    petition: { 3: [/의자가 하나/, /열쇠 당번/, /다 같이 한 글자/], 1: [/점잖은 내 글씨/, /까만 괄호/, /네모는 아직/] },
  }
  for (const [id, by] of Object.entries(signs)) {
    const ends = new Set()
    for (let n = 0; n < 27; n++) {
      const how = [n % 3, Math.floor(n / 3) % 3, Math.floor(n / 9)],
        tales = [0, 1, 2].map((last) => run(id, how, last)[3])
      for (const [step, words] of Object.entries(by)) words.forEach((re, i) => assert.equal(re.test(tales[0].text), i === how[step - 1], `${id} ${how} ${tales[0].text}`))
      ends.add(tales.map((t) => t.text + t.then).join())
    }
    assert.equal(ends.size, 27, id + ': 다르게 고른 집의 끝이 같다')
    // 첫 장은 성격에 따라 세 가지로 연다. 고른 것이 비어 있는 저장도 마지막 장을 읽는다.
    const open = (temper) => {
      const s = at(e.turnOf('초6-9'), 7)
      s.temper = { ...s.temper, social: 0, candor: 0, reason: 0, ...temper }
      return e.tell(s, e.storyOf(`z2-${id}-1`).text(s))
    }
    assert.equal(new Set([{}, { candor: 1 }, { [id === 'book' ? 'social' : 'reason']: 1 }].map(open)).size, 3, id)
    // 마지막 장을 남겨 둔 아이는 끝을 먼저 안다고 하지 않는다.
    if (id === 'book') [0, 1, 2].forEach((i) => assert.equal(/맞아요\. 갔어요/.test(run(id, [0, 0, i], 2)[3].then), i === 1))
    const old = at(e.turnOf('초6-12'), 7)
    old.yarn = { id, step: 4 }
    for (const p of e.storyOf(`z2-${id}-4`).pick) assert(e.tell(old, typeof p.then === 'function' ? p.then(old) : p.then).length > 60)
  }
  // 옛날 5학년을 초5는 같은 학년이라 하고, 그 뒤로는 동생이라 한다.
  assert.match(run('book', [0, 0, 0], 0, e.turnOf('초5-10'))[1].text, /나랑 같은 학년/)
  assert.match(run('book', [0, 0, 0], 0, e.turnOf('중2-10'))[1].text, /나보다 어린애/)
  // 전교생이 서른 명인 남해 학교에는 4층도 서명 쉰두 명도 없다.
  const s = at(e.turnOf('중1-9'), 7)
  assert(e.yarnKeys.petition(Object.assign(s, { area: 6 })))
  assert(!e.yarnKeys.petition(Object.assign(s, { area: 5 })) && e.yarnKeys.book(s))
  s.area = 1
  s.turn = e.turnOf('중1-11')
  assert(!e.yarnKeys.petition(s))
  // 뒤의 해에 떠올리는 말
  const say = (z, t) => e.tell(z, typeof t === 'function' ? t(z) : t)
  for (const [turn, seen, read, words] of [
    ['초6-5', 'z2-book-3', () => e.storyOf('s-overdue').text, /누굴 기다려/],
    ['고1-5', 'z2-book-4', () => e.storyOf('s-swap').text, /120쪽까지만/],
    ['중3-11', 'z2-petition-4', () => e.storyOf('f-heater').text, /한 글자가 아니다/],
    ['고3-2', 'z2-petition-3', () => e.storyOf('f-graduate').pick[1].then, /박수 안 쳐, 할머니/],
  ]) {
    const z = at(e.turnOf(turn), 7)
    delete z.seen['z2-desk-2']
    delete z.seen[seen]
    assert.doesNotMatch(say(z, read()), words)
    z.seen[seen] = 31
    assert.match(say(z, read()), words)
  }
})
test('부산으로 전학 간 짝꿍과 배가 아파 학교를 빠지는 짝꿍은 같은 해에 오지 않는다', () => {
  const s = Object.assign(at(e.turnOf('중2-10'), 3), { area: 0, due: [], queue: [], yarn: null }),
    mate = e.storyOf('w-skip-mate')
  delete s.seen['z2-desk-1']
  delete s.seen['w-skip-mate']
  assert(e.yarnKeys.desk(s) && mate.if(s))
  assert(!e.yarnKeys.desk({ ...s, due: [{ id: 'w-skip-mate', turn: s.turn }] }))
  assert(!e.yarnKeys.desk({ ...s, seen: { ...s.seen, 'w-skip-mate': s.turn - 1 } }))
  assert(!mate.if({ ...s, yarn: { id: 'desk', step: 2, at: 0, how: [0] } }))
  assert(!mate.if({ ...s, seen: { ...s.seen, 'z2-desk-1': s.turn - 1 } }))
  // 지난해 짝꿍은 다른 아이다.
  assert(e.yarnKeys.desk({ ...s, seen: { ...s.seen, 'w-skip-mate': s.turn - 12 } }) && mate.if({ ...s, seen: { ...s.seen, 'z2-desk-1': s.turn - 12 } }))
})
test('줄기 둘을 다시 읽고 고친 것: 전학, 방학, 돌려받은 서명지, 다음 세대, 뒤의 해에 하는 말', () => {
  const say = (z, t) => e.tell(z, typeof t === 'function' ? t(z) : t)
  const yarnHome = (id, step, how, turn = e.turnOf('초6-10')) => {
    const s = at(turn, 7)
    Object.assign(s, { affair: null, omen: null, nap: null, affairs: {}, queue: [], due: [], week: 1 })
    s.yarn = { id, step, at: e.weekNo(s) - 3, how, told: { title: '앞 이야기', say: '앞에서 한 말', turn } }
    return s
  }
  // 전학을 가면 옛 학교와 옛 동네 얘기는 거기서 접고, 못 들었다고 적는다. 회사와 할머니 신발은 따라온다.
  for (const [id, step, ends, to = 5] of [['petition', 3, true], ['book', 4, true], ['meal', 3, true], ['desk', 3, true], ['desk', 4, false], ['desk', 4, true, 6], ['work', 3, false], ['shoes', 3, false]]) {
    const s = yarnHome(id, step, [0, 0, 0])
    s.현금 = 30000
    s.papers = []
    s.queue = [{ kind: 'story', id: `z2-${id}-${step}`, week: 2 }]
    s.area = 1
    assert(e.relocate(s, to, true))
    assert.equal(!s.yarn, ends, id + step)
    assert.equal(s.yarns?.[id] != null, ends, id + step)
    assert.equal(!s.queue.some((q) => q.id === `z2-${id}-${step}`), ends, id + step)
    assert.equal(s.papers.some((p) => /앞 이야기.*알 수가 없다/.test(p.text)), ends, id + step)
  }
  // 학교에 가야 이어지는 걸음은 1월에 안 열린다. 책 주인은 방학에도 만난다.
  for (const [id, step, opens] of [['petition', 3, false], ['book', 2, false], ['book', 4, true]]) {
    const s = yarnHome(id, step, [0, 0, 0], e.turnOf('초6-1'))
    assert(e.yarnWeek(s) && s.yarn)
    assert.equal(s.queue.some((q) => q.id === `z2-${id}-${step}`), opens, id + step)
  }
  const last = e.storyOf('z2-book-4')
  assert.match(say(yarnHome('book', 4, [0, 0, 0], e.turnOf('초6-1')), last.pick[2].then), /개학하면/)
  assert.match(say(yarnHome('book', 4, [0, 0, 0]), last.pick[2].then), /그 뒤로 .*건더기가/)
  // 학교에 가서 받아 온 서명지를 선생님이 또 돌려주지는 않는다.
  const keep = e.storyOf('z2-petition-3')
  assert.deepEqual([0, 1, 2].map((i) => /돌려주셨다/.test(say(yarnHome('petition', 3, [0, i]), keep.pick[2].then))), [false, false, true])
  // 점심에만 받기로 한 약속은 지켰다. 반이 다 같이 늦은 집에서 이제 안 늦는다고 하지 않는다.
  assert.doesNotMatch(say(yarnHome('petition', 3, [0, 1]), keep.text), /약속을 못 지킨/)
  assert.doesNotMatch(say(yarnHome('petition', 4, [0, 1, 2]), e.storyOf('z2-petition-4').pick[2].then), /안 늦/)
  // 다음 세대의 책 주인은 초등학교를 다녔다.
  const z = yarnHome('book', 2, [0])
  assert.match(say(z, e.storyOf('z2-book-2').text), /국민학교 5학년/)
  z.elder = { kind: 'next', name: '정우' }
  assert.match(say(z, e.storyOf('z2-book-2').text), /초등학교 5학년/)
  // 끝까지 읽고 입을 막던 아이는 120쪽까지만 봤다고 하지 않는다.
  const swap = [0, 1, 2].map((i) => {
    const s = yarnHome('book', 3, [0, 0]),
      item = { kind: 'story', id: 'z2-book-3', week: 1 }
    s.queue = [item]
    e.openStory(s, item)
    e.choose(s, item, i, 'me')
    delete s.seen['z2-desk-2']
    s.seen['z2-book-4'] = s.turn + 1
    return say(s, e.storyOf('s-swap').text)
  })
  assert.deepEqual(swap.map((t) => /입만 막고/.test(t)), [false, true, false])
  // 학교 번호가 떴을 때 떠올리는 지난번 전화는 마지막에 온 그 전화다.
  const call = yarnHome('petition', 4, [0, 0, 0])
  Object.assign(call.seen, { 'z2-desk-2': 30, 'z2-petition-2': 43 })
  assert.match(say(call, e.storyOf('a-teacher-call').text), /음악 시간에만/)
  call.seen['z2-desk-2'] = 44
  assert.match(say(call, e.storyOf('a-teacher-call').text), /짝꿍 숙제/)
})

test('새 줄기: 20분 늦는 아이와 토요일의 두 사람은 첫 장이 성격마다 다르고, 마지막 장이 앞의 세 번을 기억하며, 안 맞는 집에는 안 온다', () => {
  const home = (area, temper = {}, turn = 43) => {
    const s = Object.assign(e.makeFamily({ mom: 1, area }, 11), { turn, week: 1, 현금: 900 })
    s.temper = { ...s.temper, candor: false, order: false, detail: false, ...temper }
    return s
  }
  // 네 장을 겪고 [첫 글, 마지막 글, 마지막에 고른 뒤의 글] 을 돌려준다.
  const live = (id, how, s) => {
    s.yarn = { id, step: 1, at: 0, how: [], told: null }
    const read = how.map((i, k) => {
      const item = { kind: 'story', id: `z2-${id}-${k + 1}`, week: s.week }
      s.queue = [item]
      s.yarn.step = k + 1
      const view = e.openStory(s, item)
      return { view, then: e.choose(s, item, i, 'me').then }
    })
    return { first: read[0].view.text, last: read[3].view.text, then: read[3].then, all: read.flatMap((r) => [r.view.text, r.view.tag, r.then]).join(' '), place: read[3].view.place }
  }
  for (const id of ['late20', 'saturday']) {
    const openers = [{ candor: true }, id === 'late20' ? { order: true } : { detail: true }, {}].map((t) => live(id, [0, 0, 0, 0], home(0, t)).first)
    assert.equal(new Set(openers).size, 3, id)
    // 같은 줄기를 겪은 두 집이 하나라도 다르게 골랐으면 마지막 장도 다르게 읽는다.
    for (const area of [0, 5, 6]) {
      const ends = new Set()
      for (let n = 0; n < 81; n++) {
        const z = live(id, [0, 1, 2, 3].map((k) => Math.floor(n / 3 ** k) % 3), home(area))
        ends.add(z.last + z.then)
        assert(z.last.length <= 160 && z.then.length <= 150, z.last + z.then)
        if (area === 5) assert.doesNotMatch(z.all, /베란다|엘리베이터|관리실|상가|아파트/)
      }
      assert.equal(ends.size, 81, `${id} ${area}`)
    }
  }
  // 장기판은 그 동네에 있을 만한 데에 놓인다.
  assert.match(live('late20', [0, 0, 0, 0], home(5)).all, /선착장/)
  assert.match(live('late20', [0, 0, 0, 0], home(6)).all, /이발소/)
  // 1월에 밀려 와도 학교가 끝나고 늦는다고 하지 않는다.
  assert.doesNotMatch(live('late20', [0, 0, 0, 2], home(0, {}, 46)).then, /40분씩 늦는다/)
  // 거르는 집
  const { late20, saturday } = e.yarnKeys,
    s = Object.assign(home(0, {}, 42), { 부부: 60, 배우자: 60 })
  assert(late20(s) && saturday(s))
  assert(!late20({ ...s, turn: 44 }))
  assert(!late20({ ...s, seen: { ...s.seen, 'gm-janggi': 30 } }))
  assert(!late20({ ...s, due: [{ id: 'a-guard', turn: 45 }] }))
  for (const flag of ['separate', 'rooms', 'moonlight']) assert(!saturday({ ...s, flags: { ...s.flags, [flag]: 999 } }), flag)
  assert(!saturday({ ...s, 배우자: 20 }))
  // 처음 키우는 집들에 실제로 온다.
  const met = new Set()
  for (let k = 0; k < 60; k++) {
    const z = Object.assign(e.makeFamily({ mom: k % 2, area: 0 }, 900 + k), { turn: 31, week: 1, queue: [], due: [], affairs: {}, affair: null, affairPlan: [] })
    if (e.startYarn(z)) met.add(z.yarn.id)
  }
  assert(met.has('late20') && met.has('saturday'), [...met].join(' '))
})
test('새 줄기: 뒤의 이야기가 장기와 줄넘기를 한 번 떠올리고, 안 겪은 집은 모른다', () => {
  const s = Object.assign(e.makeFamily({ mom: 1, area: 0 }, 5), { turn: 50, week: 1 }),
    say = (t) => e.tell(s, typeof t === 'function' ? t(s) : t),
    janggi = () => say(e.storyOf('gm-janggi').text),
    stairs = () => say(e.storyOf('f-graduate').pick[1].then),
    kiosk = () => say(e.storyOf('h-teach').pick[0].then)
  assert.doesNotMatch(janggi() + stairs() + kiosk(), /서른 판|진 거 없는데|줄넘기/)
  s.seen['z2-late20-4'] = s.seen['z2-saturday-4'] = 45
  assert.match(janggi(), /서른 판을 둔/)
  assert.match(stairs(), /오늘은 진 거 없는데/)
  assert.match(kiosk(), /줄넘기라고 생각해/)
  // 한 번도 못 이긴 줄기가 벌어지는 동안에는 할머니 댁 옆집 할아버지를 이기지 않는다.
  s.yarn = { id: 'late20' }
  assert(!e.storyOf('gm-janggi').if(s))
})

const facedTales = 'z2-red-mart z2-red-mate w-trip-phone m-grad h-info-1 h-gone a-console s-buscard a-used-sale h-answer h-fridge m-back s-subtitle v-lastday v-track v-days v-days-end u-open a-phone'.split(' ')
// 고른 꼴로 이야기를 하나 겪게 한다.
const facedPick = (s, id, n, i) => {
  ;(s.faced ||= {})[id] = n
  const item = { kind: 'story', id, week: s.week || 0 }
  s.queue = [item]
  const view = e.openStory(s, item),
    r = e.choose(s, item, i)
  assert(r, id + ' ' + n + ' ' + i)
  return { view, r }
}
test('다시 오는 이야기 열아홉 편: 꼴마다 제목과 첫 장, 보기 셋의 말과 결과가 다 다르고, 걸린 숫자는 같다', () => {
  for (const id of facedTales) {
    const raw = e.storyOf(id),
      // a-phone 의 앞선 두 꼴은 보기의 말을 처음 꼴과 같이 쓴다. 새로 붙인 셋째 꼴만 견준다.
      all = [raw, ...raw.faces.map((_, i) => e.faceStory(raw, i + 1))].filter((x) => id !== 'a-phone' || !x.worn || x.worn.n === 3),
      s = at(40, 5),
      told = (t) => e.tell(s, (typeof t === 'function' ? t(s) : t) || '')
    for (const part of [(x) => x.title, (x) => x.text, ...[0, 1, 2].flatMap((i) => [(x) => x.pick[i].say, (x) => x.pick[i].then])]) {
      const texts = all.map((x) => told(part(x)))
      assert.equal(new Set(texts).size, all.length, id + ' ' + texts[0])
    }
    for (const x of all.slice(1)) for (const i of [0, 1, 2]) {
      assert.deepEqual([x.pick[i].fx, x.pick[i].mark, x.pick[i].flag, x.pick[i].next], [raw.pick[i].fx, raw.pick[i].mark, raw.pick[i].flag, raw.pick[i].next], id)
      // 마음에 안 든 날과 잘 안 된 날의 글도 그 꼴의 것이어야 한다. a-phone 의 변기에 빠진 폰은 어느 꼴에나 맞는다.
      if (raw.pick[i].miss) assert.notEqual(told(x.pick[i].miss.then), told(raw.pick[i].miss.then), id)
      if (raw.pick[i].risk && id !== 'a-phone') assert.notEqual(told(x.pick[i].risk.then), told(raw.pick[i].risk.then), id)
    }
  }
})
test('다시 오는 이야기의 뒷말: 카드가 막힌 자리, 배달을 안 날, 베낀 숙제, 폰을 조르던 까닭을 그 집이 겪은 대로 말한다', () => {
  const say = (s, t) => e.tell(s, typeof t === 'function' ? t(s) : t)
  // 카드가 막힌 자리와 다 갚은 날
  const paid = [/두부|과자|봉투째/, /분식집|순대/, /만화책/]
  for (const n of [0, 1, 2]) for (const i of [0, 1, 2]) {
    const s = at(35, 3)
    s.현금 = -75
    facedPick(s, 'z2-red-mart', n, i)
    s.turn = 59
    s.현금 = 50
    const black = e.storyOf('z2-black')
    paid.forEach((word, k) => assert.equal(word.test(say(s, black.text)), k === n, n + ' ' + say(s, black.text)))
    for (const p of black.pick.slice(1)) if (n) assert.doesNotMatch(say(s, p.then), /찬장|두부/)
    const treat = say(s, black.pick[0].then)
    assert.match(treat, /“띡” 하고 카드가 한 번에 긁혔다/)
    if (n) assert.match(treat, [, /분식집/, /서점/][n])
  }
  for (const n of [0, 1, 2]) {
    const s = at(44, 3)
    s.현금 = -75
    facedPick(s, 'z2-red-mate', n, 0)
    s.turn = 53
    assert.match(say(s, e.storyOf('h-rider').text), [/찌개/, /볶음밥/, /쪽지/][n])
  }
  for (const n of [0, 1, 2]) {
    const s = at(26, 3)
    facedPick(s, 'h-answer', n, 2)
    s.turn = 27
    assert.match(say(s, e.storyOf('z-eun-jam').text), [/이름까지 베껴/, /해설 참조/, /틀린 답까지/][n])
  }
  // 고른 뒤에 흐르는 줄도 그 꼴의 것이 온다.
  const s = at(35, 3)
  facedPick(s, 'h-fridge', 2, 1)
  const x = s.after.find((v) => v.id === 'h-fridge')
  assert.match(e.afterRow(s, x).t, /엉덩이로 닫는다/)
})
test('다시 오는 이야기: 자막 없는 영화를 다른 꼴로 본 집도 십 년 뒤에 그날 고른 말에 맞는 장면을 읽는다', () => {
  const id = 's-subtitle',
    home = [...familyLives()].find((v) => v.tie === e.afterYears.subject.get(id)).s,
    lines = new Set()
  for (const n of [0, 1, 2]) for (const i of [0, 1, 2]) {
    const z = at(e.turnOf(e.storyOf(id).from), home.seed)
    facedPick(z, id, n, i)
    assert.equal(z.familyScenes?.length, 1)
    const r = e.epilogue(e.moments.mend(e.mendSave(structuredClone({ ...home, familyScenes: z.familyScenes }))), 3)
    assert.equal(e.afterYears.replyDay(r)?.say, z.familyScenes[0].say, n + ' ' + i)
    if (n && i) assert.match(r.ten.kid, [, [, /은행/, /사과/], [, /개 찾으러/, /휴지/]][n][i])
    lines.add(r.ten.kid)
  }
  // 첫 보기는 어느 꼴에서나 멈춰 가며 적었으므로 말이 같다.
  assert.equal(lines.size, 7)
})
test('다시 오는 이야기: 핑계가 다른 게임기도 거실에 남고, 단짝이 바뀌어도 그날 고른 말의 이름은 그대로고, 못 본 꼴은 처음 읽는 글이다', () => {
  for (const n of [0, 1, 2]) {
    const s = at(31, 3)
    s.things = []
    facedPick(s, 'a-console', n, 0)
    const got = s.things.find((t) => t.id === 'console')
    assert(got, '게임기가 안 남는다 ' + n)
    assert.match(got.say, [/경품/, /대리님/, /홍삼/][n])
  }
  for (const n of [1, 2]) {
    const s = at(38, 119),
      name = e.buddyName(s)
    facedPick(s, 'v-lastday', n, 1)
    s.turn = 39
    e.partNow(s)
    assert.notEqual(e.buddyName(s), name)
    const line = e.afterLine(s, (x) => x.id === 'v-lastday')
    assert(line.pick.includes(name) && !line.pick.includes(e.buddyName(s)), line.pick)
  }
  const fresh = (n, met) => {
    const s = at(38, 5)
    s.faced = { 'v-track': n }
    s.flags.met = met
    return e.faceIsNew(s, e.storyOf('v-track'))
  }
  const mark = (n) => e.faceMark('v-track', n)
  assert.deepEqual([fresh(0, []), fresh(0, ['v-track']), fresh(1, ['v-track']), fresh(1, ['v-track', mark(1)]), fresh(0, ['v-track', mark(2)]), fresh(0, ['v-track', mark(0)])], [false, false, true, false, true, false])
  assert.match(readFileSync(new URL('../game/screen/flow.js', import.meta.url), 'utf8'), /item\.again \?\?= !faceIsNew\(/)
})
test('다시 오는 이야기를 다시 읽어 찾은 것: 은행에 안 간 아이, 졸업식에 다시 나오는 어린이날, 따로 살게 된 집, 초5 단톡방, 별이 잘 보이는 남해', () => {
  const said = (s, t) => e.tell(s, (typeof t === 'function' ? t(s) : t) || ''),
    taleOf = (id, n) => e.faceStory(e.storyOf(id), n)
  // 통장을 {짝}이/가 혼자 만들어 온 집의 아이는 은행에도, 오는 길에도 없었다.
  const homes = Array.from({ length: 60 }, (_, i) => at(30, 1 + i * 7)),
    bank = /번호표|가는 내내/
  assert(homes.some((s) => bank.test(said(s, taleOf('u-open', 0).pick[1].then))))
  for (const s of homes) for (const p of taleOf('u-open', 2).pick) assert.doesNotMatch(said(s, p.then), bank)
  // 졸업식 날 아이가 ‘문지기님’이라고 부르고, 어린이날 줄을 섰다고 상을 준다.
  const may = at(38, 5)
  for (const n of [1, 2]) {
    const [ride, , house] = taleOf('v-lastday', n).pick
    assert.match(said(may, ride.then), /문 열기 .*(도착|줄을 섰다)/)
    assert.match(said(may, house.say) + said(may, house.then), /문지기/)
  }
  // 그 뒤로 따로 살게 된 집도 읽는 십 년 뒤 장면에는 짝이 옆자리에 없다.
  const file = readFileSync(new URL('../game/story/afteryears.js', import.meta.url), 'utf8'),
    from = file.indexOf('const faceReplies'),
    later = file.slice(from, file.indexOf('\n  }\n', from))
  assert.match(later, /은행/)
  assert.doesNotMatch(later, /\{짝\}|셋이|셋을/)
  // 초5 집에도 오는 고비라 중학교 원서 내는 날은 아직 없다.
  for (const n of [1, 2]) assert.doesNotMatch(said(at(27, 5), taleOf('h-info-1', n).pick[2].then), /배정/)
  // 남해에서는 별이 네 개만 보일 리 없고, 별인 줄 알았던 비행기는 고등학교 옥상 숙제(s-stars)에 나온다.
  const end = taleOf('v-days-end', 1)
  assert.doesNotMatch([end.pick[0].say, said(at(53, 5), end.pick[0].then), end.pick[0].miss.then, end.worn.after[0].t].join(' '), /별|비행기/)
  // 어젯밤에 짐을 뺀 학원에 아이가 가 있을 수는 없다. 데려다주러 간 길이다.
  assert.match(said(at(45, 5), taleOf('h-gone', 2).text), /데려다주러/)
})

// 어느 집이나 겪는 일곱 날. 앞의 판에서 본 꼴(face:id:n)을 물려받아 다섯 판을 이어 굴린다.
const everyoneDays = { 'a-assign': 46, 'a-graduation': 47, 'a-bus': 48, 'p-name': 57, 'r-class': 30, 'b-exam-low': 55, 'b-exam-mid': 55 }
// 지난 판을 겪은 집처럼 저장 칸을 채우고 일을 한 다음 도로 비운다.
function replayed(id, work) {
  const read = globalThis.read
  globalThis.read = (key, fallback) => (key === e.recall.picksKey ? { [id]: [[1, 1, 0, '']] } : fallback)
  try {
    return work()
  } finally {
    globalThis.read = read
  }
}
const everyoneHome = (id, seed, put = {}) => {
  const s = at(everyoneDays[id], seed, { girl: seed % 2, mom: seed % 3 ? 1 : 0, area: seed % 15 })
  Object.assign(s, { week: 1, affair: null, omen: null, queue: [] })
  delete s.seen[id]
  delete s.faced
  if (id === 'a-bus') Object.assign((s.seen['a-assign'] = 46, s), { storyAnswers: { 'a-assign': { i: seed % 2, turn: 46 } } })
  s.marksLog = [{ turn: 55, rows: [{ sub: '국어', score: 80 }, { sub: '수학', score: id === 'b-exam-low' ? 52 : 78 }] }]
  const { flags, ...rest } = structuredClone(put)
  Object.assign(s, rest)
  Object.assign(s.flags, flags)
  return s
}
const troubledHomes = {
  '아무 일 없는 집': {},
  '단짝과 절교한 집': { affair: { id: 'cut', heat: 30, turns: [], truth: 'held', clues: [], got: [], used: [] } },
  '네 컷 사진을 찍은 집': { flags: { kidsOut: true } },
  '이사한 집': { flags: { newSchool: 47, moved: 47 } },
  '따돌림을 겪은 집': { seen: { 'a-left-out': 27 } },
}
test('어느 집이나 겪는 일곱 날: 다섯 판을 이어 굴려도 같은 첫 장도 같은 보기 말도 같은 결과 글도 안 나온다', () => {
  for (const id of Object.keys(everyoneDays))
    for (const [kind, put] of Object.entries(troubledHomes))
      for (let phone = 1; phone <= 8; phone++) {
        const met = [],
          pages = [],
          says = [],
          thens = []
        for (let round = 1; round <= 5; round++) {
          const s = everyoneHome(id, phone * 97 + round * 31, put),
            item = { kind: 'story', id, week: 1 }
          if (put.flags?.kidsOut) s.flags.kidsPhoto = e.buddyName(s)
          if (put.seen) s.seen = { ...s.seen, ...put.seen }
          Object.assign(s, { round, queue: [item] })
          s.flags.met = [...met]
          replayed(id, () => {
            const view = e.openStory(s, item),
              list = e.picksOf(s, e.faceTale(s, e.storyOf(id)))
            if (round > 1 && id !== 'a-bus' && !(put.seen && id === 'r-class')) assert(list.some((p) => p.again), id + ' 겪어 본 집의 보기가 없다')
            assert(!flaws(view.text).length && !view.picks.some((p) => flaws(p.say).length), id + ' ' + view.text)
            pages.push(view.title, view.text)
            says.push(...view.picks.map((p) => p.say))
            thens.push(...list.map((p) => e.tell(s, typeof p.then === 'function' ? p.then(s) : p.then)))
            const pick = view.picks.find((p) => !p.why)
            assert(e.choose(s, item, pick.i), id)
          })
          met.push(id, e.faceMark(id, s.faced[id]))
        }
        const where = [id, kind, phone].join(' ')
        assert.equal(new Set(pages).size, 10, where + '\n' + pages.join('\n'))
        assert.equal(new Set(says).size, says.length, where + '\n' + says.join('\n'))
        // 따돌림을 겪은 아이가 친구들 앞에서 말이 없는 장면은 어느 자리에서나 같다.
        if (!(put.seen && id === 'r-class')) assert.equal(new Set(thens).size, thens.length, where + '\n' + thens.join('\n'))
      }
})
test('일곱 날의 다른 꼴: 배정 날 한 일을 버스와 가을이 알고, 다시 풀게 한 자리와 넷을 알게 된 자리를 뒤의 글이 안다', () => {
  const item = (id) => ({ kind: 'story', id, week: 1 }),
    play = (s, id, n, i) => {
      ;(s.faced ||= {})[id] = n
      s.queue = [item(id)]
      return e.choose(s, item(id), i)
    }
  for (let n = 0; n < 5; n++) {
    // 어느 꼴이든 첫 보기에서는 내가 벨을 누르고, 둘째 보기에서는 교육청에 묻는다.
    for (const [kind, put] of Object.entries(troubledHomes))
      for (const i of [0, 1]) {
        const s = everyoneHome('a-assign', 40 + n, put)
        const { then } = play(s, 'a-assign', n, i)
        assert.match(then, i ? /교육청/ : /벨/, n + kind)
        if (i) assert.match(then, /다니면 안 돼|그냥 가도 되는데|거기 다닐래|거기 가면 반은 누가 정해/, n + kind)
        s.turn = 48
        for (let k = 0; k < 5; k++) {
          s.faced['a-bus'] = k
          const page = e.openStory(s, item('a-bus'))
          const moved = kind === '이사한 집'
          assert.match(page.text, moved ? /이사 오고/ : i ? /교육청/ : /벨/, k + page.text)
          if (moved) assert.doesNotMatch(page.title + page.text, /네 정거장|벨|교육청/)
        }
      }
    // 단짝과 절교한 집의 배정 날에는 둘이 좋아서 소리를 지르지 않는다.
    const cut = everyoneHome('a-assign', 60, troubledHomes['단짝과 절교한 집'])
    cut.faced = { 'a-assign': n }
    const page = e.openStory(cut, item('a-assign'))
    assert.match(page.text, /절교하고 나서/)
    assert.doesNotMatch(JSON.stringify(page.lines) + page.text, /거기래!|소리를 지르느라|하나 갖다주/)
    // 서술형을 빈칸으로 낸 까닭은 두 달 뒤에, 다시 풀게 한 자리는 한 달 뒤에 돌아온다.
    const low = everyoneHome('b-exam-low', 70 + n)
    assert.match(play(structuredClone(low), 'b-exam-low', n, 0).then, /빈칸.*창피|창피.*빈칸|하얗다.*창피/)
    play(low, 'b-exam-low', n, 1)
    const table = e.storyOf('b-table')
    assert.match(table.text(low) + table.pick[0].then(low), [/밥상.*밥상/, /놀이터.*놀이터/, /밥상/, /밥상/, /현관.*현관/][n])
    // 넷을 알게 된 자리마다 고3의 말과 십 년 뒤가 다르다.
    const lines = new Set()
    for (const i of [0, 1, 2]) {
      const s = everyoneHome('r-class', 80)
      const { then, say } = play(s, 'r-class', n, i)
      if (!i) assert.match(then, /넷을 다 맞|다 맞혔/)
      if (i === 1) assert.match(then, /피자 세 판/)
      const kept = e.afterYears.keepsake(s, 'extraChair')
      assert(kept && !flaws(e.tell(s, kept)).length, n + say)
      lines.add(kept)
      const album = { origin: s, tie: 'extraChair', ten: { kid: e.tell(s, kept) }, choices: [{ title: e.faceTale(s, e.storyOf('r-class')).title, say }] }
      assert.equal(e.afterYears.replyDay(album), album.choices[0], n + say)
      s.turn = 118
      const four = e.openStory(s, item('r-four')).text
      if (n) assert.doesNotMatch(four, /사진/)
      lines.add(four)
      if (i === 1) assert.match(four, /피자 세 판/)
    }
    assert.equal(lines.size, 6)
    // 두 번째 키우는 집의 보기와 아이가 나선 보기도 십 년 뒤로 이어진다.
    const face = e.faceStory(e.storyOf('r-class'), n)
    for (const say of n ? [face.worn.again.say, face.worn.gift.say] : [])
      assert(e.afterYears.keepsake({ ...at(118), familyScenes: [{ id: 'r-class', t: 30, title: face.title, say: e.tell(at(118), say) }] }, 'extraChair'), say)
  }
  // 고등학교 얘기는 어느 자리에서 나와도 앞의 두 보기에서 냉장고에 이름이 붙고, 셋째는 중3 때 다시 하기로 한다.
  for (let seed = 1; seed < 40; seed++)
    for (let n = 1; n < 5; n++) {
      const s = everyoneHome('p-name', seed)
      const list = e.faceStory(e.storyOf('p-name'), n).pick
      const words = list.map((p) => (typeof p.say === 'function' ? p.say(s) : p.say) + ' ' + e.tell(s, typeof p.then === 'function' ? p.then(s) : p.then))
      assert.match(words[0], /냉장고/)
      assert.match(words[1], /냉장고/)
      assert.match(words[2], /중3/)
      assert(words.every((w) => !flaws(w).length), words.join('\n'))
    }
})
test('새 줄기: 이사하면 동네 할아버지와의 장기는 거기서 끝나고, 뒤의 말은 고른 대로만 떠올린다', () => {
  const fresh = (more = {}) => Object.assign(e.makeFamily({ mom: 1, area: 0 }, 5), { turn: 31, week: 1, 현금: 3000, queue: [], due: [], affair: null }, more),
    told = { title: '날마다 20분 늦는 아이', say: '묻는다', turn: 31 }
  // 다른 동네에 가서 옛 동네 할아버지를 퇴근길에 보지 않는다. 듣다 만 이야기는 쪽지로 남는다.
  const mover = (yarn, seen) => {
    const s = fresh({ yarn, queue: [{ kind: 'story', id: `z2-${yarn.id}-${yarn.step}`, week: 2, from: yarn.told }] })
    Object.assign(s.seen, seen)
    assert(e.relocate(s, 6, true))
    return s
  }
  const gone = mover({ id: 'late20', step: 2, at: 125, how: [0], told }, { 'z2-late20-1': 31 })
  assert(!gone.yarn && gone.yarns.late20 === 31 && !gone.queue.some((q) => /^z2-/.test(q.id)))
  assert.equal(gone.papers.filter((p) => p.title === '끝까지 못 들은 이야기' && /20분/.test(p.text)).length, 1)
  assert(!mover({ id: 'desk', step: 2, at: 125, how: [0], told }, { 'z2-desk-1': 31 }).yarn)
  // 급식실 분과 얽힌 반찬 얘기도 그 학교에서 끝난다. 회사 숙제는 어디로 가든 이어진다.
  assert(!mover({ id: 'meal', step: 2, at: 125, how: [0], told }, { 'z2-meal-1': 31 }).yarn)
  assert(mover({ id: 'work', step: 2, at: 125, how: [0], told }, { 'z2-work-1': 31 }).yarn)
  // 박하사탕이 왜 나왔는지는 첫 장에서 무엇을 골랐든 둘째 장에서 안다. 퇴근하지 않는 부모는 일찍 들어오지 않는다.
  for (const i of [0, 1, 2]) {
    const s = fresh({ yarn: { id: 'late20', how: [i] } }),
      text = () => e.tell(s, e.storyOf('z2-late20-2').text)
    assert.match(text(), /진 사람은 박하사탕/)
    assert(text().length <= 160, text())
    assert.match(text(), /일찍 들어오는 날/)
    s.flags.jobless = 40
    assert.doesNotMatch(text(), /일찍 들어오는 날/)
  }
  // 서른 판의 끝과, 겁나면 손을 드는 규칙은 겪은 집만 말한다.
  const after = (id, i, pick) => {
    const s = fresh({ turn: 50 })
    s.seen['z2-late20-2'] = s.seen['z2-late20-4'] = s.seen['z2-saturday-4'] = s.seen[id] = 32
    s.storyAnswers = { [id]: { turn: 32, i } }
    return e.tell(s, pick(s))
  }
  const janggi = [0, 1, 2].map((i) => after('z2-late20-3', i, e.storyOf('gm-janggi').text))
  assert.match(janggi[0], /내리 진/)
  assert.match(janggi[1], /겨우 이긴/)
  assert.match(janggi[2], /겨우 비긴/)
  const kiosk = [0, 1, 2].map((i) => after('z2-saturday-2', i, e.storyOf('h-teach').pick[0].then))
  assert(/손 들어/.test(kiosk[1]) && !/손 들어/.test(kiosk[0] + kiosk[2]), kiosk.join('\n'))
  // 바닷가 그림에는 사람을 세울 자리가 없어서 할아버지가 안 나온다.
  assert.notEqual(e.storyOf('z2-late20-2').place(fresh({ area: 5 })), 'beach')
  // 11월의 모기는 거짓말인 줄 다 안다. 철봉에 묶는다는 얘기를 못 들은 집에 ‘도로’ 묶는다고 하지 않는다.
  const bite = (turn) => e.tell(fresh({ turn }), e.storyOf('z2-saturday-1').pick[0].then(fresh({ turn })))
  assert(/11월에 모기/.test(bite(32)) && !/11월/.test(bite(31)))
  const bar = [0, 1, 2].map((i) => e.storyOf('z2-saturday-4').pick[1].then(fresh({ yarn: { id: 'saturday', how: [0, 0, i] } })))
  assert(/도로 철봉/.test(bar[2]) && !/도로 철봉/.test(bar[0] + bar[1]))
  // 장기를 둘 줄 아는 아이에게 경비 아저씨가 처음부터 가르치지 않는다.
  assert.doesNotMatch(after('z2-late20-3', 0, e.storyOf('a-no-academy').pick[1].then) + after('z2-late20-3', 0, e.storyOf('a-guard').text), /장기를 배워|가르쳐 주신/)
})
// 제목은 ‘다섯 달 만에’인데 결과는 ‘세 달 동안’이라고 하던 일. 뒷이야기가 늦게 온 집은 결과의 달수도 맞아야 한다.
test('큰일에 밀려 늦게 온 뒷이야기는 고른 뒤의 결과에도 실제로 지난 달수를 적는다', () => {
  const s = at(e.turnOf('중2-9')),
    then = (late) => {
      const z = copy(s),
        item = { kind: 'story', id: 'h-post-back', week: z.week, from: { title: '', say: '', turn: z.turn - late } }
      z.queue = [item, ...z.queue]
      return e.choose(z, item, 1).then
    }
  assert.match(then(3), /^세 달 동안/)
  assert.match(then(5), /^다섯 달 동안/)
})

// 남은 일이 ‘어른한테 알리기’인 집이 상담 전화만 하고도 다 끝낸 것으로 나오던 일
test('돈 거는 게임의 마지막 날에는 아직 못 한 일을 고르고 그 일을 한 결과가 나온다', () => {
  const said = [[/얼마인지/, /다 적었다/, /이름과 돈을 적기/], [/상담 전화/, /1336에 전화해서/, /1336에 전화를/], [/담임 선생님/, /담임 선생님께 메시지/, /담임 선생님께 전화해서/]]
  said.forEach(([ask, both, alone], rest) => {
    const s = at(e.turnOf('고1-9')),
      item = { kind: 'story', id: 'w-bet-last', week: s.week }
    s.affair = { id: 'bet', from: 0, last: 0, heat: 50, peak: 50, step: 0, got: [0, 1, 2].filter((k) => k !== rest) }
    s.queue = [item]
    assert.equal(e.bigForms.lacks(s), rest)
    assert.match(e.openStory(s, item).picks.find((p) => p.i === 1).say, ask)
    assert.match(e.choose(copy(s), copy(item), 0).then, both)
    assert.match(e.choose(copy(s), copy(item), 1).then, alone)
  })
})

// 처음 읽는 사람이 찾은 것. 꼴이 달라도 겪어 본 집의 보기와 탈 난 날의 글까지 말만 바꾼 같은 글이면 똑같다고 느낀다.
test('일곱 날의 다른 꼴을 다시 읽고 고친 것: 서먹한 집의 배정 날, 물음표만 있는 종이, 꼴마다 다른 웃음거리', () => {
  const item = (id) => ({ kind: 'story', id, week: 1 }),
    words = (s, x) => e.tell(s, typeof x === 'function' ? x(s) : x)
  // 전화와 치과와 붕어빵 줄에서 소식을 들은 집은 아직 밖이다. 집에 와서 방에 들어갔다고 하면 다음 보기와 어긋난다.
  for (const n of [1, 2, 4])
    for (const put of [troubledHomes['단짝과 절교한 집'], { affair: { ...troubledHomes['단짝과 절교한 집'].affair, id: 'three' } }, { palSore: 9999 }]) {
      const s = everyoneHome('a-assign', 60, put)
      s.faced = { 'a-assign': n }
      const page = e.openStory(s, item('a-assign'))
      assert.doesNotMatch(page.text + JSON.stringify(page.lines), /집에 와서|집에 가서|방에 들어갔다/, page.text)
      assert.match(page.text, new RegExp(e.buddyName(s)), page.text)
    }
  // 종이에 물음표만 적은 아이의 집에서는 적어 낸 학교가 있는 것처럼 말하지 않는다.
  let blank = 0
  for (let seed = 1; seed < 90; seed++) {
    const s = everyoneHome('p-name', seed)
    s.faced = { 'p-name': 1 }
    const page = e.openStory(s, item('p-name'))
    if (!page.text.includes('물음표만')) continue
    blank++
    const list = e.faceStory(e.storyOf('p-name'), 1).pick.slice(1).map((p) => words(s, p.then)).join(' ')
    assert.doesNotMatch(list, /없어질걸|똑같이 써서|뭐 하러 썼어/)
  }
  assert(blank > 2)
  // 전화가 뜸해진 집에서 그 뒤로 벨이 자꾸 울린다고 하지 않는다.
  const sore = everyoneHome('r-class', 60, troubledHomes['따돌림을 겪은 집'])
  assert.doesNotMatch(words(sore, e.faceStory(e.storyOf('r-class'), 1).pick[2].then), /그 뒤로는 벨이/)
  // 저녁 먹을 무렵에 학원 문을 닫지 않는다. 할머니는 용돈을 주고 가신 뒤에 토끼 인형을 받지 않으신다.
  const grad = everyoneHome('a-graduation', 60)
  assert.doesNotMatch(words(grad, e.faceStory(e.storyOf('b-exam-low'), 1).pick[2].then), /문 닫기/)
  assert.doesNotMatch(words(grad, e.faceStory(e.storyOf('a-graduation'), 3).pick[2].then), /가시다 말고/)
  // 같은 웃음거리는 다섯 꼴 가운데 둘까지만 나온다. 뒤의 글이 읽는 것(64만 원, 빈칸, 일곱 시 반)은 안 센다.
  const jokes = {
    'a-graduation': [/일곱 장/, /다섯이었다/, /3만 원/],
    'a-assign': [/40분/],
    'a-bus': [/맨 위 칸/],
    'p-name': [/바뀌는 일이 많다/],
    'r-class': [/급할 때/, /잠옷 바람/, /할 말이 없어서/],
    'b-exam-low': [/서술형 5번/, /20점/, /아직 말을 못/],
    'b-exam-mid': [/17번/, /80점부터 B/, /반은 몰라서/, /찍은 것도/, /같은 단원|그 단원|한 단원/],
  }
  for (const [id, list] of Object.entries(jokes)) {
    const s = everyoneHome(id, 60),
      base = e.storyOf(id),
      books = [0, 1, 2, 3, 4].map((n) => {
        const face = e.faceStory(base, n),
          mine = n ? [face.worn.again, face.worn.gift] : [e.againPicks[id], ...Object.values(e.giftPicks[id] || {})]
        return [face.text, ...face.pick.flatMap((p) => [p.then, p.risk?.then]), ...mine.map((p) => p?.then)].filter(Boolean).map((x) => words(s, x)).join(' ')
      })
    for (const joke of list) assert(books.filter((b) => joke.test(b)).length <= 2, id + ' ' + joke + ' ' + books.map((b) => +joke.test(b)))
  }
})

// 재검사 결과를 기다리던 중에 짝이 나가면 입원도 복직도 없이 결말만 왔다.
test('짝과 겪는 큰일: 가운데 장면이 모두 짝이 있어야 오는 일은 끝날 때까지 집을 나가지 않는다', () => {
  const gone = (id) => {
    const story = e.storyOf(id)
    return e.tellsOfBoth(story) || /!on\(s, 'separate'\)/.test(String(story.if || ''))
  }
  const needing = Object.keys(e.affairs).filter((id) => e.affairs[id].beats?.length && e.affairs[id].beats.every((b) => gone(b.id)))
  assert(['debt', 'sick', 'fee'].every((id) => needing.includes(id)), needing.join())
  for (const id of needing) assert(e.pairAffair({ affair: { id } }), id + ': 도중에 따로 살면 남은 장면이 다 사라진다')
  let left = 0
  for (let seed = 1; seed <= 40; seed++) {
    const s = at(e.turnOf('고2-5'), seed)
    Object.assign(s, { 부부: 12, queue: [], affair: null, slides: { couple: { from: 0, coldAt: e.weekNo(s) - 40, told: 0, said: 12 } } })
    s.flags.letgo = 999
    s.seen['h-fight'] = s.turn - 12
    s.count['h-fight'] = 1
    if (e.findCrisis(s)?.id !== 'h-separate') continue
    left++
    for (const id of needing) assert.notEqual(e.findCrisis({ ...copy(s), affair: { id, heat: 50 } })?.id, 'h-separate', id)
  }
  assert(left > 0, '따로 살게 되는 집을 하나도 못 만들었다')
})

// 학교를 떠나 배움터에 가기로 한 그 주에 반 단톡방 이야기가 이어서 나왔다.
test('배움터에 가기로 한 주에는 미리 잡아 둔 교실 이야기도 뒤로 미룬다', () => {
  const s = at(e.turnOf('고1-10')),
    last = { kind: 'story', id: 'w-skip-bad', week: 0, affair: true },
    chat = { kind: 'story', id: 'c-read33', week: 0 }
  Object.assign(s, { week: 0, queue: [last, chat], affair: { id: 'skip', from: 0, last: 0, heat: 55, peak: 70, step: 4, count: 2, ending: 'bad' } })
  const away = e.storyOf('w-skip-bad').pick.findIndex((_, i) => {
    const z = copy(s)
    return e.choose(z, z.queue[0], i) && e.awayTerm(z)
  })
  assert(away >= 0, '배움터로 가는 보기가 없다')
  e.choose(s, s.queue[0], away)
  assert(!s.queue.some((q) => q.id === 'c-read33'), '같은 주에 반 단톡방 이야기가 남았다')
})

// 연애 대사가 먼저 나오면 수능 달 첫 주에만 나오는 줄이 영영 사라진다.
test('기숙사에서 짐을 싸서 돌아온 날은 사귀는 아이가 있는 고3에게도 나온다', () => {
  const kind = Object.keys(e.highs).find((k) => e.highs[k].dorm)
  let met = 0
  for (let seed = 1; seed <= 12; seed++) {
    const s = at(e.suneungMonth, seed)
    Object.assign(s, { week: 0, school: e.highNames[kind], high: { aim: kind, sent: { [kind]: { in: true } } }, queue: [] })
    s.seen['f-hangup'] = s.turn - 20
    if (!e.dating(s) || e.highKind(s) !== kind) continue
    const [line] = e.otherLines(s, [], false)
    assert.equal(line?.act, 'dormback', JSON.stringify(line?.text))
    met++
  }
  assert(met > 0, '기숙사에 살며 사귀는 고3을 못 만들었다')
})

// 동네를 하나 더하면서 표 하나를 빠뜨리면 그 동네를 고른 집에서만 지도나 그림이 깨진다.
test('설에 큰집에 안 가기로 한 집에는 다 같이 모이는 설 이야기가 안 오고, 대학을 둘러본 집에는 처음 가 보자는 말이 안 온다', () => {
  let drawn = 0
  for (let seed = 1; seed <= 40; seed++) {
    const s = at(94, seed)
    Object.assign(s, { turn: 94, week: 2 })
    const bleach = e.storyOf('c-bleach')
    s.forks = { seolhigh: { turn: 93, i: 0 } }
    const open = e.playDays.yutOn(94, s)
    drawn += open
    for (const i of [1, 2]) {
      s.forks.seolhigh.i = i
      assert.equal(e.playDays.yutOn(94, s), false)
      assert.equal(e.playDays.hides(s, bleach), true)
    }
    // 다음 해 설까지 막지는 않는다.
    s.forks.seolhigh.turn = 82
    assert.equal(e.playDays.yutOn(94, s), open)
    const campus = e.storyOf('u-campus')
    s.forks.half2 = { turn: 99, i: 0 }
    assert.equal(campus.if(s), true)
    s.forks.half2.i = 2
    assert.equal(campus.if(s), false)
  }
  assert(drawn > 0)
})
test('동네마다 있는 표는 모두 동네 수만큼 있다', () => {
  const file = (name) => readFileSync(new URL('../game/screen/' + name, import.meta.url), 'utf8'),
    within = (name, from, to) => {
      const text = file(name).split(from)[1]?.split(to)[0]
      assert(text, name + ' 에서 ' + from + ' 을 찾지 못했다')
      return text
    },
    cells = (text) => text.match(/(?:regions|moments)\d*[: ]\d+/g) || [],
    n = e.towns.length
  assert.equal(e.regions.length, n, '권역')
  assert.equal(e.localCities.length, n, '도시')
  assert.equal(within('start.js', 'const pins = [', '\n  ]').match(/^    \[.*\],$/gm).length, n, '지도의 자리')
  assert.equal(new Set(cells(within('start.js', 'const albumOf =', 'function postcard'))).size, n, '지도 옆 사진')
  assert.equal(new Set(cells(within('yearly.js', 'const townPics =', '.split('))).size, n, '이사 화면의 사진')
  assert.equal(new Set(cells(within('art.js', 'const areaArt = words(', '`)'))).size, n, '동네 풍경')
  const order = within('yearly.js', 'const townOrder = [', ']').split(',').map(Number)
  assert.deepEqual([...order].sort((a, b) => a - b), [...e.towns.keys()], '동네를 세우는 차례')
  const names = [...e.towns.keys()].map((i) => e.townShort(i))
  assert(names.every(Boolean) && new Set(names).size === n, '짧은 이름 ' + names.join(' '))
  const schools = e.towns.flatMap((row) => row[5])
  assert.equal(new Set(schools).size, schools.length, '고등학교 이름이 겹친다')
})

finish()
