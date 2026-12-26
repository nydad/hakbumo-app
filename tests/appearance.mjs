// node tests/appearance.mjs — 인물 칸을 실제로 그려 저장 전후의 얼굴과 친구들을 비교한다.
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'

const server = await serve(),
  browser = await launch()
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.url)
  await page.waitForFunction(() => typeof view !== 'undefined' && view === 'start')
  for (const girl of [0, 1]) {
    const rows = await page.evaluate(async (girl) => {
      const z = startFamily({ name: '한결', girl, mom: 1 }, 318),
        friends = ['친구', ...paths.four(z).map((k) => paths.tags[k])].map((tag) => tell(z, '{' + tag + '}')),
        portrait = (v) => avatar(v, 'child', 'home', 120, true),
        results = []
      for (const turn of [24, 60, 96, 122]) {
        z.turn = turn
        const before = JSON.stringify(z),
          pictures = new Set(),
          sample = document.createElement('canvas')
        sample.width = 192
        sample.height = 108
        for (const text of friends) {
          const image = await sceneShot(z, { who: 'friend', place: 'classroom', face: turn === 96 ? 'quiet' : 'home', text })
          sample.getContext('2d').drawImage(image, 0, 0, 192, 108)
          pictures.add(sample.toDataURL())
        }
        const photo = (seed) => {
          const g = sample.getContext('2d')
          g.clearRect(0, 0, 192, 108)
          snapDay.paint(g, { m: 'home', x: 0, y: 0 }, { girl, turn, seed })
          return sample.toDataURL()
        }
        const first = portrait(z),
          looks = new Set(Array.from({ length: 12 }, (_, seed) => portrait({ ...z, seed }))),
          shot = photo(z.seed)
        results.push({
          turn,
          pals: pictures.size,
          looks: looks.size,
          same: first === portrait(mendSave(JSON.parse(before))),
          album: shot !== photo(3) && shot === photo(z.seed),
          untouched: before === JSON.stringify(z),
        })
      }
      return results
    }, girl)
    for (const { turn, pals, looks, same, album, untouched } of rows) {
      const who = (girl ? '딸' : '아들') + ' ' + { 24: '초5', 60: '중2', 96: '고2', 122: '재수' }[turn]
      assert.equal(pals, 5, who + ' 단짝과 동창 넷의 모습이 겹친다')
      assert(looks >= 5, who + ' 집을 바꿔도 아이들이 너무 비슷하다')
      assert(same, who + ' 저장을 열자 얼굴이 바뀌었다')
      assert(album, who + ' 사진첩에 다른 집 얼굴이 남았다')
      assert(untouched, who + ' 그림을 그리며 가족 기록이 바뀌었다')
      console.log(`○ ${who} · 아이 ${looks}가지, 친구 ${pals}명, 사진첩과 저장 전후 일치`)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.close()
}
