// node tests/dialog.mjs
// 수첩을 여는 순간에 닫기를 겨냥했다면, 손가락이 닿을 때도 그 자리에 단추가 있어야 한다.
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'
import { older } from './webkit.mjs'

const browser = await launch()
try {
  for (const version of ['15.0', '15.8', null]) {
    const cut = version ? (path, text, raw) => older(path, text, version, raw) : undefined
    const site = await serve(undefined, cut)
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(site.url)
      await page.evaluate(() => {
        s = startFamily({ name: '하람', girl: 1, mom: 1 }, 14)
        view = 'game'
        render()
      })
      for (const [width, height] of [[390, 664], [320, 510], [432, 825], [820, 600]]) {
        await page.setViewportSize({ width, height })
        // 낮은 태블릿은 게임이 화면을 960 폭으로 넓혀 다시 그린다(game.js 의 fitText). 자리를 잡은 뒤에 연다.
        for (let last = '', still = 0; still < 4; ) {
          await page.waitForTimeout(80)
          const now = await page.evaluate(() => [innerWidth, innerHeight, visualViewport.scale].join())
          still = now === last ? still + 1 : 0
          last = now
        }
        const { from, to, old, portrait } = await page.evaluate(async () => {
          notebook()
          // 수첩 표시를 붙이는 MutationObserver가 실행된 뒤 첫 프레임과 끝 프레임을 대조한다.
          await Promise.resolve()
          const pop = $('pop'), close = pop.querySelector('button.icon')
          const anim = pop.getAnimations().find((v) => v.animationName === 'fp-pop')
          const spot = (at) => {
            if (anim) {
              anim.pause()
              anim.currentTime = at
            }
            const r = close.getBoundingClientRect()
            return [r.x + r.width / 2, r.y + r.height / 2]
          }
          const from = spot(0), to = spot(anim?.effect.getComputedTiming().endTime)
          const group = pop.querySelector('.fp-now .photo > .us1')
          let portrait = null
          if (group) {
            const frame = group.parentElement.getBoundingClientRect()
            const layer = group.getBoundingClientRect()
            const face = group.querySelector('.mug').getBoundingClientRect()
            portrait = {
              inside: layer.top >= frame.top && layer.bottom <= frame.bottom && layer.left >= frame.left && layer.right <= frame.right,
              centered: face.width > 0 && Math.abs(face.left + face.width / 2 - frame.left - frame.width / 2) <= 1,
            }
          }
          return { from, to, old: document.documentElement.classList.contains('oldPop'), portrait }
        })
        const where = (version ? 'iOS ' + version + ' 흉내' : '크롬') + ' ' + width + '×' + height
        assert.equal(old, version === '15.0', where)
        if (width <= 810) assert.deepEqual(portrait, { inside: true, centered: true }, where + ' 수첩 사진')
        const distance = Math.hypot(from[0] - to[0], from[1] - to[1])
        assert(distance <= 5, where + ' 닫기가 ' + distance + 'px 움직였다')
        await page.touchscreen.tap(...from)
        assert.equal(await page.evaluate(() => $('pop').open), false, where + ' 닫기에 손이 닿지 않았다')
        console.log('○', where, '닫기 이동', distance, 'px')
        // 같은 자리를 잇달아 누르면 게임이 한 번으로 친다(game.js 의 bounced). 다음 크기는 손을 뗀 뒤에 누른다.
        await page.waitForTimeout(450)
      }
      assert.deepEqual(errors, [])
      await page.close()
    } finally {
      site.close()
    }
  }
} finally {
  await browser.close()
}
