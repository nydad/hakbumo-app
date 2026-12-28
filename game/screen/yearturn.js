'use strict'
// 한 해를 여닫는 장면. 3월의 부탁, 2월의 도장과 반 배정, 3월 2일 아침 현관.
//   yearTurn.asks(item)        부탁 세 장 가운데 하나에 별을 붙인다(game.js 의 viewTable)
//   yearTurn.pages(s)          학년 끝 화면의 장 ['year', 'stamps', 'klass']. 첫 장은 yearly.js 의 yearEndView 가 그린다
//   yearTurn.page(item)        둘째 장부터 그린다. 몇째 장인지는 줄에 선 일(item.page)에 적혀서 껐다 켜도 그 장이 열린다
//   yearTurn.foot(item)        장 밑의 단추. 마지막 장에서만 3월로 넘어간다
//   yearTurn.door(s, next)     해가 바뀐 3월 첫 주. 장면을 띄웠으면 true 이고 누르면 next 로 넘어간다(flow.js 의 endWeek)
//   yearTurn.years(s, r)       결말 편지 앞. 여덟 해의 신발이 지나가고, 그 밑에 부탁의 도장 한 줄이 남는다
{
  const { enter, later, movedRow, face, sound, music } = yearTools
  // 말은 <q>, 앞뒤의 글은 그대로 둔다.
  const quote = (text) => String(text).replace(/“[^”]*”/g, (q) => `<q>${q}</q>`)
  const whose = (r) => ({ child: tell(s, '{아이}'), partner: tell(s, '{짝}'), teacher: '담임 선생님' })[r.who]
  const mood = (r) => ({ child: r.ok === false && !r.half ? 'home' : 'cheer', partner: r.ok === false && !r.half ? 'listen' : 'smile', teacher: '' })[r.who]
  const starShape = '<svg class="ye-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 17.8l-6.3 3.5L7 14.1l-5.2-5 7.1-.9z"/></svg>'

  // ── 신발 ── 점을 찍어 그린, 위에서 내려다본 한 켤레다. 발이 해마다 크므로 그림 파일로 두지 않는다.
  const forms = {
    // 끈이 있는 운동화와 끈이 없는 어른 구두
    kid: '..kkkkk../.kwwwwwk./kwwwwwwwk/kwcccccwk/kccccccck/kccwwwcck/kcckkkcck/kccwwwcck/kcckkkcck/kccwwwcck/kcdddddck/kcdddddck/kcdddddck/kcdddddck/kccdddcck/.kccccck./.kwwwwwk./..kkkkk..',
    adult: '..kkkkk../.kccccck./kccclccck/kccclccck/kccccccck/kccccccck/kllllllck/kccccccck/kccdddcck/kcdddddck/kcdddddck/kcdddddck/kcdddddck/kcdddddck/kccdddcck/.kccccck./.kccccck./..kkkkk..',
  }
  const colors = { kid: [{ c: '#d9573f' }, { c: '#e08a2e' }, { c: '#e7e3da' }, { c: '#4a6fb5' }, { c: '#6a9a86' }, { c: '#3d4660' }, { c: '#8a8fa3' }, { c: '#2f3346' }], me: { c: '#7a4a33', l: '#a87350' }, partner: { c: '#3a3440', l: '#6d6476' } }
  function one(form, tint) {
    const fill = { k: '#2a2031', w: '#fffaf0', d: '#574a5c', ...tint }
    return forms[form]
      .split('/')
      .flatMap((line, y) => [...line.matchAll(/([a-z])\1*/g)].map((m) => `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1.04" fill="${fill[m[1]]}"/>`))
      .join('')
  }
  // 아이 발은 해마다 큰다. 1이 엄마 신발이고 아빠 신발은 조금 더 크다.
  const mine = (z) => (z.family.mom ? 1 : 1.12),
    kidSize = (z, y) => (z.family.girl ? [0.74, 0.79, 0.86, 0.93, 0.98, 1, 1, 1] : [0.74, 0.8, 0.89, 0.97, 1.05, 1.1, 1.12, 1.12])[limit(y - 2, 0, 7)]
  // neat 0 한 짝이 날아가 있다, 1 조금 비뚤다, 2 나란하다
  const neatOf = (z) => (z.자율 < 45 ? 0 : z.자율 < 60 ? 1 : 2)
  function pair(form, tint, size, x, floor, neat = 2) {
    const u = 3.3 * size,
      foot = (dx, dy, turn) => `<g transform="translate(${x + dx * size} ${floor + dy - 18 * u}) rotate(${turn} ${4.5 * u} ${9 * u}) scale(${u})">${one(form, tint)}</g>`
    return foot(-32, 0, [-8, -6, 0][neat]) + (neat ? foot(2, 0, neat === 1 ? 9 : 0) : foot(16, -26, 78))
  }
  const kidTint = (y) => colors.kid[limit(y - 2, 0, 7)]
  function hall(z, inDorm) {
    const y = year(z),
      size = kidSize(z, y),
      neat = neatOf(z)
    if (inDorm) {
      const box = (x, i) => `<rect x="${x}" y="14" width="96" height="104" fill="#8d9bb0"/><rect x="${x + 5}" y="19" width="86" height="94" fill="#3c4660"/><rect x="${x + 24}" y="4" width="48" height="16" fill="${i === 1 ? '#fff6d8' : '#c4cddb'}"/>`
      return (
        `<svg class="ye-hall" viewBox="66 0 190 130" shape-rendering="crispEdges" role="img" aria-label="${tell(z, '기숙사 신발장에 넣은 {아이} 운동화')}"><rect width="320" height="130" fill="#b9c4d4"/>` +
        [10, 112, 214].map(box).join('') +
        pair('kid', kidTint(y), size * 1.1, 160, 111, neat) +
        `<text x="160" y="16.5" text-anchor="middle" font-size="13" fill="#2a2031">${z.name}</text></svg>`
      )
    }
    const tile = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${i * 40}" y="${20 + (i % 2) * 55}" width="40" height="55" fill="#cbb9a3"/>`).join('')
    return (
      `<svg class="ye-hall" viewBox="66 8 190 122" shape-rendering="crispEdges" role="img" aria-label="${tell(z, '현관에 놓인 {아이} 신발과 {나} 신발')}"><rect width="320" height="130" fill="#d8c8b2"/>${tile}` +
      `<rect width="320" height="20" fill="#a8713f"/><rect y="17" width="320" height="4" fill="#7c4f2c"/>` +
      pair('kid', kidTint(y), size, 112, 118, neat) +
      pair('adult', colors.me, mine(z), 210, 118) +
      `</svg>`
    )
  }
  // 결말 편지 앞. 초5부터 고3까지 한 켤레씩 지나가고, 마지막에 어른 신발만 남는다.
  function shoes(z) {
    // 고3 한 해만 한 집은 그해 신발만 지나간다.
    const first = z.jumped != null ? 9 : 2,
      wait = (9 - first) * 0.7 + 1.2
    const ways = new Map((z.door || []).map((d) => [d.y, d.neat])),
      step = (y) => {
        const i = y - first
        return `<g class="ye-pass" style="--i:${i}">${pair('kid', kidTint(y), kidSize(z, y), 160, 112, ways.get(y) ?? 2)}<text x="160" y="16" text-anchor="middle" font-size="15" fill="#5a4334">${grades[y]}</text></g>`
      }
    const apart = on(z, 'separate')
    return (
      `<figure class="ye-years"><svg viewBox="40 0 240 130" shape-rendering="crispEdges" role="img" aria-label="${tell(z, (first > 2 ? '고3 때 신던' : '초5부터 고3까지') + ' {아이} 신발이 지나가고 현관에 어른 신발이 놓여 있다')}"><rect width="320" height="130" fill="#d8c8b2"/>` +
      [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${i * 40}" y="${20 + (i % 2) * 55}" width="40" height="55" fill="#cbb9a3"/>`).join('') +
      [2, 3, 4, 5, 6, 7, 8, 9].filter((y) => y >= first).map(step).join('') +
      `<g class="ye-stay" style="animation-delay:${wait.toFixed(1)}s">${pair('adult', colors.me, mine(z), apart ? 160 : 110, 118)}${apart ? '' : pair('adult', colors.partner, z.family.mom ? 1.12 : 1, 212, 118)}</g></svg>` +
      `<figcaption style="animation-delay:${(wait + 0.4).toFixed(1)}s">${tell(z, '이제 현관에 {아이} 신발이 없다.')}</figcaption></figure>`
    )
  }

  // ── 새 학년의 부탁 (초5는 4월, 나머지는 3월) ──────────────
  // 처음엔 식구가 쓴 말만 읽는다. 학년 말에 도장을 뒤집어 볼 때는 약속한 양도 같이 적는다.
  const memo = (r, stamp = false) =>
    `<span class="ye-face">${face(r.who, mood(r), 44)}</span><span class="ye-words"><small>${whose(r)}의 부탁</small><b>“${askTalk.why(s, r)}”</b>${stamp ? `<span class="ye-goal">${askTalk.goal(s, r)}</span>` : ''}</span>`
  // 쪽지를 눌러도 자리가 바뀌지 않도록 세부 조건은 아래 한곳에서 바꿔 보여 준다.
  const prizeNames = { 신뢰: '나와의 관계', 열정: '의욕', 부부: '부부 사이', 체력: '내 체력', 성실: '꾸준함', 자율: '스스로 하기' }
  const prize = (r) =>
    `<span class="ye-prize"><em data-lv="${r.lv}">${askTalk.level(r)}</em>${readEffects(asks.giftOf(s, r.who, true, r.lv)).map(([k, n]) => `<i>${prizeNames[k] || k} <b>+${n}</b></i>`).join('')}</span>`
  function askView(item) {
    const list = s.asks?.y === year(s) ? null : asks.offers(s)
    if (!list?.length) return done()
    let star = -1
    enter('asks', { place: 'kitchen', who: 'none' })
    const pick = (i) => {
      star = i
      const r = list[i],
        box = $('paper')
      box.querySelectorAll('.ye-memo').forEach((n, k) => {
        n.classList.toggle('on', k === i)
        n.setAttribute('aria-pressed', k === i)
      })
      const goal = askTalk.goal(s, r), due = askTalk.due(s, r), was = askTalk.was(r)
      box.querySelector('.ye-tell').innerHTML =
        `<p><strong class="ye-goal">${goal.includes(due) ? goal : due + ' ' + goal}</strong>${was ? ` <small>${was}</small>` : ''}</p>` +
        `<p>${askTalk.rule(s, r)}</p>${prize(r)}<small>별 없이 지키면 ${readEffects(asks.giftOf(s, r.who, false, r.lv)).map(([k, n]) => `${prizeNames[k] || k} +${n}`).join(', ')}</small>`
      const go = box.querySelector('.yr-go')
      go.disabled = false
      go.textContent = '이 부탁에 별 붙이기'
      showDown()
      sound('stamp')
    }
    const go = () => {
      if (star < 0) return
      asks.take(s, star, list)
      s.queue = s.queue.filter((q) => q !== item)
      sound('success')
      render()
    }
    write(
      `<div class="ye-fridge"><h1>${s.askLog?.length ? '올해의 부탁' : '냉장고에 붙은 부탁 ' + ['', '한', '두', '세'][list.length] + ' 장'}</h1>` +
        `<p class="ye-lead">못 지켜도 점수가 깎이지 않아요.</p>` +
        `<div class="ye-memos">${list
          .map((r, i) => btn(memo(r) + starShape, () => pick(i), `ye-memo ye-${r.who}`))
          .join('')}</div>` +
        '<div class="ye-tell" aria-live="polite" aria-atomic="true"><p>올해는 어떤 부탁에 별을 붙여 둘까요?</p><small>별을 붙인 부탁을 지키면 보상이 더 커요.</small></div>' +
        btn('쪽지를 한 장 골라 보세요', go, 'yr-go gold', true) +
        '</div>',
    )
    $('paper').querySelectorAll('.ye-memo').forEach((n) => n.setAttribute('aria-pressed', false))
    music(affairHeavy(s) ? seasonTune(s) : 'warm')
    sound('page')
  }

  // ── 한 학년 끝 ────────────────────────────────────────
  // 올해 알게 된 아이. 알아낸 것도 떠오르는 일도 없는 해와, 큰일로 집이 무거운 해에는 건너뛴다.
  const kidDay = (z) => year(z) <= 8 && !gloomy(z) && (natureCount(z) > 0 || moments.yearOf(z).length > 0)
  const pages = (z = s) => ['year', ...(tally.year(z)?.head.length ? ['sum'] : []), ...(kidDay(z) ? ['kid'] : []), ...(z.asks?.y === year(z) ? ['stamps'] : []), ...(typeof klass !== 'undefined' && klass.dealt.includes(year(z)) ? ['klass'] : [])]
  function foot(item) {
    if ((item.page || 0) < pages().length - 1)
      return btn(
        { sum: '올해를 한 줄로', kid: tell(s, '올해의 {아이} 보기'), stamps: '부탁 쪽지 보기', klass: '반 배정 보기' }[pages()[(item.page || 0) + 1]],
        () => {
          item.page = (item.page || 0) + 1
          render()
        },
        'yr-go',
      )
    return (
      btn(year(s) === 9 ? '다음으로' : '3월 2일로', () => done(), 'yr-go') +
      btn(
        '오늘은 여기까지',
        () => {
          s.queue.shift()
          save()
          // 아이 말을 더 듣고 하던 데로 돌아오면 이 장이 다시 열린다. 첫 화면으로 나오면 홈 화면에 붙이기를 한 번 권한다.
          visit.rest(
            () => {
              s.queue.unshift(item)
              render()
            },
            () => setTimeout(() => typeof keepsafe !== 'undefined' && !$('pop').open && keepsafe.offer(), 700),
          )
        },
        'yr-alt',
      )
    )
  }
  // 한 장씩 골라 읽거나 아래 단추로 남은 장을 다 펼친다. 낮은 화면에서 접힌 말은 다시 눌러 읽는다.
  function flips(item, { title, lead, cards, word, cls, after, first = -1 }) {
    const seen = item.seen === item.page,
      focus = cards.findIndex((c) => c.main),
      start = seen ? (focus < 0 ? 0 : focus) : first
    enter('end', { place: 'living', who: 'none' })
    const draw = () => {
      const open = $('paper').querySelectorAll('.ye-card.open').length
      $('paper').querySelector('.ye-end').dataset.open = open
      if (open === cards.length) {
        item.seen = item.page
        if (after) $('paper').querySelector('.ye-after').innerHTML = after
      }
      $('paper').querySelector('.ye-foot').innerHTML = open === cards.length ? foot(item) :
        btn(cards.length - open === 1 ? word : open ? '나머지 다 펼치기' : '한꺼번에 펼치기', () => flip(-1), 'yr-go')
      showDown()
    }
    const flip = (i) => {
      const rows = [...$('paper').querySelectorAll('.ye-card')],
        all = i === -1,
        closed = (n) => !n.classList.contains('open')
      if (all) i = rows[focus] && closed(rows[focus]) ? focus : rows.findIndex(closed)
      if (!rows[i]) return
      const fresh = closed(rows[i])
      rows.forEach((n, k) => {
        n.classList.toggle('now', k === i)
        if ((all || k === i) && closed(n)) {
          n.classList.add('open')
          n.innerHTML = cards[k].back
        }
      })
      if (!fresh) return showDown()
      sound(cards[i].good ? 'stamp' : 'page')
      if (cards[i].star && cards[i].good) later(260, () => sound('success'))
      draw()
    }
    write(
      `<div class="ye-end ${cls}"><h1>${title}</h1>${lead ? `<p class="ye-lead">${lead}</p>` : ''}` +
        `<div class="ye-cards">${cards.map((c, i) => {
          const open = seen || i === start
          return btn(open ? c.back : c.front, () => flip(i), 'ye-card ' + (c.cls || '') + (open ? ' open' : '') + (i === start ? ' now' : ''))
        }).join('')}</div>` +
        '<p class="ye-after"></p><div class="ye-foot yr-two"></div></div>',
    )
    draw()
    music(affairHeavy(s) ? seasonTune(s) : 'warm')
  }
  const seal = (r) => `<span class="ye-seal${asks.fulfilled(r) ? '' : ' ye-no'}"><span>${r.ok ? '해냈<br>어요' : r.half ? '줄여서<br>해냄' : ['달', '번'].includes(asks.kinds[r.key].unit) ? `${r.got}<i>/${r.cut || r.need}</i>` : '못<br>해냄'}</span></span>`
  // 올해를 한 문장으로. 밑에는 나, 짝, 아이가 저마다 어땠는지와 내가 고른 일 가운데 가장 잘한 것, 가장 아쉬운 것을 하나씩 적는다.
  function sumPage(item) {
    const r = tally.year(s),
      say = (parts) => parts.map((p) => `<span class="${p.good ? 'good' : 'bad'}">${p.text}</span>`).join(' '),
      look = { me: ['smile', 'listen'], partner: ['smile', 'listen'], child: ['cheer', 'uneasy'] },
      row = (who) => {
        const parts = r[who]
        if (!parts.length) return ''
        return `<li><span class="ye-who" data-who="${who}">${face(who, look[who][parts.at(-1).good ? 0 : 1], 44)}<small>${{ me: '나', partner: tell(s, '{짝}'), child: tell(s, '{아이}') }[who]}</small></span><p>${say(parts)}</p></li>`
      },
      day = (v, name, cls) => (v ? `<div class="ye-deed ${cls}"><small>${name}<i>${month(v)}월, ${v.title}</i></small><b>${quote(v.say)}</b><p>${v.did}</p></div>` : '')
    tally.keep(s)
    save()
    enter('end', { place: 'living', who: 'none' })
    write(
      `<div class="ye-end ye-sum"><h1>${year(s) === 10 ? '재수한 한 해' : grades[year(s)]}, 우리 집은</h1><p class="ye-headline">${say(r.head)}</p>` +
        `<ul class="ye-three">${row('child')}${row('me')}${row('partner')}</ul>` +
        `<div class="ye-deeds">${day(r.best, '올해 가장 잘한 일', 'good')}${day(r.worst, '올해 가장 아쉬운 일', 'bad')}</div>` +
        `<div class="ye-foot yr-two">${foot(item)}</div></div>`,
    )
    music(affairHeavy(s) ? seasonTune(s) : 'warm')
    sound('page')
  }
  function kidPage(item) {
    const y = year(s),
      cards = moments.yearOf(s),
      found = natures.filter((n) => s.natures?.[n.key] != null && year({ turn: s.natures[n.key] }) === y).map((n) => natureCard(s, n.key).name),
      // 아직 모르는 것 가운데 단서가 가장 많이 모인 것
      near = natures.filter((n) => s.natures?.[n.key] == null).sort((a, b) => natureSense(s, b) - natureSense(s, a))[0],
      soon = visit.nextUp(s, 4).find((v) => v.months > 0),
      count = natureCount(s)
    enter('end', { place: 'living', who: 'none' })
    write(
      `<div class="ye-end ye-kid"><span class="ye-me">${face('child', cards.at(-1)?.fit < 0 ? 'home' : 'cheer', 88)}</span><h1>${grades[y]}의 ${tell(s, '{아이}')}</h1>` +
        `<p class="ye-know">${tell(s, '알아낸 {아이} 성향')} <b>${count}</b>/${natures.length}<span class="ye-dots" aria-hidden="true">${natures.map((_, i) => `<i${i < count ? ' class="on"' : ''}></i>`).join('')}</span></p>` +
        (found.length ? `<p class="ye-found">올해 새로 알았다. <b>${found.join(', ')}</b></p>` : '') +
        (cards.length
          ? `<ul class="ye-that">${cards.map((c) => `<li class="${c.fit > 0 ? 'fit' : 'miss'}"><small>${month({ turn: c.t })}월, ${c.title}</small><b>${quote(c.say)}</b><p>${quote(c.got)}</p><p class="ye-else">${c.else}</p></li>`).join('')}</ul>`
          : '') +
        // 앞 회차의 아이가 부모가 된 집: 같은 학년이던 내 사진. 제목은 앞 회차에서 정말 붙인 것이다(heir.js 의 was).
        (nextKid(s) && s.elder.was?.[y]?.photo ? `<p class="ye-soon">${tell(s, `내가 ${grades[y]} 때 찍은 사진도 꺼내 봤다. 뒤에 우리 {내부모} 글씨로 ‘${s.elder.was[y].photo.replace(/[‘’]/g, '')}’${particle(s.elder.was[y].photo, '이라고/라고')} 적혀 있다.`)}</p>` : '') +
        (near ? `<p class="ye-ask">아직 모르는 것: ${near.ask}?</p>` : '') +
        (soon ? `<p class="ye-soon">${soon.line}</p>` : '') +
        `<div class="ye-foot yr-two">${foot(item)}</div></div>`,
    )
    music(affairHeavy(s) ? seasonTune(s) : 'warm')
    sound('page')
  }
  function stampPage(item) {
    const list = asks.settle(s),
      good = list.filter(asks.fulfilled).length,
      first = s.신뢰 >= 45 && !gloomy(s) && !s.cruxMute && !awayNow(s)
        ? list.findIndex((r) => r.who === 'child' && asks.fulfilled(r)) : -1
    save()
    const cards = list.map((r) => ({
      main: r.who === 'child',
      good: asks.fulfilled(r),
      star: r.star,
      cls: `ye-${r.who}${r.star ? ' ye-starred' : ''}`,
      front: memo(r, true) + (r.star ? starShape : ''),
      back:
        `<span class="ye-face">${face(r.who, mood(r), 44)}</span><span class="ye-words"><small>${r.star ? '★ ' : ''}${whose(r)} · ${askTalk.name(s, r)}</small><strong>${askTalk.fact(s, r)}</strong>` +
        `<b>${quote(askTalk.said(s, r))}</b>${r.moved ? `<span class="ye-moved">${movedRow(r.moved)}</span>` : ''}</span>${seal(r)}`,
    }))
    flips(item, {
      cls: 'ye-stamps',
      title: '냉장고에서 쪽지를 떼는 날',
      first,
      lead: first >= 0 ? tell(s, '{아이}이/가 자기 쪽지부터 펴 놨어요.') : (year(s) === 2 ? '4월' : '3월') + '에 붙인 쪽지예요. 한 장씩 눌러 봐도 돼요.',
      word: '쪽지 뒤집기',
      cards,
      after: good === list.length ? `${['', '한', '두', '세'][good]} 장 다 해냈어요!` : good ? `${list.length === 3 ? '세' : '두'} 장 가운데 ${['', '한', '두'][good]} 장을 해냈어요.` : '못 지킨 부탁이 있어도 점수는 깎이지 않아요.',
    })
  }
  function klassPage(item) {
    const k = klass.deal(s),
      room = `${grades[k.y]} ${k.cls}반`,
      buddy = k.list.find((r) => r.who === 'buddy'),
      kind = { buddy: '단짝', crush: s.heart?.state === 'dating' ? '사귀는 아이' : '좋아하는 아이', neighbor: '옆집 아이', pal: '같이 노는 친구' }
    save()
    flips(item, {
      cls: 'ye-klass',
      title: `${room}이 됐어요`,
      lead: year(s) === 8 && !s.cruxMute && !gloomy(s) && hasSmart(s) ? tell(s, '{아이}이/가 학교 앱에서 먼저 보고 문자를 보냈어요.') : '학교에서 반 배정 문자가 왔어요.',
      word: '이름표 뒤집기',
      cards: k.list.map((r) => ({
        main: r.who === 'buddy',
        good: r.same,
        star: r.who === 'buddy',
        cls: 'ye-tag-card',
        front: `<span class="ye-words"><small>${kind[r.who]}</small><b>${r.name}</b></span><span class="ye-room">?</span>`,
        back: `<span class="ye-words"><small>${kind[r.who]} ${r.name}</small><b>${quote(klass.say(s, r))}</b></span><span class="ye-room${r.same ? ' ye-same' : ''}">${r.cls}반</span>`,
      })),
      after: buddy ? (buddy.same ? '단짝과 한 반이라 친구들과 어울리기 쉬워져요.' : '단짝과 반이 갈려 적응에 시간이 좀 걸려요.') : '',
    })
  }
  function page(item) {
    const now = pages()[item.page]
    if (now === 'sum') return sumPage(item)
    if (now === 'kid') return kidPage(item)
    if (now === 'stamps') return stampPage(item)
    if (now === 'klass') return klassPage(item)
    done()
  }

  // ── 결말에 남는 도장 ── 해마다 쪽지 세 장. 해낸 것은 붉은 도장, 별 붙인 것은 별 모양이다.
  function stampRow(r) {
    const list = r.asks || [],
      all = list.flatMap((y) => y.list),
      done = all.filter(asks.fulfilled).length,
      adjusted = all.filter((a) => a.half).length
    if (!all.length) return ''
    const kept = `부탁 ${all.length}장 가운데 ${done ? done + '장을 들어줬어요' : '들어준 것이 없어요'}` +
      (adjusted ? `. 그중 ${adjusted}장은 줄인 만큼 지켰어요` : '')
    return (
      `<div class="ye-log" role="img" aria-label="${kept}"><b>${r.short ? '고3 때' : '해마다'} 냉장고에 붙은 부탁</b><ol>` +
      list.map((y) => `<li><span>${y.list.map((a) => `<i class="${asks.fulfilled(a) ? 'on' : ''}${a.star ? ' star' : ''}">${a.half ? '☆' : a.star ? '★' : '●'}</i>`).join('')}</span><small>${grades[y.y]}</small></li>`).join('') +
      `</ol><p>${kept}.</p></div>`
    )
  }

  // ── 3월 2일 아침 현관 ──────────────────────────────────
  function door(z, next) {
    if (z.turn % 12 !== 0 || year(z) < 3 || year(z) > 9 || flow.yearShown === z.turn) return false
    flow.yearShown = z.turn
    const inDorm = year(z) >= 7 && !!dormTerm(z),
      line = doorTalk.line(z),
      last = (z.askLog || []).at(-1),
      kept = gloomy(z) || on(z, 'separate') ? '' : asks.thanks(z),
      who = kept && last.list.find((r) => r.star).who
    z.door = [...(z.door || []).filter((d) => d.y !== year(z)), { y: year(z), way: doorTalk.way(z), neat: neatOf(z) }]
    const near = doorTalk.way(z) === 'near' && !gloomy(z)
    $('time').textContent = stamp(z) + ' ' + weekNames[0]
    flowRoad()
    flow.lines = []
    showLine({ text: line, place: inDorm ? 'dorm' : 'door', who: 'child', face: near ? 'cheer' : 'school', run: 'walk', light: 'day' })
    // 신발은 장면 한쪽에 작은 사진으로 붙는다. 아이는 그대로 보인다.
    $('stamp').innerHTML = `<div class="fl-year ye-door"><b>3월 2일, ${grades[year(z)]}</b>${hall(z, inDorm)}</div>`
    sound('schoolbell')
    const wait = (text, fn) => flowPause(Math.max(readSpan(text), 1200), fn, { ready: 450, hold: 350 })
    // 작년에 별 붙인 부탁을 해낸 집에는 그 사람의 말이 한마디 더 온다.
    wait(line, () => {
      if (!kept) return next()
      const text = who === 'partner' ? tell(z, '{짝}이/가 말했다. ') + `“${kept}”` : tell(z, '{아이}이/가 문 앞에서 돌아봤다. ') + `“${kept}”`
      showLine({ text, place: inDorm ? 'dorm' : 'door', who: who === 'partner' ? 'couple' : 'child', face: near ? 'giggle' : 'home', run: 'talk', light: 'day' })
      wait(text, next)
    })
    return true
  }

  // 2월의 마지막 종이나 현관을 보다가 껐다 켠 집. 그해 신발이 아직 안 적혀 있다. 고3만 하는 집은 현관 없이 시작한다.
  const missed = (z) => z.turn % 12 === 0 && !z.week && year(z) >= 3 && year(z) <= 9 && z.jumped !== z.turn && flow.yearShown !== z.turn && !(z.door || []).some((d) => d.y === year(z))
  globalThis.yearTurn = { asks: askView, pages, page, foot, door, missed, years: (z, r) => `<div class="ye-last">${shoes(z)}${stampRow(r)}</div>` }
}
