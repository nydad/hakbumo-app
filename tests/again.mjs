// node tests/again.mjs [기기 수] [판 수] [기록 파일]
// 같은 휴대폰에서 아이를 이어 키울 때 초5부터 중2까지 “또 똑같네” 할 일이 얼마나 되는가.
// 여덟 대 넘게 재면 끝에서 한계를 넘었는지 본다.
// 기기마다 새 아이를 이어 키우며, 앞의 아이 때 겪은 사건과 읽은 글, 흐르는 줄, 계절 질문이 다시 나오는지 센다.
// 사건을 줄여서 덜 겹치게 하지 못하도록 한 판에 고르는 일과 흐르는 줄의 수도 같이 본다.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { launch, serve } from './browser.mjs'
import { inject } from './replay-home.mjs'

const [phones = 8, rounds = 3] = process.argv.slice(2, 4).filter((a) => /^\d+$/.test(a)).map(Number),
  file = process.argv.slice(2).find((a) => a.endsWith('.json'))
assert(phones >= 2 && rounds >= 2)

function play({ device, round }) {
  const before = entryTest.lastBook(),
    seed = entryTest.newSeed(before, 20261226 + device * 9703 + round * 15991),
    girl = device % 2
  s = startFamily({ name: ['시우', '하린'][girl], girl, mom: (device >> 1) % 2, diff: [1, 0, 2][device % 3], area: device % 15 }, seed)
  if (before) entryTest.hire(s, entryTest.tradesFor(before)[0].key)
  entryTest.openDay(s)
  s.round = roundOf(s)
  const form = entryTest.taleOf(s, true)
  if (!round) firstSpring.sign(s, form[1].picks[1][0])
  else {
    s.flags.fronted = true
    s.flags.frontVoice = firstSpring.key(s)
    vows.start(s, [])
  }
  // 사건마다 상대와 반친구가 달라진다. 시작할 때의 이름만 가리면 같은 대사도 새 글이 된다.
  const maskHere = () => {
    const names = tell(s, '{아이}|{이름}|{친구}|{친구이름}|{단짝}|{반친구}|{상대}|{셋째}|{이웃}|{이웃이름}|{그애}|{그애이름}')
      .split('|').filter(Boolean).sort((a, b) => b.length - a.length)
    return (text) => names.reduce((x, name) => x.replaceAll(name, '○'), String(text || ''))
  }
  const picked = [], lines = [], asks = [],
    policy = autoPolicy('balance'), original = choose
  try {
    choose = function (z, item, i, by) {
      if (z !== s) return original(...arguments)
      meetStory(item.id)
      const v = openStory(z, item), turn = z.turn, mask = maskHere(),
        o = original(z, item, i, by)
      if (!by && v.picks.filter((p) => !p.why).length > 1)
        picked.push({ id: item.id, turn, text: mask(v.text), say: mask(v.picks.find((p) => p.i === i)?.say), then: mask(o?.then) })
      return o
    }
    for (let k = 0; k < 3000 && !s.end && s.turn < 72; k++) {
      const item = current(s), turn = s.turn
      if (!item) {
        const mask = maskHere()
        for (const l of weekTick(s)?.lines || []) {
          const text = typeof l === 'string' ? l : l.text || l.t
          if (text) lines.push({ turn, text: mask(text) })
        }
      } else {
        // 첫 봄에는 고민 없이 시작한다.
        if (item.kind === 'season' && turn > START) {
          const fork = forks.now(s)
          if (fork) {
            asks.push({ turn, text: maskHere()(fork.ask) })
            // 화면에서는 고민을 고를 때 적는다. 자동으로 정할 때는 적지 않으므로 여기서 적는다.
            meetStory('fork:' + fork.id)
            if (fork.form) lineRead('ask', fork.form)
          }
        }
        autoItem(s, item, policy)
      }
    }
    save()
    return { device, round, seed, turn: s.turn, picked, lines, asks, met: (s.flags.met || []).length }
  } finally {
    choose = original
  }
}

const site = await serve(undefined, inject), browser = await launch(), homes = [], errors = []
try {
  // 기기마다 저장 칸이 따로라서 창을 넷 열어 나눠 키운다.
  await Promise.all([0, 1, 2, 3].map(async (lane) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 740 } }), page = await context.newPage()
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(site.url, { timeout: 120000 })
    await page.waitForFunction(() => typeof autoPolicy === 'function' && typeof entryTest === 'object')
    for (let device = lane; device < phones; device += 4) {
      await page.evaluate(() => localStorage.clear())
      for (let round = 0; round < rounds; round++) homes.push(await page.evaluate(play, { device, round }))
    }
    await context.close()
  }))
} finally {
  await browser.close()
  site.close()
}
assert.deepEqual(errors, [])
if (file) writeFileSync(file, JSON.stringify(homes))

const of = (device, round) => homes.find((h) => h.device === device && h.round === round),
  mean = (list) => list.reduce((n, x) => n + x, 0) / list.length,
  years = [[24, 36, '초5'], [36, 48, '초6'], [48, 60, '중1'], [60, 72, '중2']],
  sums = []
for (let round = 0; round < rounds; round++) {
  const rows = []
  for (let device = 0; device < phones; device++) {
    const now = of(device, round), old = Array.from({ length: round }, (_, r) => of(device, r)),
      had = (key, name) => new Set(old.flatMap((h) => h[key].map(name))),
      ids = had('picked', (e) => e.id), texts = had('picked', (e) => e.id + e.text), says = had('picked', (e) => e.id + e.say),
      lines = had('lines', (l) => l.text), asks = had('asks', (l) => l.text)
    assert.equal(now.turn, 72, '중2 끝까지 못 갔다 ' + now.seed)
    for (const [from, to, year] of years) {
      const at = (x) => x.turn >= from && x.turn < to, e = now.picked.filter(at), l = now.lines.filter(at), a = now.asks.filter(at)
      rows.push({ year, 고른: e.length, 겪은: e.filter((x) => ids.has(x.id)).length, 같은글: e.filter((x) => texts.has(x.id + x.text)).length,
        같은말: e.filter((x) => says.has(x.id + x.say)).length, 줄: l.length, 본줄: l.filter((x) => lines.has(x.text)).length, 질문: a.length, 본질문: a.filter((x) => asks.has(x.text)).length })
    }
  }
  const keys = Object.keys(rows[0]).slice(1)
  for (const [, , year] of years) console.log(round + 1 + '판', year, keys.map((k) => k + ' ' + mean(rows.filter((r) => r.year === year).map((r) => r[k])).toFixed(1)).join(' · '))
  sums.push(Object.fromEntries(keys.map((k) => [k, rows.reduce((n, r) => n + r[k], 0) / phones])))
  console.log(round + 1 + '판 네 해', keys.map((k) => k + ' ' + sums[round][k].toFixed(1)).join(' · '))
}
// 둘째 판과 셋째 판에서 앞에 읽은 글이 다시 나오는 수의 한계. 재 본 값(열여섯 대로 2판 1.4·1.2·0.1, 3판 3.2·4.5·0.3)에 여덟 대로 잴 때의 흔들림만 더했다.
// 덜 겹치게 하려고 사건이나 줄을 줄이는 것도 막는다. 넷째 판부터는 남은 새 글이 적어서 재기만 한다.
if (phones >= 8)
  for (const [round, 글, 줄, 물음] of [[1, 3, 3, 0.75], [2, 5.5, 7, 1]].filter(([r]) => r < rounds)) {
    const now = sums[round], at = round + 1 + '판 '
    assert(now.같은글 <= 글, at + '똑같은 글로 온 사건 ' + now.같은글)
    assert(now.본줄 <= 줄, at + '앞에서 본 흐르는 줄 ' + now.본줄)
    assert(now.본질문 <= 물음, at + '앞에서 본 계절 고민 ' + now.본질문)
    assert(now.고른 >= sums[0].고른 * 0.9 && now.줄 >= sums[0].줄 * 0.93, at + '사건이나 줄이 줄었다 ' + now.고른 + ' ' + now.줄)
  }
