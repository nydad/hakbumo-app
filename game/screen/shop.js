'use strict'
// 앱에서 돈이 오가는 일. 학년 끝의 광고, 스스로 눌러서 보는 광고, 한 번 사는 상품을 맡는다. 웹 브라우저에는 광고도 상품도 없다.
// 파는 방식은 바로 아래 way 한 칸으로 바꾼다. 상품과 광고 번호를 스토어에서 받는 법은 store/정할것.md 에 있다.
//   'ads'     앱은 무료이고 한 학년이 끝날 때 광고가 한 번 나온다. ‘다르게 했다면’은 스스로 눌러 광고를 보고 연다. 한 번 사면 광고가 다 없어진다
//   'unlock'  초5와 초6은 무료이고 중1부터는 한 번 사야 한다. 광고는 없다
// build/app.mjs 도 이 표를 읽어 안드로이드와 아이폰 설정에 넣는다. 글자와 숫자만 적는다.
const shopPlan = {
  way: 'ads',
  items: { ads: 'remove_ads', unlock: 'full_game' },
  // 안드로이드의 app 만 진짜 번호다. 3940256099942544 가 든 나머지는 구글이 공개한 시험용이라 돈이 들어오지 않는다.
  // unit 은 학년 끝의 전면 광고, reward 는 ‘다르게 했다면’의 보상형 광고 자리다. 자리마다 따로 만들어야 어느 쪽이 얼마를 버는지 보인다.
  ads: {
    android: { app: 'ca-app-pub-2015975338841897~7347805577', unit: 'ca-app-pub-3940256099942544/1033173712', reward: 'ca-app-pub-3940256099942544/5224354917' },
    ios: { app: 'ca-app-pub-3940256099942544~1458002511', unit: 'ca-app-pub-3940256099942544/4411468910', reward: 'ca-app-pub-3940256099942544/1712485313' },
  },
  // 앱 정보에 나오는 파는 사람. 비워 두면 그 줄이 나오지 않는다.
  seller: { name: '', mail: '', phone: '', address: '', number: '' },
}
//   shop.on                 앱이라 사고팔 수 있나
//   shop.paid()             산 사람인가
//   shop.button()           메뉴와 첫 화면에 넣는 단추 하나. 웹에서는 빈 글
//   shop.sheet()            사기, 산 것 되찾기, 앱 정보가 있는 창
//   shop.tick(s)            저장할 때마다 부른다. 겨울이면 광고를 미리 받아 둔다
//   shop.yearEnd()          학년 끝 화면 바로 앞. 광고 알림을 띄웠으면 true
//   shop.gate(s)            끝까지 열기를 사야 하는 학년이면 그 화면을 띄우고 true
//   shop.stop()             고3 한 해만 하기를 막아야 하면 창을 띄우고 true
//   shop.offer(s)           ‘다르게 했다면’을 지금 볼 수 있나. free 그냥, owned 산 사람, ad 광고를 보고, 빈 글이면 단추를 안 놓는다
//   shop.reward()           스스로 누른 광고를 튼다. 끝까지 봐서 보상을 받았으면 true
//   shop.calm(s)            이 집이 지금 광고를 봐도 되는 형편인가. 화면 없이도 셀 수 있다
const shop = (() => {
  const ads = shopPlan.way === 'ads',
    minute = 60000
  // ── 광고를 틀어도 되는 때 ─────────────────────────────
  // 초5부터 고2까지만. 큰일을 겪고 있거나 막 마음 아픈 이야기를 본 집에는 틀지 않고, 뒤로 미루지도 않는다.
  function calm(s) {
    const y = year(s)
    if (y < 2 || y > 8 || s.end) return false
    if (affairOf(s) || affairHeavy(s) || on(s, 'separate') || (s.hush || 0) > 0) return false
    return !Object.entries(s.seen || {}).some(([id, turn]) => {
      if (turn !== s.turn) return false
      const e = storyOf(id)
      return !!affairIdOf(id) || (!!e?.crisis && (e.level || 1) >= 2)
    })
  }
  const web = {
    on: false,
    paid: () => true,
    button: () => '',
    sheet: () => {},
    tick: () => {},
    yearEnd: () => false,
    gate: () => false,
    stop: () => false,
    // 웹에는 광고가 없다. 한 학년에 볼 수 있는 수는 앱과 같다.
    offer: (s) => (typeof autoOn === 'function' && autoOn() ? '' : moments.state(s, true)),
    reward: async () => false,
    calm,
  }
  const native = typeof nativeApp !== 'undefined' && nativeApp.on,
    { NativePurchases: Store, AdMob } = (native && globalThis.Capacitor?.Plugins) || {}
  if (!native || !Store) return web

  const apple = globalThis.Capacitor.getPlatform() === 'ios',
    store = apple ? '앱스토어' : '구글 플레이',
    item = shopPlan.items[shopPlan.way],
    { unit, reward: rewardUnit } = shopPlan.ads[apple ? 'ios' : 'android'],
    keptKey = 'hakbumo-shop',
    shownKey = 'hakbumo-ad',
    // 자동 플레이 파일은 이 파일보다 나중에 읽힌다. 그래서 부를 때 찾는다.
    hand = () => typeof autoOn === 'function' && autoOn(),
    within = async (job, ms) => {
      let timer
      const limit = new Promise((_, no) => {
        timer = setTimeout(() => no(Error('늦다')), ms)
      })
      try {
        return await Promise.race([job, limit])
      } finally {
        clearTimeout(timer)
      }
    }

  // ── 산 것 ─────────────────────────────────────────────
  // 산 표시는 이 기기에만 둔다. 저장 꺼내기에는 담지 않는다. 휴대폰을 바꾸면 스토어에 물어서 되찾는다.
  // 저장을 읽는 코드(game.js)는 이 파일보다 나중에 읽힌다. 처음 물을 때 읽는다.
  let memo = null,
    price = '',
    pricing = false,
    noPrice = false,
    checked = false,
    buying = false,
    busy = '',
    said = ''
  const kept = () => (memo ||= read(keptKey, null) || {}),
    paid = () => !!kept().paid,
    keep = (v) => put(keptKey, (memo = { ...kept(), ...v }))
  function own() {
    const first = !paid()
    keep({ paid: true, at: kept().at || Date.now(), misses: 0 })
    if (!first) return
    said = ads ? '이제 광고가 안 나와요. 고마워요.' : '이제 졸업까지 이어서 할 수 있어요. 고마워요.'
    // 늦게 온 구매 확인은 지금도 안내 화면에 머물러 있을 때만 다음 장을 연다.
    if (page && view !== 'start' && $('book').dataset.view === page.view) {
      page = null
      return render()
    }
    if (view !== 'start') return
    // 첫 화면의 단추 이름이 바뀐다. 첫 화면을 다시 그리면 열려 있던 창이 닫혀서 도로 연다.
    const was = sheetOpen()
    home(true)
    if (was) sheet(true)
  }
  // 안드로이드는 1이 산 것, 2는 결제를 기다리는 것이다. 아이폰은 이 값이 없고 환불한 것에 날짜가 붙는다.
  const mine = (t) => !!t && Object.values(shopPlan.items).includes(t.productIdentifier) && !t.revocationDate &&
    ((apple && !t.purchaseState) || ['1', 'PURCHASED'].includes(t.purchaseState))
  async function owned() {
    const { purchases } = await Store.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true })
    if (!Array.isArray(purchases)) throw Error('구매 내역을 받지 못했다')
    const found = purchases.filter(mine)
    checked = true
    // 결제가 늦게 끝난 것은 받았다고 알려야 한다. 3일 안에 안 알리면 구글이 돈을 돌려준다.
    if (!apple) for (const t of found) if (t.isAcknowledged === false && t.purchaseToken) Store.acknowledgePurchase({ purchaseToken: t.purchaseToken }).catch(() => {})
    return found.length > 0
  }
  // 켤 때 한 번 묻는다. 인터넷이 없으면 갖고 있던 표시를 믿는다. 환불했으면 세 번 물어 세 번 다 없을 때 거둔다.
  async function look() {
    try {
      const before = kept()
      if (await owned()) own()
      else if (paid() && kept() === before) {
        const misses = (kept().misses || 0) + 1
        keep(misses < 3 ? { misses } : { paid: false, at: 0, misses: 0 })
      }
    } catch {}
  }
  async function ask4price(retry = false) {
    if (paid() || price || pricing || (noPrice && !retry)) return
    pricing = true
    noPrice = false
    if (retry) redraw()
    try {
      const { products = [] } = await within(Store.getProducts({ productIdentifiers: [item], productType: 'inapp' }), 12000)
      price = products.find((v) => v.identifier === item)?.priceString?.trim() || ''
    } catch {}
    pricing = false
    noPrice = !price
    redraw()
  }
  const why = (e) => `${e?.code || ''} ${e?.message || ''}`
  async function buy() {
    if (busy || paid() || buying || !price) return
    busy = 'buy'
    buying = true
    said = ''
    redraw()
    // 기다리는 화면이 끝나도 스토어 결제 자체를 취소한 것은 아니다.
    // 같은 결제를 두 번 열지 않고, 나중에 온 정상 응답도 여기서 받는다.
    const order = async () => {
      try {
        const t = await Store.purchaseProduct({ productIdentifier: item, productType: 'inapp', quantity: 1 })
        if (mine(t)) own()
        else if (!paid()) said = waiting
      } catch (e) {
        if (!/already.?owned/i.test(why(e))) throw e
        if (await owned()) own()
        else if (!paid()) said = '산 내역을 확인하지 못했어요. ‘산 것 되찾기’를 눌러 주세요.'
      } finally {
        buying = false
        if (!busy) redraw()
      }
    }
    try {
      await within(order(), 60000)
    } catch (e) {
      const m = why(e)
      if (buying) said = '결제 답이 늦어져요. 다시 사지 말고 ‘산 것 되찾기’로 확인해 주세요.'
      else if (/cancel/i.test(m)) said = '사지 않았어요. 돈도 나가지 않았어요.'
      else if (/pending/i.test(m)) said = waiting
      else if (navigator.onLine === false || /network|internet|offline|service|billing|timed? ?out/i.test(m)) said = '결제를 끝내지 못했어요. 인터넷이 되는지 보고 다시 눌러 주세요. 벌써 샀으면 ‘산 것 되찾기’를 눌러 주세요.'
      else said = '지금은 살 수 없어요. 조금 뒤에 다시 눌러 주세요.'
    }
    busy = ''
    redraw()
  }
  const waiting = '아직 결제가 끝나지 않았어요. 결제가 끝나면 다음에 켤 때부터 산 것으로 나와요.'
  async function restore() {
    if (busy) return
    busy = 'restore'
    said = ''
    redraw()
    const recover = async () => {
      await Store.restorePurchases()
      if (!(await owned())) return false
      own()
      if (!busy) redraw()
      return true
    }
    try {
      if (await within(recover(), 15000)) {
        said = '산 것을 되찾았어요. ' + (ads ? '이제 광고가 안 나와요.' : '이제 졸업까지 이어서 할 수 있어요.')
      } else said = `이 휴대폰의 ${apple ? '애플' : '구글'} 계정으로 산 것이 없어요. 살 때 쓴 계정인지 확인해 주세요.`
    } catch (e) {
      said = /cancel/i.test(why(e)) ? '되찾기를 그만뒀어요.' : `${store}에 물어보지 못했어요. 인터넷이 되는지 보고 다시 눌러 주세요.`
    }
    busy = ''
    redraw()
  }

  // ── 창과 화면 ─────────────────────────────────────────
  const goods = ads ? '광고 없애기' : '끝까지 열기',
    rules =
      '<p class="shop-rules">만 19세 미만이면 부모님 허락을 받고 사 주세요. 허락 없이 산 것은 본인이나 부모님이 취소할 수 있어요. ' +
      `산 날부터 7일 안에는 ${store}에서 환불을 신청할 수 있어요.</p>`,
    buyButton = () =>
      btn(`<b>${buying ? '결제 확인 중이에요' : goods}</b><small>${price ? price + ', 한 번만 내요' : noPrice ? '가격을 받지 못했어요' : '가격 확인 중이에요'}</small>`, buy, 'shop-buy', !!busy || !price || buying) +
      (noPrice ? btn('가격 다시 확인', () => ask4price(true), 'shop-back shop-retry wide', !!busy) : ''),
    backButton = () => btn(busy === 'restore' ? '찾는 중이에요' : '산 것 되찾기', restore, 'shop-back', !!busy),
    answer = () => `<p class="shop-say" role="status">${said}</p>`
  // 열려 있는 창이나 화면만 다시 그린다.
  let page = null
  const sheetOpen = () => $('pop').open && !!$('inside').querySelector('.shop-menu')
  const redraw = () => {
    if (sheetOpen()) return sheet(true)
    if (page && $('book').dataset.view === page.view) page.draw()
  }
  function sheet(again) {
    if (!again) said = ''
    modal(
      paid() ? '앱 정보' : goods,
      '<div class="shop shop-menu">' +
        (paid()
          ? `<p>${ads ? '광고 없애기를 샀어요. 광고가 나오지 않아요.' : '끝까지 열기를 샀어요. 졸업까지 할 수 있어요.'}</p>${answer()}`
          : `<p>${
              ads
                ? '광고는 한 학년이 끝날 때 한 번만 나와요. 고3 때는 안 나와요. 이걸 사면 그 광고가 없어지고, ‘다르게 했다면’도 광고 없이 바로 봐요.'
                : '초5와 초6은 무료예요. 이걸 사면 중1부터 졸업까지 하고, 다음 아이도 계속 키울 수 있어요.'
            }</p>${buyButton()}${answer()}${rules}`) +
        `<div class="shop-row">${backButton()}${btn('앱 정보 보기', about, 'shop-back')}</div>` +
        `<p class="shop-tip">휴대폰을 바꿨거나 앱을 다시 깔았으면 ‘산 것 되찾기’를 눌러요. 돈은 또 나가지 않아요. ${apple ? '아이폰에서 산 것은 안드로이드' : '안드로이드에서 산 것은 아이폰'}에서 되찾을 수 없어요.</p></div>`,
    )
    ask4price()
  }
  const link = (to, text) => `<a href="${to}" target="_blank" rel="noopener">${text}</a>`
  function about() {
    const { name, mail, phone, address, number } = shopPlan.seller,
      lines = [
        ['만든 사람', name],
        ['이메일', mail && `<a href="mailto:${mail}">${mail}</a>`],
        ['전화', phone],
        ['주소', address],
        ['사업자등록번호', number],
      ].filter(([, v]) => v),
      build = document.querySelector('meta[name="app-build"]')?.content
    modal(
      '앱 정보',
      `<div class="shop"><p>자식농사 1회차 ${gameVersion}${build ? ` (${build})` : ''}</p>` +
        (lines.length ? `<dl class="shop-who">${lines.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : '') +
        `<h3>환불</h3><p>환불은 ${store}에서 신청해요. ${link(
          apple ? 'https://reportaproblem.apple.com' : 'https://play.google.com/store/account/orderhistory',
          apple ? '애플에 환불 신청하기' : '구글 플레이 주문 내역 열기',
        )}</p>` +
        (ads && !paid() ? '<h3>광고</h3><p>광고는 구글이 보내요. 보기 불편한 광고가 나오면 광고 구석의 작은 표시를 눌러 신고할 수 있어요.</p>' : '') +
        `<div class="shop-row">${btn('개인정보 처리방침', () => paper('개인정보 처리방침', 'privacy.html'), 'shop-back')}${btn('오픈소스', () => paper('오픈소스', 'notices.txt'), 'shop-back')}</div>` +
        (consent?.privacyOptionsRequirementStatus === 'REQUIRED' ? btn('광고 동의 바꾸기', changeConsent, 'shop-back wide') : '') +
        btn('의견 보내기', () => tellMaker(), 'shop-back wide') +
        `${btn('뒤로', () => sheet(), 'text wide')}</div>`,
    )
  }
  // 앱 안에 함께 들어 있는 글. 인터넷이 없어도 열린다.
  async function paper(title, file) {
    let body = '<p>글을 열지 못했어요. 앱을 껐다가 다시 켜 주세요.</p>'
    try {
      const text = await (await fetch(file)).text()
      const main = file.endsWith('.html') && new DOMParser().parseFromString(text, 'text/html').querySelector('main')
      // 제목은 창 위에 벌써 있다.
      if (main) main.querySelector('h1')?.remove()
      body = main
        ? main.innerHTML
        : `<pre>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`
    } catch {}
    modal(title, `<div class="shop shop-paper">${body}${btn('뒤로', about, 'gold wide')}</div>`)
  }

  // ── 광고 ──────────────────────────────────────────────
  let consent = null,
    revision = 0,
    changing = false,
    begun = false,
    loading = false,
    covering = null
  // 광고 자리 둘. at 은 받아 둔 때이고 0 이면 없다. 못 받으면 next 까지 기다렸다가 다시 받는다.
  const spot = (load, show) => ({ load, show, at: 0, next: 0, wait: minute, job: null }),
    ending = spot(
      () => AdMob.prepareInterstitial({ adId: unit, npa: true }),
      () => AdMob.showInterstitial({ adId: unit }),
    ),
    extra = spot(
      () => AdMob.prepareRewardVideoAd({ adId: rewardUnit, npa: true }),
      () => AdMob.showRewardVideoAd(),
    )
  const fresh = (ad = ending) => consent?.canRequestAds === true && ad.at > 0 && Date.now() - ad.at < 55 * minute
  // 인터넷이 없거나 켤 때 물어본 구매 내역이 아직 안 왔으면 이번 광고는 건너뛴다.
  const wants = () => ads && !!AdMob && checked && !paid() && !buying && !changing && !hand()
  async function changeConsent() {
    if (changing) return
    changing = true
    revision++
    ending.at = extra.at = 0
    consent = { ...consent, canRequestAds: false }
    try {
      await AdMob.showPrivacyOptionsForm()
    } catch {
      // 실패해도 이전 동의로 받은 광고를 다시 쓰지 않는다.
    } finally {
      changing = false
      redraw()
    }
  }
  async function fetchAd(ad) {
    if (!wants() || loading || ad.job || fresh(ad) || Date.now() < ad.next) return
    const seen = revision,
      valid = () => seen === revision && wants()
    loading = true
    try {
      if (consent?.canRequestAds !== true) {
        const info = await within(AdMob.requestConsentInfo(), 8000)
        if (!valid()) return
        consent = info
        if (info?.canRequestAds !== true && info?.isConsentFormAvailable) {
          const result = await AdMob.showConsentForm()
          if (!valid()) return
          consent = { ...info, ...result, canRequestAds: result?.canRequestAds === true }
        }
        if (consent?.canRequestAds !== true) throw Error('광고 요청 여부를 확인하지 못했다')
      }
      if (!begun) {
        await AdMob.initialize({ maxAdContentRating: 'ParentalGuidance' })
        AdMob.addListener('interstitialAdShowed', () => covering?.shown())
        AdMob.addListener('interstitialAdFailedToShow', () => covering?.over())
        AdMob.addListener('interstitialAdDismissed', () => covering?.over())
        AdMob.addListener('onRewardedVideoAdShowed', () => covering?.shown())
        AdMob.addListener('onRewardedVideoAdReward', () => covering?.earned?.())
        AdMob.addListener('onRewardedVideoAdFailedToShow', () => covering?.over())
        AdMob.addListener('onRewardedVideoAdDismissed', () => covering?.over())
        begun = true
      }
      if (!valid()) return
      // 기다리기를 그만둬도 광고 도구는 계속 받는다. 그것이 끝나기 전에 또 부르면 동의를 거두기 전의 광고가 새 광고를 덮는다.
      const job = (ad.job = ad.load())
      const clear = () => ad.job === job && (ad.job = null)
      job.then(clear, clear)
      await within(job, 30000)
      if (!valid()) return
      ad.at = Date.now()
      ad.wait = minute
    } catch {
      ad.next = Date.now() + ad.wait
      ad.wait = Math.min(ad.wait * 2, 10 * minute)
    } finally {
      loading = false
    }
  }
  function tick(s) {
    if (!ads || !s || s.end || paid() || year(s) > 8) return
    // 보상형은 올해 그냥 보는 한 번을 쓴 집에만 받아 둔다. 안 누를 사람 것까지 받으면 버리는 광고가 는다.
    if (moments.state(s, false) === 'ad' && calm(s)) fetchAd(extra)
    if (s.turn % 12 < 10) return
    fetchAd(ending)
    ask4price()
  }
  const last = () => read(shownKey, null) || {}
  function yearEnd() {
    const now = current(s)
    if (now?.kind !== 'yearend' || now.ad || covering || !wants() || !fresh() || !calm(s)) return false
    const was = last()
    if ((was.seed === s.seed && was.turn === s.turn) || Date.now() - (was.at || 0) < 10 * minute) return false
    page = { view: 'yr-ad', draw: notice }
    said = ''
    notice()
    return true
  }
  // 갑자기 광고가 뜨지 않게 먼저 한 장을 보여 준다. 광고를 없애는 길도 여기에 있다.
  function notice() {
    const now = grades[year(s)],
      again = $('book').dataset.view === 'yr-ad',
      offer = wants() && fresh()
    if (!again) {
      show({ place: 'living', who: 'none' }, '', '', '', { view: 'yr-ad' })
      $('caption').innerHTML = ''
    }
    write(
      `<div class="shop shop-card"><h1>${offer ? '여기서 광고가 하나 나와요' : '그대로 이어서 할 수 있어요'}</h1>` +
        `<p>${offer ? '광고를 보고 나면' : '계속하면'} ${now}${particle(now, '이/가')} 어떻게 끝났는지 나와요. 지금까지 한 것은 저장해 뒀어요.</p>` +
        btn(offer ? '광고 보기' : '계속하기', () => watch(offer), 'yr-go shop-watch', !!busy) +
        buyButton() +
        answer() +
        '<p class="shop-tip">저절로 나오는 광고는 한 학년에 한 번, 학년이 끝날 때만 있어요.</p>' +
        rules +
        btn('산 것 되찾기', restore, 'text shop-lost', !!busy) +
        '</div>',
    )
    if (!again && typeof Sound !== 'undefined') Sound.sfx('page')
  }
  function watch(offer) {
    const now = current(s)
    if (busy || !now) return
    now.ad = true
    // 화면에 '계속하기'를 보여 줬으면 그 사이 광고 준비가 끝나도 틀지 않는다.
    // 앞서 튼 광고가 아직 안 끝났어도 게임은 이어진다.
    const ready = offer && !covering && wants() && fresh()
    if (ready) put(shownKey, { seed: s.seed, turn: s.turn, at: Date.now() })
    page = null
    save()
    // 광고 밑에 학년 끝 화면을 미리 그려 둔다. 광고가 안 떠도 그대로 이어진다.
    render()
    if (!ready || !wants() || !fresh()) return
    play(ending, {
      // 키가 자라는 그림을 광고가 가렸다. 돌아오면 처음부터 다시 보여 준다.
      after: (up) => up && current(s) === now && $('book').dataset.view === 'yr-end' && !$('pop').open && render(),
    })
  }
  // 스스로 누른 광고. 끝까지 봤다는 소식을 받아야 보상이 있다. 닫힌 것만으로는 주지 않는다.
  const spaced = () => Date.now() - (last().at || 0) >= 10 * minute
  function offer(s) {
    if (hand()) return ''
    const how = moments.state(s, paid())
    return how !== 'ad' ? how : !covering && wants() && fresh(extra) && calm(s) && spaced() ? 'ad' : ''
  }
  // onEarned 는 보상 소식이 온 그 자리에서 부른다. 광고를 닫기 전에 앱이 꺼져도 본 것이 남게 거기서 저장한다.
  function reward(onEarned) {
    if (busy || covering || !wants() || !fresh(extra)) return Promise.resolve(false)
    return new Promise((done) => {
      let got = false
      play(extra, {
        patience: 3000,
        earned: () => {
          if (got) return
          got = true
          onEarned?.()
        },
        after: () => done(got),
        got: () => got,
      })
    })
  }
  // 받아 둔 광고 하나를 튼다. after 는 게임을 놓아줄 때 꼭 한 번 부른다.
  // 놓아주는 것과 광고가 끝나는 것은 다르다. 늦게 뜨는 광고가 있어서, 정말 끝났다는 소식이 올 때까지 다른 광고는 안 튼다.
  // 그래야 앞 광고의 보상이 뒤 광고에 붙지 않는다.
  function play(ad, { after, earned, got = () => true, patience = 1500 }) {
    ad.at = 0
    const cloth = document.createElement('div')
    // 끄고 켜는 짝이 어긋나지 않게 바뀔 때만 부른다.
    let hushed = false
    const quiet = (on) => {
      if (hushed === on) return
      hushed = on
      if (typeof Sound !== 'undefined') Sound.rest(on)
    }
    cloth.className = 'shop-cloth'
    document.body.append(cloth)
    quiet(true)
    let up = false,
      freed = false
    const free = () => {
      if (freed) return
      freed = true
      clearTimeout(clock)
      document.removeEventListener('visibilitychange', back)
      cloth.remove()
      quiet(false)
      after(up)
    }
    const end = () => {
      if (covering !== mine) return
      covering = null
      clearTimeout(late)
      free()
      quiet(false)
    }
    const mine = {
      shown: () => {
        up = true
        clearTimeout(clock)
        put(shownKey, { ...last(), at: Date.now() })
        if (freed) quiet(true)
      },
      earned: () => {
        earned?.()
        // 닫힌 다음에 온 보상 소식이면 기다리던 것을 끝낸다.
        if (closed) end()
      },
      // 보상 소식이 닫힌 소식보다 늦게 오는 휴대폰이 있다. 게임은 놓아주되, 광고 도구의 마지막 대답이 올 때까지 자리는 비우지 않는다.
      // 자리를 먼저 비우면 늦은 보상이 다음 광고에 붙는다.
      over: () => {
        closed = true
        got() ? end() : setTimeout(free, 1500)
      },
    }
    let closed = false
    const clock = setTimeout(free, patience),
      // 떴는데 닫혔다는 소식이 끝내 안 오면 게임만 놓아준다. 자리는 안 비운다. 이번에 켠 동안 광고가 더 안 나올 뿐, 보상이 엇갈리지는 않는다.
      late = setTimeout(() => (free(), quiet(false)), 5 * minute)
    // 광고 화면에서 게임으로 돌아왔는데 닫혔다는 소식이 없으면 조금만 기다렸다가 놓아준다.
    const back = () => document.visibilityState === 'visible' && up && setTimeout(free, 3000)
    document.addEventListener('visibilitychange', back)
    covering = mine
    // 보상형은 보상을 받은 때에만 대답이 온다. 소식을 놓쳐도 이 대답으로 안다.
    ad.show().then(
      () => earned && covering === mine && mine.earned(),
      // 거절은 안 떴거나 끝까지 안 봤다는 뜻이다. 더 기다릴 것이 없다.
      end,
    )
  }

  // ── 끝까지 열기 ───────────────────────────────────────
  const locked = () => !ads && !paid()
  function gate(s) {
    if (!locked() || s.end || year(s) < 4) return false
    page = { view: 'yr-ad', draw: wall }
    if ($('book').dataset.view !== 'yr-ad') said = ''
    wall()
    return true
  }
  function wall() {
    if ($('book').dataset.view !== 'yr-ad') {
      show({ place: 'living', who: 'none' }, '', '', '', { view: 'yr-ad' })
      $('caption').innerHTML = ''
    }
    write(
      `<div class="shop shop-card"><h1>${tell(s, '{아이}이/가 초등학교를 졸업했어요')}</h1><p>무료로 하는 것은 여기까지예요. 한 번 사면 중1부터 졸업까지 하고, 다음 아이도 계속 키울 수 있어요. 지금까지 한 것은 저장해 뒀어요.</p>` +
        buyButton() +
        answer() +
        rules +
        `<div class="shop-row">${backButton()}${btn('첫 화면으로', goHome, 'shop-back')}</div></div>`,
    )
    ask4price()
  }
  function stop() {
    if (!locked()) return false
    sheet()
    return true
  }

  Store.addListener('transactionUpdated', (t) => {
    if (!mine(t)) return
    own()
    redraw()
  })
  nativeApp.ready.then(look)
  return {
    on: true,
    paid,
    button: (cls = '') => btn(paid() ? '앱 정보' : goods, () => sheet(), cls),
    sheet: () => sheet(),
    tick,
    yearEnd,
    gate,
    stop,
    offer,
    reward,
    calm,
  }
})()
