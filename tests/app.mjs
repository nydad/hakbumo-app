// 앱 다리(native.js)가 제대로 도는지 가짜 휴대폰에서 본다. 저장 사본, 뒤로 가기, 보내기, 사진첩, 저장 꺼내기.
//   node tests/app.mjs [--shots 폴더]     npm install 을 먼저 한다
import { readFileSync } from 'node:fs'
import { calls, check, done, phone } from './phone.mjs'

// 고2 여름까지 자란 집을 하나 놓고 저장한다.
const raise = (page) =>
  page.evaluate(() => {
    s = fastForward(startFamily({ girl: 1, mom: 1, diff: 1, area: 2, name: '하린' }, 77), 52)
    view = 'game'
    save()
  })
const texts = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k !== 'hakbumo-copy').map((k) => [k, localStorage[k]])))

// ── 웹에서는 아무 일도 안 한다 ──
{
  const { page, errors, context } = await phone('웹', { app: false })
  check('웹: 다리가 꺼져 있다', await page.evaluate(() => !nativeApp.on && !document.documentElement.classList.contains('app') && !navigator.standalone))
  await raise(page)
  await page.waitForTimeout(1200)
  check('웹: 저장에 앱이 쓰는 이름이 안 생긴다', !(await page.evaluate(() => 'hakbumo-copy' in localStorage)))
  check('웹: 오류가 없다', !errors.length, errors.join(' | '))
  await context.close()
}
// ── 안드로이드 ──
{
  const { page, errors, shoot, context } = await phone('안드로이드', { inset: 24 })
  await shoot('제목')
  check('앱: 다리가 켜져 있다', await page.evaluate(() => nativeApp.on && document.documentElement.classList.contains('app')))
  check('앱: 서비스 워커와 새 판 알림이 없다', await page.evaluate(async () => !(await navigator.serviceWorker.getRegistrations()).length && !document.querySelector('[data-live], [rel=manifest]')))
  check('앱: 홈 화면에 붙이기를 권하지 않는다', await page.evaluate(() => keepsafe.offer(true) === false))

  // 제목에서 뒤로: 끝낼지 묻는다. 한 번 더 누르면 묻는 창만 닫힌다.
  await page.evaluate(() => phone.fire('backButton'))
  check('제목에서 뒤로 가기: 끝낼지 묻는다', (await page.locator('#pop[open]').innerText()).includes('게임을 끝낼까요'))
  await shoot('끝낼까요')
  await page.evaluate(() => phone.fire('backButton'))
  await page.waitForTimeout(250)
  check('묻는 창에서 뒤로 가기: 창만 닫힌다', !(await page.evaluate(() => $('pop').open)) && !(await calls(page, 'exitApp')).length)

  await raise(page)
  await page.waitForTimeout(1500)
  const size = await page.evaluate(() => [localStorage['hakbumo-diaries'].length, phone.disk.size])
  check('저장하면 기기 파일에도 한 벌 생긴다', size[1] >= 2, `하던 판 ${(size[0] / 1024).toFixed(0)}KB, 파일 ${size[1]}개`)

  // 게임 안에서 뒤로: 제목으로 간다.
  await page.evaluate(() => goHome())
  await page.waitForTimeout(500)
  await page.locator('.st-resume').tap()
  await page.waitForTimeout(1500)
  await shoot('이어하기')
  const inside = await page.evaluate(() => view)
  await page.evaluate(() => phone.fire('backButton'))
  await page.waitForTimeout(900)
  check('게임 안에서 뒤로 가기: 저장하고 제목으로 간다', inside !== 'start' && (await page.evaluate(() => view)) === 'start', inside)
  await page.locator('.st-resume').tap()
  await page.waitForTimeout(1500)
  await page.evaluate(() => menuView())
  await page.waitForTimeout(200)
  await page.evaluate(() => phone.fire('backButton'))
  await page.waitForTimeout(400)
  check('창이 열린 채 뒤로 가기: 창만 닫힌다', await page.evaluate(() => !$('pop').open && view !== 'start'))

  // 앱이 뒤로 가면 바로 쓴다.
  await page.evaluate(() => {
    s.현금 = 1234
    phone.fire('pause')
  })
  await page.waitForTimeout(400)
  check('앱이 뒤로 가면 저장하고 사본까지 쓴다', await page.evaluate(() => [...phone.disk].some(([k, v]) => /hakbumo-diaries/.test(k) && JSON.parse(v).현금 === 1234)))
  // 여러 번 저장해도 파일이 쌓이지 않는다.
  for (let i = 0; i < 6; i++) await page.evaluate((i) => ((s.현금 = i), save(), nativeApp.flush()), i)
  check('여러 번 저장해도 파일이 쌓이지 않는다', await page.evaluate(() => [...phone.disk.keys()].filter((k) => /hakbumo-diaries/.test(k)).length <= 2))

  // localStorage 를 통째로 잃는다.
  const before = await texts(page)
  await page.evaluate(async () => {
    await nativeApp.flush()
    Object.getPrototypeOf(localStorage)
    for (const k of Object.keys(localStorage)) delete localStorage[k]
  })
  await page.reload()
  await page.waitForTimeout(2500)
  const after = await texts(page)
  check('localStorage 를 잃어도 켤 때 되살린다', JSON.stringify(JSON.parse(before['hakbumo-diaries'])) === JSON.stringify(JSON.parse(after['hakbumo-diaries'] || '0')), `${Object.keys(before).length}개 가운데 ${Object.keys(after).length}개`)
  check('되살린 뒤 이어하기가 보인다', await page.locator('.st-resume').isVisible())
  // 가장 새 목록이 쓰다 만 것이면 그 앞의 것으로 되살린다.
  await page.evaluate(() => {
    const top = [...phone.disk.keys()].filter((k) => /index-/.test(k)).sort((a, b) => JSON.parse(phone.disk.get(b)).n - JSON.parse(phone.disk.get(a)).n)[0]
    phone.disk.set(top, '{"n":99')
    phone.keep()
    for (const k of Object.keys(localStorage)) delete localStorage[k]
  })
  await page.reload()
  await page.waitForTimeout(2500)
  check('쓰다가 꺼진 목록이 있어도 앞의 것으로 되살린다', await page.locator('.st-resume').isVisible())
  // 소리 설정 한 칸만 깨졌으면 그 칸만 되살린다. 그 뒤에 한 것까지 되돌리면 안 된다.
  await page.evaluate(async () => {
    localStorage.setItem('hakbumo-tap', 'true')
    await nativeApp.flush()
    const z = read(slot)
    z.현금 = 4321
    Object.getPrototypeOf(localStorage).setItem.call(localStorage, 'hakbumo-diaries', JSON.stringify(z))
    localStorage.setItem('hakbumo-tap', '{깨짐')
  })
  await page.reload()
  await page.waitForTimeout(2500)
  check('한 칸이 깨져도 나머지는 그대로다', await page.evaluate(() => read(slot).현금 === 4321))
  // 기기에 자리가 없어도 게임은 돈다.
  await page.evaluate(() => (phone.full = true))
  await raise(page)
  await page.waitForTimeout(1200)
  check('기기 자리가 모자라도 게임 저장은 된다', await page.evaluate(() => !!read(slot)))
  await page.evaluate(() => (phone.full = false))
  const quiet = errors.filter((e) => !/사본을 쓰지 못했다/.test(e))
  check('앱: 오류가 없다', !quiet.length, quiet.join(' | '))
  await context.close()
}
// ── 글자 크게 ──
// 웹뷰도 화면 폭(meta viewport)을 따른다고 보고 잰다. 안드로이드에서는 MainActivity 가 그 설정을 켠다.
for (const [name, options] of [['안드로이드', { size: { width: 390, height: 780 } }], ['아이폰', { platform: 'ios', size: { width: 390, height: 844 } }]]) {
  const { page, errors, shoot, context } = await phone(name + '-글자', options)
  const wide = () => page.evaluate(() => [innerWidth, document.documentElement.scrollWidth])
  const plain = await wide()
  await page.evaluate(() => textToggle())
  await page.waitForTimeout(400)
  const big = await wide()
  await shoot('크게')
  await page.evaluate(() => textToggle())
  await page.waitForTimeout(400)
  const back = await wide()
  check(`${name}: 글자 크게를 켜면 화면이 339칸 폭으로 커지고 옆으로 안 넘친다`, plain[0] === 390 && big[0] === 339 && big[1] <= 339 && back[0] === 390, [plain, big, back].join(' / '))
  check(`${name}: 글자 크기를 바꿔도 오류가 없다`, !errors.length, errors.join(' | '))
  await context.close()
}
// ── 떨림 ──
for (const [name, options, works] of [['안드로이드', {}, true], ['아이폰', { platform: 'ios', size: { width: 390, height: 844 } }, true], ['아이패드', { platform: 'ios', size: { width: 820, height: 1180 } }, false]]) {
  const { page, errors, context } = await phone(name + '-떨림', options)
  const hits = async (kind) => (await page.evaluate((kind) => thump(kind), kind), await page.waitForTimeout(250), (await calls(page, 'impact')).length)
  check(`${name}: ${works ? '앱의 떨림 도구를 부른다' : '떨리지 않는 기기에는 부르지도, 단추를 보이지도 않는다'}`, (await hits('beat')) === (works ? 2 : 0) && (await page.evaluate(() => thump.able())) === works)
  await page.evaluate(() => put('hakbumo-thump', false))
  check(`${name}: 메뉴에서 끄면 안 떨린다`, (await hits('heavy')) === (works ? 2 : 0))
  check(`${name}: 떨림 오류가 없다`, !errors.length, errors.join(' | '))
  await context.close()
}
// ── 작은 휴대폰에서 결말을 끝까지 넘긴다 ──
{
  const { page, errors, shoot, context } = await phone('작은휴대폰-결말', { size: { width: 360, height: 640 } })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(() => {
    s = fastForward(startFamily({ girl: 0, mom: 1, diff: 1, area: 2, name: '하람' }, 77), 119)
    view = 'game'
    enroll(s, -1)
    finaleView(0)
  })
  const bad = []
  let last = false,
    why = false,
    days = 0,
    echo = false
  for (let n = 0; n < 40 && !last; n++) {
    await page.waitForTimeout(120)
    const seen = await page.evaluate(() => {
      const body = document.querySelector('.finBody'),
        shown = [...body.querySelectorAll('p')].filter((p) => p.offsetHeight).map((p) => p.innerText),
        go = document.querySelector('.finNav .finTurn, .finNav .gold:not(.finHome)'),
        end = s.end.page === 7 && !/계속 읽기/.test(go.innerText),
        link = body.querySelector('button.finDaysLink'),
        seen = {
          end,
          why: !!s.end.why && shown.includes(s.end.why),
          echo: !!body.querySelector('.finThen')?.offsetHeight && body.innerText.includes(s.end.ten.echo.say),
          below: body.classList.contains('finMoreBelow') && !body.querySelector('.finRoll')?.offsetHeight,
          wide: [...document.querySelectorAll('.finNav button')].filter((b) => b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > innerWidth).map((b) => b.innerText),
          half: shown.filter((t) => /^(하고|라고|했다|하며) /.test(t)),
        }
      if (link?.offsetHeight) {
        link.click()
        const rows = [...document.querySelectorAll('#pop[open] .finDays li')]
        seen.days = rows.length === s.end.choices.length && rows.every((li, i) => {
          const r = s.end.choices[i]
          return li.querySelector('small').innerText === stamp({ turn: r.t }) && li.querySelector('b').innerText === r.say &&
            li.scrollWidth <= li.clientWidth + 1
        }) ? rows.length : -1
        setClose()
      }
      if (!end) go.click()
      return seen
    })
    last = seen.end
    why ||= seen.why
    echo ||= seen.echo
    if (seen.days) days = seen.days
    if (seen.below || seen.wide.length || seen.half.length) bad.push(`${n}: ${JSON.stringify(seen)}`)
  }
  await shoot('마지막')
  check('작은 휴대폰: 결말을 끝까지 넘기는 동안 글과 단추가 넘치지 않고 말이 가운데서 안 끊긴다', last && !bad.length, bad.join(' | '))
  check('작은 휴대폰: 우리 집 장에 까닭 한 줄이 나온다', why)
  check('작은 휴대폰: 날짜와 고른 말을 열어 봐도 다음 장으로 넘어간다', days > 0 && last)
  check('작은 휴대폰: 십 년 뒤에도 첫봄에 고른 대사가 보인다', echo)
  const compared = await page.evaluate(() => {
    const z = structuredClone(s)
    z.flags.first.spring[1] = 1 - z.flags.first.spring[1]
    const entries = [structuredClone(s.end), epilogue(z, -1)]
    compareLetters(entries)
    const both = [...document.querySelectorAll('#inside .vsDays > div')]
    const good = both.length === 2 && both.every((el, i) => {
      const day = entries[i].ten.echo
      return el.innerText.includes(day.say) && el.innerText.includes(day.text) && el.scrollWidth <= el.clientWidth + 1
    })
    delete entries[1].ten.echo
    entries[0].choices = [{ t: 30, title: '저녁 시간표', say: '목요일 저녁에는 책을 읽기로 했다.' }]
    entries[1].choices = [{ t: 30, title: '저녁 시간표', say: '목요일 저녁에는 푹 쉬기로 했다.' }]
    entries[0].choiceNote = '책 읽는 저녁 · 45개월'
    delete entries[1].choiceNote
    entries[0].tie = entries[1].tie = 'bookmark'
    entries[1].ten.kid = '다시 만났을 때 바뀌는 문장'
    compareLetters(entries)
    const repeat = !document.querySelector('#inside .vsDays').innerText.includes(entries[1].ten.kid)
    entries[1].tie = 'coach'
    entries[1].why = '각자 겪은 날이 다르다.'
    compareLetters(entries)
    const notes = [...document.querySelectorAll('#inside .vsDays > div')]
    const single = notes.length === 2 && notes[0].innerText.includes(entries[0].choiceNote) &&
      !notes[1].querySelector('.finCount') && notes.every((el, i) => el.innerText.includes(entries[i].ten.kid))
    entries[1].choices = [{ t: 33, title: '다른 날', say: '“다른 날의 대답.”' }]
    compareLetters(entries)
    const apart = document.querySelector('#inside .vsDays')?.innerText || ''
    const distinct = entries.every((r) => apart.includes(r.why)) && !apart.includes('다른 날의 대답')
    delete entries[1].choices
    compareLetters(entries)
    const old = !document.querySelector('#inside .vsDays')
    setClose()
    return good && repeat && single && distinct && old
  })
  check('작은 휴대폰: 같은 장면의 두 대답을 견주고 옛 앨범에 없는 선택은 짐작하지 않는다', compared)
  const differentReplies = await page.evaluate(() => {
    const id = 'c-socks', story = storyOf(id)
    const entries = [0, 2].map((i) => {
      const r = structuredClone(s.end)
      r.tie = 'workbench'
      r.choices = [{ t: turnOf(story.at), title: story.title, say: story.pick[i].say }]
      r.choiceNote = '과학 실험을 한 저녁 · 92개월'
      r.ten.kid = tell(s, afterYears.replies[id][i])
      return r
    })
    compareLetters(entries)
    const both = [...document.querySelectorAll('#inside .vsDays > div')]
    const linked = both.length === 2 && both.every((el, i) =>
      el.innerText.includes(entries[i].choiceNote) && el.innerText.includes(entries[i].choices[0].say) &&
      el.innerText.includes(entries[i].ten.kid) && el.scrollWidth <= el.clientWidth + 1)
    entries[1].ten.kid = tell(s, afterYears.homes.workbench.ten)
    compareLetters(entries)
    const other = document.querySelector('#inside .vsDays').innerText
    setClose()
    return linked && entries.every((r) => other.includes(r.choices[0].say) && !other.includes(r.ten.kid))
  })
  check('같은 집의 같은 실험에서 다르게 대답한 날만 십 년 뒤의 두 장면과 연결한다', differentReplies)
  const earlier = await page.evaluate(() => {
    const books = read(archiveKey, [])
    try {
      const now = s.end, other = structuredClone(now)
      other.runId = 'other'
      other.origin.seed++
      put(archiveKey, [now, other])
      if (compareLetters.previous(now)) return false
      const past = epilogue({ ...s, edition: 'past' }, -1)
      past.headline = '지난번 우리 아이가 하는 일'
      put(archiveKey, [now, other, past])
      compareLetters.previous(now)?.()
      const both = [...document.querySelectorAll('#inside .vsCard')]
      const order = () => [...document.querySelectorAll('#inside .vsCard em')].map((el) => el.textContent).join('/') === '지난번/이번'
      if (!order()) return false
      document.querySelector('#inside .vsWide .chips button:not(.on)')?.click()
      return order() && both.length === 2 && both[0].textContent.includes(past.headline) && both[1].textContent.includes(now.headline)
    } finally {
      put(archiveKey, books)
      setClose()
    }
  })
  check('작은 휴대폰: 중간에 다른 집을 키워도 같은 아이의 지난 회차를 왼쪽에 놓는다', earlier)
  // 보내는 그림. 게임 결과라고 적고, 아이가 부르는 나를 제일 크게 쓰고, 아이 이름은 뺀다.
  const words = await page.evaluate(async () => {
    const list = [],
      real = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (text, ...at) {
      list.push([text, parseInt(this.font.match(/(\d+)px/)[1])])
      return real.call(this, text, ...at)
    }
    await share.drawHome(s.end, true)
    CanvasRenderingContext2D.prototype.fillText = real
    return list
  })
  const biggest = words.toSorted((a, b) => b[1] - a[1])[0][0]
  check('보내는 그림: 게임 결과라고 적고 별명이 가장 크고 이름이 없다', words.some(([t]) => t.startsWith('게임 결과')) && /^“.+”$/.test(biggest) && !words.some(([t]) => t.includes('하람')), JSON.stringify(words.slice(0, 12)))
  check('작은 휴대폰: 결말에서 오류가 없다', !errors.length, errors.join(' | '))
  await context.close()
}
// ── 결말 그림 보내기와 저장, 저장 꺼내기 ──
for (const [name, options] of [['안드로이드', { sdk: 36 }], ['안드로이드9', { sdk: 28 }], ['아이폰', { platform: 'ios' }]]) {
  const { page, errors, shoot, context } = await phone(name + '-보내기', options)
  await page.evaluate((list) => {
    share.card(list[0])
  }, JSON.parse(readFileSync(new URL('web-album.json', import.meta.url), 'utf8')))
  const send = page.locator('.shareGo button', { hasText: '보내기' }),
    keep = page.locator('.shareGo button', { hasText: '그림으로 저장' })
  // 큰 그림을 파일로 바꾸는 데 걸리는 시간은 기기마다 다르다. 창이 닫힌 뒤에야 다음 응답을 정한다.
  const shared = (count) => page.waitForFunction((n) => window.phone.shareResults.length >= n, count, { timeout: 15000 })
  await page.waitForFunction(() => document.querySelector('.shareGo button')?.disabled === false, null, { timeout: 15000 })
  await shoot('그림')
  await send.tap()
  await shared(1)
  const sent = await calls(page, 'share')
  check(`${name}: 보내기 창에 그림 파일을 건넨다`, sent.length === 1 && /^file:.*\.png$/.test(sent[0].files?.[0]), JSON.stringify(sent[0]))
  await page.evaluate(() => (phone.cancel = true))
  await send.tap()
  await shared(2)
  const cancelled = await page.evaluate(() => phone.shareResults.join(',') === 'sent,cancel')
  check(`${name}: 보내기 창을 닫아도 저장으로 넘어가지 않는다`, cancelled && !(await calls(page, 'gallery')).length)
  await page.evaluate(() => (phone.cancel = false))
  await keep.tap()
  await page.waitForFunction(() => document.querySelector('.shareSay')?.innerText.includes('저장했어요'), null, { timeout: 15000 })
  const put = await calls(page, 'gallery'),
    more = (await calls(page, 'share')).length
  check(`${name}: 그림으로 저장`, platformOk(name, put.length, more), `사진첩 ${put.length}번, 보내기 창 ${more}번. ‘${await page.locator('.shareSay').innerText()}’`)
  // 저장 꺼내기
  await raise(page)
  await page.evaluate(() => (goHome(), keepsafe.sheet()))
  await page.waitForTimeout(300)
  const n = (await calls(page, 'share')).length
  await page.locator('#pop button', { hasText: '파일로 꺼내기' }).tap()
  await shared(n + 1)
  const file = (await calls(page, 'share'))[n]
  check(`${name}: 저장을 파일로 꺼낸다`, /\.txt$/.test(file?.files?.[0]), decodeURI(file?.files?.[0] || ''))
  await shoot('꺼내기')
  const quiet = errors.filter((e) => !/사진첩에 바로 넣지 못했다/.test(e))
  check(`${name}: 오류가 없다`, !quiet.length, quiet.join(' | '))
  await context.close()
}
function platformOk(name, gallery, share) {
  return name === '안드로이드' ? gallery === 1 && share === 2 : share === 3
}
await done()
