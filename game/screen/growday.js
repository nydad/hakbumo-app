'use strict'
// 자라는 단계가 보이는 곳. 그림 오른쪽 아래의 화분과 막대, 단계가 오른 날 고르는 화면. 셈은 grow.js 에 있다.
//   growDay(item)        game.js 의 화면 표가 부른다
//   growDay.spot()       화분을 지금 값으로 놓는다. 화분이 없는 화면에서는 감춘다
//   growDay.gain(조용히)  마지막으로 보여 준 값에서 지금 값까지 막대를 채우고 얼마나 찼는지 띄운다
{
  // ── 화분 ── 24칸짜리 점 그림. 같은 화분에서 여덟 번 자란다.
  const inks = { p: '#c8693a', q: '#e88b52', r: '#8f4526', s: '#5a3a2a', g: '#3f9a4a', h: '#7bd05e', d: '#2a6b3b', w: '#fff3cf', f: '#ff8fb0', e: '#ffc4d6', y: '#ffd34d', o: '#f08a24', a: '#e2412f', b: '#a4232a', t: '#8a5a34' },
    side = 24
  function plantOf(no) {
    const grid = {},
      put = (x, y, c) => (grid[x + ',' + y] = c),
      box = (x, y, w, h, c) => {
        for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) put(x + i, y + j, c)
      },
      leaf = (x, y, dir, n, c = 'g', top = 'h') => {
        for (let i = 0; i < n; i++) {
          put(x + dir * i, y - Math.ceil(i / 2), c)
          put(x + dir * i, y - Math.ceil(i / 2) - 1, i === n - 1 ? c : top)
        }
      },
      bloom = (x, y, c, light) => {
        for (const [i, j] of [[0, -1], [-1, 0], [1, 0], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) put(x + i, y + j, i && j ? light : c)
        put(x, y, 'y')
      },
      fruit = (x, y) => {
        box(x, y, 3, 3, 'a')
        put(x, y, 'e')
        put(x + 2, y + 2, 'b')
        put(x + 1, y - 1, 'd')
      }
    box(6, 17, 12, 2, 'q')
    box(6, 19, 12, 1, 'r')
    box(7, 20, 10, 3, 'p')
    box(8, 23, 8, 1, 'r')
    box(8, 20, 2, 3, 'q')
    box(7, 16, 10, 1, 's')
    const stem = [0, 3, 5, 9, 10, 11, 11, 11][no]
    if (!no) {
      box(11, 14, 2, 2, 't')
      put(11, 14, 'w')
    } else for (let i = 0; i < stem; i++) put(12, 15 - i, no > 4 ? (i < 4 ? 't' : 'd') : 'd')
    if (no === 1) leaf(11, 13, -1, 3), leaf(13, 13, 1, 3)
    if (no > 1) leaf(11, 14, -1, 4), leaf(13, 13, 1, 4)
    if (no === 2) leaf(11, 11, -1, 3), leaf(13, 11, 1, 3)
    if (no > 2) leaf(11, 10, -1, 5), leaf(13, 9, 1, 5)
    if (no > 2) leaf(11, 6, -1, no === 3 ? 3 : 4), leaf(13, 5, 1, no === 3 ? 2 : 4)
    if (no === 4) box(11, 1, 3, 4, 'f'), box(12, 0, 1, 3, 'e'), box(11, 5, 3, 1, 'g')
    if (no === 5 || no === 7) bloom(12, 3, 'f', 'e')
    if (no === 5) bloom(6, 7, 'f', 'e'), bloom(18, 8, 'f', 'e')
    if (no > 5) box(9, 2, 7, 3, 'g'), box(10, 1, 5, 1, 'h'), fruit(5, 8), fruit(17, 9), fruit(11, 4)
    if (no === 7) fruit(3, 13), fruit(19, 14), bloom(8, 3, 'y', 'o'), bloom(17, 4, 'y', 'o'), bloom(12, 1, 'f', 'e')
    return grid
  }
  const drawn = []
  function plant(no, size) {
    drawn[no] ??= Object.entries(plantOf(no))
      .map(([at, c]) => {
        const [x, y] = at.split(',')
        return `<path fill="${inks[c]}" d="M${x} ${y}h1v1h-1z"/>`
      })
      .join('')
    return `<svg class="gr-plant" data-no="${no}" width="${size}" height="${size}" viewBox="0 -1 ${side} ${side + 1}" shape-rendering="crispEdges" aria-hidden="true">${drawn[no]}</svg>`
  }

  // ── 그림 귀퉁이의 화분 ──
  let shown = null
  const host = () => $('grow'),
    seen = () => s && !s.end && ['flow', 'story'].includes(view) && typeof grow !== 'undefined'
  const share = (v) => limit((v.xp / v.need) * 100, 0, 100)
  function spot() {
    const el = host()
    if (!el) return
    if (!seen()) return void (el.innerHTML = '')
    const v = shown?.seed === s.seed ? shown : { ...grow.now(s), seed: s.seed }
    shown = v
    el.innerHTML = `<button type="button" class="gr-pot" aria-label="${s.name} ${v.lv}단계, ${v.name}">${plant(v.no, 36)}<span><b>${v.lv}<small>단계</small></b><i><u style="width:${share(v)}%"></u></i></span></button>`
    el.firstElementChild.addEventListener('click', (e) => {
      e.stopPropagation()
      sheet()
    })
    el.firstElementChild.classList.toggle('full', share(v) >= 100)
  }
  function gain(still = false) {
    if (!seen()) return
    const v = { ...grow.now(s), seed: s.seed },
      was = shown?.seed === s.seed ? shown : v,
      got = v.lv === was.lv ? v.xp - was.xp : 0
    shown = v
    const pot = host()?.querySelector('.gr-pot')
    if (!pot || v.lv !== was.lv) return spot()
    pot.querySelector('u').style.width = share(v) + '%'
    pot.classList.toggle('full', share(v) >= 100)
    // 눈물 나는 이야기 끝에서는 막대만 조용히 찬다.
    if (got <= 0 || still) return
    const tip = document.createElement('em'),
      streak = v.run > 1 && view === 'story'
    tip.className = 'gr-got' + (streak ? ' hot' : '')
    tip.innerHTML = (streak ? `<small>${v.run}번 연속 좋은 선택!</small>` : '') + `<b>경험치 +${got}</b>`
    host().querySelector('.gr-got')?.remove()
    host().append(tip)
    pot.classList.remove('bump')
    void pot.offsetWidth
    pot.classList.add('bump')
    setTimeout(() => tip.remove(), streak ? 2600 : 1700)
    if (view === 'story') sfx('up')
  }

  // ── 종이 꽃가루 ── 화면을 누르는 손을 막지 않는다.
  function party(count) {
    if (calm()) return
    const c = document.createElement('canvas'),
      g = c.getContext('2d'),
      w = (c.width = innerWidth),
      h = (c.height = innerHeight),
      at = document.querySelector('.frame').getBoundingClientRect(),
      hues = ['#ffd34d', '#ff8fb0', '#7bd05e', '#6cc7ff', '#fff3cf', '#c79bff'],
      bits = Array.from({ length: count }, (_, i) => {
        const a = Math.random() * Math.PI * 2,
          v = 3 + Math.random() * 9
        return { x: at.left + at.width / 2, y: at.top + at.height * 0.55, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: 3 + Math.random() * 5, c: hues[i % 6], t: Math.random() * 6 }
      }),
      from = performance.now()
    c.className = 'gr-party'
    c.setAttribute('aria-hidden', 'true')
    document.body.append(c)
    let last = from
    const step = (now) => {
      const age = now - from,
        k = Math.min(3, (now - last) / 16.7)
      last = now
      g.clearRect(0, 0, w, h)
      g.globalAlpha = limit((1700 - age) / 500, 0, 1)
      for (const b of bits) {
        b.vy += 0.28 * k
        b.vx *= 0.985 ** k
        b.x += b.vx * k
        b.y += b.vy * k
        g.fillStyle = b.c
        g.fillRect(Math.round(b.x), Math.round(b.y), b.r, b.r * Math.abs(Math.cos(b.t + age / 130)) + 1)
      }
      if (age < 1700) requestAnimationFrame(step)
      else c.remove()
    }
    requestAnimationFrame(step)
  }

  // ── 단계가 오른 날 ──
  const ranks = ['', '바로', '졸업까지', '크게'],
    pickIcon = (c, size) => icon(c.icon === 'coin' ? '현금' : /^self:/.test(c.icon) ? skills[+c.icon.slice(5)] : slotIcon(c.icon), size)
  const signed = (n) => (n > 0 ? '+' : '−') + Math.abs(n)
  // 이름만 적으면 누구의 무엇인지 모른다. 가족 판과 같은 이름을 쓴다.
  const gains = (c) =>
    c.gain ||
    readEffects(c.fx)
      .map(([k, n]) => `<span>${k === '현금' ? `통장 +${n}만 원` : `${statName(s, k).replace(s.name + ' ', '')} ${signed(n)}`}</span>`)
      .join(' ')
  const five = (c) => ({ brain: '다섯 과목 실력이 모두 +1.5', house: '세 식구 사이가 모두 +5' })[c.id] || gains(c)
  function growDay(item) {
    const v = grow.open(s, item)
    resetView('story')
    $('book').classList.add('gr-day')
    navBar()
    $('book').dataset.mood = 'big'
    setScene(s, { place: 'living', who: 'child', face: 'cheer', big: true, light: 'day' })
    $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
    $('week').innerHTML = ''
    host().innerHTML = ''
    $('stamp').innerHTML =
      `<div class="gr-up${v.grown ? ' grown' : ''}"><i class="gr-rays"></i>${v.grown ? `<span class="gr-was">${plant(v.was, 104)}</span>` : ''}<span class="gr-now">${plant(v.now, 104)}</span>` +
      `<b><small>${s.name}</small>${v.up}단계!</b></div>`
    // 다음 화분까지 몇 단계 남았는지 늘 보여서, 조금만 더 하면 닿는 데가 어디인지 안다.
    const next = grow.forms[v.now + 1]
    $('caption').innerHTML = `<div class="capHead"><span>${v.grown ? `화분이 ‘${v.name}’${particle(v.name, '이/가')} 됐다!` : next ? `‘${next[1]}’까지 ${next[0] - v.up}단계 남았다` : '화분에 열매가 가득하다'}</span><small class="gr-ask">하나 고르기</small></div>`
    $('under').innerHTML =
      '<div class="fl-picks gr-picks" style="--wait:0ms">' +
      v.cards
        .map((c, n) =>
          btn(
            `<span class="gr-icon">${pickIcon(c, 34)}</span><span class="fl-body"><b>${c.name}</b><span class="gr-gain">${five(c)}</span>` +
              `${n === v.wish ? `<em class="gr-wish">${tell(s, '{아이}이/가 바라는 것')} · 의욕과 사이 +1</em>` : ''}</span><small class="gr-rank">${ranks[c.rank]}${c.most ? `<br>${c.n}/${c.most}` : ''}</small>`,
            () => take(item, n),
            'fl-pick gr-pick rank' + c.rank,
          ),
        )
        .join('') +
      '</div>'
    ;[...$('under').querySelectorAll('.gr-pick')].forEach((n, i) => n.style.setProperty('--i', i))
    // 좁은 화면에서는 가족 줄을 빼야 카드 셋이 한 번에 보인다.
    write(innerWidth > 810 && typeof familyPanel === 'function' ? familyPanel(s) : '')
    if (innerWidth <= 810) setStep('pick')
    tune(seasonTune(s))
    sfx(v.grown ? 'success' : 'level')
    if (typeof thump === 'function') thump(v.grown ? 'long' : 'heavy')
    party(v.grown ? 130 : 60)
    flowSync()
  }
  function take(item, n) {
    const list = [...$('under').querySelectorAll('.gr-pick')]
    if (list.some((b) => b.classList.contains('won'))) return
    const r = grow.take(s, item, n)
    if (!r) return done()
    save()
    list.forEach((b, i) => {
      b.classList.add(i === n ? 'won' : 'lost')
      if (i !== n) b.disabled = true
    })
    sfx('stamp')
    sfx('up')
    if (typeof thump === 'function') thump('light')
    if (typeof panelMoved === 'function') panelMoved(r.moved)
    party(24)
    // 무엇을 골랐는지는 방금 읽었다. 받는 모습만 보여 주고 날짜로 돌아간다.
    flowWait(1150, () => {
      flow.skipped = performance.now()
      shown = null
      render()
    })
  }
  // 화분을 누르면 어디까지 자랐고 무엇을 골라 두었는지 본다.
  function sheet() {
    const v = grow.now(s),
      kept = grow.shelf(s).filter((c) => c.rank === 2)
    modal(
      `${s.name} ${v.lv}단계`,
      `<div class="gr-sheet"><div class="gr-row">${grow.forms.map(([at, name], n) => `<span class="${n === v.no ? 'on' : n < v.no ? 'past' : 'yet'}">${plant(n, 44)}<small>${n > v.no + 1 ? '?' : name}</small><i>${at}단계</i></span>`).join('')}</div>` +
        `<div class="gr-bar"><u style="width:${share(v)}%"></u><b>${v.xp} / ${v.need}</b></div>` +
        `<p>${v.next ? `${v.left}단계만 더 오르면 화분이 ‘${v.next}’${particle(v.next, '이/가')} 돼요. ` : ''}하루를 보내고, 일을 잘 풀고, 시험을 보면 경험치가 쌓여요. 좋은 선택이 이어지면 더 많이 쌓여요.</p>` +
        (kept.length ? `<h3>졸업까지 가는 것</h3><ul>${kept.map((c) => `<li>${pickIcon(c, 26)}<span><b>${c.name}${c.n > 1 ? ` ×${c.n}` : ''}</b><small>${c.gain}</small></span></li>`).join('')}</ul>` : '') +
        '</div>',
    )
  }
  growDay.spot = spot
  growDay.gain = gain
  growDay.plant = plant
  globalThis.growDay = growDay
}
