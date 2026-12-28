// 초5 3월부터 중2 2월까지, 생긴 주간 글과 손으로 넘기는 화면에 실제로 실린 글을 한 집씩 맞춘다.
// node tests/early-pages.mjs (6집), node tests/early-pages.mjs --all (108집)
// 계절에는 첫 보기, 아이가 부탁한 방향 우선, 끝 보기를 번갈아 고른다. 나머지는 기본 자동 부모의 답이다.
// --towns는 초5 한 해만 동네마다 모든 난이도와 여섯 부모를 조합해 새 집에서 확인한다.
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'
import { inject } from './replay-home.mjs'

// 같은 집을 고치기 전후로 비교할 수 있게 기존 108집은 그대로 둔다.
function usual(n) {
  return {
    seed: 20261226 + 9703 * n, answer: (n >> 2) % 3, season: n % 3, parent: 'balance', until: 72,
    home: {
      name: ['유진', '진서', '하은', '지우', '도윤', '윤서'][n % 6],
      mom: (n >> 1) % 2, girl: n % 2, diff: Math.floor(n / 3) % 3, area: n % 15,
    },
  }
}

function inEachTown({ areas, levels, ways }) {
  const cases = [], names = ['재원', '은서', '연우', '우진', '시우', '지안', '다은', '지호', '한결', '정우', '지유']
  for (const [p, parent] of ways.entries()) {
    for (let diff = 0; diff < levels; diff++) {
      for (let area = 0; area < areas; area++) {
        const n = cases.length
        cases.push({
          seed: 49731505 + 42793 * n, parent, until: 36,
          answer: (p + diff + 2 * area) % 3, season: (area + p + 2 * diff) % 3,
          home: {
            name: names[(n * 13 + 5) % names.length], mom: (area + p + diff) % 2,
            girl: ((area >> 1) + p + (diff >> 1)) % 2, diff, area,
          },
        })
      }
    }
  }
  return cases
}

function readHome({ seed, home, answer, season, parent, until }) {
  localStorage.clear()
  s = startFamily(home, seed)
  if (s.area !== home.area || s.family.diff !== home.diff) throw Error(seed + ' 시작 조건이 달라졌다')
  entryTest.openDay(s)
  s.round = 1
  firstSpring.sign(s, entryTest.taleOf(s, true)[1].picks[answer][0])
  const policy = autoPolicy(parent), generated = new Map(), read = new Map(), missed = []
  const key = (at, line) => at + '/' + line.text
  const norm = (t) => t.replace(/[\s\u2060]/g, '')
  const count = { 집: 1, 글화면: 0, 첫봄: 0, 행운: 0, 행운을만난집: 0, 회상: 0, 계절: 0, 좋은변화: 0, 아이가해결: 0, 아이장면: 0, 놓친일: 0 }
  // 한 집에 여러 번 몰리면 합계가 늘어도 다른 집은 한참 기다릴 수 있다. 처음 본 때는 한 집에 한 번만 센다.
  let first = Infinity, firstYear = 0
  count.부모가고른일 = 0
  const found = (turn) => {
    first = Math.min(first, turn)
    if (turn < 36) firstYear++
  }
  const kinds = { 제안: [], 행운: [], 스스로: [] }
  const lucky = feedLines.filter((r) => r.lucky)
  // 작은 일을 건너뛰는지까지 실제 화면으로 확인한다. 다음 일을 여는 것만 바깥 반복문에 맡긴다.
  function passPage(q, way) {
    const turn = s.turn
    const call = arrive, go = runWeek, what = norm(tell(s, way.what))
    childAnswer = ''
    try {
      arrive = runWeek = () => {}
      flowClear()
      $('week').innerHTML = weekStrip(s.board)
      passing(q, way)
      const seen = []
      for (let i = 0; flow.gate && i < 3; i++) {
        const box = $('caption')
        if (box.offsetHeight) seen.push(norm(box.textContent))
        const next = flow.gate.fn
        flowShut()
        next()
      }
      if (flow.gate || s.unsaid) throw Error('넘기지 못한 작은 일 ' + q.id)
      if (way.who !== 'child') return
      const text = norm(childAnswer || '')
      if (!seen.length) {
        count.놓친일++
        missed.push('수첩에만 남은 아이의 답 ' + q.id + ' ' + text)
      } else if (!text || seen.filter((p) => p.includes(text)).length !== 1 || !seen.some((p) => p.includes(what))) {
        missed.push('아이의 답 ' + q.id + ' ' + text + ' / ' + what + ' / ' + seen.join(','))
      } else {
        count.아이장면++
        kinds.스스로.push(q.id)
        found(turn)
      }
    } finally {
      arrive = call
      runWeek = go
      flowClear()
    }
  }
  let childAnswer = ''
  const tick = weekTick, pick = choose
  globalThis.replaySeason = ['first', 'wish', 'last'][season]
  try {
    choose = (z, item, i, by) => {
      if (z === s) meetStory(item.id)
      const r = pick(z, item, i, by)
      if (z === s && by == null && r) count.부모가고른일++
      if (z === s && by === 'child' && r) {
        count.아이가해결++
        childAnswer = r.then
      }
      return r
    }
    weekTick = (z) => {
      const at = weekNo(z), b = tick(z)
      if (z === s) for (const l of b.lines) if (l.back || l.lucky) {
        if (generated.has(key(at, l))) missed.push('같은 주에 두 번 생긴 글 ' + key(at, l))
        generated.set(key(at, l), { line: l, at })
      }
      return b
    }
    for (let i = 0; i < 3600 && s.turn < until && !s.end; i++) {
      const q = current(s)
      if (q?.kind === 'season') {
        seasonView(q)
        if (s.queue.includes(q)) s.queue.splice(s.queue.indexOf(q), 1)
      } else if (q) {
        const way = q.kind === 'story' && passNow(q)
        if (way) passPage(q, way)
        else autoItem(s, q, policy)
      } else {
        if (!tapOn()) throw Error('손으로 넘기기 설정이 풀렸다')
        const beat = runWeeks()
        if (!beat.lines.length) continue
        if (!count.글화면) {
          view = 'game'
          flowView()
          flowClear()
        }
        $('week').innerHTML = weekStrip(s.board)
        $('stamp').innerHTML = ''
        showWhy(null)
        s.unsaid = { label: beat.label, lines: [...beat.lines] }
        flow.lines = []
        let done = false
        const slip = beat.slips[0]
        playScene(beat.lines, () => { done = true }, { slip: slip && !slip.small &&
          (['exam', 'report', 'height', 'month'].includes(slip.kind) || (slip.kind === 'note' && !slip.diary)) ? slip : null })
        // 기다리는 시간만 건너뛴다. 한 장에 못 넣어서 다음 장으로 넘어간 글도 다시 기다린다.
        for (let step = 0; !done && step < 60; step++) {
          if (flow.scene) {
            flow.scene()
            continue
          }
          count.글화면++
          const rows = $('caption').querySelectorAll('.fl-lines > li')
          flow.lines.forEach((l, j) => {
            if (!l.back && !l.lucky) return
            const row = rows[j], id = key(l.at, l)
            if (!row?.offsetHeight || !norm(row.textContent).includes(norm(l.text)) ||
                (l.back && !row.querySelector('.fl-back')?.offsetHeight)) missed.push('글칸: ' + id)
            read.set(id, (read.get(id) || 0) + 1)
          })
          const next = flow.gate.fn
          flowShut()
          next()
        }
        flowClear()
        if (!done || s.unsaid) throw Error('넘기지 못한 주 ' + beat.label)
      }
    }
    if (s.turn !== until) throw Error(seed + ' 진행이 멎었다')
    let lastLucky = -Infinity
    for (const [id, { line, at }] of generated) {
      if (read.get(id) !== 1) missed.push('나온 횟수 ' + (read.get(id) || 0) + ': ' + id)
      const turn = Math.floor(at / 4)
      if (line.lucky) {
        if (at - lastLucky < 36) missed.push('행운 간격 ' + (at - lastLucky) + '주: ' + id)
        lastLucky = at
        const i = lucky.findIndex((r) => tell(s, r.t) === line.text)
        if (i < 0 || kinds.행운.includes(i)) missed.push('원문이 없거나 한 집에 또 온 행운 ' + id)
        kinds.행운.push(i)
        count.행운++
        found(turn)
      }
      if (line.back) count.회상++
      if (line.act === 'child' && line.back?.startsWith('첫봄에 했던 말')) {
        if (!s.flags.springIdea || !line.back.includes(s.flags.springIdea)) missed.push('제안과 다른 첫봄 회상 ' + id)
        kinds.제안.push(line.back)
        count.첫봄++
        found(turn)
      }
      if (line.act === 'after' && /^지난(봄|여름|가을|겨울),/.test(line.back)) {
        count.계절++
        const change = line.moved.map(([k, x]) => ['피로', '스트레스', '짜증', '예민', '빚'].includes(k) ? -x : x)
        if (change.some((x) => x > 0) && change.every((x) => x >= 0)) {
          count.좋은변화++
          found(turn)
        }
      }
    }
    count.행운을만난집 = Number(count.행운 > 0)
    count.아이가해결한집 = Number(count.아이가해결 > 0)
    count.첫봄안에만난집 = Number(first < 27)
    count.첫여름안에만난집 = Number(first < 30)
    count.첫해안에만난집 = Number(first < 36)
    count.첫해두번이상만난집 = Number(firstYear >= 2)
    return { seed, count, missed, kinds }
  } finally {
    weekTick = tick
    choose = pick
    delete globalThis.replaySeason
  }
}

const byTown = process.argv.includes('--towns')
const site = await serve(undefined, inject), browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 744 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  const errors = [], sum = {}, kinds = { 제안: new Set(), 행운: new Set(), 스스로: new Set() }
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(site.url)
  await page.waitForFunction(() => typeof entryTest === 'object' && typeof autoPolicy === 'function')
  const homes = byTown
    ? inEachTown(await page.evaluate(() => ({ areas: towns.length, levels: presets.length, ways: autoWays.map((w) => w.key) })))
    : Array.from({ length: process.argv.includes('--all') ? 108 : 6 }, (_, n) => usual(n))
  for (const [n, home] of homes.entries()) {
    const r = await page.evaluate(readHome, home)
    for (const [k, v] of Object.entries(r.count)) sum[k] = (sum[k] || 0) + v
    for (const [k, lines] of Object.entries(r.kinds)) for (const line of lines) kinds[k].add(line)
    errors.push(...r.missed.map((t) => r.seed + ' ' + t))
    if ((n + 1) % 12 === 0 || n === 5) console.log(n + 1, '판, 아이가 해결하고 읽은 일', sum.아이장면 + '/' + sum.아이가해결, '빠지거나 겹친 일', errors.length)
  }
  console.log(byTown ? '동네별 초5' : '초5~중2', sum)
  assert.equal(sum.집, homes.length)
  console.log('서로 다른 장면 수', Object.fromEntries(Object.entries(kinds).map(([key, set]) => [key, set.size])))
  assert(sum.첫봄 && sum.행운 && sum.회상 && sum.계절 && sum.아이가해결)
  assert.deepEqual(errors, [])
  assert.equal(sum.아이장면, sum.아이가해결)
} finally {
  await browser.close()
  site.close()
}
