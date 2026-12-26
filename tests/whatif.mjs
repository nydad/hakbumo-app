// ‘다르게 했다면’. node tests/whatif.mjs
//   --shots 폴더   화면을 찍어 둔다
import { join } from 'node:path'
import { check, done, phone } from './phone.mjs'

const at = process.argv.indexOf('--shots'),
  shots = at > 0 ? process.argv[at + 1] : ''
const shot = (page, name) => (shots ? page.screenshot({ path: join(shots, name + '.png') }) : null)
// 보여 줄 다른 길이 있는 이야기를 찾아 고르고, 결과를 끝까지 읽는다.
async function story(page, turn) {
  await page.evaluate((turn) => {
    if (typeof s === 'undefined' || !s || s.name !== '하린') s = startFamily({ girl: 1, mom: 1, diff: 1, area: 2, name: '하린' }, 77)
    view = 'game'
    s.turn = turn
    s.week = 1
    s.unread = s.affair = s.scar = s.omen = null
    s.hush = 0
    const found = [...storiesA, ...storiesB].find((e) => {
      if (s.seen[e.id] != null || (e.if && !e.if(s))) return false
      const item = { kind: 'story', id: e.id, week: 1 }
      s.queue = [item]
      const v = openStory(s, item)
      return v && !v.only && v.picks.some((p) => !p.why && !p.risk && moments.others(s, item, p.i).length)
    })
    const item = { kind: 'story', id: found.id, week: 1, shown: true }
    s.queue = [item]
    const v = openStory(s, item),
      p = v.picks.find((p) => !p.why && !p.risk && moments.others(s, item, p.i).length)
    // 성향이 드러나는 날에는 그 얘기만 한다.
    s.natures = Object.fromEntries(natures.map((n) => [n.key, 24]))
    save()
    pickStory(item, v, p.i)
  }, turn)
  for (let i = 0; i < 12 && !(await page.locator('.fl-elseGo').count()); i++) {
    if (await page.evaluate(() => !!$('under').querySelector('.fl-else') && $('book').classList.contains('fl-all') && !$('under').querySelector('.fl-result.hold'))) await page.waitForTimeout(250)
    else await page.evaluate(() => flow.land?.())
    await page.waitForTimeout(150)
  }
}
const label = (page) => page.evaluate(() => $('under').querySelector('.fl-else')?.innerText || '')
const state = (page) => page.evaluate(() => JSON.stringify({ ...s, peeks: 0, roads: 0, unread: 0 }))

const { page, errors, context } = await phone('whatif')
let turn = 30
for (const left of [3, 2, 1]) {
  await story(page, turn++)
  check(`${left}번 남았다고 적혀 있다`, new RegExp(`올해 ${left}번`).test(await label(page)), await label(page))
  const before = await state(page)
  await page.locator('.fl-elseGo').click()
  const skip = await page.getByRole('button', { name: '안 볼래요' }).boundingBox()
  check('다른 선택을 보지 않고 닫는 단추가 충분히 크다', skip?.height >= 44, skip?.height)
  await shot(page, `${left}-choose`)
  await page.locator('.fl-elsePick').first().click()
  check('내가 한 것과 다른 길을 나란히 보여 준다', (await page.locator('#pop[open] .fl-elseBox section').count()) === 2)
  await shot(page, `${left}-compare`)
  check('봐도 수치와 이야기가 그대로다', (await state(page)) === before)
  await page.evaluate(() => setClose())
  check('본 이야기에서는 다시 권하지 않는다', (await label(page)) === '')
}
await story(page, turn)
check('세 번을 다 보면 그해에는 안 나온다', (await label(page)) === '')
check('본 것이 저장에 남는다', (await page.evaluate(() => read(slot).roads.length)) === 3)
check('오류가 없다', !errors.length, errors.join(' | '))
await context.close()
await done()
