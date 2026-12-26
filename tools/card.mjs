// 웹 공유용 JPEG와 기존 주소와 README용 WebP를 같은 시작 화면에서 찍는다.
//   node tools/card.mjs [저장할 곳.webp 또는 저장할 곳.jpg]   인자를 생략하면 game/card 두 장을 모두 만든다.
import { statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { launch, serve } from '../tests/browser.mjs'
import { root, title } from '../build/web.mjs'

const out = process.argv[2] ? [resolve(process.argv[2])] : [join(root, 'card.webp'), join(root, 'card.jpg')]
const server = await serve(),
  browser = await launch()
try {
  // 보통 560×280 쯤으로 줄어서 나온다. 두 배로 찍어 선명하게 둔다.
  const page = await browser.newPage({ viewport: { width: 1120, height: 560 }, reducedMotion: 'reduce' })
  await page.goto(server.url)
  await page.waitForFunction(() => gallery.title?.naturalWidth > 0 && document.querySelector('.st-logo canvas')?.width)
  const name = await page.locator('.st-logo canvas').getAttribute('aria-label')
  if (name !== title.replace(' · ', ', ')) throw Error('표지 이름과 웹 제목이 다릅니다. ' + name)
  await page.evaluate('document.fonts.ready')
  await page.addStyleTag({ content: '.st-menu, .st-post, #nav, #foot { visibility: hidden !important }' })
  await page.waitForTimeout(1200)
  const png = (await page.screenshot()).toString('base64')
  // 브라우저에서 기존 주소용 WebP와 공유 카드용 JPEG를 한 장씩 만든다.
  const cards = await page.evaluate(async (data) => {
    const picture = new Image()
    picture.src = 'data:image/png;base64,' + data
    await picture.decode()
    const c = document.createElement('canvas')
    c.width = picture.width
    c.height = picture.height
    c.getContext('2d').drawImage(picture, 0, 0)
    return { webp: c.toDataURL('image/webp', 0.9), jpg: c.toDataURL('image/jpeg', 0.94) }
  }, png)
  for (const path of out) {
    const jpeg = /\.jpe?g$/i.test(path), encoded = jpeg ? cards.jpg : cards.webp
    if (!encoded.startsWith(jpeg ? 'data:image/jpeg;' : 'data:image/webp;')) throw Error('표지를 저장할 수 없습니다.')
    writeFileSync(path, Buffer.from(encoded.split(',')[1], 'base64'))
    console.log(path, (statSync(path).size / 1024).toFixed(0) + 'KB')
  }
} finally {
  await browser.close()
  server.close()
}
