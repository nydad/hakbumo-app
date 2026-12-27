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
  // 없는 장소 이름도 일단 거실에 그려지므로, 실제 계절 뒷일이 돌아올 곳과 인물을 함께 확인한다.
  const locations = await page.evaluate(() => {
    const z = startFamily({ name: '한결', girl: 1, mom: 1 }, 318)
    z.turn = 99
    const wrong = []
    for (const [id, rows] of Object.entries(afterBook)) {
      if (!id.startsWith('only-fork-')) continue
      for (const [i, row] of rows.entries()) {
        if (row?.place && row.place !== 'living' && placeName(row.place, z) === placeName('living', z)) wrong.push([id, i, row.place])
      }
    }
    const frame = (id, i) => {
      const line = sceneLine(z, 'after', afterBook['only-fork-' + id][i], {})
      return [placeName(line.place, z), line.who]
    }
    return { wrong, meal: frame('ricehigh', 1), dye: frame('dyehigh', 0) }
  })
  assert.deepEqual(locations.wrong, [])
  assert.deepEqual(locations.meal, ['편의점', 'child'])
  assert.deepEqual(locations.dye, ['학교 정문', 'child'])
  console.log('○ 계절 뒷일의 장소와 편의점·교문 앞의 아이')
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
  // 아들은 색만 달라진다. 머리카락을 덧그리면 정수리에 뿔이 난 것처럼 보였다. 칠한 점의 수가 집마다 같아야 한다.
  const heads = await page.evaluate(async () => {
    const out = {}
    for (const sheet of ['kids', 'mini-boy1', 'mini-girl1']) {
      artLoad([sheet])
      while (!gallery[sheet]?.complete || !gallery[sheet].naturalWidth) await new Promise((ok) => setTimeout(ok, 100))
      const pic = gallery[sheet],
        w = pic.naturalWidth / 4,
        h = pic.naturalHeight / 2,
        cell = sheet === 'kids' ? 5 : 0,
        sizes = new Set()
      for (let seed = 0; seed < 12; seed++) {
        const c = document.createElement('canvas')
        c.width = c.height = 443
        const g = c.getContext('2d', { willReadFrequently: true })
        g.drawImage(pic, (cell % 4) * w, Math.floor(cell / 4) * h, w, h, 0, 0, 443, 443)
        dressChild(g, sheet, cell, seed)
        sizes.add(g.getImageData(0, 0, 443, 443).data.filter((v, i) => i % 4 === 3 && v > 128).length)
      }
      out[sheet] = sizes.size
    }
    return out
  })
  assert.equal(heads.kids, 1, '아들 머리에 덧그린 것이 있다')
  assert.equal(heads['mini-boy1'], 1, '아들의 온몸 그림 머리에 덧그린 것이 있다')
  assert(heads['mini-girl1'] > 1, '딸의 리본이 사라졌다')
  console.log('○ 아들은 머리에 덧그린 것 없이 색만 다르다')
  // 표정이 바뀌어도 옷은 그대로다. 가슴께의 평균색을 웃는 얼굴과 견준다.
  const drift = await page.evaluate(async () => {
    const out = [],
      c = document.createElement('canvas'),
      g = c.getContext('2d', { willReadFrequently: true })
    for (const girl of [0, 1])
      for (const seed of [322, 359])
        for (const [who, turn, faces] of [
          ['child', 24, ['quiet', 'startled', 'proud', 'uneasy']],
          ['child', 98, ['quiet', 'tears', 'uneasy']],
          ['friend', 24, ['quiet', 'tears', 'uneasy']],
        ]) {
          const z = startFamily({ name: '한결', girl, mom: 1 }, seed)
          z.turn = turn
          const shirt = async (face) => {
            const im = await sceneShot(z, { who, place: 'roomDay', face, text: who === 'friend' ? '{친구}' : '' })
            ;[c.width, c.height] = [im.width, im.height]
            g.drawImage(im, 0, 0)
            const d = g.getImageData(im.width * (who === 'child' ? 0.3 : 0.72), im.height * 0.94, im.width * 0.1, im.height * 0.05).data,
              sum = [0, 0, 0]
            for (let i = 0; i < d.length; i++) if (i % 4 < 3) sum[i % 4] += (d[i] * 4) / d.length
            return sum
          }
          const usual = await shirt('home')
          for (const face of faces) {
            const now = await shirt(face),
              // 밝기는 그늘 따라 달라지므로 빼고 색만 견준다.
              gap = [1, 2].reduce((n, j) => n + Math.abs(now[j] - now[0] - usual[j] + usual[0]), 0)
            if (gap > 45) out.push([girl ? '딸' : '아들', who, turn, face, seed, Math.round(gap)].join(' '))
          }
        }
    return out
  })
  assert.deepEqual(drift, [], '표정이 바뀌면 옷 색도 바뀐다')
  console.log('○ 표정이 바뀌어도 아이와 단짝의 옷 색은 그대로다')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.close()
}
