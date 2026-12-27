// 부모가 이번에만 할 일. 고르는 창을 열지 않아도 계절이 시작되는지는 season.mjs 에서 확인한다.
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'

const site = await serve(process.argv[2]), browser = await launch()
try {
  for (const [width, height] of [[390, 664], [1280, 800], [320, 510], [812, 678]]) {
    const phone = width <= 810, errors = []
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone, reducedMotion: 'reduce' })
    page.setDefaultTimeout(45000)
    page.on('pageerror', (e) => errors.push(e.message))
    const press = async (sel) => {
      const b = page.locator(sel + ':visible').first()
      await b.scrollIntoViewIfNeeded()
      if (phone) await b.tap()
      else await b.click()
      await page.waitForTimeout(520)
      assert.deepEqual(errors, [])
    }
    const more = (kind) => press('[data-sn=how][data-key=' + kind + ']')
    const next = () => press('[data-sn=main]')
    const check = () => page.evaluate(() => {
      const cash = [s.현금, s.신뢰, s.체력, s.열정]
      const after = s.after?.filter((a) => a.id.startsWith('only-parent-')) || []
      return { cash, after: after.length, day: s.since?.parentDay || '', saved: read(slot)?.queue?.find((q) => q.kind === 'season')?.pick?.parentDay || '' }
    })
    try {
      await page.goto(site.url)
      await page.evaluate(() => {
        s = startFamily({ name: '한결', girl: 1, mom: 0 }, 3)
        s.flags.vowed = []
        while (current(s)?.kind !== 'season') current(s) ? autoItem(s, current(s), autoPolicy('balance')) : weekTick(s)
        view = 'game'
        render()
      })
      await page.waitForTimeout(720)
      const before = await check()
      await press('[data-sn=dir][data-key=balance]')
      await more('dir')
      assert.equal(await page.locator('.sn-preview li').count(), 7)
      const week = await page.locator('.sn-preview li').allTextContents()
      await press('#pop .space .icon')
      if (phone) await next()
      await press('[data-sn=role][data-key=near]')
      await more('role')
      const detail = await page.locator('.sn-detail').innerText()
      assert.match(detail, /동네 한 바퀴/)
      assert.match(detail, /내 체력/)
      const out = week.filter((t) => /학원|현장|스터디/.test(t)).map((t) => t[0]).join('·')
      if (out) assert(detail.includes(out), out + ' ' + detail)
      assert.equal(await page.locator('.sn-options .sn-extra').count(), 3)
      assert(await page.evaluate(() => $('pop').scrollWidth <= $('pop').clientWidth + 1))
      await press('[data-sn=parentDay][data-key=walk]')
      assert.deepEqual(await check(), { ...before, saved: 'walk' })
      // 고르던 중에 저장한 집을 다시 읽은 뒤에도 선택을 바꾸거나 지울 수 있다.
      await page.evaluate(() => { s = read(slot); view = 'game'; render() })
      await page.waitForTimeout(650)
      await more('role')
      assert.equal(await page.locator('.sn-extra[aria-pressed=true]').getAttribute('data-key'), 'walk')
      await press('.sn-default')
      assert.deepEqual(await check(), before)
      await more('role')
      await press('[data-sn=parentDay][data-key=walk]')
      await press('[data-sn=role][data-key=work]')
      await more('role')
      assert.equal(await page.locator('.sn-extra[aria-pressed=true]').getAttribute('data-key'), '')
      await press('[data-sn=parentDay][data-key=stop]')
      assert.deepEqual(await check(), { ...before, saved: 'stop' })
      if (phone) await next()
      await next()
      const confirmed = await check()
      assert.equal(confirmed.day, 'stop')
      assert.equal(confirmed.after, 1)
      assert(await page.evaluate(() => s.role === 'work' && s.seasonAt === s.turn))
      await press('[data-sn=redo]')
      assert.deepEqual(await check(), { ...before, saved: 'stop' })
      if (phone) await next()
      await press('[data-sn=role][data-key=near]')
      if (phone) await next()
      await next()
      const basic = await check()
      assert(!basic.after && !basic.day && !basic.saved)
      // 고2 봄. 한정 카드에 자리를 내준 '골고루'가 적자 고민의 첫 답이다.
      const displaced = await page.evaluate(() => {
        s = startFamily({ name: '민준' }, 1)
        Object.assign(s, { turn: 96, week: 0, dir: 'like', role: 'near', 현금: -62, wishDir: 'easy', queue: [{ kind: 'season', week: 0 }] })
        s.since = { ...snapshot(s), turn: 93 }
        s.door = [{ y: 8, way: 'near', neat: true }] // 3월 2일 현관은 벌써 봤다
        s.flags.vowed = []
        s.board = planBoard(s, 'like')
        const rows = seasonDirs(s), pick = forks.now(s, rows.filter((d) => d.only)).picks[0]
        view = 'game'
        render()
        return !pick.only && !rows.some((d) => d.key === pick.dir)
      })
      assert(displaced)
      await page.waitForTimeout(720)
      await press('.sf-pick')
      assert.equal(await page.locator('.sf-week .sm-days > *').count(), 7)
      assert.doesNotMatch(await page.locator('.sf-gist').innerText(), /NaN|undefined/)
      // 여름부터는 고민에 답한 뒤에도 같은 창이 열리고, 닫았다 열어도 고른 답과 일정을 보존한다.
      await page.evaluate(() => {
        s = startFamily({ name: '민준' }, 11)
        s.flags.vowed = []
        while (!(current(s)?.kind === 'season' && s.turn >= 27))
          current(s) ? autoItem(s, current(s), autoPolicy('balance')) : weekTick(s)
        view = 'game'
        render()
      })
      await page.waitForTimeout(740)
      await press('.sf-pick')
      const title = await page.locator('.sf-gist h1').textContent()
      await press('.sf-how')
      const key = await page.locator('[data-sn=parentDay]').first().getAttribute('data-key')
      await press('[data-sn=parentDay]')
      assert.equal((await check()).saved, key)
      await page.evaluate(() => { s = read(slot); view = 'game'; render() })
      await page.waitForTimeout(700)
      assert.equal(await page.locator('.sf-gist h1').textContent(), title)
      assert.match(await page.locator('.sf-how').innerText(), /✓/)
      await press('[data-sn=unfork]')
      assert.equal((await check()).saved, '')
      await press('.sf-pick')
      await press('.sf-how')
      await press('[data-sn=parentDay]')
      await next()
      assert.equal(await page.evaluate((key) => s.since.parentDay === key && s.after.filter((x) => x.id === 'only-parent-' + key).length === 1, key), true)
      assert.deepEqual(errors, [])
      console.log('○ ' + width + '×' + height + ' 일주일 보기, 부모 선택, 저장, 해제, 다른 일, 시작, 되돌리기, 다음 계절 고민')
    } finally {
      await page.close()
    }
  }
} finally {
  await browser.close()
  site.close()
}

