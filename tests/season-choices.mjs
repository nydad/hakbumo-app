// 초등의 고민에 나온 활동이 아이가 고른 토요일과 학원 약속 뒤에도 남는지 확인한다.
// node tests/season-choices.mjs
import assert from 'node:assert/strict'
import { engine as e } from './engine.mjs'

const turns = [27, 30, 33, 36, 39, 42, 45]
const home = (seed) => e.startFamily({ area: 0, girl: seed % 2, mom: 1, diff: 1 }, seed)
const book = (s) => e.seasonDirs(s).filter((d) => d.only)
const selected = (s) => e.forks.now(s, book(s))
const spring = new Map()
let options = 0
function checkBoard(s, pick) {
  const base = e.planBoard(s, pick.dir)
  const child = e.childNight(s)
  if (child) base[child.day] = child.key
  const board = e.allowed(s, e.forks.plan(s, base, pick))
  assert.equal(board.length, 7)
  if (child) assert.equal(board[child.day], child.key, '토요일 ' + pick.name)
  const cap = e.vows.on(s, 'none') ? 0 : e.vows.on(s, 'two') ? 2 : 7
  assert(e.lessonCount(board) <= cap, '학원 약속 ' + pick.name)
  for (const word of pick.ops.split(' ').filter((k) => k.startsWith('+'))) {
    const at = word.replace(/^\++/, '')
    assert(board.includes(at), [s.seed, s.turn, cap, pick.name, at, board.join(' ')].join(' · '))
  }
  options++
}
for (let seed = 1; seed <= 96; seed++) {
  for (const vow of ['', 'two', 'none']) {
    const s = home(seed)
    e.vows.start(s, vow ? [vow] : [])
    for (const turn of turns) {
      s.turn = s.flags.childPicks = turn
      const fork = selected(s)
      assert(fork && fork.picks.length >= 2 && fork.picks.length <= 3, seed + '/' + vow + '/' + turn)
      assert.equal(fork.picks.length, new Set(fork.picks.map((p) => p.name)).size)
      assert.doesNotMatch(fork.ask + fork.picks.map((p) => p.name + p.good + p.bad).join(' '), /[{}]|undefined|NaN/)
      if (!vow && !spring.has(fork.id)) spring.set(fork.id, s.seed)
      if (fork.id === 'pool5') assert(fork.picks.filter((p) => /수영/.test(p.name)).length <= 1)
      if (fork.id === 'swim6') assert(!/몇 년 하던|수영을 계속/.test(JSON.stringify(fork.picks)))
      if (vow) assert(fork.picks.every((p) => p.only?.key !== 'jonghap'))
      for (const p of fork.picks) if (!p.only) checkBoard(s, p)
    }
  }
  const s = home(seed)
  for (const [id, index] of [['club6', 1], ['swim6', 2]]) {
    s.turn = id === 'club6' ? 36 : 45
    const [name, , , dir, , , ops] = e.forks.book.find((r) => r.id === id).picks[index]
    checkBoard(s, { name, dir, ops })
  }
}
assert(spring.size >= 14)
console.log('초5 여름부터 초6 겨울까지 96집 × 학원 약속 세 가지, 아이가 고른 저녁과 ' + options + '가지 선택의 시간표 통과')

// 화면에서 못 본 카드를 지나친 것으로 처리하지 않는다. 옛 저장에는 hid 표시가 있다.
{
  const s = home(16)
  s.turn = 27
  const key = 'grocery'
  const card = e.onceOf(key)
  assert(e.onceFits(s, card))
  e.settleOnce(s, null, [card], [key])
  s.turn = 30
  assert(e.onceFits(s, card))
  s.passedBy = [{ key, turn: 27, hid: true }]
  assert(e.onceFits(s, card))
  e.settleOnce(s, null, [card])
  s.turn = 33
  assert(!e.onceFits(s, card))
  assert.deepEqual(s.passedBy.map((v) => v.turn), [30])
}
console.log('첫 화면에서 숨은 카드와 본 카드, 이전 저장에서 한 번 더 확인 통과')

for (const [id, turn] of [['late5', 30], ['swim6', 45]]) {
  const s = home(spring.get(id) || 1)
  s.turn = turn
  for (const f of e.forks.book) if (f.id !== id) (s.forks ||= {})[f.id] = { turn: 27, i: -1 }
  const ask = () => e.forks.now(s).ask
  const first = ask()
  const names = new Set([first])
  if (id === 'late5') {
    s.seen['ho-w-rice'] = 26
    for (const i of [0, 1, 2]) {
      s.storyAnswers = { 'ho-w-rice': { turn: 26, i } }
      assert.match(ask(), [/택시/, /영상 통화/, /열 시/][i])
      names.add(ask())
    }
    delete s.storyAnswers
    assert.equal(ask(), first)
  } else {
    for (const i of [0, 1, 2, -1]) {
      s.forks.pool5 = { turn: 27, i }
      names.add(ask())
      if (i === 0) assert.match(ask(), /여름에 갔던/)
      if (i >= 2 || i < 0) assert.equal(ask(), first)
    }
    s.once = { swim: 27 }
    assert.match(ask(), /대회/)
    names.add(ask())
  }
  assert.equal(names.size, 4, id)
}
console.log('저녁 회의와 겨울 수영을 처음 물을 때, 지난번에 다른 대답을 했을 때 통과')

// 같은 선택을 한 두 집의 시험지가 다르면 아이의 말도 달라진다.
// 방학 전 7월 기말은 방학 공부로 얻은 결과가 아니다.
const subjects = ['국어', '수학', '영어', '사회', '과학']
const exam = (turn, target, score = 88, band = 2) => ({
  turn, rows: subjects.map((sub, k) => ({ sub, score: k === target ? score : 99, band: k === target ? band : 1 })),
})
function isolate(id, turn, target = 1, school = '') {
  const s = home(53 + target)
  Object.assign(s, { turn, week: 0, 현금: 950, school, marksLog: [exam(turn - 2, target)] })
  for (const f of e.forks.book) if (f.id !== id) (s.forks ||= {})[f.id] = { turn: 27, i: -1 }
  return s
}
const resume = (s) => JSON.parse(JSON.stringify(s))
function readReturn(s, ...tests) {
  const x = resume(s)
  x.turn += 6
  x.marksLog.push(...tests)
  const line = e.afterLine(x)
  assert(line && !/[{}]|undefined|NaN/.test(line.text))
  assert.equal(e.afterLine(x), null)
  return line.text
}
for (const [id, turn] of [['grade1', 87], ['half2', 99], ['dorm2', 93]]) for (const [k, sub] of subjects.entries()) {
  const s = isolate(id, turn, k, id === 'dorm2' ? '새벽별과학고' : '')
  const f = e.forks.now(s)
  const pick = f.picks.find((p) => p.i === 0)
  assert(pick.name.includes(sub), pick.name)
  assert.equal(pick.k, k)
  assert.equal(pick.ops, (id === 'half2' ? '+academy:' : '+tutor:') + k)
  checkBoard(s, pick)
  if (id !== 'grade1') continue
  assert(f.ask.includes(sub))
  e.forks.take(s, f, pick)
  assert.equal(s.forks[id].k, k)
  assert(s.after.at(-1).at - s.after.at(-1).from >= 19)
  const july = exam(88, k, 57, 4)
  assert.doesNotMatch(readReturn(s, july), /57점|등급|떨어졌/)
  const up = readReturn(s, july, exam(91, k, 95, 1))
  assert(up.includes(sub) && up.includes('88점에서 95점'), up)
  const down = readReturn(s, july, exam(91, k, 62, 4))
  assert(down.includes(sub) && down !== up && !down.includes('95점'), down)
  const saved = resume(s)
  delete saved.forks.grade1.k
  assert.doesNotMatch(readReturn(saved, july, exam(91, k, 62, 4)), /점에서|등급|떨어졌/)
}
for (const [id, turn] of [['way2', 96], ['start3', 108]]) for (const [k, sub] of subjects.entries()) {
  const s = isolate(id, turn, k)
  const f = e.forks.now(s)
  e.forks.take(s, f, f.picks.find((p) => p.i === 1))
  const first = readReturn(s, exam(turn + 1, k, 94, 1))
  assert.match(first, /다섯 과목 모두 1등급/)
  assert.doesNotMatch(first, /내려갔다|지원할 곳이 많지|떨어졌/)
  const low = readReturn(s, exam(turn + 1, k, 67, 4))
  assert.doesNotMatch(low, /다섯 과목 모두 1등급/)
  if (id === 'way2') assert(low.includes(sub) && low.includes('4등급'), low)
  assert.doesNotMatch(readReturn(s, exam(turn + 1, k, 57, null)), /등급/)
}
{
  const s = isolate('grade1', 87)
  s.marksLog = [exam(85, 3, 96, 1)]
  assert.match(e.forks.now(s).ask, /다섯 과목 모두 1등급/)
  s.marksLog = []
  assert.doesNotMatch(e.forks.now(s).ask, /등급|중간고사/)
}
console.log('다섯 과목별 시간표와 과외, 방학 전후·저장 복원·전 과목 1등급·등급 없는 성적표 대조 통과')

// 생활비, 별거, 기숙사 생활만 바꾼 집에서 줄어든 보기 때문에 학기 전체가 비지 않아야 한다.
for (const kind of ['기숙', '영재', '빠듯', '별거', '학원 없이', '수능에 집중']) {
  for (let seed = 53; seed < 65; seed++) {
    const s = home(seed)
    const dorm = kind === '기숙' || kind === '영재'
    if (dorm) s.school = kind === '기숙' ? '새벽별과학고' : '은하수영재학교'
    if (kind === '빠듯') s.현금 = -100
    if (kind === '별거') s.flags.separate = true
    if (kind === '학원 없이') e.vows.start(s, ['none'])
    if (kind === '수능에 집중') s.flags.jeongsi = true
    for (let turn = dorm || kind === '수능에 집중' ? 84 : 27; turn <= 114; turn += 3) {
      s.turn = turn
      s.board = e.planBoard(s, 'balance')
      const f = selected(s)
      const where = [kind, seed, turn].join(' ')
      assert(f && f.picks.length >= 2, where)
      assert(!s.forks?.[f.id], where)
      const words = [f.ask, ...f.picks.map((p) => [p.name, p.good, p.bad].join(' '))].join(' ')
      assert.doesNotMatch(words, /[{}]|undefined|NaN/, where)
      if (kind === '별거') assert.doesNotMatch(words, /부부|셋이|남편|아내/, where)
      if (kind === '학원 없이') assert.doesNotMatch(words, /학원을 (하나 )?줄|학원비가 부담|특강을 빼고/, where)
      if (kind === '수능에 집중') assert.notEqual(f.id, 'six3', where)
      if (dorm) assert.doesNotMatch(words, /집에서 거의 말을 안|집에서 하고 밤에는|아침마다 차로/, where)
      ;(s.forks ||= {})[f.id] = { turn, i: f.picks[seed % f.picks.length].i }
    }
  }
}
{
  const s = isolate('far1', 48)
  s.seen['a-assign'] = 46
  const first = e.forks.now(s).ask
  for (const i of [0, 1]) {
    s.storyAnswers = { 'a-assign': { i, turn: 46 } }
    assert.match(e.forks.now(s).ask, i ? /교육청/ : /버스에/)
  }
  s.flags.assignEarly = true
  assert.match(e.forks.now(s).ask, /연습/)
  s.flags.newSchool = 47
  assert.equal(e.forks.now(s).ask, first)
}
console.log('두 기숙학교·생활비·별거·학원 약속·수능 준비의 계절별 선택과 초6에서 중1로 넘어오는 버스 대화 통과')

// 같은 보기를 찍은 기록만으로는 그 뒤 아이가 한 일까지 증명되지 않는다.
// 보았던 날과 큰일에 가려 못 본 날, 그때 다른 걸 고른 집과 예전 저장을 나란히 읽는다.
{
  function select(s, turn, id, i) {
    Object.assign(s, { turn, week: 0 })
    const f = e.forks.book.find((r) => r.id === id)
    assert(f.at.includes(turn), id)
    const p = f.picks[i]
    e.forks.take(s, f, { i, name: p[0], fx: p[5] })
    return s.after.find((x) => x.id === 'only-fork-' + id)
  }
  function later(s, x) {
    for (let at = x.at; at < x.at + 26; at++) {
      Object.assign(s, { turn: Math.floor(at / 4), week: at % 4 })
      const line = e.afterLine(s, (k) => k.id === x.id)
      if (!line) continue
      assert(line.back.includes(x.title))
      assert.doesNotMatch(line.text, /[{}]|undefined|NaN|이\/가|은\/는/)
      assert.equal(e.afterLine(s, (k) => k.id === x.id), null)
      return line
    }
    assert.fail('돌아오지 않은 일 ' + x.id)
  }
  const chains = [
    [[27, 'pool5', 0], /천천히 와/, [33, 'ski5', 0], /수영장에서/],
    [[27, 'pool5', 0], /천천히 와/, [45, 'swim6', 0], /5학년 여름/],
    [[48, 'free1', 2], /사십 분/, [54, 'exam1', 2], /사십 분/],
    [[27, 'lunch56', 1], /설거지할 사람/, [66, 'work2', 0], /설거지는 내 몫/],
  ]
  // 시험을 혼자 준비해도 10월에 이미 시험지를 두고 얘기한다. 같이 먹은 날을 없던 일로 만들지 않는다.
  for (const id of ['b-exam-low', 'b-exam-mid', 'b-exam-high']) {
    const s = home(47)
    const x = select(s, 54, 'exam1', 2)
    s.seen[id] = 55
    const line = later(resume(s), x)
    assert.doesNotMatch(line.text, /언제 끝났|같이 먹고 싶었|사십 분/)
    assert.match(line.text, /내가 설명할 테니까/)
    assert(line.moved.some(([k, n]) => k === '표현' && n > 0))
  }
  for (const [first, last] of [[90, 65], [89, 100], [null, 100]]) {
    const s = home(36)
    const x = select(s, 54, 'exam1', 0)
    const slip = (turn, score) => ({ turn, rows: e.skills.slice(0, 5).map((sub) => ({ sub, score: sub === '사회' ? score : 95 })) })
    s.marksLog = [first && slip(55, first), slip(57, last)].filter(Boolean)
    const line = later(resume(s), x)
    assert.equal(line.text.includes('사회가 A'), first === 90)
    assert.equal(line.text.includes('공책을 못 폈단다'), first !== 90)
  }
  for (const [first, a, second, b] of chains) for (const mode of ['seen', 'unread', 'other', 'old']) {
    const s = home(62)
    s.after = []
    const x = select(s, ...first)
    if (mode === 'unread') {
      s.turn = Math.ceil((x.at + x.keep) / 4)
      assert.equal(e.afterLine(s), null)
    } else {
      const firstScene = later(s, x)
      assert.match(firstScene.text, a)
      assert.equal(firstScene.forkMemory, true)
      if (mode === 'old') delete s.forks[first[1]].memory
      if (mode === 'other') s.forks[first[1]].i = -1
    }
    const z = e.mendSave(resume(s))
    const line = later(z, select(z, ...second))
    assert.equal(b.test(line.text), mode === 'seen', mode + ' / ' + line.text)
    if (mode === 'seen') assert(line.moved.some(([, n]) => n > 0))
  }
  for (const [id, turn, i, state, good, other] of [
    ['door2', 60, 0, { 신뢰: 70 }, /발가락/, /다리를 삐/],
    ['camp2', 63, 0, { 자율: 65, 성실: 54 }, /포크/, /모래/],
    ['game1', 27, 0, { 자율: 57, 성실: 52 }, /벌써 껐다/, /새벽/],
    ['late5', 30, 2, { 자율: 54, 신뢰: 62 }, /웃는 얼굴/, /냉장고/],
    ['high2', 69, 0, { 자율: 65 }, /오르막길/, /고등학교|설명회|학교/],
  ]) {
    const s = home(14)
    s.after = []
    const x = select(s, turn, id, i)
    for (const helped of [true, false]) {
      const z = e.mendSave(resume(s))
      Object.assign(z, { 신뢰: 50, 자율: 45, 성실: 50 }, helped && state)
      const line = later(z, x)
      assert.match(line.text, helped ? good : other)
      if (helped) assert(line.moved.some(([, n]) => n > 0))
      assert.equal(z.queue.length, s.queue.length)
    }
  }
  console.log('계절을 건너오는 네 가지 기억과 지나친 장면·옛 저장, 신뢰·자율·성실에 따라 달라진 뒷일 대조 통과')
}
