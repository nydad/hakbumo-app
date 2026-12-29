// 실제 주간 문자 뽑기에서 한 갈래씩 다른 후보를 잠깐 빼고 확인한다.
//   node tests/messages.mjs
import assert from 'node:assert/strict'
import { engine as e } from './engine.mjs'
import { flaws } from './kit.mjs'

const bank = [...e.buzzTalks], copy = structuredClone
const root = { leftlight: ['goodnight', 0, 1], regular: ['tinyshop', 0, 0], borrowstar: ['letterstar', 0, 0], usagain: ['samebus', 0, 1], suresure: ['whitepage', 0, 0] }
const projects = { coinfair: 'coinbridge', slowrunner: 'relay', pageclub: 'pagefold', twoboxes: 'fourboxes', mazecard: 'firstchair', detourmap: 'countstep', mymargin: 'secondtry' }
root.twochairs = ['lunchpair', 0, 1]
const days = {
  goodnight: 'pocket', voicealarm: 'voice', longway: 'walk', onefork: 'snack', unopened: 'parcel',
  hallwaycall: 'listen', twocups: 'tea', justtwo: 'invite', calendarshare: 'seam', onequestion: 'curious',
}
const dorm = ['pink', 'seaweed', 'rollcall', 'breakfast', 'voicealarm', 'unopened', 'hallwaycall']
function fixture(t, n = 0, at = t.st[0]) {
  const id = t.id, s = e.makeFamily({ name: n ? '하람' : '유나', girl: n % 2, mom: n % 2 }, n + 17)
  Object.assign(s, {
    area: 0, role: 'work', board: ['academy:0', 'hobby:3', 'rest', 'rest', 'rest', 'rest', 'rest'],
    buzz: [], buzzAt: 0, 신뢰: t.far ? 39 : 77, 친구: 40, hush: 0, queue: [],
    repeatMode: id === 'seasonal' ? 2 : 1,
    school: t.work ? e.highs.work.name : dorm.includes(id) ? e.highs.sci.name : '',
  })
  if (t.phone !== 'none' && (t.phone !== 'all' || n)) s.flags.phone = true
  if (t.work) s.flags.hired = true
  if (id === 'eraserbits') s.flags.jeongsi = true
  if (id === 'unsend') s.스트레스 = 70
  if (id === 'twochairs' || id === 'endside') s.친구 = 62
  if (id === 'calendarshare') s.flags.separate = true
  if (id === 'justfriend') s.seen['f-hangup'] = 87
  if (['elderroom', 'secret3'].includes(id)) s.elder = { kind: 'second', girl: !n, name: '민서' }
  if (id === 'oldphone') s.buzz.push({ id: 'pork', week: 105, turn: 26, from: s.name, said: [[0, '나 오늘 급식 두 번 먹음']], back: 0 })
  if (id === 'sleepover2') s.buzz.push({ id: 'sleepover', turn: 49, back: 1 })
  if (t.slot) s.board[1] = t.slot === 'self' ? 'self:0' : t.slot
  if (projects[id]) s.buzz.push({ id: projects[id], turn: 29, back: 0, follow: n })
  if (root[id]) {
    const [prev, back, follow] = root[id]
    s.buzz.push({ id: prev, turn: prev === 'tinyshop' || prev === 'goodnight' ? 28 : 68, back, follow })
  }
  for (let week = 24 * 4; week < 132 * 4; week++) {
    s.turn = Math.floor(week / 4)
    s.week = week % 4
    if (e.stage(s) !== at || (t.done && ![11, 12, 1, 2].includes(e.month(s)))) continue
    if (t.done) s.sat = { mean: 65 }
    if (t.exam) s.marksLog = [{ turn: s.turn, rows: [{ sub: '수학', score: 68 }, { sub: '국어', score: 91 }] }]
    if (days[id]) s.since = { parentDay: days[id], turn: s.turn }
    if (e.buzz.fits(s, t)) return s
  }
  return null
}
function real(row) {
  assert.ok(row?.from && row.said.length, row?.id)
  for (const [who, text] of row.said) {
    assert([0, 1, 2, 3, 4].includes(who))
    assert.deepEqual(flaws(text), [], row.id + ' ' + text)
    if (who === 2) assert(text.split('|')[1], row.id + ' 사진 설명')
  }
}
const stats = { 도착: 0, 답장: 0, 한마디더: 0, 늦은답: 0, 무응답: 0 }
const next = (s) => { if (++s.week === 4) { s.week = 0; s.turn++ } }
const choose = (t, n, at) => {
  const s = fixture(t, n, at)
  if (!s) return false
  if (t.slot) assert(!e.buzz.fits({ ...s, board: Array(7).fill('rest') }, t), t.id + ' 이번 시간표에 없는 활동')
  if (root[t.id] || projects[t.id]) {
    const prev = s.buzz[0]
    for (const change of [{ late: 1 }, { back: null }, { follow: undefined }, { turn: s.turn - 5 }]) {
      assert(!e.buzz.fits({ ...s, buzz: [{ ...prev, ...change }] }, t), t.id + ' 앞선 약속이 없거나 얼마 안 됐다')
    }
    if (root[t.id]) assert(!e.buzz.fits({ ...s, buzz: [{ ...prev, follow: 1 - prev.follow }] }, t), t.id + ' 다른 대답에서 나온 뒷이야기')
  }
  e.buzzTalks.splice(0, e.buzzTalks.length, t)
  const row = e.buzz.week(s)
  assert.equal(row?.id, t.id, t.id + ' 발송')
  next(s)
  real(row)
  stats.도착++
  assert.deepEqual(e.buzz.waits(s), [row])
  assert.deepEqual(e.buzz.morePicks(s, row), [])
  assert.equal(e.buzz.picks(s, row).length, t.back.length)
  if (t.phone === 'none' || (t.phone === 'all' && !e.buzz.phoneOf({ ...s, turn: row.turn }))) assert.notEqual(row.from, s.name, t.id)
  for (const [i, a] of t.back.entries()) {
    const z = copy(s), live = z.buzz.at(-1)
    const say = e.buzz.picks(z, live)[i]
    assert(e.buzz.reply(z, live, i), t.id)
    stats.답장++
    assert.equal(live.said[live.sent][1], say)
    assert.deepEqual(flaws(say), [], t.id + ' ' + say)
    assert.equal(e.buzz.back(z, t.id), i)
    assert.equal(e.buzz.reply(z, live, 0), null)
    assert(!e.buzz.waits(z).length)
    real(live)
    const more = e.buzz.morePicks(z, live)
    assert.equal(more.length, a.more?.length || 0, t.id)
    for (let j = 0; j < more.length; j++) {
      const save = JSON.parse(JSON.stringify(z)), old = copy(save), b = save.buzz.at(-1), start = b.said.length
      assert(e.buzz.follow(save, b, j), t.id)
      stats.한마디더++
      real(b)
      assert.equal(b.said[start][1], more[j])
      assert.equal(b.said.at(-1)[0], 0)
      assert.equal(e.buzz.follow(save, b, j), null)
      assert.deepEqual(e.buzz.morePicks(save, b), [])
      old.buzz.at(-1).said = b.said
      old.buzz.at(-1).follow = j
      assert.deepEqual(save, old, t.id + ' 한마디 더 보낼 때 효과나 날짜가 바뀌었다')
    }
    next(z)
    assert.deepEqual(e.buzz.morePicks(z, live), [])
  }
  for (let j = 0; j < 13 && !row.shut; j++) {
    const got = e.buzz.week(s)
    if (got) {
      const z = copy(s), last = z.buzz.at(-1)
      assert.equal(got, row)
      assert(row.late)
      assert(e.buzz.reply(z, last, 0))
      assert.equal(e.buzz.back(z, t.id), null)
      assert.deepEqual(e.buzz.morePicks(z, last), [])
      real(last)
      stats.늦은답++
    }
    next(s)
  }
  assert(row.shut && !e.buzz.picks(s, row).length)
  stats.무응답++
  return true
}
try {
  for (const t of bank) {
    const phases = t.st.filter((st) => {
      const ok = choose(t, 0, st)
      if (ok) assert(choose(t, 1, st))
      return ok
    })
    assert.deepEqual(phases, t.st, t.id + ' 도착할 수 없는 학년')
  }
} finally {
  e.buzzTalks.splice(0, e.buzzTalks.length, ...bank)
}
console.log('○ 문자', bank.length, '갈래', stats)


// 앞뒤가 맞아야 하는 톡은 처음 보낸 주의 대화와 함께 저장해서 다시 읽는다.
function continuity() {
  const chat = e.buzz, ready = (id, n = 0) => fixture(chat.talkOf(id), n)
  const fits = (s, id) => chat.fits(s, chat.talkOf(id))
  const reload = (s) => e.moments.mend(e.mendSave(JSON.parse(JSON.stringify(s))))
  // 고2의 회상은 그 집이 보관한 톡에서만 가져온다. 원문 두 줄을 이어도 다른 화자, 사진, 삭제, 재촉은 빼 둔다.
  {
    const old = chat.talkOf('oldphone')
    const lines = chat.talkOf('lunchpair').lines
    const quote = (said, sent) => {
      const s = ready('oldphone')
      Object.assign(s.buzz[0], { id: 'lunchpair', turn: 62, week: 251, said, sent })
      const z = reload(s), before = copy(z.buzz)
      const text = old.lines(z)
      assert.deepEqual(z.buzz, before)
      assert.match(text[1], /중2 때/)
      assert.equal(text.at(-1), '이거 나 맞아?')
      return text.slice(2, -1)
    }
    assert.deepEqual(quote(lines.map((t) => [0, t]), 3), ['‘밥 먹을 때마다 누구 옆에 앉을지’', '‘다들 언제 정하는 거야?’'])
    for (const who of [1, 2, 3, 4]) assert.deepEqual(quote([[0, '옛날 첫 줄'], [who, '다른 말'], [0, '그 뒤의 말']], 3), ['‘옛날 첫 줄’'])
    assert.deepEqual(quote([[0, '집이야'], [0, '왜 안 읽어']], 1), ['‘집이야’'])
    assert.deepEqual(quote([[0, '저장된 말']], undefined), ['‘저장된 말’'])
  }
  // 첫 톡에 답한 뒤 저장을 닫고, 몇 해 뒤의 대화까지 직접 골라 본다.
  {
    const again = (id, back, follow, change) => {
      const s = ready('oldphone')
      const row = { id, turn: 55, week: 220, from: s.name, said: chat.talkOf(id).lines.map((text) => [0, text]), back: null }
      row.sent = row.said.length
      s.buzz = [row]
      if (back != null) chat.reply(s, row, back)
      if (follow != null) assert(chat.follow(s, row, follow))
      change?.(s, row)
      const live = reload(s)
      const said = chat.talkOf('oldphone').lines(live).map((text) => [0, e.tell(live, text)])
      live.buzz.push({ id: 'oldphone', turn: live.turn, week: e.weekNo(live), from: live.name, said, sent: said.length, back: null })
      const z = reload(live), now = z.buzz.at(-1)
      const ask = chat.picks(z, now)[1]
      assert(chat.reply(z, now, 1))
      assert.equal(now.said[now.sent][1], ask)
      real(now)
      return now.said.slice(now.sent).map((x) => x[1]).join(' ')
    }
    assert.match(again('buswindow', 0), /내 연기.*속음/)
    assert.match(again('buswindow', 1), /가기 싫으면.*ㅎㅎ/)
    assert.doesNotMatch(again('buswindow', null), /내 연기|속음/)
    assert.doesNotMatch(again('buswindow', 0, null, (_, r) => r.said.splice(r.sent + 1, 2, [3, '읽음'])), /내 연기|속음/)
    assert.match(again('pagefold', 2), /고양이/)
    assert.doesNotMatch(again('pagefold', 1), /고양이/)
    assert.match(again('lunchpair', 0, 0), /요구르트/)
    assert.doesNotMatch(again('lunchpair', 0, 1), /요구르트|세 명/)
    assert.match(again('lunchpair', 0, 1, (s) => s.buzz.push({
      id: 'twochairs', week: 275, turn: 68, from: s.name, said: chat.talkOf('twochairs').lines.map((text) => [0, text]),
    })), /일부러.*세 명/)
    assert.doesNotMatch(again('pagefold', 2, null, (_, r) => r.late = 222), /고양이/)
  }
  for (const id of ['goodnight', 'voicealarm', 'longway', 'onefork', 'onequestion']) {
    const s = ready(id)
    assert(fits(s, id))
    s.week = 2
    assert(!fits(s, id), id + ' 두 주 뒤에 어제 한 일로 돌리지 않는다')
    s.since.turn = s.turn + 1
    assert(!fits(s, id))
  }
  // 이번 계절의 쪽지나 통화다. 이미 이달 기록이 붙어도 다음번 말로 한 칸 더 넘어가지 않는다.
  for (const [id, lines] of [
    ['goodnight', [/잘 자라고 해 준댔잖아/, /기다리지 말고/, /문 두 번/]],
    ['hallwaycall', [/급한 일/, /먼저 끊어도/, /설거지/]],
  ]) {
    const t = chat.talkOf(id)
    for (const n of [0, 1, 2, 3, 4]) {
      const s = ready(id)
      s.turn += 12
      s.since.turn = s.turn
      const step = (turn) => ({ turn, parentDay: days[id] })
      s.history = Array.from({ length: n }, (_, j) => step(s.turn - (n - j) * 3))
      s.history.push({ turn: s.turn - 1, parentDay: 'snack' })
      const check = (z) => {
        e.buzzTalks.splice(0, e.buzzTalks.length, t)
        const row = chat.week(z)
        assert.equal(row?.id, id)
        assert.match(row.said[0][1], lines[[0, 1, 2, 1, 2][n]])
        e.buzzTalks.splice(0, 1, ...bank)
      }
      check(reload(s))
      s.history.push(step(s.turn))
      if (id === 'hallwaycall') s.turn++
      check(reload(s))
    }
  }
  for (const mode of [0, 1, 2, 3]) {
    const s = ready('snore')
    s.repeatMode = mode
    assert.equal(fits(s, 'snore'), mode < 2)
    if (mode < 2) {
      e.buzzTalks.splice(0, e.buzzTalks.length, chat.talkOf('snore'))
      assert.match(chat.week(s).said[0][1], mode ? /독서실/ : /도서관/)
      e.buzzTalks.splice(0, 1, ...bank)
    } else if (mode === 3) {
      s.buzzAt = 0
      assert.equal(chat.week(s), null, '재수 기숙 학원에선 수능 전 톡이 없다')
    }
  }
  for (const id of ['homework', 'eraserbits', 'october']) {
    const s = ready(id)
    assert(fits(s, id))
    s.crux = { id: 'quit', step: 4 }
    assert(!fits(s, id), id + ' 학교를 쉬는 중')
    delete s.crux
    if (id !== 'october') {
      s.turn = Math.floor(s.turn / 12) * 12 + 5
      s.week = 0
      assert(e.isVacation(s) && !fits(s, id), id + ' 방학')
    }
  }
  const senior = ready('lastuniform')
  senior.turn = 119
  assert(fits(senior, 'lastuniform'))
  senior.seen['e-graduation'] = senior.turn
  assert(!fits(reload(senior), 'lastuniform'), '졸업식 뒤에 교복 세탁을 미리 권하지 않는다')
  const again = ready('festival')
  again.seen['e-enlist'] = again.turn - 2
  assert(!fits(reload(again), 'festival'), '입대한 친구가 대학교 축제 사진을 보내지 않는다')
  for (const id of ['slowrunner', 'usagain']) {
    const s = ready(id)
    s.flags.moved = s.buzz[0].turn - 1
    assert(fits(reload(s), id), id + ' 이사한 뒤에 나눈 약속')
    s.flags.moved += 2
    assert(!fits(reload(s), id), id + ' 그 뒤에 이사한 집')
  }
  // 예전에 풀어 보던 미로에 출구가 없었다는 사실은 출구를 물어본 집만 안다.
  for (const i of [0, 1]) {
    const s = ready('firstchair')
    e.buzzTalks.splice(0, e.buzzTalks.length, chat.talkOf('firstchair'))
    const row = chat.week(s)
    assert(row && chat.reply(s, row, 0) && chat.follow(s, row, i))
    const z = reload(s)
    z.turn = 62
    z.week = 0
    z.buzzAt = 0
    z.flags.phone = true
    e.buzzTalks.splice(0, 1, bank.find((t) => t.id === 'mazecard'))
    const follow = chat.week(z)
    assert.equal(follow?.id, 'mazecard')
    assert.equal(follow.said.some(([, t]) => t.includes('출구 없는')), i === 1)
    e.buzzTalks.splice(0, 1, ...bank)
  }
  const quiet = ready('idphoto')
  const from = quiet.turn
  quiet.cruxMute = { until: from + 3, cap: quiet.신뢰 }
  for (let week = 0; week < 12; week++) {
    assert(!bank.some((t) => chat.fits(quiet, t)))
    assert.equal(chat.week(quiet), null)
    next(quiet)
  }
  assert(chat.week(quiet), '세 달이 지나면 다시 먼저 말을 건다')
  const old = ready('idphoto')
  const received = chat.week(old)
  assert(received)
  old.cruxMute = { until: old.turn + 3, cap: old.신뢰 }
  old.turn += 2
  assert.equal(chat.week(old), null)
  assert(!received.late && received.shut)
}
try {
  continuity()
} finally {
  e.buzzTalks.splice(0, e.buzzTalks.length, ...bank)
}
console.log('○ 앞서 한 말, 이사, 방학과 졸업, 진로 갈등에 맞춰 톡이 온다')


// 주고받은 문자 → 이어서 한마디 → 저장 후 몇 주 뒤의 저녁. 선택하지 않은 말은 돌아오지 않는다.
{
  const t = e.buzz, open = (s) => e.moments.mend(e.mendSave(JSON.parse(JSON.stringify(s))))
  const cases = [
    ['rain', 0, 0, '어깨 안 젖지'], ['rain', 0, 1, '노란 우산'], ['rain', 0, null, null],
    ['rain', 1, null, '둘 다 없었어'], ['rain', 2, null, '유치원 우산'],
    ['recorder', 0, null, '후문까지'], ['recorder', 1, null, '옆 반'], ['recorder', 2, null, '빗자루'],
    ['photoorder', 0, 0, '한 명씩'], ['photoorder', 0, 1, '세 번 따로'], ['photoorder', 1, null, null],
    ['crooked', 0, 0, null], ['crooked', 0, 1, '실격'], ['crooked', 2, null, '의자부터'],
    ['spoon', 0, null, '수저가 두 벌'], ['spoon', 1, null, '밥뚜껑'], ['spoon', 2, null, '혼자 먹으면'],
    ['unsend', 0, 0, '진짜 바람'], ['unsend', 0, 1, null], ['unsend', 2, 0, null], ['unsend', 2, 1, '맨날 말고'],
    ['doorstep', 0, 0, '다녀왔습니다'], ['doorstep', 0, 1, null], ['doorstep', 2, null, '두 번 물어봐도'],
  ]
  for (const [id, back, follow, text] of cases) for (let n = 0; n < 2; n++) {
    const item = bank.find((r) => r.id === id), s = fixture(item, n)
    e.buzzTalks.splice(0, e.buzzTalks.length, item)
    const r = t.week(s)
    e.buzzTalks.splice(0, 1, ...bank)
    assert.equal(r?.id, id)
    next(s)
    assert(t.reply(s, r, back))
    if (follow != null) assert(t.follow(s, r, follow))
    assert.equal(t.line(s), null)
    const b = open(s)
    b.turn = e.stage(s) === 0 ? 28 : 63
    b.week = 0
    // 대화마다 실제로 도착한 주가 다르다. 회상할 수 있는 기간 안에 저녁을 잡는다.
    if (b.turn * 4 - r.week > 32 || b.turn * 4 - r.week < 6) b.turn = r.turn + 2
    if (id === 'photoorder') {
      const apart = open(b)
      apart.flags.separate = true
      assert.equal(t.line(apart), null)
    }
    for (const change of [{ late: r.week + 1 }, { said: [[3, '읽음']] }, { back: null }]) {
      const x = open(b)
      Object.assign(x.buzz.at(-1), change)
      assert.equal(t.line(x), null)
    }
    const c = open(b)
    c.turn = r.turn + 10
    assert.equal(t.line(c), null)
    assert.equal(t.line({ ...b, hush: 2 }), null)
    if (id === 'spoon' && back === 0) {
      assert.equal(t.line(open({ ...b, 신뢰: 44.9 })), null)
      assert(t.line(open({ ...b, 신뢰: 45 })))
    }
    const result = t.line(b)
    if (text == null) assert.equal(result, null, id + ' ' + follow)
    else {
      assert.equal(result?.recall, id, id + ' ' + e.stamp(b))
      assert(result.text.includes(text), result.text)
      assert.deepEqual(flaws(result.text), [])
      assert.deepEqual(result.moved, [])
      assert.equal(t.line(open(b)), null)
    }
  }
  // 무응답은 읽음과 다르다. 한 번 서운함을 말한 아이가 같은 학교급에 또 잔소리하지 않는다.
  for (const turn of [29, 49, 64, 88]) for (const seen of [false, true]) for (let seed = 0; seed < 24; seed++) {
    const s = e.makeFamily({ name: '민서', mom: seed % 2, girl: seed % 2 }, seed + 30)
    s.turn = turn
    const closed = (id) => ({ id, week: turn * 4 - 5, turn: turn - 1, seen, back: null, shut: true })
    s.buzz = [closed('tablet'), closed('palhome')]
    const response = t.line(s)
    assert(response?.text)
    if (!seen) assert(!/읽기만 하고|이름도 썼/.test(response.text), response.text)
    s.buzz.push(closed('rain'), closed('vote'))
    assert.equal(t.line(open(s)), null)
    if (turn === 29) {
      s.turn = 50
      assert.equal(t.line(open(s)), null, '폰이 없어 답답했다는 말은 다시 안 한다')
      s.flags.phone = true
      s.buzz.at(-1).from = '할머니 폰'
      assert.equal(t.line(open(s)), null, '내 폰이 생기기 전 받은 문자')
    }
  }
  console.log('○ 문자로 한 말만 몇 주 뒤의 저녁에 남는다', cases.length * 2, '가지와 무응답 192가지')
}
