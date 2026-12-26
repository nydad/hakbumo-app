// 자동 플레이 도중 부모가 맡기거나 다시 손으로 고른 일. 화면에서 누른 모습 그대로 기록에 남는지 본다.
//   node tests/ownership.mjs [빌드한 게임 폴더]
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'
const server = await serve(process.argv[2])
const browser = await launch()
const errors = []
async function visit(width, kind, action) {
  const phone = width === 390, mode = kind === 'season' ? 'mine' : action === 'rush' ? 'big' : 'all'
  const page = await browser.newPage({ viewport: { width, height: phone ? 664 : 800 }, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce' })
  page.setDefaultTimeout(90000)
  page.on('pageerror', (err) => errors.push(err.message))
  const press = async (selector) => {
    const el = page.locator(selector).first()
    if (phone) await el.tap()
    else await el.click()
  }
  try {
    await page.addInitScript((mode) => {
      localStorage.setItem('hakbumo-auto', JSON.stringify({ on: true, mode, way: 'balance', from: null }))
    }, mode)
    await page.goto(server.url)
    await page.waitForFunction(() => typeof autoFresh === 'function' && view === 'start' && auto.on)
    await page.evaluate(({ kind, mode }) => {
      s = startFamily({ name: '한결', mom: 0, girl: 1 }, 3)
      s.flags.vowed = []
      while (current(s)?.kind !== 'season') current(s) ? autoItem(s, current(s), autoPolicy('balance')) : weekTick(s)
      if (kind === 'story') {
        s.turn = 34
        s.week = 0
        s.queue = [{ kind: 'story', id: 'ho-back-r-desk', week: 0 }]
        s.flags.springPick = 0
        s.flags.first ||= { turn: 24, skill: skills.map((k) => s[k]) }
      }
      view = 'game'
      flow.speed = mode === 'all' ? 0 : 3
      render()
    }, { kind, mode })
    if (kind === 'season') {
      await page.getByRole('button', { name: '여기도 맡길게' }).waitFor()
      if (action === 'hand') {
        await press('[data-sn="dir"][data-key="balance"]')
        if (phone) await press('#under .sn-main')
        await press('[data-sn="role"][data-key="near"]')
        if (phone) await press('#under .sn-main')
        await press('.sn-main:visible')
      } else await press('.au-take')
      await page.waitForFunction(() => s.since && s.seasonAt === s.turn)
      const got = await page.evaluate(() => {
        const z = structuredClone(s)
        const first = z.turn
        for (let n = 0; n < 50 && !z.history.some((h) => h.turn === first); n++) {
          const item = current(z)
          if (item && item.kind !== 'season') autoItem(z, item, autoPolicy('balance'))
          else if (item) z.queue.shift()
          else weekTick(z)
        }
        const h = z.history.find((h) => h.turn === first)
        return { since: !!s.since.auto, planned: h ? !!h.auto : null, role: s.role, auto: auto.on }
      })
      console.log(width, mode, kind, action, got)
      assert.equal(got.since, action !== 'hand')
      assert.equal(got.planned, action !== 'hand')
      assert(got.auto)
      if (action === 'hand') assert.equal(got.role, 'near')
    } else {
      if (action === 'hand') {
        await page.getByRole('button', { name: '내가 고를게' }).click()
        await press('#under .fl-pick:not([disabled])')
      }
      await page.waitForFunction(() => s.flags.first?.spring)
      const got = await page.evaluate(() => {
        const z = moments.mend(mendSave(JSON.parse(JSON.stringify(s))))
        const first = z.flags.first
        return {
          pick: first.spring, automatic: !!first.springAuto, auto: auto.on,
          recorded: (z.familyDays || []).some((r) => r.id === 'ho-back-r-desk'),
          echo: afterYears.echo(z, false)?.say || '',
        }
      })
      console.log(width, mode, kind, action, got)
      assert.equal(got.pick[0], 'r-desk')
      assert(got.auto)
      assert.equal(got.automatic, action !== 'hand')
      assert.equal(got.recorded, action === 'hand')
      assert.equal(!!got.echo, action === 'hand')
    }
  } catch (error) {
    console.error(width, mode, kind, action, await page.evaluate(() => ({view, step: flow.step, turn: s?.turn, body: document.body.innerText.slice(-440)})).catch(() => ''))
    errors.push(error.message.slice(0, 360))
  } finally {
    await page.close()
  }
}
try {
  for (const width of [390, 1280]) {
    for (const action of ['hand', 'auto']) await visit(width, 'season', action)
    for (const action of ['hand', 'auto', 'rush']) await visit(width, 'story', action)
  }
  assert.deepEqual(errors, [])
  console.log('자동 도중 직접 정한 계절과 대답, 다시 맡긴 일과 큰일만 보기 10건 통과')
} finally {
  await browser.close()
  server.close()
}
