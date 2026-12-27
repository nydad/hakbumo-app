'use strict'
// 졸업 앨범, 저장해 두는 자리, 두 이야기 견주기.
const bookmarkKey = 'hakbumo-bookmarks',
  previousKey = 'hakbumo-previous'
// 지금 이어서 할 집과 남겨 둘 값어치. 하던 집은 2, 졸업까지 마친 집은 1, 막 만들고 만 집은 0 이다.
// 저장을 덮어써도 되는지를 이것으로 정한다. start.js, keepsafe.js, vowcard.js 도 함께 쓴다.
const savedHouse = () => {
    const z = read(slot)
    return z?.version === 3 ? z : null
  },
  houseWorth = (z) => (!z ? 0 : z.end ? 1 : z.turn > START || z.week > 0 ? 2 : 0),
  houseCalled = (z) => `${tell(z, '{아이}네')}(${stamp(z)})`
const {
  keepRecord,
  wallCount,
  leftOver,
  roundOf,
  albumView,
  canMakeCopy,
  bookmarks,
  returnTo,
  compareLetters,
  moveInto,
  openBook,
} = (() => {
  // 앨범에는 최근 열두 권만 남는다. 한 번 본 결말은 따로 적어 두어 액자가 도로 비지 않게 한다.
  const frameKey = 'hakbumo-frames',
    roundKey = 'hakbumo-rounds'
  const wonText = (v) => (v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('ko-KR') + '만 원'
  // 저장한 때를 구분하는 번호. 같은 아이로 다시 시작해도 앨범에서 다른 권이 된다.
  const freshNumber = () => crypto.getRandomValues(new Uint32Array(1))[0]
  const childOf = (r) => recordFamily(r).name

  // ── 졸업 앨범 ──
  function frames() {
    const wall = read(frameKey, {})
    for (const r of read(archiveKey, []))
      if (endings[r.tie] && !wall[r.tie]) wall[r.tie] = { count: 1, name: childOf(r) }
    return wall
  }
  function wallCount() {
    const wall = frames(),
      ties = Object.keys(endings)
    return { found: ties.filter((k) => wall[k]).length, all: ties.length }
  }
  // 아직 못 본 것이 몇 가지인가. 앨범의 맨 앞, 결말 마지막 장, 첫 화면의 이어 하기 단추가 같은 수를 적는다.
  // 하던 집에서 겪은 일까지 주워 담고 센다. 안 그러면 바로 밑 목록의 수와 어긋난다.
  function leftOver() {
    const lived = gatherLived(),
      { found, all } = wallCount()
    return {
      ends: all - found,
      loves: Object.keys(hearts.plots).length - lovesMet(lived).length,
      trials: Object.keys(affairs).filter((id) => !lived.affairs?.[id]).length,
    }
  }
  const leftLine = () => {
    const { ends, loves, trials } = leftOver(),
      rows = [ends && `못 본 결말 ${ends}`, loves && `못 만난 첫사랑 ${loves}`, trials && `안 겪은 큰일 ${trials}`].filter(Boolean)
    return rows.length ? rows.join(', ') : '결말과 첫사랑과 큰일을 모두 봤어요.'
  }
  // 제목의 '1회차'. 아이를 졸업시킬 때마다 하나씩 는다.
  // 저장해 둔 때로 돌아가 다시 끝내면 그 판의 회차 그대로다. 회차를 안 적던 때의 기록은 앨범의 권수로 센다.
  const lastRound = () => read(roundKey, 0) || read(archiveKey, []).length
  const roundOf = (z) => z?.round || lastRound() + 1
  function keepRecord(r) {
    put(roundKey, Math.max(lastRound(), r.round || 1))
    const old = read(archiveKey, []).filter((o) => o.runId !== r.runId)
    const wall = frames()
    wall[r.tie] = { count: (wall[r.tie]?.count || 0) + 1, name: childOf(r) }
    put(archiveKey, [r, ...old].slice(0, 12))
    put(frameKey, wall)
    // 첫사랑이 어떻게 됐는지는 졸업한 뒤에야 적힌다.
    gatherLived()
    if (typeof vowCard !== 'undefined') vowCard.keep(r)
  }
  // 어떤 집에서 어디서부터 산 이야기인지
  function lineage(r) {
    if (!r.origin) return '예전에 남긴 이야기'
    const z = recordFamily(r)
    return (
      `${tell(z, '{나}과/와 {딸}')}, ${presets[z.family.diff]?.name || '우리 집'}` +
      (elderKid(z) ? tell(z, '. {첫째} 동생') : nextKid(z) ? `. ${calledName(z.elder.name)}의 아이` : '') +
      (z.rewind ? `. ${z.rewind}부터 키웠어요` : '')
    )
  }
  function sameBeginning(a, b) {
    return (
      a?.origin?.family &&
      b?.origin?.family &&
      a.origin.seed != null &&
      a.origin.seed === b.origin.seed &&
      ['girl', 'mom', 'diff'].every((k) => a.origin.family[k] === b.origin.family[k])
    )
  }
  const bookRow = (r, go) =>
    btn(
      `${endingBook.workShot(r)}<span><b>${childOf(r)}, ${r.title}</b><small>${
        (endings[r.tie] || endings.repair)[0]
      }</small><small>${lineage(r)}</small></span>`,
      go,
      'bookRow',
    )
  // ── 앨범을 넘기는 틀 ──
  // 휴대폰에서는 차례 한 장에서 칸을 고르고, 칸마다 한 화면에 들어가는 만큼씩 넘긴다. 넓은 화면에서는 갈피가 위에 있고 한 칸을 통째로 편다.
  const handy = () => innerWidth <= 810
  let flipping = null
  function leaf(title, body, { n = 0, all = 1, go, foot = '', back, backName, tab = '' } = {}) {
    modal(
      title,
      `<div class="album" data-tab="${tab}">${handy() ? '' : tabRow(tab)}${body}` +
        (all > 1
          ? `<div class="albumTurn">${btn('‹', () => go(n - 1), '', !n, '앞 장')}<span>${n + 1} / ${all}</span>${btn('›', () => go(n + 1), '', n === all - 1, '뒤 장')}</div>`
          : '') +
        foot +
        (back ? btn(backName || (handy() ? '앨범 목차로' : '앨범으로'), back, 'text wide' + (all > 1 ? '' : ' albumLow')) : '') +
        '</div>',
    )
    flipping = all > 1 ? { back: () => n && go(n - 1), next: () => n < all - 1 && go(n + 1) } : null
    hookSwipe()
  }
  let hooked = false
  function hookSwipe() {
    if (hooked) return
    hooked = true
    let from = null
    const open = () => $('pop').open && $('inside').querySelector('.albumTurn') && flipping
    $('inside').addEventListener('touchstart', (e) => (from = open() && e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null), { passive: true })
    $('inside').addEventListener('touchend', (e) => {
      const at = from && open()
      if (!at) return
      const x = e.changedTouches[0].clientX - from[0],
        y = e.changedTouches[0].clientY - from[1]
      from = null
      if (Math.abs(x) > 56 && Math.abs(y) < Math.abs(x) * 0.6) at[x > 0 ? 'back' : 'next']()
    })
  }
  // 한 칸을 size 개씩 나눈다. 넓은 화면에서는 나누지 않는다.
  function spread(title, tab, rows, size, wrap, n = 0, { lead = '', foot = '' } = {}) {
    // 키가 작은 휴대폰에서는 한 장에 덜 담는다.
    const per = handy() ? (innerHeight < 620 ? Math.ceil(size * 0.65) : size) : rows.length || 1,
      all = Math.max(1, Math.ceil(rows.length / per))
    n = Math.max(0, Math.min(n, all - 1))
    leaf(title, (n ? '' : lead) + wrap(rows.slice(n * per, (n + 1) * per).join('')), {
      n,
      all,
      go: (to) => spread(title, tab, rows, size, wrap, to, { lead, foot }),
      foot,
      back: handy() ? albumView : null,
      tab,
    })
  }
  const nameTag = (name) => tell({ ...recordFamily({}), name }, '{아이}네 집')

  // 창에 무엇이 들었는지에 따라 휴대폰에서 창의 크기를 정한다. 수첩, 앨범, 보내는 그림은 화면을 꽉 채운다.
  new MutationObserver(() => {
    for (const [name, inside] of [
      ['albumPop', '.album'],
      ['sharePop', '.shareBox'],
      ['fp-pop', '.fp-book'],
    ])
      document.getElementById('pop').classList.toggle(name, !!document.querySelector('#inside ' + inside))
  }).observe(document.getElementById('inside'), { childList: true })

  // ── 결말 ──
  function openBook(entries, i) {
    const r = entries[i],
      title = tell(recordFamily(r), '{아이}네 이야기'),
      diary = recall.days(r).sort((a, b) => a.turn - b.turn),
      readPage = (n) => {
        const v = diary[n]
        leaf(v.name, `<div class="diaryLeaf"><small>${v.when}</small><p>${v.text}</p></div>`, {
          n, all: diary.length, go: readPage, tab: 'ends', back: () => openBook(entries, i), backName: '이 아이의 앨범으로',
        })
      },
      deeds =
        '<div class="bookDeeds">' +
        (diary.length ? btn(`그때 쓴 일기 ${diary.length}편`, () => readPage(0), 'gold') : '') +
        btn('그림 한 장으로 보내기', () => share.card(r, () => openBook(entries, i)), diary.length ? '' : 'gold') +
        (entries.length > 1 ? btn('다른 이야기와 견줘 보기', () => pickPair(entries, i), 'mint') : '') +
        (r.origin && !r.origin.elder ? btn('같은 아이 다시 키우기', () => returnTo(r.origin, true)) : '') +
        '</div>'
    if (!handy()) return leaf(title, `<p class="small bookWide">${lineage(r)}</p>` + btn(tell(recordFamily(r), '{아이}은/는 이런 아이였어요'), () => kidPage(entries, i), 'mint wide') + endingBook(r) + '<hr>' + deeds, { back: albumView, tab: 'ends' })
    leaf(
      title,
      `<div class="bookCover">${endingBook.workShot(r)}<h3>${(endings[r.tie] || endings.repair)[0]}</h3>` +
        `<p>${r.title}<small>${lineage(r)}</small></p>${typeof vowCard !== 'undefined' ? vowCard.stamps(r) : ''}</div>` +
        `<div class="bookTwo">${btn('이런 아이였어요', () => kidPage(entries, i), 'mint')}${btn('처음부터 읽기', () => readBook(entries, i), 'primary')}</div>` +
        deeds,
      { back: albumView, tab: 'ends' },
    )
  }
  // ── 이런 아이였어요 ──
  // 졸업시킨 아이를 다시 만나는 장. 자란 사진, 알아낸 성향, 이 아이라서 그렇게 된 일, 편지 한 줄, 가 보지 않은 길이 있다.
  // 다 그 아이의 졸업 기록에 든 것만 쓴다. 이 칸이 없던 때의 기록은 있는 것만 보인다.
  function kidPage(entries, i, n = 0) {
    const r = entries[i],
      z = recordFamily(r),
      shots = r.keepsakes || [],
      line = moments.plain(r.thanks?.say || r.dayWords || ''),
      parts = [
        shots.length && `<h3>자란 사진</h3><div class="kidStrip">${shots.map((k) => `<figure>${photoWithUs(k, z)}<figcaption>${gradeOf(k.turn)}</figcaption></figure>`).join('')}</div>`,
        r.natures?.length && `<h3>알아낸 성향 ${r.natures.length}가지</h3><ul class="kidNatures">${r.natures.filter((v) => natureIcons[v.key]).map((v) => `<li>${icon(natureIcons[v.key], 20)}${v.name}</li>`).join('')}</ul>`,
        r.because?.length && `<h3>이 아이라서</h3>${endingBook.because(r)}`,
        r.roads?.length && `<h3>가 보지 않은 길</h3>${r.roads.map((v) => `<div class="kidRoad"><small>${stamp({ turn: v.t })}, ${v.title}</small><p>${v.other}</p><p>${v.got}</p></div>`).join('')}`,
        line && `<h3>${tell(z, '{아이}이/가 남긴 말')}</h3><p class="kidLine">${line}</p>`,
      ].filter(Boolean),
      page = Math.min(n, Math.max(0, parts.length - 1))
    leaf(tell(z, '{아이}은/는 이런 아이였어요'), `<div class="kidPage">${(handy() ? parts.slice(page, page + 1) : parts).join('') || '<p>이 아이의 기록은 졸업 앨범에만 남아 있어요.</p>'}</div>`, {
      n: page,
      all: handy() ? Math.max(1, parts.length) : 1,
      go: (to) => kidPage(entries, i, to),
      back: () => openBook(entries, i),
      tab: 'ends',
    })
  }
  // 휴대폰에서 한 권을 한 화면씩 읽는다. 결말 화면과 같은 방법으로 나눈다.
  function readBook(entries, i) {
    const r = entries[i]
    leaf(tell(recordFamily(r), '{아이}네 이야기'), `<div class="bookLeaf">${endingBook(r)}</div><div class="albumTurn"></div>`, { tab: 'ends' })
    const box = $('inside').querySelector('.bookLeaf'),
      bar = $('inside').querySelector('.albumTurn'),
      { steps, lay, over } = endingBook.pour(box, undefined, '')
    const open = (at) => {
      lay(at)
      box.scrollTop = 0
      box.classList.toggle('finMoreBelow', over() > 1)
      const last = at === steps.length - 1
      bar.innerHTML =
        btn('‹', () => (at ? open(at - 1) : openBook(entries, i)), '', false, '앞 장') +
        `<span>${at + 1} / ${steps.length}</span>` +
        btn(last ? '덮기' : '›', () => (last ? openBook(entries, i) : open(at + 1)), '', false, last ? '' : '뒤 장')
      flipping = { back: () => (at ? open(at - 1) : openBook(entries, i)), next: () => !last && open(at + 1) }
    }
    open(0)
  }
  // 아이가 준 상장. 이름만 모아 두고, 못 받은 것은 몇 장인지만 알려 준다.
  function awardRow() {
    if (typeof awardShelf !== 'function') return ''
    const { found, all, names } = awardShelf()
    if (!found) return ''
    return (
      `<h3>아이가 준 상장 ${found} / ${all}</h3><ul class="wallAwards">` +
      names
        .filter((v) => v.got)
        .map((v) => `<li>${v.name}${v.got > 1 ? `<small>${v.got}번</small>` : ''}</li>`)
        .join('') +
      '</ul>'
    )
  }
  function endFrames() {
    const entries = read(archiveKey, []),
      wall = frames()
    return Object.entries(endings).map(([tie, row]) => {
      const seen = wall[tie]
      if (!seen)
        return (
          '<li class="wallFrame empty"><span class="wallPicture" aria-label="아직 못 본 결말">?</span>' +
          `<small>${row[2]}</small></li>`
        )
      const at = entries.findIndex((r) => r.tie === tie)
      // 액자 속 달은 결말 화면의 우리 집과 같다.
      const home = { ...recordFamily(entries[at]), turn: row[6] || 109 }
      const inside = `<span class="wallPicture">${albumImage(row[3], home)}</span><b>${row[0]}</b><small>${
        seen.count > 1 ? seen.count + '번 봤어요' : nameTag(seen.name)
      }</small>`
      // 오래된 권은 사라졌어도 액자는 남는다. 그때는 결말 글만 다시 읽는다.
      return `<li class="wallFrame">${btn(inside, () =>
        at >= 0
          ? openBook(entries, at)
          : leaf(row[0], `<div class="bookCover">${albumImage(row[3], home)}</div><p>${tell({ ...recordFamily({}), name: seen.name }, row[1])}</p>`, {
              back: () => endWall(),
              tab: 'ends',
            }),
      )}</li>`
    })
  }
  const wallOf = (rows) => `<ul class="wall">${rows}</ul>`
  function endWall(n = 0) {
    const { found, all } = wallCount()
    if (handy()) {
      // 본 결말을 앞에 건다. 빈 액자부터 나오면 내가 본 것을 찾아 넘겨야 한다.
      const rows = endFrames().sort((a, b) => a.includes(' empty"') - b.includes(' empty"'))
      return spread('결말', 'ends', rows, 6, wallOf, n)
    }
    const entries = read(archiveKey, [])
    leaf(
      '졸업 앨범',
      `<p class="wallTop bookWide"><b>모은 결말 ${found} / ${all}</b><span class="wallBar"><i style="width:${
        (found / all) * 100
      }%"></i></span></p>` +
        (found < all
          ? '<p class="small">새로운 결말을 볼 때마다 액자가 하나씩 채워져요. 빈 액자 밑에 단서를 적어 뒀어요.</p>'
          : '') +
        `<p class="small albumLeft">${leftLine()}</p>` +
        wallOf(endFrames().join('')) +
        awardRow() +
        (entries.length
          ? '<h3>졸업한 아이들</h3><p class="small">최근 열두 명까지 남아요.</p><div class="stack bookRows">' +
            entries.map((r, i) => bookRow(r, () => openBook(entries, i))).join('') +
            '</div>' +
            (entries.length > 1 ? btn('두 이야기 견줘 보기', () => pickPair(entries), 'mint wide') : '')
          : ''),
      { tab: 'ends' },
    )
  }
  function kidsShelf(n = 0) {
    const entries = read(archiveKey, [])
    spread('졸업한 아이들', 'books', entries.map((r, i) => bookRow(r, () => openBook(entries, i))), 4, (t) => `<div class="stack bookRows">${t}</div>`, n, {
      foot: entries.length > 1 ? btn('두 이야기 견줘 보기', () => pickPair(entries), 'mint wide') : '',
    })
  }

  // ── 겪은 큰일 ──
  const gradeOf = (turn) => grades[Math.floor(turn / 12)] || ''
  const placeOf = (row) => photoWithUs(row, recordFamily({ origin: { name: row.child, seed: row.seed, area: row.area, family: row.family, elder: row.elder } }))
  const homesOf = (all, id) => Object.values(all.affairs[id] || {}).reverse()
  function trialWall(n = 0) {
    const all = gatherLived()
    const met = Object.keys(affairs)
      .filter((id) => all.affairs[id])
      .sort((a, b) => homesOf(all, b)[0].turn - homesOf(all, a)[0].turn)
      .map((id) => {
        const rows = homesOf(all, id),
          { name, line, turn } = rows[0]
        return `<li class="wallFrame met">${btn(
          `<span class="wallPicture">${placeOf(rows[0])}<em>${gradeOf(turn)}</em></span><b>${name}</b><small>${line}</small>`,
          () => openTrial(id, 0, n),
        )}</li>`
      })
    // 안 겪은 일은 이름을 적지 않는다. 시작할 때의 한 장면과 언제쯤 어떤 집에 오는지만 알려 준다.
    const unmet = Object.keys(affairs)
      .filter((id) => !all.affairs[id] && affairs[id].hint)
      .map((id) => {
        const { hint, short } = affairTip(id)
        return `<li class="wallFrame unmet"><span class="wallPicture">${albumImage(storyOf(affairs[id].open)?.place || 'living')}</span><b>${hint}</b><small>${short}</small></li>`
      })
    spread('겪은 큰일', 'trials', [...met, ...unmet], 6, wallOf, n, {
      lead: met.length ? '' : '<p class="small">큰일이 끝나면 여기에 바로 적혀요. 졸업할 때까지 안 기다려도 돼요.</p>',
    })
  }
  // 큰일 하나. 여러 집에서 겪었으면 집을 바꿔 가며 본다.
  function openTrial(id, which = 0, from = 0) {
    const rows = homesOf(gatherLived(), id),
      r = rows[which],
      z = recordFamily({ origin: { name: r.child, family: r.family } })
    leaf(
      r.name,
      `<div class="trial">${placeOf(r)}<p class="tag">${tell(z, '{아이}네')}, ${stamp({ turn: r.turn })}${r.weeks > 5 ? ` / ${countMonths(r.weeks)} 동안` : ''}</p>` +
        `<h3>${r.line}</h3>${r.text ? `<p>${r.text}</p>` : ''}</div>` +
        (rows.length > 1
          ? '<div class="chips">' + rows.map((v, i) => btn(tell(recordFamily({ origin: { name: v.child } }), '{아이}네') + ' ' + gradeOf(v.turn), () => openTrial(id, i, from), i === which ? 'on' : '')).join('') + '</div>'
          : '') +
        (typeof recall !== 'undefined' && recall.page(id, r) ? btn(tell(z, '{아이}이/가 그날 쓴 일기'), () => openDiary(recall.page(id, r), () => openTrial(id, which, from)), 'mint wide') : '') +
        btn('그림 한 장으로 보내기', () => share.day(r, () => openTrial(id, which, from)), 'gold wide') +
        btn('겪은 큰일로', () => trialWall(from), 'text wide albumLow'),
      { tab: 'trials' },
    )
  }
  // ── 첫사랑 ── 줄거리는 집마다 하나씩 온다(hearts.js). 못 만난 것은 어떻게 시작되는지와 언제쯤인지만 그림자로 건다.
  const loveBook = {
    eraser: ['짝꿍이 잘라 준 지우개', '필통에 반쪽짜리 지우개가 있는데 못 버리게 한다', '초6'],
    silent: ['합창 연습을 안 빠지는 이유', '노래를 싫어하던 아이가 합창 연습을 하루도 안 빠진다', '중1'],
    pal: ['셋이 찍은 사진', '셋이 찍은 사진을 크게 키워서 보여 준다', '중1~중2'],
    refuse: ['고백 편지에 답을 못 한 4일', '편지를 받고 나서 4일째 누구를 피해 다닌다', '중2'],
    gloves: ['한 짝씩 나눠 낀 장갑', '새로 산 샴푸가 열흘 만에 없어진다', '중2~중3'],
    library: ['토요일 도시락 2인분', '늦잠 자던 아이가 토요일 아침마다 도서관에 간다', '중3'],
    secret: ['편의점 앞의 노란 머리', '편의점 앞에 같이 있던 사람이 누구인지 말을 안 한다', '중3'],
    breakup: ['“나 사귀는 사람 있어”', '설거지하는 내 뒤에 와서 할 말이 있다고 한다', '고1'],
  }
  // 칸이 생기기 전에 겪은 집은 그 첫사랑의 첫 이야기를 읽었는지로 안다.
  const lovesMet = (all) => {
    const met = read('hakbumo-met', [])
    return Object.keys(loveBook).filter((id) => all.loves?.[id] || met.includes(hearts.plots[id].first))
  }
  function loveShelf(n = 0) {
    const all = gatherLived(),
      met = lovesMet(all),
      picture = (id) => {
        const e = storyOf(hearts.plots[id].first)
        return albumImage(typeof e?.place === 'string' ? e.place : 'living')
      }
    const rows = Object.entries(loveBook)
      .sort(([a], [b]) => met.includes(b) - met.includes(a))
      .map(([id, [name, hint, when]]) => {
        if (!met.includes(id)) return `<li class="wallFrame unmet"><span class="wallPicture">${picture(id)}</span><b>${hint}</b><small>${when}</small></li>`
        const seen = Object.values(all.loves[id] || {}),
          kids = [...new Set(seen.map((v) => calledName(v.child)))].join(', '),
          line = seen.findLast((v) => v.line)?.line,
          inside = `<span class="wallPicture">${picture(id)}<em>${when}</em></span><b>${name}</b><small>${kids || '만난 첫사랑'}</small>`
        return `<li class="wallFrame met">${line ? btn(inside, () => leaf('첫사랑', `<div class="trial">${picture(id)}<p class="tag">${kids}</p><h3>${name}</h3><p>${line}</p></div>`, { back: () => loveShelf(n), tab: 'loves' })) : inside}</li>`
      })
    spread('첫사랑', 'loves', rows, 6, wallOf, n, {
      lead: met.length ? '' : '<p class="small">아이마다 첫사랑이 하나씩 와요. 누구를 어떻게 좋아하는지는 키워 봐야 알아요.</p>',
    })
  }
  // ── 아이 일기 ── 글은 story/diary.js, 어느 쪽을 읽을 수 있는지는 engine/recall.js 가 정한다.
  function openDiary(v, back) {
    leaf('아이 일기', v.locked ? '<p>아직 못 읽어요. 졸업하는 날 아이가 일기장을 줘요.</p>' : `<div class="diaryLeaf"><small>${v.when}</small><p>${v.text}</p></div>`, {
      tab: 'diary',
      foot: btn('앞으로 돌아가기', back, 'text wide albumLow'),
    })
  }
  function diaryShelf(n = 0) {
    const all = gatherLived(),
      pages = Object.keys(affairs).flatMap((id) =>
        ['good', 'bad'].flatMap((how) => {
          const r = homesOf(all, id).find((v) => v.how === how && recall.page(id, v) && !recall.page(id, v).locked)
          return r ? [{ ...recall.page(id, r), name: r.name, turn: r.turn }] : []
        }),
      )
    const rows = [...pages, ...recall.days()].sort((a, b) => a.turn - b.turn).map((v) => `<li>${btn(`<b>${v.name}</b><small>${v.when}</small>`, () => openDiary(v, () => diaryShelf(n)))}</li>`)
    spread('아이 일기', 'diary', rows, 6, (t) => `<ul class="diaryRows">${t}</ul>`, n, {
      lead: `<p class="small">${rows.length ? '졸업한 아이들의 일기예요. 같은 큰일도 어떻게 넘겼는지에 따라 다른 이야기가 남아요.' : '아이가 졸업하면 그동안 쓴 일기를 여기서 읽을 수 있어요.'}</p>`,
    })
  }
  const countMonths = (weeks) => ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'][Math.min(10, Math.max(1, Math.round(weeks / 4.3)))] + ' 달'

  // ── 만난 아이 ──
  function natureShelf(n = 0) {
    const all = gatherLived()
    const rows = natures.map((v) => {
      const seen = Object.values(all.kids[v.key] || {})
      const cells = natureWords[v.key].map((w, side) => {
        const who = [...new Set(seen.filter((k) => k.side === side).map((k) => k.child))]
        return who.length
          ? `<span class="on"><b>${w.name}</b><small>${who.map(calledName).join(', ')}</small></span>`
          : '<span><b>아직 못 본 성향</b></span>'
      })
      return `<li><h4>${icon(natureIcons[v.key], 22)}${v.ask}</h4><div>${cells.join('')}</div></li>`
    })
    spread('아이 성향', 'kids', rows, 4, (t) => `<ul class="metKids">${t}</ul>`, n, {
      lead: '<p class="small">키우면서 알아낸 아이 성향이에요. 아이마다 달라요.</p>',
    })
  }

  // ── 보낸 고등학교 ──
  function schoolShelf(n = 0) {
    const all = gatherLived()
    const rows = Object.keys(highNames).map((k) => {
      const seen = Object.values(all.highs[k] || {}),
        [kind, about] = highAbout[k].split(': ')
      return seen.length
        ? `<li class="on">${icon('cap', 26)}<span><b>${seen.at(-1).school}</b><small>${kind}. ${[...new Set(seen.map((v) => calledName(v.child)))].join(', ')}</small></span></li>`
        : `<li>${icon('cap', 26)}<span><b>${kind}</b><small>${about}</small></span></li>`
    })
    if (handy()) rows.sort((a, b) => b.startsWith('<li class="on"') - a.startsWith('<li class="on"'))
    spread('보낸 고등학교', 'highs', rows, 6, (t) => `<ul class="metHighs">${t}</ul>`, n)
  }

  // ── 받은 쪽지 ── 글과 모양은 visit.js 가 갖고 있다.
  const notesOf = () => (typeof visit !== 'undefined' && visit.notes ? visit.notes() : [])
  function noteShelf(n = 0) {
    const list = notesOf().slice().reverse()
    const rows = list.map((v, i) =>
      btn(`<b>${v.lines[0]}</b><small>${v.stamp}, ${calledName(v.name)}</small>`, () => openNote(list, i, n), 'noteRow'),
    )
    spread('받은 쪽지', 'notes', rows, 6, (t) => `<div class="noteRows">${t}</div>`, n, {
      lead: list.length ? '' : '<p class="small">다음 날 다시 켜면 아이가 쪽지를 남겨 두었을 때가 있어요. 받은 쪽지는 여기에 모여요.</p>',
    })
  }
  function openNote(list, i, from) {
    const v = list[i]
    leaf('받은 쪽지', `<div class="noteOpen"><p class="small">${v.seen || ''}</p>${visit.noteHtml(v)}</div>`, {
      n: i,
      all: list.length,
      go: (to) => openNote(list, to, from),
      foot: btn('쪽지 모두 보기', () => noteShelf(from), 'text wide' + (list.length > 1 ? '' : ' albumLow')),
      tab: 'notes',
    })
  }

  // ── 차례 ──
  function shelves() {
    const all = gatherLived(),
      { found, all: ends } = wallCount(),
      books = read(archiveKey, []),
      sides = sum(Object.values(all.kids).map((rows) => new Set(Object.values(rows).map((v) => v.side)).size)),
      kinds = sum(natures.map((n) => natureWords[n.key].length)),
      trials = Object.keys(all.affairs).filter((id) => affairs[id]).length
    return [
      ['ends', '결말', `${found} / ${ends}`, 'family', endWall],
      ...(handy() && books.length ? [['books', '졸업한 아이들', String(books.length), 'album', kidsShelf]] : []),
      ['trials', '겪은 큰일', `${trials} / ${Object.keys(affairs).length}`, 'alert', trialWall],
      ['loves', '첫사랑', `${lovesMet(all).length} / ${Object.keys(loveBook).length}`, 'heart', loveShelf],
      ...(typeof recall === 'undefined' ? [] : [['diary', '아이 일기', recall.count().join(' / '), 'bookmark', diaryShelf]]),
      ['kids', '아이 성향', `${sides} / ${kinds}`, 'heart', natureShelf],
      ['highs', '보낸 고등학교', `${Object.keys(all.highs).length} / ${Object.keys(highNames).length}`, 'cap', schoolShelf],
      ['notes', '받은 쪽지', `${notesOf().length}${typeof visit !== 'undefined' && visit.noteAll ? ' / ' + visit.noteAll : ''}`, 'letter', noteShelf],
      ...(typeof vowCard !== 'undefined' ? vowCard.rows(leaf) : []),
    ]
  }
  const tabRow = (now) =>
    `<div class="albumTabs">${shelves()
      .map(([key, name, count, , go]) => btn(`${name}<small>${count}</small>`, () => go(), key === now ? 'on' : ''))
      .join('')}</div>`
  function albumView() {
    if (!handy()) return endWall()
    const awards = typeof awardShelf === 'function' ? awardShelf() : null
    leaf(
      '졸업 앨범',
      `<p class="small albumLeft">${leftLine()}</p><div class="albumList">${shelves()
        .map(([, name, count, pic, go]) => btn(`${icon(pic, 26)}<b>${name}</b><small>${count}</small>`, () => go()))
        .join('')}${awards?.found ? btn(`${icon('행운', 26)}<b>아이가 준 상장</b><small>${awards.found} / ${awards.all}</small>`, () => leaf('아이가 준 상장', awardRow(), { back: albumView })) : ''}</div>`,
    )
  }
  // ── 저장해 두는 자리 ──
  // 놀이를 하는 중에는 화면에만 있는 값이 있어 저장하지 않는다.
  const canMakeCopy = () => !preview && view !== 'start' && !!s && !s.end && !miniRun
  const summaryOf = (z) => `${tell(z, '{아이}네, {동네}')}. 통장에 ${wonText(z.현금)}`
  // ‘바로 전 저장’에는 한 집만 남는다. 막 만들고 만 집이나 졸업한 집이 한창 키우던 집을 밀어내면 안 된다.
  const living = savedHouse,
    worth = houseWorth,
    houseOf = houseCalled
  // 다른 집으로 옮겨 가면 영영 지워지는 집
  function lostHouse() {
    const before = read(previousKey)
    return worth(living()) > 1 && worth(before) > 1 ? before : null
  }
  // sure 는 지워지는 집을 이미 알려 줬거나, 바로 전 저장과 자리를 바꾸는 때다.
  function moveInto(z, sure = false) {
    const old = living(),
      lost = !sure && lostHouse()
    if (lost)
      return ask(
        tell(lost, '{아이}네 저장이 지워져요'),
        `‘바로 전 저장’에는 한 집만 남길 수 있어요. ${houseOf(old)}를 남기면 ` +
          `${houseOf(lost)}로는 다시 돌아갈 수 없어요.`,
        () => moveInto(z, true),
        '그래도 시작하기',
      )
    if (worth(old) && worth(old) >= worth(read(previousKey))) put(previousKey, old)
    // 같은 아이를 다시 키울 때 지난 판의 마지막 줄이 첫 화면에 남지 않게 한다.
    if (typeof flow !== 'undefined') flow.seed = null
    // 다 키운 집에서 켜 둔 자동, 앞 집 아이의 문자 알림, 앞 집을 비운 시간은 새 집에 따라오지 않는다.
    // 고3 한 해, 이번 주의 집, 같은 아이 다시 키우기, 저장해 둔 때로 가기가 이 길로 들어온다.
    if (typeof autoFresh === 'function') autoFresh(old)
    if (typeof buzzbox !== 'undefined') buzzbox.drop()
    if (typeof visit !== 'undefined') visit.begin()
    s = mendSave(z)
    if (typeof setup !== 'undefined')
      setup = { ...setup, ...z.family, name: z.name, area: z.area, random: false }
    view = 'game'
    preview = false
    miniRun = null
    setClose()
    render()
  }
  function returnTo(z, fromStart = false, swap = false) {
    // 예전 연계 저장은 하던 지점에서만 계속한다.
    if (fromStart && z.elder) return
    const old = living(),
      lost = swap ? null : lostHouse()
    const enter = (copy) => {
      copy.edition = String(freshNumber())
      // 바로 전 저장은 자리만 바꾼 집이라 어디서부터 키웠는지가 그대로다.
      copy.rewind = fromStart ? '' : swap ? copy.rewind || '' : stamp(copy)
      moveInto(copy, true)
    }
    const resume = () => {
      if (!fromStart) return enter(structuredClone(z))
      setClose()
      careerStep(z, enter)
    }
    if (!worth(old)) return resume()
    ask(
      fromStart ? '처음부터 다시 키울까요?' : stamp(z) + '로 돌아갈까요?',
      (worth(old) >= worth(read(previousKey))
        ? `지금 하던 ${tell(old, '{아이}네')} 이야기(${stamp(old)})는 ‘바로 전 저장’으로 옮겨 둬요. `
        : '') +
        (lost ? `‘바로 전 저장’에 있던 ${houseOf(lost)}는 지워져요. ` : '') +
        '저장해 둔 세 칸과 졸업 앨범은 그대로 남아요.',
      resume,
      fromStart ? '처음부터 시작' : '이때로 가기',
    )
  }
  // just 는 방금 저장한 칸이다. 그 칸에 도장을 찍어서 저장된 것이 한눈에 보이게 한다.
  function bookmarks(info = '', just = -1) {
    if (preview) return
    const pinned = read(bookmarkKey, [null, null, null]),
      previous = read(previousKey),
      can = canMakeCopy()
    const keep = (i) => {
      const pin = () => {
        pinned[i] = structuredClone(s)
        put(bookmarkKey, pinned)
        bookmarks(problem || `<b>✓ 저장했어요.</b> ${i + 1}번 칸에 ${stamp(s)}이 들어 있어요.`, problem ? -1 : i)
        sfx(problem ? 'fail' : 'stamp')
        document.querySelector('.slotCard.just')?.scrollIntoView({ block: 'nearest' })
      }
      if (!pinned[i]) return pin()
      ask(
        `${i + 1}번 칸을 바꿀까요?`,
        `여기 있던 ${tell(pinned[i], '{아이}네')} ${stamp(pinned[i])}은 지워져요.`,
        pin,
        '지금으로 바꾸기',
      )
    }
    const slots = pinned
      .map(
        (v, i) =>
          `<div class="slotCard${v ? '' : ' empty'}${i === just ? ' just' : ''}"><em>${i === just ? '✓' : i + 1}</em>` +
          `<div><b>${v ? stamp(v) : '빈칸'}${i === just ? ' <i class="slotNow">방금 저장했어요</i>' : ''}</b><small>` +
          (v ? summaryOf(v) : can ? '지금 이 순간을 넣어 둘 수 있어요.' : '게임 중에만 저장할 수 있어요.') +
          '</small></div>' +
          row(
            (v ? btn('이때로 가기', () => returnTo(v), 'gold') : '') +
              (can && i !== just ? btn(v ? '지금으로 바꾸기' : '여기에 저장', () => keep(i), v ? 'pale' : 'mint') : ''),
          ) +
          '</div>',
      )
      .join('')
    modal(
      can ? '여기서 저장해 두기' : '저장해 둔 때',
      (info ? noteBox(info, 'tip') : '') +
        // 휴대폰에서는 칸 셋 아래에 두면 화면 밖이라 못 찾는다.
        btn('저장 꺼내기와 넣기<small>다른 휴대폰이나 PC로 옮길 때 눌러요</small>', () => keepsafe.sheet(), 'wide ks-out') +
        '<p class="small">큰 결정을 앞두고 저장해 두면, 나중에 그때로 돌아가 다르게 해 볼 수 있어요.</p>' +
        slots +
        (previous
          ? btn(
              `바로 전 저장으로 돌아가기<small>${stamp(previous)}, ${summaryOf(previous)}</small>`,
              () => returnTo(previous, false, true),
              'wide',
            )
          : '') +
        `<p class="sub">이 기기에만 저장돼요. ${nativeApp.on ? '앱을' : '브라우저 기록을'} 지우면 함께 사라져요.</p>`,
    )
  }

  // ── 두 이야기 견주기 ──
  // 졸업한 그 아이의 전 회차를 찾아 둔다. 사이에 다른 집을 키웠어도 지난번이 왼쪽, 이번이 오른쪽이다.
  compareLetters.previous = (r) => {
    const entries = read(archiveKey, []),
      here = entries.findIndex((v) => v?.runId === r.runId)
    if (here < 0) return null
    const last = entries.findIndex((v, i) => i > here && sameBeginning(r, v))
    return last === -1 ? null : () => compareLetters(entries, last, here, 'trust', true)
  }
  // 아이가 둘뿐이면 고를 것 없이 바로 나란히 놓는다.
  function pickPair(entries, left = -1) {
    if (entries.length === 2) return compareLetters(entries, Math.max(0, left), left === 1 ? 0 : 1)
    const first = entries[left]
    modal(
      first ? tell(recordFamily(first), '{아이} 이야기를 누구 이야기와 견줘 볼까요?') : '먼저 볼 이야기를 골라 주세요',
      '<div class="stack bookRows bookWide">' +
        entries
          .map((r, i) =>
            i === left
              ? ''
              : bookRow(r, () => (first ? compareLetters(entries, left, i) : pickPair(entries, i))),
          )
          .join('') +
        '</div>' +
        btn('앨범으로', albumView, 'text wide'),
    )
  }
  const measures = [
    ['trust', '나와 아이 사이'],
    ['other', '{짝}과/와 아이 사이'],
    ['bond', '부부 사이'],
    ['stress', '아이 스트레스'],
    ['tired', '아이 피곤함'],
    ['drive', '아이 의욕'],
    ['diligence', '아이 꾸준함'],
  ]
  // 해마다의 평균을 선 두 줄로. 색을 못 가려도 알아보게 한 줄은 끊어 그리고 끝에 이름과 숫자를 단다.
  function twoLines(rows, names) {
    const W = 360,
      H = 172,
      right = 262
    const X = (i) => (rows.length < 2 ? 140 : 26 + (i * (right - 26)) / (rows.length - 1)),
      Y = (v) => 138 - v * 1.24
    const grid = [0, 50, 100]
      .map((v) => `<path class="grid" d="M22 ${Y(v)}H${right + 6}"/><text x="0" y="${Y(v) + 4}">${v}</text>`)
      .join('')
    const ends = [],
      dots = []
    const lines = ['a', 'b'].map((k, n) => {
      const list = rows.flatMap((r, i) => (Number.isFinite(r[k]) ? [[X(i), Y(r[k]), r.label, r[k]]] : []))
      if (!list.length) return ''
      const [x, y, , v] = list.at(-1)
      ends.push({ n, x, y, at: y, v })
      dots.push(
        ...list.map(
          ([x, y, label, v]) =>
            `<g><circle class="spot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13"/>` +
            `<circle class="dot v${n}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>` +
            `<title>${names[n]}, ${label} ${v}</title></g>`,
        ),
      )
      return `<polyline class="line v${n}" points="${list
        .map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1))
        .join(' ')}"/>`
    })
    // 두 선이 가까운 데서 끝나면 이름을 위아래로 벌리고 가는 선으로 잇는다.
    ends.sort((a, b) => a.y - b.y)
    if (ends.length === 2 && ends[1].y - ends[0].y < 17) {
      const mid = (ends[0].y + ends[1].y) / 2
      ends[0].at = mid - 9
      ends[1].at = mid + 9
    }
    const tags = ends
      .map(
        (e) =>
          `<path class="lead" d="M${(e.x + 6).toFixed(1)} ${e.y.toFixed(1)}` +
          `L${(e.x + 14).toFixed(1)} ${e.at.toFixed(1)}"/>` +
          `<text class="end" x="${(e.x + 18).toFixed(1)}" y="${(e.at + 4.5).toFixed(1)}">` +
          `${names[e.n]} ${e.v}</text>`,
      )
      .join('')
    const labels = rows
      .map((r, i) => `<text x="${X(i).toFixed(1)}" y="162" text-anchor="middle">${r.label}</text>`)
      .join('')
    const spoken = names
      .map((name, n) => `${name}: ` + rows.map((r) => `${r.label} ${r['ab'[n]] ?? '없음'}`).join(', '))
      .join('. ')
    return (
      `<svg class="vsChart" viewBox="-7 0 ${W + 7} ${H}" role="img" aria-label="${spoken}">` +
      [grid, labels, ...lines, ...dots, tags].join('') +
      '</svg>'
    )
  }
  // 가운데 이름을 두고 두 집의 값을 양쪽으로 뻗는다.
  function twoBars(list) {
    return (
      '<ul class="vsRows">' +
      list
        .map(([name, x, y, show = (v) => v]) => {
          const most = Math.max(1, Math.abs(x || 0), Math.abs(y || 0))
          const side = (v, n) =>
            `<b>${v == null ? '없음' : show(v)}</b><i><em class="v${n}" style="width:${Math.round(
              (Math.abs(v || 0) / most) * 100,
            )}%"></em></i>`
          return `<li><div>${side(x, 0)}</div><span>${name}</span><div>${side(y, 1)}</div></li>`
        })
        .join('') +
      '</ul>'
    )
  }
  // 같은 아이로 다시 시작한 두 집. 비슷한 날에 겪은 다른 일을 하나의 선택으로 묶지 않는다.
  function sharedScene(a, b, names) {
    if (!sameBeginning(a, b)) return ''
    const x = a.ten?.echo, y = b.ten?.echo
    let pair, samePractice = false
    if (x && y && x.title === y.title && x.t === y.t && (x.say !== y.say || x.text !== y.text)) pair = [x, y]
    if (!pair && a.tie === b.tie) {
      const one = afterYears.replyDay(a), two = afterYears.replyDay(b)
      if (one && two && one.t === two.t && one.title === two.title && one.say !== two.say) {
        pair = [{ ...one, text: a.ten.kid }, { ...two, text: b.ten.kid }]
        samePractice = !!a.choiceNote && a.choiceNote === b.choiceNote
      }
    }
    if (!pair) {
      for (const r of a.choices || []) {
        const other = b.choices?.find((v) => v.t === r.t && v.title === r.title && v.say !== r.say)
        if (other) {
          pair = [r, other]
          break
        }
      }
    }
    // 같은 날을 짚을 수 없는 두 집은 각자 겪은 일을 보여 준다. 서로 다른 사건을 한 선택처럼 놓지 않는다.
    const separate = !pair && a.choices?.length && b.choices?.length && a.tie !== b.tie && a.why && b.why && a.why !== b.why
    if (separate) pair = [a, b].map((r) => ({ say: r.why, text: r.ten?.kid }))
    if (!pair) return ''
    // 같은 결말을 다시 만날 때 바뀌는 장면을 다른 선택의 결과처럼 보이지 않게 한다.
    // 한쪽에만 기간이 남아 있어도 그쪽 기록은 보여 준다. 기록 없는 집을 0개월로 쓰지 않는다.
    const [first, second] = pair,
      changed = a.tie !== b.tie,
      follow = !first.text && changed ? [a.ten?.kid, b.ten?.kid] : [first.text, second.text],
      later = follow[0] && follow[1] && follow[0] !== follow[1],
      title = separate ? (later ? '함께 보낸 시간과 십 년 뒤' : '우리 집이 달라진 이유')
        : first.say === second.say ? '같은 대답, 달라진 십 년 뒤' : later ? '그날의 선택과 십 년 뒤' : '같은 날, 다른 선택'
    const label = (r) => samePractice ? moments.plain(r.choiceNote)
      : a.tie === b.tie && a.title !== b.title ? moments.plain(r.title) : (endings[r.tie] || endings.repair)[0]
    const cards = pair.map((r, i) => {
      const record = i ? b : a
      return '<div><small>' + names[i] + ' · ' + label(record) + '</small>' +
        '<b>' + moments.plain(r.say) + '</b>' +
        (record.choiceNote && (changed || a.choiceNote !== b.choiceNote) ? '<p class="finCount">' + moments.plain(record.choiceNote) + '</p>' : '') +
        (later ? '<p>' + moments.plain(follow[i]) + '</p>' : '') + '</div>'
    })
    const day = separate ? '' : '<p class="small">' + stamp({ turn: first.t }) + ' · ' + moments.plain(first.title) + '</p>'
    return '<h3>' + title + '</h3>' + day + '<div class="vs vsDays">' + cards.join('') + '</div>'
  }
  function compareLetters(entries, left = 0, right = -1, key = 'trust', previous = false) {
    const a = entries[left]
    if (right === -1) right = entries.findIndex((r, i) => i !== left && sameBeginning(a, r))
    if (right === -1) right = left === 0 ? 1 : 0
    const b = entries[right]
    if (!a || !b || left === right) return
    const both = [a, b],
      same = childOf(a) === childOf(b)
    // 같은 아이를 두 번 키웠으면 이름 대신 순서로 부른다.
    const names = previous ? ['지난번', '이번'] : both.map((r, i) => (same ? ['왼쪽', '오른쪽'][i] : childOf(r)))
    const together = recordFamily(a).family.mom === recordFamily(b).family.mom
    // 무엇을 볼지만 바꿔도 읽던 자리는 그대로 둔다.
    const redraw = (next) => {
      const at = $('pop').scrollTop
      compareLetters(entries, left, right, next, previous)
      $('pop').scrollTop = at
      $('inside').querySelector('.chips .on')?.focus({ preventScroll: true })
    }
    const labels = grades.filter((g) => both.some((r) => r.years?.some((y) => y.label === g)))
    const rows = labels.map((label) => ({
      label,
      a: a.years?.find((y) => y.label === label)?.[key],
      b: b.years?.find((y) => y.label === label)?.[key],
    }))
    const grown = (r) => (r.heights?.length > 1 ? round(r.heights.at(-1).cm - r.heights[0].cm) : null)
    const deeds = [
      ['아이 뜻대로 정한 계절', (r) => (r.counts?.seasons ? r.counts.pledges : null), (v) => v + '번'],
      ['아이를 데리러 간 달', (r) => r.counts?.rides, (v) => v + '개월'],
      ['통장 잔액이 마이너스였던 달', (r) => r.counts?.red, (v) => v + '개월'],
      ['사교육비', (r) => r.money?.lessons, wonText],
      ['그동안 자란 키', grown, (v) => v + 'cm'],
    ]
      .map(([t, get, show]) => [t, get(a), get(b), show])
      .filter(([, x, y]) => x != null || y != null)
    modal(
      '두 이야기 견줘 보기',
      `<p class="small bookWide">${
        sameBeginning(a, b)
          ? '같은 아이로 시작한 두 이야기예요. 어느 해부터 달라졌는지 보세요.'
          : '서로 다른 아이라서 처음부터 성격이 달라요.'
      }</p>` +
        '<div class="vs">' +
        both
          .map(
            (r, i) =>
              `<div class="vsCard v${i}">${same || previous ? `<em>${names[i]}</em>` : ''}${endingBook.workShot(r)}` +
              `<b>${childOf(r)}, ${r.title}</b>` +
              (r.headline && r.headline !== r.title ? `<span>몇 년 뒤 · ${moments.plain(r.headline)}</span>` : '') +
              `<strong>${(endings[r.tie] || endings.repair)[0]}</strong>` +
              (r.style ? `<span>${r.style.alias}</span>` : '') +
              `<small>${lineage(r)}</small></div>`,
          )
          .join('') +
        '</div>' +
        sharedScene(a, b, names) +
        '<div class="vsWide">' +
        (rows.length
          ? '<div><h3>해마다 이렇게 달라졌어요</h3><div class="chips">' +
            measures
              .map(([k, name]) =>
                btn(
                  together || k !== 'other' ? tell(recordFamily(a), name) : '남편·아내와 아이 사이',
                  () => redraw(k),
                  key === k ? 'on' : '',
                ),
              )
              .join('') +
            '</div>' +
            twoLines(rows, names) +
            '</div>'
          : '') +
        (deeds.length ? '<div><h3>그동안 있었던 일</h3>' + twoBars(deeds) + '</div>' : '') +
        '</div>' +
        // 결말이 같은 두 집은 마지막 줄도 같다. 견줄 것이 없으면 뺀다.
        (a.letter && b.letter && a.letter.lines.at(-1) !== b.letter.lines.at(-1)
          ? '<h3>편지의 마지막 줄</h3><div class="vs">' +
            both.map((r) => `<div class="finLetter"><p>${r.letter.lines.at(-1)}</p></div>`).join('') +
            '</div>'
          : '') +
        (entries.length > 2 ? btn('다른 이야기로 바꾸기', () => pickPair(entries), 'wide') : '') +
        btn('앨범으로', albumView, 'text wide'),
    )
    for (const b of $('inside').querySelectorAll('.chips button'))
      b.setAttribute('aria-pressed', b.classList.contains('on'))
  }

  return {
    keepRecord,
    wallCount,
    leftOver,
    roundOf,
    albumView,
    canMakeCopy,
    bookmarks,
    returnTo,
    compareLetters,
    moveInto,
    openBook,
  }
})()
