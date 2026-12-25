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
  check(name + ': 오류가 없다', !errors.length, errors.join(' | '))
  await context.close()
}
done()
