// 주차를 묶을 때 앞줄이 화면에서 사라지거나 지난 장면이 남아 있어도 주차와 글이 보이는지 본다.
// node tests/week-lines.mjs         빌드한 결과는 node tests/week-lines.mjs --built
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { launch, serve } from './browser.mjs'

const browser = await launch()
const server = await serve(process.argv.includes('--built') ? resolve('dist') : undefined)
let failures = 0
try {
  for (const width of [390, 810, 811, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: 664 },
      isMobile: width <= 810,
      hasTouch: width <= 810,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(90000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(server.url, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => typeof view !== 'undefined' && view === 'start')
    const results = await page.evaluate(() => {
      s = startFamily({ name: '하람', girl: 1, mom: 1 }, 20260302)
      s.board = planBoard(s, 'balance')
      view = 'game'
      flowView()
      flowClear()
      const a = { text: '지난달 소식', week: '4월 넷째 주', with: false },
        b = { text: '새달 소식', week: '5월 첫째 주', with: true },
        c = { text: '두 번째 소식', week: '5월 둘째 주', with: true }
      const check = (name, lines, narrate = false) => {
        try {
          flow.lines = lines
          showWhy(narrate ? { why: '지난번에 고른 일을 기억한다.' } : null)
          drawLines()
          const labels = Array.from(document.querySelectorAll('#caption .fl-when'), (n) => n.textContent)
          return [name, labels, document.querySelectorAll('#caption .fl-lines li').length]
        } catch (e) {
          return [name, String(e)]
        }
      }
      return [
        check('내레이션', [a, b], true),
        check('자동 진행의 지난 줄', [a, { ...b, with: false }, c]),
        check('지난 줄을 치운 뒤', [b]),
        check('이어서 두 줄', [b, c]),
        check('같은 주', [a, { ...a, with: true }]),
        check('두 주', [a, b]),
        check('빈 주', []),
      ]
    })
    const april = '4월 넷째 주',
      may = '5월 첫째 주',
      later = '5월 둘째 주'
    const want = [
      width <= 810 ? [[], 1] : [[april, may], 2],
      [[may, later], 3],
      [[], 1],
      [[may, later], 2],
      [[], 2],
      [[april, may], 2],
      [[], 0],
    ]
    for (const [i, [name, ...got]] of results.entries()) {
      if (JSON.stringify(got) !== JSON.stringify(want[i])) {
        failures++
        console.error(width, name, JSON.stringify(got), '기대', JSON.stringify(want[i]))
      }
    }
    // 글이 생겼어도 모으는 사이에 큰일이 나면 못 읽었다. 같은 주와 같은 길이로 하나씩 바꿔 본다.
    const kept = await page.evaluate(() => {
      const tick = weekTick
      function next(line, { id = 'h-umbrella', omen = '', season = false } = {}) {
        s.turn = 26
        s.week = season ? 3 : 0
        s.omen = s.pile = null
        s.queue = []
        weekTick = () => {
          if (season) s.turn++
          s.week = season ? 0 : 1
          if (omen) s.omen = { id: omen }
          s.queue.push({ kind: 'story', week: s.week, id })
          return { label: '초5 5월 첫째 주', lines: [{ text: '일요일 저녁', ...line }], slips: [] }
        }
        const b = runWeeks()
        return [b.lines.length, s.pile?.length || 0]
      }
      try {
        const after = { act: 'after', back: '지난봄, 도서관에서 책을 빌렸다' }
        return [
          next({}), next(after), next({ act: 'child', back: '첫봄에 했던 말' }), next({ lucky: true }),
          next(after, { season: true }), next(after, { omen: 'night' }), next(after, { id: 'b-door' }),
          next(after, { id: 'w-night-bad' }), next({ ...after, forkMemory: true }),
        ]
      } finally {
        weekTick = tick
      }
    })
    assert.deepEqual(kept, [[0, 1], [0, 1], ...Array(7).fill([1, 0])])
    const stage = await page.evaluate(() => {
      const idea = { text: '물컵을 젓가락으로 두드렸다.', act: 'child', back: '첫봄에 했던 말', place: 'kitchen', at: weekNo(s) },
        second = { text: '전화가 왔다.', place: 'room', at: weekNo(s) },
        lucky = { text: '당첨!', lucky: true, at: weekNo(s) }
      const seen = [], draw = runScene
      try {
        runScene = (line) => seen.push(line.place)
        showLine(idea)
        showLine({ ...second, with: true })
        showLine(second)
      } finally {
        runScene = draw
      }
      // 한 장에 못 들어가거나 껐다 켠 뒤 남은 줄도 모아 두던 칸으로 다시 떠밀지 않는다.
      s.unsaid = { lines: [{ ...second, why: '혼자 보이는 줄' }, lucky] }
      let done = 0
      showUnsaid(() => done++)
      const pages = []
      for (let i = 0; i < 4 && flow.gate; i++) {
        pages.push(flow.lines.at(-1).text)
        const next = flow.gate.fn
        flowShut()
        next()
      }
      flowClear()
      flow.small = weekNo(s)
      const auto = [second, idea, lucky, { act: 'after', forkMemory: true }].map(autoLine)
      return { seen, pages, done, saved: !!s.unsaid || !!s.pile?.length, auto }
    })
    assert.deepEqual(stage, {
      seen: ['kitchen', 'room'], pages: ['전화가 왔다.', '당첨!'], done: 1, saved: false, auto: [false, true, true, true],
    })
    // 한 줄로 돌아온 작년 선택에 긴 덧말이 붙으면 선택의 이름부터 없어졌다.
    const back = await page.evaluate(() => {
      showLine({
        act: 'after', back: '지난겨울, 버스를 타고 그 학원에 간다',
        text: '버스에서 저녁을 먹는 날이 많던 지우가 배가 자주 아프다고 한다. 병원에서는 밥을 천천히 먹으라고 했다.',
        note: '지우가 요즘 뭐든 해 보겠다고 한다. 이 의욕이 이어지려면 좋아하는 걸 하는 저녁이 일주일에 이틀은 있어야 한다.',
        moved: [['피로', 3], ['현금', -3]],
      })
      const box = $('caption'), label = box.querySelector('.fl-back')
      return [label?.innerText, !!label?.offsetHeight, box.scrollWidth <= box.clientWidth + 2]
    })
    assert.deepEqual(back, ['지난겨울, 버스를 타고 그 학원에 간다', true, true])
    // 초5~중2에는 접은 판에서 대학을 재촉하지 않는다. 펼치면 배치표와 자세한 부탁이 그대로 있다.
    if (width <= 810) {
      await page.setViewportSize({ width, height: width === 390 ? 764 : 915 })
      const notes = await page.evaluate(() => {
        s = startFamily({ name: '지우', girl: 1, mom: 1 }, 20260302)
        s.turn = 31
        s.정보 = 30
        s.board = planBoard(s, 'balance')
        s.history = []
        asks.take(s, 0, [{ key: 'table', who: 'child', need: 60, lv: 2 }])
        view = 'game'
        flowView()
        flowClear()
        const z = structuredClone(s)
        z.bet = { deed: '저녁 먹고 산책' }
        const promise = wayWord(z)
        z.bet = null
        z.history = Array.from({ length: 7 }, (_, i) => ({ turn: 24 + i, board: ['family', 'family'] }))
        const close = wayWord(z)
        z.turn = 61
        const junior = [wayWord(z), ladderStrip(z)]
        setAim(z, 'sci', 'child')
        const aim = [wayWord(z), ladderStrip(z)]
        z.turn = 85
        return { promise, close, junior, aim, high: ladderStrip(z) }
      })
      assert.match(notes.promise, /저녁 먹고 산책/)
      assert.match(notes.close, /가족 저녁/)
      assert.deepEqual(notes.junior, ['', ''])
      assert.match(notes.aim[0], /과학고/)
      assert.match(notes.aim[1], /fr-way/)
      assert.match(notes.high, /fr-rungs/)
      const fold = page.locator('.fp-strip')
      assert.doesNotMatch(await fold.innerText(), /가족 저녁|대학|다섯 과목|서울 상위/)
      // 장면이 막 바뀐 0.5초 안의 손은 앞 장면을 누르던 손으로 보고 받지 않는다(flow.js 의 late).
      await page.waitForFunction(() => performance.now() - flow.since >= 500 * flow.warp)
      await fold.tap()
      await page.waitForSelector('.fp[data-open="true"] .fr-chart .fr-rungs')
      assert.match(await page.locator('.fp-full .fr-goals').innerText(), /가족 저녁/)
    }
    assert.deepEqual(errors, [])
    console.log(width, '화면에서', results.length, '가지 주차 표시, 첫봄 약속과 행운, 큰일 직전의 회상과 이어 보기 확인')
    await page.close()
  }
} finally {
  server.close()
  await browser.close()
}
assert.equal(failures, 0)
