'use strict'
// 아이 문자가 뜨는 자리와 대화 창. 날짜를 멈추지 않고, 안 눌러도 지나간다. 언제 무엇이 오는지는 engine/buzz.js 가 정한다.
//   buzzbox.arrive(row)  흐르는 한 주에 새 문자가 왔으면 맨 위 길 표지 자리에 잠깐 띄운다. 온 것이 없어도 불러서 숫자를 맞춘다
//   buzzbox.spot()       못 읽었거나 답을 기다리는 문자가 있으면 그림 오른쪽 위에 휴대폰을 둔다
//   buzzbox.open()       대화 창. 메뉴와 수첩에서도 연다
//   buzzbox.door(꾸밈)    지난 문자를 여는 단추
const buzzbox = (() => {
  // 마지막 말이 떠 있는 시간과, 말이 하나씩 오는 사이. 글자 수만큼 읽을 틈을 준다. 자동으로 빨리 볼 때는 짧아진다.
  const stay = (text) => Math.max(3600, 1600 + text.length * 90),
    step = (text) => Math.max(1500, 700 + text.length * 90)
  let gone = 0,
    whole = false
  const when = (r) => `${stamp(r)} ${weekNames[r.week % 4]} · ${r.at}`

  // 남의 폰으로 보낸 문자도 우리 아이가 보낸 것이다. 이름을 먼저 적는다.
  const whose = (r) => (r.from === s.name ? s.name : `${s.name} (${r.from})`)
  function peek(r) {
    const [who, line] = r.said.find(([n]) => n !== 1) || [],
      [place, title, pose] = who === 2 ? line.split('|') : [],
      [person, face] = (pose || 'none/').split('/'),
      night = /저녁|밤|새벽/.test(r.at)
    const text = who === 4 ? tell(s, '{아이}이/가 톡을 보냈다가 바로 지웠다.')
      : who === 2 ? tell(s, '{아이}이/가 보낸 사진. ') + '“' + title + '”'
      : tell(s, '{아이}한테 톡이 왔다. ') + '“' + line + '”'
    return place ? { chat: true, text, place, who: person, face, run: 'rest' } :
      { chat: true, text, place: !night && s.role === 'work' ? 'office' : 'living', who: 'me', face: 'home', run: 'phone', light: night ? 'night' : 'day' }
  }
  function drop() {
    clearTimeout(gone)
    document.getElementById('buzz-note')?.remove()
  }
  function arrive(r) {
    spot()
    if (!r) return
    drop()
    if (typeof meetStory === 'function') meetStory('buzz:' + r.id)
    // 길 표지만 잠깐 가린다. 단추도 가족 수치도 그림 속 얼굴도 덮지 않는 자리가 여기뿐이다.
    const box = document.createElement('div')
    box.id = 'buzz-note'
    box.innerHTML = btn(`${icon('chat', 28)}<span><b>${whose(r)}</b> <em></em></span>`, () => open())
    $('road').append(box)
    sfx('chat')
    // 진짜 휴대폰처럼 한 줄씩 온다. 바로 앞의 말만 남겨 둔다. 셋을 이으면 알림이 넘쳐서 끝말만 보인다. 마지막 말만 보이면 무슨 일인지 모른다. 내가 물은 말은 빼고, 재촉이면 새로 온 말만 보여 준다.
    const said = r.said.slice(r.late ? -newOf(r) : 0).flatMap(([who, text]) => (who === 0 ? (text.length > 24 ? sentences(text).map((t) => t.trim()) : [text]) : who === 2 ? ['사진을 보냈다'] : [])).filter((text, i, all) => text !== 'ㅇㅇ' || all.every((t) => t === 'ㅇㅇ')),
      say = (i) => {
        const text = box.querySelector('em')
        text.textContent = said.slice(Math.max(0, i - 1), i + 1).join(' · ')
        // 알림은 두 줄까지다. 앞말까지 붙여서 넘치면 새로 온 말만 남긴다. 늘리면 날짜와 메뉴를 덮는다. 다 읽는 자리는 대화 창이다.
        const words = box.querySelector('span'),
          over = () => words.scrollHeight > words.clientHeight + 2
        box.classList.remove('dense')
        if (over()) text.textContent = said[i] || ''
        // 한마디가 두 줄을 조금 넘으면 아이콘을 빼고 글씨를 줄인다.
        if (over()) box.classList.add('dense')
        text.classList.remove('on')
        void text.offsetWidth
        text.classList.add('on')
        const last = i >= said.length - 1
        gone = setTimeout(last ? drop : () => say(i + 1), (last ? stay : step)(said[i] || '') * flow.warp * autoHurry(0.6))
      }
    say(0)
  }
  // 재촉은 맨 뒤에 이어 붙은 아이 말이다.
  const newOf = (r) => r.said.length - r.sent
  function spot() {
    let box = document.getElementById('buzz-spot')
    if (!box) {
      box = document.createElement('div')
      box.id = 'buzz-spot'
      document.querySelector('.frame').append(box)
    }
    const wait = s ? buzz.waits(s) : [],
      n = wait.length
    // 자동으로 볼 때도 숫자는 남긴다. 나중에 몰아서 읽을 수 있다.
    const html = n ? btn(`${icon('chat', 26)}<i>${n}</i>`, () => open(), '', false, tell(s, '{아이}이/가 보낸 문자가 있어요')) : ''
    if (box.dataset.n === String(n) && n && box.isConnected && view === box.dataset.view) return
    box.dataset.n = n
    box.dataset.view = view
    box.innerHTML = html
  }

  const photo = (r, text) => {
    const [place, words, us = 'none/'] = text.split('|'),
      [who, face] = us.split('/')
    return `<figure>${typeof photoWithUs === 'function' ? photoWithUs({ place, who, face, turn: r.turn }, s) : ''}<figcaption>${words}</figcaption></figure>`
  }
  const bubble = (r, [who, text], late, first) => {
    const look = late == null ? '' : ` style="--late:${late}ms"`
    if (who === 3) return `<p class="bz-read"${look}>${text}</p>`
    const mine = who === 1,
      portrait = !mine && first && typeof avatar === 'function'
        ? `<span class="bz-face" aria-hidden="true">${avatar({ ...s, turn: r.turn }, 'child', 'home', 32)}</span>`
        : '',
      typing = !mine && first && late > 0 ? '<span class="bz-typing" aria-hidden="true"><i></i><i></i><i></i></span>' : '',
      content = who === 2 ? photo(r, text) : quoted(text)
    return `<div class="bz-say${mine ? ' mine' : ''}${who === 4 ? ' erased' : ''}${late == null ? '' : ' new'}"${look}>${portrait}${typing}<div>${content}</div></div>`
  }
  // 한 줄에 하나씩: 누구의 무엇이 몇에서 몇이 됐나
  function gauges(r) {
    const rows = (r.moved || [])
      // 높은 수치는 조금씩만 올라서 반올림하면 ‘79 → 79’가 된다. 그런 줄은 적지 않는다.
      .filter(([k, d]) => d && (k === '현금' || Math.round(s[k]) !== Math.round(s[k] - d)))
      .map(([k, d]) => {
        const good = badWhenHigh.includes(k) ? d < 0 : d > 0
        const now = Math.round(s[k]),
          was = Math.round(s[k] - d)
        return `<li class="${good ? 'good' : 'bad'}"><span>${statName(s, k)}</span>${
          k === '현금' ? `<b>${price(d)}</b>` : `<s>${was}</s><i aria-hidden="true">→</i><b>${now}</b>`
        }</li>`
      })
    return (rows.length ? `<ul class="bz-moved">${rows.join('')}</ul>` : '') + (r.note ? `<p class="bz-note">${icon('heart', 18)}<span>${r.note}</span></p>` : '')
  }
  const pace = (l) => l[0] === 1 ? 760 : 490
  function talk(r, fresh = 0) {
    const from = r.said.length - fresh
    let at = 0
    const lines = r.said.map((l, i) => {
      const first = !i || [1, 3].includes(r.said[i - 1][0])
      if (i < from) return bubble(r, l, null, first)
      // 내 답이 먼저 가고, 아이 답은 조금 뒤에 하나씩 온다.
      const html = bubble(r, l, at, first)
      at += pace(l)
      return html
    })
    return `<section><h3>${when(r)}${r.from !== s.name ? ` · ${r.from}` : ''}</h3>${lines.join('')}</section>`
  }
  function open(answered = null, fresh = 0) {
    if (!s) return
    drop()
    const rows = s.buzz || [],
      live = buzz.waits(s).at(-1),
      last = rows.at(-1),
      more = buzz.morePicks(s, last),
      picks = live ? buzz.picks(s, live) : more
    for (const r of rows) r.seen = true
    save()
    spot()
    const most = whole ? rows.length : 3,
      hid = rows.length - most
    const delay = fresh ? answered.said.slice(-fresh, -1).reduce((n, l) => n + pace(l), 180) : 0,
      choices = picks.map((say, i) => btn(quoted(say), () => send(live || last, i, !live))).join(''),
      foot = (answered ? gauges(answered) : '') +
        (more.length ? `<div class="bz-another"><b>한마디 더</b>${btn('여기까지', setClose, 'bz-stop')}</div>` : '') +
        (choices ? `<div class="bz-picks">${choices}</div>` : answered ? btn('확인', setClose, 'gold wide') : '')
    modal(
      tell(s, '{아이}과/와 나눈 대화'),
      `<div class="bz${answered ? ' told' : ''}" style="--bz-delay:${delay}ms"><div class="bz-talk" tabindex="0" role="log" aria-label="지난 대화와 새 메시지">` +
        (hid > 0 ? btn(`지난 문자 ${hid}개 더 보기`, () => ((whole = true), open(), ($('inside').querySelector('.bz-talk').scrollTop = 0)), 'bz-more') : '') +
        (rows.length
          ? rows
              .slice(-most)
              .map((r) => talk(r, r === answered ? fresh : 0))
              .join('')
          : `<p class="bz-read">아직 온 문자가 없어요.</p>`) +
        `</div><div class="bz-foot">${foot}</div></div>`,
    )
    const list = $('inside').querySelector('.bz-talk')
    list.scrollTop = list.scrollHeight
    // 사진이 뒤늦게 자리를 잡으면 맨 밑이 밀린다.
    requestAnimationFrame(() => (list.scrollTop = whole && !answered && !picks.length ? list.scrollTop : list.scrollHeight))
  }
  function send(r, i, more) {
    const had = r.said.length
    if (!(more ? buzz.follow : buzz.reply)(s, r, i)) return
    open(r, r.said.length - had)
    sfx('chat')
    if (more) return
    const { moved } = r
    // 창이 닫힌 뒤에 가족 판의 숫자가 움직여야 보인다.
    $('pop').addEventListener(
      'close',
      () => {
        if (view !== 'flow') return
        if (typeof panelMoved === 'function') panelMoved(moved)
        fridgeRefresh()
      },
      { once: true },
    )
  }
  document.getElementById('pop').addEventListener('close', () => (whole = false))
  const door = (look = '') => {
    const n = s?.buzz?.length || 0
    return n ? btn(`${tell(s, '{아이}이/가 보낸 문자')} ${n}개`, () => open(), look) : ''
  }
  return { arrive, spot, open, door, drop, peek }
})()
