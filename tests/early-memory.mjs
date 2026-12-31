// 초5 첫날부터 중2 겨울까지 겪은 일만으로 회상의 근거를 확인한다.
// node tests/early-memory.mjs          문제가 나왔던 집과 여섯 가지 양육 방식
// node tests/early-memory.mjs --all    72집 × 6가지 방식. 한 판의 저장과 다른 판은 섞지 않는다.
import assert from 'node:assert/strict'
import { engine as e, familyOf, policyOf, ways } from './engine.mjs'

const styles = Object.keys(ways)
const all = process.argv.includes('--all')
const pairs = all
  ? Array.from({ length: 72 }, (_, n) => styles.map((_, j) => [n, j])).flat()
  // [46, 0]은 시루떡 이야기의 뒷말이 나오는 집이다. 앞의 효과가 바뀌면 표본 집들이 그 장면을 비켜 갈 수 있다.
  : [...styles.map((_, j) => [21, j]), [3, 1], [4, 1], [7, 2], [13, 1], [20, 5], [23, 0], [46, 0], [47, 0], [49, 0], [49, 4], [61, 2], [63, 0], [66, 3]]
const tally = {
  판: 0, 장면: 0, 직접선택: 0, 주간사건: 0, 주간글: 0,
  문자: 0, 재알림: 0, 답장: 0, 답장회상: 0, 회상한집: 0,
  지갑: 0, 이어폰회상: 0, 첫생리: 0, 발표: 0, 하차벨: 0, 교육청: 0, 이사: 0, 담임전화회상: 0, 시루떡회상: 0,
}
const play = (n, j) => {
  const { options, seed } = familyOf(700 + n)
  // 적어 둔 집들은 동네가 열한 곳일 때 문제가 나온 집이다. 동네가 늘어도 그 동네에 그대로 산다.
  if (!all) options.area = (700 + n) % 11
  options.name = ['시우', '지유', '현준', '하린', '윤재', '도아', '윤', '솔'][n % 8]
  const s = e.startFamily(options, seed), policy = policyOf(styles[j]), balance = e.autoPolicy('balance')
  // 같은 장면에서 늘 첫 칸, 고루, 끝 칸, 또는 원래 자동 부모의 답을 고른다.
  const pick = (v) => {
    const open = v.picks.filter((p) => !p.why)
    if (j === 0) return open[0].i
    if (j === 1) return balance.pick(s, v)
    return j === 2 ? open.at(-1).i : policy.pick(s, v)
  }
  const sent = new Map(), echoes = new Set(), answers = new Map()
  const where = (what) => '가족 ' + n + ', 방식 ' + j + ', ' + s.turn + '달 ' + s.week + '주, ' + what
  const opening = ['네 말 믿어', '담임께 부탁', '손잡이에서', '그냥 물어봐']
  let lostDone = false, assignment
  const before = { ...tally }
  function remember(id, i) {
    if (['w-lost-good', 'w-lost-bad', 'w-lost-away'].includes(id)) lostDone = true
    answers.set(id, i)
    tally.장면++
  }
  function story(item) {
    const { id } = item, at = where(id)
    const pass = e.passOf(s, item)
    if (!pass) e.eventPlays.auto(s, item)
    const v = e.openStory(s, item)
    const what = pass ? e.tell(s, pass.what) : v.text
    const i = pass ? pass.pick : pick(v)
    if (!e.classWeek(s)) {
      assert(!['b-marry', 'b-voice', 'a-first-period'].includes(id), at)
      if (['b-door', 'h-onion', 'w-lost-last', 'w-account-last', 'w-three-hurt-me'].includes(id))
        assert.doesNotMatch(v.text, /학교에 갔다|급식에도 양파|내일 .*반에서|1교시에 졸|내일 아침에 누구랑 학교/, at)
    }
    if (id === 'b-wallet') {
      const expected = lostDone ? opening[answers.get('w-lost-drawer') === 0 ? 3 : answers.get('w-lost-open')] : ''
      const found = (text) => opening.filter((cue) => text.includes(cue))
      // 본문을 고쳤더라도 배우자가 대신 말을 꺼내는 화면에는 옛 문장이 남을 수 있다.
      for (const text of [what, v.text]) assert.deepEqual(found(text), expected ? [expected] : [], at + ' ' + text)
      tally.지갑++
      if (expected) tally.이어폰회상++
    }
    if (id === 'a-bus') {
      // 초6 때 플레이어가 본 결말로 중1의 첫마디를 검증한다. 전학한 집에는 예전 노선 얘기를 붙이지 않는다.
      assert(assignment, at)
      // 배정 문자를 받은 자리마다 꺼내는 말이 다르다. 하차벨을 얘기하는지, 교육청 일을 얘기하는지로 가른다.
      const cue = { 하차벨: /벨(은|을)? ?(내가|누|못)/, 교육청: /교육청에/, 이사: /이사 오고 나서 학교 가는 길이 달라졌다/ }
      const key = assignment.area !== s.area ? '이사' : assignment.action
      assert.deepEqual(Object.keys(cue).filter((k) => cue[k].test(v.text)), [key], at + ' ' + v.text)
      tally[key]++
    }
    if (id === 'a-first-period') {
      const has = e.hasCell(s)
      assert.equal(v.lines[0][0], e.tell(s, has ? '{아이}' : '{친구}'), at)
      assert.equal(v.text.includes('대신 보내'), !has, at)
      assert.equal(v.text.includes('모르는 번호'), !has, at)
      tally.첫생리++
    }
    if (id === 'b-pc') assert.equal(v.text.includes('모르는 번호'), !e.hasCell(s), at)
    if (id === 'r-rise-miss') {
      if (s.flags.movedFar != null || s.flags.remote) assert.doesNotMatch(v.text, /커피를 들고/, at)
      assert.equal(v.text.includes('김치찌개'), answers.get('r-rise') === 1, at)
      tally.발표++
    }
    const r = pass ? e.takePass(s, item, pass) : e.choose(s, item, i)
    assert(r && !s.queue.includes(item), at)
    if (!pass) {
      // 고른 뒤 시간표가 바뀌어도 기록에 남을 말은 누르기 전에 본 그대로여야 한다.
      assert.equal(r.say, v.picks.find((p) => p.i === i).say, at)
      tally.직접선택++
    }
    if (id === 'a-assign') {
      assert.match(r.then, /벨|교육청/, at + ' ' + r.then)
      assignment = { area: s.area, action: r.then.includes('벨') ? '하차벨' : '교육청' }
    }
    if (id === 'b-wallet' && i === 1)
      assert.equal(r.then.includes('스물다섯'), answers.get('z2-shoes-3') === 2 || answers.get('w-scam-bad') === 0, at)
    remember(id, i)
  }
  function reply(msg) {
    // 답이 늦어 원래 대화에 한마디 더 온 경우, 새 대화와 따로 센다.
    if (msg.late != null) tally.재알림++
    else tally.문자++
    if (e.roll(s, 'chat-test/' + msg.id) >= 0.78) return
    for (const row of s.buzz) row.seen = true
    const choose = (rows) => j === 0 ? 0 : j === 1 ? Math.min(1, rows.length - 1) :
      j === 2 ? rows.length - 1 : Math.floor(e.roll(s, 'chat-test/reply/' + msg.id) * rows.length)
    const rows = e.buzz.picks(s, msg)
    if (!rows.length) return
    e.buzz.reply(s, msg, choose(rows))
    const next = e.buzz.morePicks(s, msg)
    if (next.length) e.buzz.follow(s, msg, choose(next))
    if (msg.back != null) {
      sent.set(msg.id, msg.week)
      tally.답장++
    }
  }
  function week() {
    const open = e.classWeek(s), at = e.weekNo(s), stage = s.turn < 48 ? '초' : '중', stamp = where('주간 글')
    const b = e.weekTick(s)
    for (const row of b.lines || []) {
      const text = row.text || row.t || row.say
      if (!text) continue
      tally.주간글++
      // 작은 일은 선택 창을 열지 않고 주간 글 두 줄로도 진행된다. 결과 줄에만 사건 번호가 있다.
      if (row.act === 'affair' && row.tale) {
        tally.주간사건++
        remember(row.tale, e.pastAffairChoice(s, row.tale))
      }
      if (text.includes('4교시까지 엎드려 잤다고 담임 선생님이 전화')) {
        assert(answers.has('w-night-desk'), stamp + ' ' + text)
        tally.담임전화회상++
      }
      if (text.includes('시루떡을 건네며')) {
        assert.equal(answers.get('f-healthy'), 1, stamp + ' ' + text)
        tally.시루떡회상++
      }
      if (!open)
        assert.doesNotMatch(text, /체육 시간에|감기로 하루 결석했는데|3일을 결석해도|학교에서 그렇게 자는데|학교에서 ‘낫다’와 ‘낳다’|과목마다 교실을 옮길 때/, stamp + ' ' + text)
      if (row.act !== 'buzz' || !row.recall) continue
      const age = at - sent.get(row.recall)
      assert(age >= 6 && age <= 32 && !echoes.has(stage), stamp + ' ' + row.recall + ' ' + text)
      echoes.add(stage)
      tally.답장회상++
    }
    if (b.buzz) reply(b.buzz)
    if (e.signNow(s) && e.roll(s, 'auto/ask/' + s.omen.id, 0) < 0.5) e.askSign(s)
  }
  for (let step = 0; s.turn < 72; step++) {
    assert(step < 2400, where('진행 멈춤'))
    const q = e.current(s)
    if (!q) week()
    else if (q.kind === 'story') story(q)
    else e.autoItem(s, q, policy)
  }
  const chats = s.buzz || []
  assert.equal(tally.문자 - before.문자, chats.length, where('문자 수'))
  assert.equal(tally.재알림 - before.재알림, chats.filter((m) => m.late != null).length, where('문자 재알림 수'))
  assert.equal(tally.답장 - before.답장, chats.filter((m) => m.back != null).length, where('답장 수'))
  assert.equal(tally.주간사건 - before.주간사건, s.count.tale || 0, where('주간 사건 수'))
  if (echoes.size) tally.회상한집++
  tally.판++
  if (all && tally.판 % 72 === 0) console.log(tally.판 + '판 · ' + tally.장면 + '장면')
}
// 성적이 오르는 달과 밤샘 문제가 겹칠 때만 나오는 문장이라, 전화가 없던 집과도 같은 조건에서 비교한다.
for (const called of [false, true]) {
  const s = e.makeFamily({ name: '도아' }, 713)
  Object.assign(s, { turn: 70, 정보: 60, affair: { id: 'night' }, rung: 3, rungMoved: { turn: 70, up: true } })
  if (called) s.seen['w-night-desk'] = 68
  s.rungTold = { ...e.rungParts(s), at: 2, said: null }
  const t = e.rungLine(s).text
  assert.equal(t.includes('4교시까지 엎드려 잤다고 담임 선생님이 전화'), called, t)
}
for (const [n, j] of pairs) play(n, j)
// 시루떡 뒷말은 432판에 서너 번 나온다. 앞의 효과가 조금만 바뀌어도 나오는 집이 달라지므로, 표본에 없으면 나올 때까지 다른 집을 더 키운다.
if (!all)
  for (let n = 40; n < 72 && !tally.시루떡회상; n++)
    for (let j = 0; j < styles.length && !tally.시루떡회상; j++) if (!pairs.some(([a, b]) => a === n && b === j)) play(n, j)
// 이사를 닫아 둔 동안(locations.js 의 movingOpen)에는 전학 온 집의 첫마디가 한 번도 나오면 안 된다.
if (!e.movingOpen) assert(!tally.이사, '이사를 닫았는데 이사한 집이 나왔다')
for (const key of ['답장회상', '이어폰회상', '첫생리', '발표', '하차벨', '교육청', ...(e.movingOpen ? ['이사'] : []), '시루떡회상']) assert(tally[key], key + ' 장면 누락')
console.log('통과 · 초5~중2 실제 진행', tally)

