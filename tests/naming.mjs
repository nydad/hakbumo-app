// 첫 화면에서 이름을 짓고 시작하기까지. node tests/naming.mjs
import { check, done, phone } from './phone.mjs'
for (const [name, size] of [['휴대폰', { width: 390, height: 780 }], ['PC', { width: 1280, height: 800 }]]) {
  const { page, errors, context } = await phone(name, { app: false, size, scale: 1 })
  check(name + ': 처음 온 사람에게는 고3 한 해만 하기가 없다', !(await page.locator('.st-short').count()))
  await page.locator('.st-go').first().click()
  await page.waitForSelector('.st-dice')
  const shown = () => page.locator('.st-book input').getAttribute('placeholder')
  const names = new Set([await shown()])
  for (let i = 0; i < 6; i++) {
    const was = await shown()
    await page.locator('.st-dice').click()
    await page.waitForTimeout(120)
    await page.waitForFunction(() => !document.querySelector('.st-dice').classList.contains('roll'))
    const now = await shown()
    if (now === was) check(name + ': 굴리면 다른 이름이 나온다', false, now)
    names.add(now)
  }
  check(name + ': 굴릴 때마다 새 이름이다', names.size >= 5, [...names].join(' '))
  // 구르는 사이에 아들과 딸을 바꿔도 이름이 비지 않는다.
  await page.locator('.st-dice').click()
  await page.locator('[data-girl="0"]').click()
  await page.waitForFunction(() => !document.querySelector('.st-dice').classList.contains('roll'))
  check(name + ': 구르는 사이에 바꿔도 이름이 있다', /^[가-힣]{1,3}$/.test(await shown()), await shown())
  await page.locator('.st-next').click()
  await page.waitForTimeout(900)
  check(name + ': 다음으로 넘어간다', !(await page.locator('.st-dice').count()))
  // 휴대폰에서도 집과 동네를 건너뛰지 않고 직접 고른다.
  check(name + ': 이름 다음에 집을 고른다', (await page.locator('.st-make[data-step="1"] .st-home').count()) === 3)
  await page.locator('[data-home="2"]').click()
  await page.locator('.st-next').click()
  await page.waitForSelector('.st-make[data-step="2"] .st-pin')
  await page.locator('.st-pin[data-town="6"]').click()
  check(name + ': 고른 동네로 시작한다', /해운대/.test(await page.locator('.st-next').innerText()), await page.locator('.st-next').innerText())
  await page.waitForTimeout(400)
  await page.locator('.st-next').click()
  await page.waitForFunction(() => typeof s !== 'undefined' && !!s?.name)
  const house = await page.evaluate(() => [s.family.diff, s.area])
  check(name + ': 고른 집과 동네가 저장에 남는다', house.join() === '2,6', house.join())
  check(name + ': 오류가 없다', !errors.length, errors.join(' | '))
  await context.close()
}
// 끝까지 맡긴 자동 플레이도 처음 놓인 집과 동네를 그대로 넘기지 않고 하나를 고른다.
{
  const { page, errors, context } = await phone('자동', { app: false, size: { width: 1280, height: 800 }, scale: 1 })
  await page.evaluate(() => {
    Math.random = () => 0.99
    flow.warp = 0.125
  })
  await page.locator('button', { hasText: '자동 플레이' }).first().click()
  await page.locator('#pop button', { hasText: '자동으로 켜 두기' }).click()
  await page.waitForFunction(() => auto.on && !document.querySelector('dialog[open]'))
  await page.locator('.st-title .st-go').first().click()
  await page.waitForFunction(() => view === 'prologue' && !!s?.name, null, { timeout: 60000 })
  const [diff, area, nights] = await page.evaluate(() => [s.family.diff, s.area, monthMoney({ ...s, board: Array(7).fill('rest').map((k, i) => (i ? k : 'academy:1')) }, true).net])
  check('자동: 집과 동네를 골랐다', diff === 2 && area !== 0, [diff, area].join())
  check('자동: 학원비가 모자란 동네는 고르지 않는다', nights >= 0, String(nights))
  check('자동: 오류가 없다', !errors.length, errors.join(' | '))
  await context.close()
}
done()
