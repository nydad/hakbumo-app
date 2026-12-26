// node tests/replay.mjs [첫 집 수] [그중 세 집을 연이어 키울 기기 수]
// 이름·동네·처음 건넨 말이 같아도 나중에 서로 다른 이야기를 꺼낼 수 있는가.
// 실제 시작 화면과 계절 보기에서 읽을 수 있는 선택을 수집한다. 나머지 진행은 자동이다.
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'

const fresh = Number(process.argv[2] || 32), phones = Number(process.argv[3] || 8)
assert(Number.isInteger(fresh) && fresh >= 24 && Number.isInteger(phones) && phones >= 6 && phones <= fresh)
function inject(path, code) {
  if (path.endsWith('/screen/start.js')) return code.replace('const startKit = { fresh:', 'globalThis.entryTest = {openDay, taleOf, hire, tradesFor, lastBook, newSeed}; const startKit = { fresh:')
  if (!path.endsWith('/screen/season.js')) return code
  // 자동으로 한 해를 넘기면 사람에게만 보이는 고민과 지나친 카드 기록이 빠진다.
  // 화면과 같이 보이는 카드만 기록하고, 아이가 바란 쪽이 있으면 그 보기를 고른다.
  return code.replace('if (openFork()) return', `if (globalThis.replaySeason) {
    const cards = onceCards(), fork = letsFork() ? forks.now(s, cards) : null
    const seen = (fork ? fork.picks.filter((p) => p.only) : cards).map((c) => c.only.key)
    const p = fork && (fork.picks.find((choice) => choice.dir === s.wishDir) || fork.picks[0])
    const dir = p ? p.dir : s.wishDir
    const board = p ? forkBoard(p) : boardOf(dir, '')
    const hid = cards.map((c) => c.only.key).filter((k) => !seen.includes(k))
    const event = { t: s.turn, id: fork?.id, ask: fork?.ask, seen, choices: fork?.picks.map((choice) => choice.name) || [] }
    setSeason(s, { dir, board, hid, role: p?.role || 'near', once: p?.only?.key || '', hobby: p?.only ? 0 : hobbyIn(board) })
    if (fork) forks.take(s, fork, p)
    return event
  }
  if (openFork()) return`)
}
function play({ device, round, through }) {
  const base = 20261226 + device * 9703 + round * 15991
  const before = entryTest.lastBook(), seed = entryTest.newSeed(before, base)
  s = startFamily({ name: '하린', girl: 1, mom: 1, diff: 1, area: 0 }, seed)
  if (before) entryTest.hire(s, entryTest.tradesFor(before)[0].key)
  entryTest.openDay(s)
  s.round = roundOf(s)
  if (s.round !== round + 1) throw Error('새 집 기록 누락 ' + seed)
  const form = entryTest.taleOf(s, true), answer = form[1].picks[1]
  if (!round) firstSpring.sign(s, answer[0])
  const readings = [], visits = [], policy = autoPolicy('balance')
  const kid = { voice: firstSpring.key(s), affinity: s.affinity, temper: s.temper, reply: answer[1] }
  const original = choose
  try {
    globalThis.replaySeason = true
    choose = function (z, item, i, by) {
      if (z !== s) return original(...arguments)
      meetStory(item.id)
      if (by || z.turn >= 48 || readings.length >= 10) return original(...arguments)
      const v = openStory(z, item)
      const out = original(...arguments)
      if (out && v.picks.length > 1) readings.push({ id: item.id, text: v.text, say: v.picks.find((p) => p.i === i)?.say, then: out.then })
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
    return { seed, kid, readings, visits: visits.filter((v) => v.t > 24 && v.t < 48) }
  } finally {
    choose = original
    delete globalThis.replaySeason
  }
}
const site = await serve(undefined, inject), browser = await launch(), first = [], adjacent = [], errors = []
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 740 } })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(site.url)
  await page.waitForFunction(() => typeof autoPolicy === 'function' && typeof keepRecord === 'function' && typeof entryTest === 'object')
  for (let device = 0; device < fresh; device++) {
    await page.evaluate(() => localStorage.clear())
    let prev
    for (let round = 0; round < (device < phones ? 3 : 1); round++) {
      const row = await page.evaluate(play, { device, round, through: device < phones })
      const { seed, readings, visits } = row
      assert.equal(readings.length, 10, '직접 고를 이야기 부족 ' + seed)
      assert.equal(visits.length, 7, '초등 계절 누락 ' + seed)
      for (const v of visits) {
        const where = [seed, v.t, v.id].join('/')
        assert(v.id && v.ask && v.choices.length >= 2, where)
        assert.equal(new Set(v.choices).size, v.choices.length, '같은 보기 ' + where)
        assert.doesNotMatch([v.ask, ...v.choices].join(' '), /[{}]|undefined|NaN/, where)
      }
      for (const r of readings) assert(r.text && r.say && r.then, seed + '/' + r.id)
      if (prev) {
        assert.notEqual(row.kid.voice, prev.kid.voice)
        const diff = Object.keys(row.kid.temper).filter((k) => row.kid.temper[k] !== prev.kid.temper[k])
        assert(diff.length >= 4, '같은 기기의 다음 아이 ' + seed)
        adjacent.push([prev, row])
      } else first.push(row)
      prev = row
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  site.close()
}

// 이어지는 장면들도 같은 사건 번호로 있으면 모두 겹친 것으로 센다. 문장까지 같은지도 따로 본다.
const pairs = first.flatMap((one, i) => first.slice(i + 1).map((two) => [one, two]))
const events = (v) => v.readings.map((r) => r.id)
const words = (v) => v.readings.map((r) => JSON.stringify([r.text, r.say, r.then]))
const turns = (v) => v.visits.map((r) => r.id)
function compare(name, rows, list, limit) {
  const hits = rows.map(([one, two]) => {
    const seen = new Set(list(one))
    return list(two).filter((id) => seen.has(id)).length
  })
  const avg = hits.reduce((n, x) => n + x, 0) / hits.length
  console.log(name, rows.length + '쌍', '평균', avg.toFixed(2), '최대', Math.max(...hits), '5개 이상', hits.filter((x) => x >= 5).length + '쌍')
  assert(avg < limit, name + ' 겹침이 너무 잦다')
}
const total = (key) => new Set(first.map(key)).size
const dreams = total((v) => v.kid.voice), openings = total((v) => events(v)[0])
console.log('첫 집', fresh + '곳에서', '아이 첫마디', dreams + '가지', '첫 선택 사건', openings + '가지')
assert(dreams >= 6 && total((v) => v.kid.reply) >= 6)
assert(openings >= 8)
compare('다른 기기, 직접 고른 첫 열 장면', pairs, events, 2.5)
compare('다른 기기, 대사와 대답과 결과가 같은 장면', pairs, words, 1.3)
compare('다른 기기, 초등의 일곱 계절', pairs, turns, 3.1)
compare('같은 기기의 다음 집, 첫 열 장면', adjacent, events, 1.4)
compare('같은 기기의 다음 집, 초등의 일곱 계절', adjacent, turns, 2.2)

