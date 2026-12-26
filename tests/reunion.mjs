// 아침에 직접 고른 도시락 가방으로 아이를 찾고, 졸업 앨범에서 아이가 기억하는 그날을 읽는다.
// node tests/reunion.mjs [빌드한 게임이 있는 폴더]
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'

const server = await serve(process.argv[2])
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.url)
  const initial = await page.evaluate(() => {
    s = startFamily({ name: '한결', mom: 0, girl: 1 }, 20260302)
    fastForward(s, 116)
    return s
  })
  const button = (name) => page.locator('#paper button').filter({ hasText: name })
  const kids = page.locator('#paper .mini-kid')
  const names = ['초록 체크', '파란 줄무늬', '노란 하트']
  const endings = new Set()
  for (const [bag, name] of names.entries()) {
    let previous
    for (const met of ['first', 'other', 'tug']) {
      for (const again of [false, true]) {
        await page.evaluate(({ initial, previous }) => {
          setClose()
          view = 'game'
          s = initial
          s.turn = previous ? 128 : 116
          s.week = 2
          s.unread = null
          if (previous) s.flags.examDay = previous
          else delete s.flags.examDay
          const item = { kind: 'exam', week: 2, day: { at: 'bag', place: 0 } }
          s.queue = [item]
          examView(item)
        }, { initial, previous: again ? previous : null })
        await page.locator('#paper .mini-bags button').filter({ hasText: name }).click()
        await button('말없이 손을 흔든다').click()
        // 낮에 기다리는 부분만 건너뛴다. 아침에 고른 가방이 저장돼 있어야 한다.
        await page.evaluate(() => {
          const item = s.queue[0]
          item.day = JSON.parse(localStorage.getItem(slot)).queue[0].day
          item.day.at = 'meet'
          examView(item)
        })
        const mine = page.locator(`#paper .mini-kid[aria-label="${name} 가방을 든 아이"]`)
        for (let group = 0; group < 3 && !(await mine.count()); group++) await button('여기에는 없다').click()
        assert.equal(await mine.count(), 1)
        // 앞줄 그림의 투명한 가장자리가 뒷줄 아이의 얼굴이나 가방을 덮으면 엉뚱한 아이를 부르게 된다.
        const reachable = await kids.evaluateAll((list) => list.map((child) => {
          const hit = (el) => {
            const { x, y, width, height } = el.getBoundingClientRect()
            return document.elementFromPoint(x + width / 2, y + height / 2)?.closest('.mini-kid') === child
          }
          return hit(child) && hit(child.querySelector('.mini-held'))
        }))
        assert.deepEqual(reachable, [true, true, true, true])
        if (met === 'other') await page.locator(`#paper .mini-kid:not([aria-label^="${name}"])`).first().click()
        if (met === 'tug') await button('여기에는 없다').click()
        else if (met === 'first') {
          const { x, y, width, height } = await mine.locator('.mini-held').boundingBox()
          await page.touchscreen.tap(x + width / 2, y + height / 2)
        } else await mine.click()
        assert.equal(await kids.count(), 4)
        assert.equal(await page.locator('.mini-kid:enabled').count(), 0)
        if (met !== 'tug') assert.equal(await mine.evaluate((n) => getComputedStyle(n).opacity), '1')
        await button('나란히 걷는다').click()
        await button('말없이 가방을 받아 든다').click()
        const { day, line, album } = await page.evaluate(() => {
          const z = mendSave(JSON.parse(JSON.stringify(s)))
          z.turn = s.turn === 116 ? 119 : 131
          const record = moments.mendEnd(JSON.parse(JSON.stringify(epilogue(z, -1))))
          const paper = document.createElement('div')
          paper.innerHTML = endingBook(record)
          return { day: z.flags.examDay, line: record.credits.reunion, album: paper.textContent.includes(record.credits.reunion) }
        })
        assert.deepEqual(day.reunion, { bag, met })
        if (again) assert.deepEqual(day.previous.reunion, previous.reunion)
        else previous = day
        assert.equal(line.includes('두 번 다 ' + name), again)
        assert(line.includes(name) && album, line)
        endings.add(line)
        console.log('○', again ? '재수' : '고3', name, line)
      }
    }
  }
  assert.equal(endings.size, 18)
  assert.deepEqual(errors, [])
  console.log('수능 날 아이 찾기와 졸업 앨범 18건 통과')
} finally {
  await browser.close()
  server.close()
}
