// ‘다르게 했다면’과 보상형 광고. node tests/whatif.mjs — 진짜 광고망에는 연결하지 않는다(tests/phone.mjs 의 가짜 휴대폰).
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
const shows = (page) => page.evaluate(() => phone.calls.filter(([n]) => n === 'showRewardVideoAd').length)
const ready = (page) => page.waitForFunction(() => phone.calls.some(([n]) => n === 'prepareRewardVideoAd') && shop.offer(s) === 'ad', null, { timeout: 8000 })

for (const platform of ['android', 'ios']) {
  const { page, context } = await phone(platform, { platform })
  await page.waitForFunction(() => window.phone.checked)
  await story(page, 30)
  check(platform + ': 첫 번째는 광고 없이 볼 수 있다', /그냥 볼 수 있어요/.test(await label(page)))
  check(platform + ': 그냥 볼 수 있는 동안에는 광고를 받아 두지 않는다', !(await page.evaluate(() => phone.calls.some(([n]) => n === 'prepareRewardVideoAd'))))
  await shot(page, platform + '-1-offer')
  const before = await state(page)
  await page.locator('.fl-elseGo').click()
  await shot(page, platform + '-2-choose')
  await page.locator('.fl-elsePick').first().click()
  check(platform + ': 내가 한 것과 다른 길을 나란히 보여 준다', (await page.locator('#pop[open] .fl-elseBox section').count()) === 2)
  await shot(page, platform + '-3-compare')
  check(platform + ': 봐도 수치와 이야기가 그대로다', (await state(page)) === before)
  check(platform + ': 광고를 틀지 않았다', !(await shows(page)))
  await page.evaluate(() => setClose())

  await page.evaluate(() => save())
  await ready(page)
  await story(page, 31)
  check(platform + ': 두 번째는 광고를 본다고 미리 적혀 있다', /광고를 끝까지 보면/.test(await label(page)))
  // 중간에 닫으면 안 열리고, 본 것으로 세지도 않는다.
  await page.evaluate(() => (phone.reward = false))
  await page.locator('.fl-elseGo').click()
  check(platform + ': 고르는 단추에도 광고라고 적혀 있다', /광고 보고/.test(await page.locator('.fl-elsePick').first().innerText()))
  await page.locator('.fl-elsePick').first().click()
  await page.locator('#fake-ad').click()
  await page.waitForTimeout(900)
  check(platform + ': 끝까지 안 보면 안 열리고 세지 않는다', (await page.evaluate(() => s.peeks.n)) === 1 && /이번에는 안 열렸어요/.test(await label(page)))
  // 바로 또 권하지 않는다.
  check(platform + ': 광고를 본 뒤 10분 동안은 권하지 않는다', (await page.evaluate(() => shop.offer(s))) === '')
  await page.evaluate(() => (put('hakbumo-ad', { at: Date.now() - 11 * 60000 }), save()))
  await ready(page)
  await story(page, 32)
  // 닫힌 다음에 보상 소식이 오는 휴대폰
  await page.evaluate(() => (phone.reward = 'late'))
  await page.locator('.fl-elseGo').click()
  await page.locator('.fl-elsePick').first().click()
  await page.locator('#fake-ad').click()
  await page.waitForSelector('#pop[open] .fl-elseBox section.else')
  check(platform + ': 끝까지 보면 열리고 한 번만 센다', (await page.evaluate(() => s.peeks.n)) === 2)
  check(platform + ': 두 번 틀었다', (await shows(page)) === 2)
  await page.evaluate(() => setClose())
  // 보상이 아주 늦게 오고 그사이 첫 화면으로 나가 다른 저장을 넣었다. 넣은 저장은 그대로고, 그 집을 다시 열면 받은 것이 있다.
  await page.evaluate(() => (put('hakbumo-ad', { at: Date.now() - 11 * 60000 }), (s.peeks.n = 1), save()))
  await ready(page)
  await story(page, 33)
  await page.evaluate(() => ((phone.reward = 'late'), (phone.lag = 2600)))
  await page.locator('.fl-elseGo').click()
  await page.locator('.fl-elsePick').first().click()
  await page.locator('#fake-ad').click()
  await page.waitForFunction(() => !document.querySelector('.shop-cloth'))
  const swapped = await page.evaluate(async () => {
    const mine = JSON.stringify(s),
      had = s.roads.length
    home(true)
    const other = startFamily({ girl: 0, name: '도현' }, 4567)
    put(slot, other)
    const early = await shop.reward(() => {})
    await new Promise((ok) => setTimeout(ok, 1800))
    const kept = read(slot).seed
    put(slot, JSON.parse(mine))
    return { early, kept, had }
  })
  check(platform + ': 늦은 보상이 넣은 저장을 덮지 않고 다음 광고에 붙지 않는다', swapped.kept === 4567 && swapped.early === false, JSON.stringify(swapped))
  await page.evaluate(() => ((s = moments.claim(mendSave(read(slot)))), moments.settled(s)))
  check(platform + ': 그 집을 다시 열면 받은 것이 들어 있다', (await page.evaluate(() => s.roads.length)) === swapped.had + 1 && !(await page.evaluate(() => read('hakbumo-owed').length)))
  await page.evaluate(() => ((phone.lag = 0), (view = 'game'), save()))
  // 두 집에서 늦게 받아도 서로 지우지 않고, 예전으로 돌아간 집에는 그날이 올 때까지 안 들어간다.
  const late = await page.evaluate(() => {
    const at = (name, seed, turn) => Object.assign(startFamily({ name }, seed), { turn }),
      row = { title: '일', mine: '가', say: '나', then: '다' },
      count = (z) => moments.claim(z).roads?.length || 0
    moments.owe(at('지우', 9, 30), row, 30)
    moments.owe(at('준호', 10, 30), row, 30)
    const early = count(at('지우', 9, 26)),
      one = at('지우', 9, 30)
    count(one)
    const twice = count(one)
    // 저장 칸에 적히기 전에는 지우지 않는다.
    moments.settled(at('지우', 9, 30))
    const kept = read('hakbumo-owed').length
    moments.settled(one)
    const other = count(at('준호', 10, 30))
    put('hakbumo-owed', [])
    return [early, twice, other, kept]
  })
  check(platform + ': 늦은 보상은 제 집에, 그날이 지난 저장에, 한 번만 들어간다', String(late) === '0,1,1,2', String(late))
  // 게임이 기다리기를 그만둔 뒤에 뜬 광고. 다 봤으면 그 이야기의 것으로만 치고, 그동안 다른 광고는 안 튼다.
  await page.evaluate(() => (put('hakbumo-ad', { at: Date.now() - 11 * 60000 }), (s.peeks.n = 1), save()))
  await ready(page)
  await story(page, 33)
  await page.evaluate(() => ((phone.slow = 4200), (phone.reward = true)))
  await page.locator('.fl-elseGo').click()
  await page.locator('.fl-elsePick').first().click()
  await page.waitForFunction(() => !document.querySelector('.shop-cloth'), null, { timeout: 5000 })
  check(platform + ': 늦게 뜨는 광고를 기다리느라 막히지 않는다', /이번에는 안 열렸어요/.test(await label(page)))
  check(platform + ': 앞 광고가 끝나기 전에는 다른 광고를 못 튼다', !(await page.evaluate(() => shop.reward(() => (window.wrong = true)))) && !(await page.evaluate(() => window.wrong)))
  const roads = await page.evaluate(() => s.roads.length)
  await page.locator('#fake-ad').click()
  await page.waitForTimeout(300)
  check(platform + ': 늦게라도 다 봤으면 앨범에 남는다', (await page.evaluate(() => s.roads.length)) === roads + 1 && (await page.evaluate(() => s.peeks.n)) === 2 && /넣어 뒀어요/.test(await label(page)))
  await page.evaluate(() => (phone.slow = 0))
  // 광고가 안 뜨면 게임은 그대로 이어진다.
  await page.evaluate(() => (put('hakbumo-ad', { at: Date.now() - 11 * 60000 }), save()))
  await ready(page)
  await page.evaluate(() => (phone.ads = 'silent'))
  await story(page, 34)
  await page.locator('.fl-elseGo').click()
  await page.locator('.fl-elsePick').first().click()
  await page.waitForTimeout(3400)
  check(platform + ': 광고가 안 떠도 멈추지 않는다', !(await page.locator('.shop-cloth').count()) && (await page.evaluate(() => !$('pop').open)))
  await page.locator('.fl-next').click()
  await page.waitForFunction(() => !s.unread)
  // 대답 없는 광고가 걸려 있어도 학년 끝에서 막히지 않는다.
  await page.evaluate(() => {
    Object.assign(s, { turn: 35, week: 3, queue: [{ kind: 'yearend', week: 3 }] })
    render()
  })
  await page.waitForFunction(() => $('book').dataset.view === 'yr-end', null, { timeout: 4000 }).catch(() => {})
  check(platform + ': 앞 광고가 안 끝나도 학년 끝 화면으로 간다', (await page.evaluate(() => $('book').dataset.view)) === 'yr-end')
  // 산 사람은 광고 없이 본다. 한 학년에 볼 수 있는 수는 같다.
  await page.evaluate(() => put('hakbumo-shop', { paid: true }))
  await page.reload()
  await page.waitForFunction(() => window.phone.checked)
  await story(page, 44)
  await page.evaluate(() => (s.peeks = { y: year(s), n: 1 }))
  check(platform + ': 산 사람에게는 광고 없이 열린다', (await page.evaluate(() => shop.offer(s))) === 'owned')
  await context.close()
}
done()
