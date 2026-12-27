// 내 할 일 카드에서 짝을 '배우자'라고 하지 않고 남편, 아내로 부르며, 빈칸이 날것으로 남지 않는다.
import assert from 'node:assert/strict'
import { serve, launch, sizes } from './browser.mjs'
const site = await serve(), b = await launch()
try {
  for (const name of ['PC', '휴대폰']) for (const mom of [0, 1]) {
    const page = await b.newPage({ viewport: sizes[name] })
    await page.goto(site.url)
    const seen = await page.evaluate(async (mom) => {
      const wait = (n) => new Promise((r) => setTimeout(r, n)), out = []
      s = startFamily({ name: '한결', girl: 1, mom }, 3)
      s.flags.vowed = []
      while (current(s)?.kind !== 'season') current(s) ? autoItem(s, current(s), autoPolicy('balance')) : weekTick(s)
      view = 'game'
      render()
      await wait(900)
      const tap = async (q, re = /./) => { const n = [...document.querySelectorAll(q)].find((x) => x.offsetWidth && re.test(x.innerText)); n?.click(); await wait(700); out.push(document.body.innerText); return !!n }
      await tap('[data-sn=dir][data-key=balance]')
      await tap('button', /이걸로 한다/)
      for (const key of ['us', 'near']) {
        await tap(`[data-sn=role][data-key=${key}]`)
        await tap('.sn-row[data-kind=role] .sn-fold')
        await tap('.sn-how, button', /^어떻게\?/)
        await tap('#pop .space .icon')
      }
      return out.join('\n')
    }, mom)
    const lines = [...new Set(seen.match(/.*(집안일 하나를|같이 보낼 시간을).*/g) || [])]
    console.log(name, mom ? '엄마' : '아빠', lines)
    assert(lines.length, '카드 글을 못 봤다')
    assert(!/배우자|\{짝\}/.test(seen))
    await page.close()
  }
  console.log('통과')
} finally { await b.close(); site.close() }
