// 같은 집을 같은 답, 다른 답으로 다시 살 때 공유하는 시작 화면과 계절 선택.
// play는 브라우저에 보내 실행하므로 그 안의 이름은 실제 게임에서 읽는다.
import assert from 'node:assert/strict'

function inject(path, code) {
  if (path.endsWith('/screen/start.js')) return code.replace('const startKit = { fresh:', 'globalThis.entryTest = {openDay, taleOf, hire, tradesFor, lastBook, newSeed}; const startKit = { fresh:')
  if (!path.endsWith('/screen/season.js')) return code
  // 자동으로 한 해를 넘기면 사람에게만 보이는 고민과 지나친 카드 기록이 빠진다.
  // 화면과 같이 보이는 카드만 기록하고, 아이가 바란 쪽이 있으면 그 보기를 고른다.
  return code.replace('if (openFork()) return', `if (globalThis.replaySeason) {
    const cards = onceCards(), fork = letsFork() ? forks.now(s, cards) : null
    const seen = (fork ? fork.picks.filter((p) => p.only) : cards).map((c) => c.only.key)
    const p = fork && (globalThis.replaySeason === 'first' ? fork.picks[0]
      : globalThis.replaySeason === 'last' ? fork.picks.at(-1)
      : fork.picks.find((choice) => choice.dir === s.wishDir) || fork.picks[0])
    const dir = p ? p.dir : s.wishDir
    const board = p ? forkBoard(p) : boardOf(dir, '')
    const hid = cards.map((c) => c.only.key).filter((k) => !seen.includes(k))
    const event = { t: s.turn, id: fork?.id, ask: fork?.ask, seen, choices: fork?.picks.map((choice) => choice.name) || [] }
    const hobby = p?.only ? 0 : hobbyIn(board)
    setSeason(s, { dir, board, hid, role: p?.role || 'near', once: p?.only?.key || '', hobby, idea: gifts.idea(s, hobby)?.ask })
    if (fork) forks.take(s, fork, p)
    return event
  }
  if (openFork()) return`)
}
function play({ device, round, through, route }) {
  const base = 20261226 + device * 9703 + round * 15991
  const before = entryTest.lastBook(), seed = entryTest.newSeed(before, base)
  s = startFamily({ name: '하린', girl: 1, mom: 1, diff: 1, area: 0 }, seed)
  if (before) entryTest.hire(s, entryTest.tradesFor(before)[0].key)
  entryTest.openDay(s)
  s.round = roundOf(s)
  if (s.round !== round + 1) throw Error('새 집 기록 누락 ' + seed)
  const form = entryTest.taleOf(s, true), answer = form[1].picks[1]
  if (!round) firstSpring.sign(s, answer[0])
  else {
    // 두 번째부터는 집 소개에서 첫마디만 읽고 ‘바로 시작하기’를 누르는 경로.
    s.flags.fronted = true
    s.flags.frontVoice = firstSpring.key(s)
    vows.start(s, [])
  }
  const readings = [], visits = [], direct = [], reactions = [], all = [], policy = autoPolicy('balance')
  const kid = { voice: firstSpring.key(s), affinity: s.affinity, temper: s.temper, reply: answer[1] }
  const original = choose
  try {
    globalThis.replaySeason = true
    choose = function (z, item, i, by) {
      if (z !== s) return original(...arguments)
      meetStory(item.id)
      if (z.turn >= 48) return original(...arguments)
      all.push({ id: item.id, t: z.turn, w: z.week })
      if (by) return original(...arguments)
      const turn = z.turn, v = openStory(z, item)
      // 잠긴 보기는 빼고 실제로 두 가지 이상을 고를 수 있어야 한다.
      const open = v.picks.filter((p) => !p.why), canChoose = open.length >= 2
      // 초보 경로 실험에서만 고르는 법을 바꾼다. 화면에 보이는 짧은 문구와 경고 표시만 쓴다.
      if (route && canChoose) {
        let choice = open[0]
        if (route === 'signal') {
          setPickHints(v)
          weighPicks(v.picks, hardPick(v))
          const available = open.filter((p) => !p.dare && !/fl-tag [^"]*(?:warn|bad)/.test(topMarks(p).html))
          choice = available.find((p) => /좋아할 거예요|잦아들어요|도움을 청해요|도와주는 곳에/.test(topMarks(p).html)) || available[0] || choice
        }
        if (route !== 'default') i = choice.i
      }
      const record = readings.length < 10 && canChoose
      const names = record && tell(z, '{아이}|{이름}|{친구}|{친구이름}|{단짝}|{반친구}|{상대}|{셋째}|{그애}|{그애이름}|{이웃}|{이웃이름}')
      const out = original(z, item, i, by)
      if (out && canChoose) {
        direct.push(item.id)
        if (route || item.id === 'r-class' || item.id === 'm-grad' || item.id.startsWith('w-trip-')) {
          const say = open.find((p) => p.i === i)?.say
          reactions.push({ id: item.id, say, then: out.then, ...(route && { t: turn, top: open[0].i === i, text: v.text, lines: v.lines }) })
        }
      }
      if (out && record) {
        const say = v.picks.find((p) => p.i === i)?.say
        // 받침 있는 이름 뒤의 ‘이’까지 가린다. 이름만 다른 집도 같은 대화로 센다.
        const words = [...new Set(names.split('|').filter(Boolean))].sort((a, b) => b.length - a.length)
          .reduce((text, name) => text.replaceAll(name, '○'), JSON.stringify([v.text, v.lines, say, out.then]))
        readings.push({ id: item.id, text: v.text, say, then: out.then, words })
      }
      return out
    }
    for (let step = 0; step < 3600 && !s.end; step++) {
      const item = current(s)
      if (!through && s.turn >= 48) break
      if (!item) weekTick(s)
      else if (item.kind === 'season' && s.turn < 116) {
        const visit = seasonView(item)
        visits.push(visit)
        const k = s.queue.indexOf(item)
        if (k >= 0) s.queue.splice(k, 1)
        if (visits.length > 32) throw Error('계절이 반복됨 ' + seed + ' ' + s.turn)
      } else autoItem(s, item, policy)
    }
    if (through && !s.end) throw Error('진행 멈춤 ' + seed + ' ' + s.turn)
    if (s.end && !s.end.archived) {
      s.end.archived = true
      keepRecord(s.end)
    }
    if (!through && s.turn < 48) throw Error('초6을 마치지 못했다 ' + seed + ' ' + s.turn)
    return { seed, kid, readings, all, direct, reactions, ...(route && { prize: firstSpring.prize(s) }), seasons: visits, visits: visits.filter((v) => v.t > 24 && v.t < 48) }
  } finally {
    choose = original
    delete globalThis.replaySeason
  }
}
// “단짝과 절교했다”는 다섯 주에 걸쳐도 한 가지다. 다시 나온 약속과 제목만 다른 같은 일도 묶는다.
// 앞에서 긴 이야기를 만난 집도 다른 집과 똑같이 서로 다른 소재 열 가지를 비교한다.
const similar = {
  // 처음 한 선택이 다시 돌아온 장면에는 다른 사건 번호가 붙어 있어도 같은 소재다.
  'a-red': 'a-phone', 'a-phone-rule': 'a-phone', 'a-envelope': 'a-cheapest',
  'a-green': 'a-chonghoe', 'gm-egg': 'gm-hen', 'gm-bomb': 'gm-kimjang',
  'a-neighbor-night': 'a-ramen', 'a-review-owner': 'a-review', 'a-open-again': 'a-open',
  'a-basic-again': 'a-basic', 'a-level-again': 'a-level-test', 'a-gym-again': 'a-taekwondo',
  'a-guitar': 'a-used-sale', 'a-lent-back': 'a-lent', 'a-confess': 'a-game-pay',
  'a-diamond': 'a-game-pay', 'a-cat-night': 'a-cat', 't-dog-walk': 't-dog',
  'a-draw-train': 'a-tablet', 'a-homework-me': 'a-easygoing', 'a-belly-again': 'a-belly',
  'a-lie-gift': 'a-chuseok', 'f-approval': 'f-leader', 'h-echo': 'h-yell',
  'a-chongmu': 'a-chonghoe', 'a-tablet-deal': 'a-tablet', 's-recorder': 'a-recorder', 's-holiday': 'h-info-1',
  'h-big-care': 'f-busy', 'h-skip': 'a-skip', 'z-bong-tv': 'a-skip', 'h-lie': 'b-pc', 'c-flu': 'c-lunch',
  'm-tax': 'd-yearend', 'h-umbrella': 'd-umbrella', 'h-big-summer': 'h-fridge', 'h-big-loan': 'u-uncle', 'd-quitall': 'r-cram',
}
function subject(id) {
  if (/^[aw]-left-/.test(id)) return 'a-left-out'
  if (id.startsWith('w-')) return id.split('-').slice(0, 2).join('-')
  return similar[id] || id.replace(/^ho-back-/, 'ho-').replace(/^(z-eun-hiker)2$/, '$1')
    .replace(/^(h-flu|h-shoes)-.*$/, '$1').replace(/^(z2-.*)-[1-5]$/, '$1')
}
const topics = (home) => [...new Set(home.direct.map(subject))].slice(0, 10)
function checkStory(row) {
  const { seed, all } = row
  assert.equal(topics(row).length, 10, '초6까지 직접 고른 소재가 부족하다 ' + seed)
  for (const [a, b] of [['s-holiday', 'h-info-1'], ['s-recorder', 'a-recorder']]) {
    assert(!all.some((r) => r.id === a) || !all.some((r) => r.id === b), seed + ' ' + a + ' 다음에 ' + b)
  }
  // 배우자가 대신 고른 날도 석 달 동안은 이미 정한 저녁 약속이 있다.
  for (const care of all.filter((r) => r.id === 'm-sitter')) {
    for (const job of all.filter((r) => r.id === 'h-work-1' || r.id === 'f-leader')) {
      const gap = 4 * (job.t - care.t) + job.w - care.w
      const enough = gap >= 0 ? gap >= 12 : care.t - job.t >= (job.id === 'h-work-1' ? 6 : 3)
      assert(enough, seed + ' 저녁 약속 겹침 ' + JSON.stringify([care, job]))
    }
  }
}
export { inject, play, subject, topics, checkStory }
