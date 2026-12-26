// 톡 알림과 메뉴·수첩에서 여는 대화 창. 실제 터치와 키보드로 고르고, 그 주의 자동 저장도 다시 읽는다.
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'

const site = await serve(process.argv[2]), browser = await launch()
try {
  for (const [width, height] of [[390, 664], [320, 510], [1280, 800], [740, 360], [812, 678]]) {
    const phone = width <= 810, errors = []
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone, reducedMotion: width === 390 ? 'no-preference' : 'reduce' })
    page.setDefaultTimeout(30000)
    page.on('pageerror', (e) => errors.push(e.message))
    const press = async (selector, i = 0) => {
      const button = page.locator(selector).nth(i)
      await button.waitFor({ state: 'visible' })
      await page.waitForTimeout(300)
      if (phone) await button.tap()
      else { await button.focus(); await page.keyboard.press('Enter') }
      assert.deepEqual(errors, [])
    }
    const verify = async (label) => {
      await page.waitForTimeout(130)
      const report = await page.evaluate(() => {
        const list = document.querySelector('.bz-talk'), pop = $('pop'), rect = pop.getBoundingClientRect()
        return {
          fits: pop.scrollWidth <= pop.clientWidth + 2 && pop.scrollHeight <= pop.clientHeight + 3 &&
            rect.top >= -1 && rect.bottom <= innerHeight + 1 && list.scrollWidth <= list.clientWidth + 1,
          gap: list.scrollHeight - list.clientHeight - list.scrollTop,
          face: !!list.querySelector('.bz-face'),
          sizes: [pop.clientWidth, pop.scrollWidth, pop.clientHeight, pop.scrollHeight],
          text: list.innerText,
        }
      })
      assert(report.fits && report.face && report.gap < 3, label + ' ' + JSON.stringify(report))
      assert.doesNotMatch(report.text, /[{}]|undefined|NaN/)
      return report.text
    }
    const state = () => page.evaluate(() => {
      const z = read(slot), r = z.buzz.at(-1)
      return { trust: z.신뢰, week: weekNo(z), back: r.back, follow: r.follow, said: r.said.length }
    })
    try {
      await page.goto(site.url)
      await page.evaluate(() => {
        s = startFamily({ name: '지우', mom: 0, girl: 1 }, 52)
        view = 'game'
        Object.assign(s, { turn: 64, week: 2, queue: [], board: ['academy:0', ...Array(6).fill('rest')], buzz: [], hush: 0, buzzAt: 0, 신뢰: 78 })
        s.flags.phone = true
        const bank = [...buzzTalks]
        for (const id of ['mara', 'short', 'unsend', 'pour']) {
          buzzTalks.splice(0, buzzTalks.length, bank.find((t) => t.id === id))
          s.buzzAt = 0
          const row = buzz.week(s)
          if (row?.id !== id) throw Error('문자가 오지 않음 ' + id)
          if (id !== 'pour') {
            buzz.reply(s, row, id === 'unsend' ? 2 : 0)
            if (id === 'unsend') buzz.follow(s, row, 0)
          }
        }
        buzzTalks.splice(0, buzzTalks.length, ...bank)
        flowView()
        flowClear()
        buzzbox.arrive(s.buzz.at(-1))
      })
      await press('#buzz-note button')
      assert.match(await verify('첫 화면'), /삭제된 메시지/)
      const a = await state()
      assert.equal(a.back, null)
      await press('.bz-picks button')
      if (width === 390) {
        assert(await page.locator('.bz-typing').count())
        assert(!await page.locator('.bz-picks button').first().isVisible())
      }
      await page.locator('.bz-stop').waitFor({ state: 'visible' })
      assert.match(await verify('아이의 답'), /아는 척하지 마/)
      const b = await state()
      assert.equal(b.back, 0)
      assert(b.trust > a.trust && b.week === a.week)
      assert.equal(await page.locator('#buzz-spot button').count(), 0)
      await press('.bz-stop')
      await page.waitForTimeout(360)
      await page.evaluate(() => { s = read(slot); buzzbox.open() })
      await press('.bz-picks button', 1)
      await page.locator('.bz-foot .wide').waitFor({ state: 'visible' })
      const c = await state()
      assert.match(await verify('이어 보내기'), /혹시 저 아세요\?[\s\S]*그건 더 하지 마/)
      assert.equal(c.follow, 1)
      assert.equal(c.said, b.said + 3)
      assert.equal(c.trust, b.trust)
      assert.equal(c.week, b.week)
      await press('.bz-foot .wide')
      await page.waitForTimeout(340)
      await page.evaluate(() => { s = read(slot); buzzbox.open() })
      assert.equal(await page.locator('.bz-picks button').count(), 0)
      assert.match(await verify('지난 답'), /그건 더 하지 마/)
      await press('.bz-more')
      assert.equal(await page.locator('.bz-talk section').count(), 4)
      assert.equal(await page.locator('.bz-talk figure .photo').count(), 1)
      await press('#pop .space .icon')
      assert.deepEqual(errors, [])
      console.log('○ ' + width + '×' + height + ' 알림, 답장, 입력 중, 다시 열어 한마디 더, 효과 한 번, 기록과 사진')
    } finally {
      await page.close()
    }
  }
} finally {
  await browser.close()
  site.close()
}
