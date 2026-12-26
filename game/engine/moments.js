'use strict'
// 이 아이라서 그렇게 된 일. 고른 순간에 적어 두었다가 졸업하는 날 세 가지를 꺼낸다. 지어내지 않고 실제로 움직인 것만 적는다.
//   moments.keep(s, id, r)      고른 일 하나를 적는다. 아이 성향 때문에 더 가까워졌거나 멀어진 일만 남는다(flow.js)
//   moments.pick(s)             졸업 기록에 넣을 세 가지. 맞은 일, 어긋난 일, 나중에 고쳐 본 일이 하나씩 먼저다
//   moments.others(s, item, i)  그때 다르게 골랐다면 어떻게 됐을지. 고르기 전에 불러야 한다. 아무것도 바꾸지 않는다
//   moments.left(s)             ‘다르게 했다면’을 올해 몇 번 더 볼 수 있나
//   moments.yearOf(s)           올해 것만 둘까지. 학년 끝 화면(yearturn.js)이 쓴다
//   moments.saw(s, row)         본 것으로 적는다. 가 보지 않은 길은 모두 졸업 기록에 남는다
// 저장
//   s.moments = [{ id, t(달), title, say, got, mark, fit(1 맞았다, -1 어긋났다), n(크기) }]   s.peeks = { y(학년), n(본 수) }   s.roads = [{ t, title, say, other, got }]
const moments = (() => {
  const delegated = () => typeof auto !== 'undefined' && auto.picking === true
  const most = 24,
    yearly = 3,
    // 한 학년에 셋, 일곱 학년이면 다 담긴다.
    roadMost = 21,
    cutTo = 90,
    // 이런 보기는 고른 다음에 갈라지거나 집이 통째로 달라진다. 글 한 토막만 보여 주면 거짓말이 된다.
    knots = ['risk', 'dare', 'gift', 'again', 'by', 'forks', 'leave', 'next', 'mini', 'transfer', 'board', 'fund', 'deposit', 'rent', 'high', 'magnet', 'goal', 'need', 'only'],
    // 고른 보기에 이것이 있으면 이야기가 뒤로 이어진다.
    trails = knots.filter((key) => !['risk', 'only', 'need'].includes(key)),
    natureBy = (mark) => natures.find((n) => n.marks.includes(mark))
  // 그 방식을 싫어하는 아이와 좋아하는 아이. 우리 아이와 반대인 아이라면 어땠을지 적는다.
  const elsewhere = {
    함께: ['혼자 있고 싶은 아이였다면 옆자리를 비워 달라고 했을지도 모른다.', '옆에 누가 있어야 힘나는 아이였다면 더 앉아 있으라고 했을지도 모른다.'],
    나서기: ['대신 나서면 창피해하는 아이였다면 얼굴부터 빨개졌을지도 모른다.', '나서 주면 든든해하는 아이였다면 내 뒤에 와서 섰을지도 모른다.'],
    기다리기: ['말이 없으면 화난 줄 아는 아이였다면 밤새 눈치를 봤을지도 모른다.', '두면 풀리는 아이였다면 먼저 방에서 나왔을지도 모른다.'],
    밀기: ['재촉하면 멈추는 아이였다면 그 자리에서 책을 덮었을지도 모른다.', '밀어주면 달리는 아이였다면 한 장을 더 폈을지도 모른다.'],
    쉬게: ['쉬라는 말에 불안해지는 아이였다면 자기를 못 믿냐고 물었을지도 모른다.', '쉬어야 다시 하는 아이였다면 바로 양말부터 벗었을지도 모른다.'],
    규칙: ['정해 주면 답답한 아이였다면 첫날부터 어겼을지도 모른다.', '정해 두면 편한 아이였다면 냉장고에 적어 놓고 지켰을지도 모른다.'],
    맡기기: ['뭐부터 할지 막막한 아이였다면 그래서 뭘 하냐고 다시 물었을지도 모른다.', '제 손으로 정해야 하는 아이였다면 벌써 시작했을지도 모른다.'],
    묻기: ['마음부터 풀려야 하는 아이였다면 왜 자꾸 묻냐고 했을지도 모른다.', '이유를 말해야 속이 풀리는 아이였다면 처음부터 끝까지 말했을지도 모른다.'],
    웃기: ['이유부터 따지는 아이였다면 지금 웃을 때냐고 했을지도 모른다.', '웃으면 풀리는 아이였다면 그 한마디에 넘어갔을지도 모른다.'],
    정보: ['긴 설명이 지루한 아이였다면 첫 장만 보고 덮었을지도 모른다.', '하나하나 따지는 아이였다면 형광펜을 들고 왔을지도 모른다.'],
    돈: ['값부터 따지는 아이였다면 얼마냐고 먼저 물었을지도 모른다.', '마음에 들면 바로 고르는 아이였다면 포장부터 뜯었을지도 모른다.'],
    아끼기: ['갖고 싶은 것이 분명한 아이였다면 입이 나왔을지도 모른다.', '값을 따져 보는 아이였다면 할인 쿠폰을 찾아왔을지도 모른다.'],
  }
  const short = (text) => {
    // 따옴표 안에서는 끊지 않는다. 말이 반만 남으면 뜻이 달라진다.
    const list = recall.sentences(String(text || ''))
    let out = list.shift() || ''
    while (list.length && out.length + list[0].length < cutTo) out += ' ' + list.shift()
    return out
  }
  // 졸업할 때 돌아볼 선택. 같은 방식을 한 달에 여러 번 골라도 한 달로 친다.
  // 초등학교, 중학교, 고등학교, 재수 때 하나씩만 글까지 남긴다. 대사가 있는 날을 먼저 고른다.
  // 성향을 이미 알아냈어도 남기되, 맡긴 일과 구경만 한 장면을 내가 고른 것으로 적지 않는다.
  const era = (turn) => stage({ turn })
  function rememberChoice(s, e, p, view, say, slipped) {
    if (view.only || p.dare || !say || delegated()) return
    // 직접 고른 '아이가 나서는' 보기에는 아이 몫의 뒷이야기가 있다. 부모가 그렇게 한 달로는 세지 않는다.
    if (p.gift && !afterYears.extraReplies[e.id]?.[p.gift.key]) return
    if (p.nightLine && !p.gift && !p.again && !slipped) keepNightReply(s, e, say)
    // “이번 시험까지만 버티자” 했다가 병원에 간 날도 그 말은 남는다. 뜻대로 된 달로 세지는 않는다.
    afterYears.storeScene(s, e.id, view.title, say)
    if (p.gift || slipped || !Object.hasOwn(elsewhere, p.mark) || !childThere(s, e, p) || adultsOnly.has(view.who) || adultsOnly.has(p.who)) return
    const rows = s.familyDays || [],
      old = rows.find((r) => era(r.t) === stage(s) && r.mark === p.mark),
      months = old?.months || [],
      entry = old && (old.say.includes('“') || !say.includes('“')) ? old :
        { id: e.id, t: s.turn, title: view.title, say, mark: p.mark }
    // 다른 보기를 미리 보는 사본에서 원본 기록까지 바뀌지 않게 한다.
    s.familyDays = [...rows.filter((r) => r !== old), { ...entry, months: months.includes(s.turn) ? months : [...months, s.turn] }]
  }
  function keep(s, id, r) {
    const cause = r?.causes?.find((c) => c.by === 'like' || c.by === 'dislike'),
      mark = r?.mark
    if (!cause || !mark || !elsewhere[mark] || r.slipped || r.dare || r.gift) return
    const n = round(sum(r.moved.filter(([k]) => ['신뢰', '열정', '스트레스'].includes(k)).map(([, v]) => Math.abs(v))))
    s.moments = [...(s.moments || []), { id, t: s.turn, title: r.title || '', say: r.say, got: short(r.then), mark, fit: cause.by === 'like' ? 1 : -1, n }]
    // 넘치면 작은 일부터 뺀다. 처음 어긋난 일은 나중에 고친 일과 짝이 되므로 남긴다.
    if (s.moments.length > most) {
      const first = s.moments.find((m) => m.fit < 0),
        drop = s.moments.filter((m) => m !== first).reduce((a, b) => (b.n < a.n ? b : a))
      s.moments = s.moments.filter((m) => m !== drop)
    }
  }
  function pick(s) {
    const list = s.moments || [],
      out = [],
      add = (m) => m && !out.includes(m) && !out.some((o) => o.id === m.id) && out.push(m),
      best = (rows) => rows.reduce((a, b) => (!a || b.n > a.n ? b : a), null),
      key = (m) => natureBy(m.mark)?.key
    // 어긋난 뒤에 같은 성향에서 맞게 고른 일이 있으면 그 둘이 먼저다.
    const pairs = list.flatMap((a) => (a.fit > 0 ? [] : list.filter((b) => b.fit > 0 && b.t > a.t && key(b) === key(a)).map((b) => [a, b])))
    // 여덟 해를 고루 떠올리게, 아직 안 나온 때(초등, 중학교, 고등학교)의 일을 먼저 찾는다.
    const era = (m) => stage({ turn: m.t }),
      far = ([a, b]) => a.n + b.n + (era(a) === era(b) ? 0 : 12),
      pair = pairs.reduce((x, y) => (!x || far(y) > far(x) ? y : x), null),
      rest = (test) => {
        const rows = list.filter((m) => test(m) && !out.some((o) => o === m || key(o) === key(m)))
        return best(rows.filter((m) => !out.some((o) => era(o) === era(m)))) || best(rows)
      }
    pair?.forEach(add)
    add(rest((m) => m.fit > 0))
    add(rest((m) => m.fit < 0))
    add(rest(() => true) || best(list.filter((m) => !out.includes(m))))
    return out
      .slice(0, 3)
      .sort((a, b) => a.t - b.t)
      .map((m) => {
        const n = natureBy(m.mark),
          known = n && s.natures?.[n.key] != null
        return {
          t: m.t,
          title: m.title,
          say: m.say,
          got: m.got,
          fit: m.fit,
          // 알아낸 성향만 이름을 부른다. 못 알아낸 것은 이날 본 모습만 적는다.
          name: known ? natureCard(s, n.key).name : '',
          why: tell(s, `{아이}은/는 ${learnedLines[m.mark][m.fit > 0 ? 1 : 0]}`),
          else: elsewhere[m.mark][m.fit > 0 ? 0 : 1],
          turned: !!pair && m === pair[1],
        }
      })
  }
  // 한 학년이 끝났을 때 돌아볼 것. 그해에 맞았던 일과 어긋난 일에서 둘까지.
  const yearOf = (s) => pick({ ...s, moments: (s.moments || []).filter((m) => year({ turn: m.t }) === year(s)) }).slice(0, 2)
  function others(s, item, i, view = openStory(s, item)) {
    const e = faceTale(s, storyOf(item.id))
    if (!e || e.crisis || e.big || e.tone === 'tears' || item.affair || affairIdOf(e.id) || affairHeavy(s) || on(s, 'separate') || s.hush > 0) return []
    // 친구의 앞날이 갈리는 이야기는 어느 쪽을 골라도 한 토막으로 말할 수 없다.
    if (typeof paths !== 'undefined' && paths.roads.has(e.id)) return []
    const list = picksOf(s, e)
    // 내가 고른 것이 뒤로 이어지는 일이어도 묻지 않는다. 한쪽은 몇 달 뒤까지 가고 한쪽은 오늘로 끝나서 견줄 수 없다.
    if (!view || view.only || !list[i] || ruleRow(e.id, i) || trails.some((key) => list[i][key] != null)) return []
    return view.picks.flatMap(({ i: k, why, unsure }) => {
      const raw = list[k]
      if (k === i || why || unsure === true || raw !== e.pick[k] || knots.some((key) => raw[key] != null) || ruleRow(e.id, k) || !childThere(s, e, raw)) return []
      const p = pickNow(s, e, raw),
        like = childCares(s, e, p) ? likes(s, p.mark) : 0
      if (!like || typeof p.then !== 'string' || p.tone === 'tears' || knots.some((key) => p[key] != null)) return []
      return [{ say: bareSay(tell(s, p.say)), then: tell(s, p.then), like }]
    })
  }
  const seenIn = (s) => (s.peeks?.y === year(s) ? s.peeks.n : 0)
  const left = (s) => (year(s) > 8 || s.end ? 0 : Math.max(0, yearly - seenIn(s)))
  function saw(s, row) {
    s.peeks = { y: year(s), n: seenIn(s) + 1 }
    s.roads = [...(s.roads || []), { t: s.turn, title: row.title, say: row.mine, other: row.say, got: row.then }].slice(-roadMost)
  }

  // ── 밖에서 넣은 저장 ── 이 칸들의 글은 화면에 그대로 놓인다. 태그가 될 글자를 빼고, 모양이 맞는 줄만 받는다.
  const plain = (v, n = 600) => (typeof v === 'string' ? v.replace(/[<>&"]/g, '').slice(0, n) : ''),
    turnOk = (t) => Number.isInteger(t) && t >= 0 && t <= 131,
    rowsOf = (list, n) => (Array.isArray(list) ? list : []).filter((r) => r && typeof r === 'object' && !Array.isArray(r)).slice(-n),
    roadRows = (list) => rowsOf(list, roadMost).filter((r) => turnOk(r.t)).map((r) => ({ t: r.t, title: plain(r.title), say: plain(r.say), other: plain(r.other), got: plain(r.got) }))
  // 하던 집
  function mend(z) {
    if ('familyScenes' in z)
      z.familyScenes = rowsOf(z.familyScenes, afterYears.sceneLimit)
        .filter((v) => turnOk(v.t) && v.t >= (z.jumped ?? 0) && v.t <= z.turn && afterYears.subject.has(v.id))
        .map(({ id, t, title, say }) => ({ id, t, title: plain(title, 120), say: plain(say, 180) }))
        .filter((v) => v.title && v.say)
    if ('familyDays' in z)
      z.familyDays = rowsOf(z.familyDays, 4 * Object.keys(elsewhere).length)
        .filter((m) => turnOk(m.t) && m.t <= z.turn && Object.hasOwn(elsewhere, m.mark) && /^[\w-]{1,80}$/.test(m.id))
        .map((m) => ({
          id: m.id, t: m.t, title: plain(m.title, 120), say: plain(m.say, 180), mark: m.mark,
          months: [...new Set([...(Array.isArray(m.months) ? m.months : []), m.t].filter((t) => turnOk(t) && t <= z.turn && era(t) === era(m.t)))].sort((a, b) => a - b),
        }))
        .filter((m) => m.title && m.say)
    if ('moments' in z)
      z.moments = rowsOf(z.moments, most)
        .filter((m) => turnOk(m.t) && Object.hasOwn(elsewhere, m.mark) && Math.abs(m.fit) === 1 && /^[\w-]{1,60}$/.test(m.id))
        .map((m) => ({ id: m.id, t: m.t, title: plain(m.title), say: plain(m.say), got: plain(m.got), mark: m.mark, fit: m.fit, n: Number.isFinite(m.n) ? m.n : 0 }))
    if ('roads' in z) z.roads = roadRows(z.roads)
    if ('peeks' in z && !(z.peeks && [z.peeks.y, z.peeks.n].every((n) => Number.isInteger(n) && n >= 0) && z.peeks.y <= year(z))) delete z.peeks
    if (z.unread?.others) {
      z.unread.others = rowsOf(z.unread.others, 3).map((o) => ({ say: plain(o.say), then: plain(o.then), like: Math.sign(o.like) || 1 })).filter((o) => o.say && o.then)
      if (!z.unread.others.length) delete z.unread.others
    }
    if (z.end && typeof z.end === 'object') mendEnd(z.end)
    return z
  }
  // 졸업 기록
  function mendEnd(r) {
    if ('choiceNote' in r) r.choiceNote = plain(r.choiceNote, 120)
    if ('choices' in r)
      r.choices = rowsOf(r.choices, 3)
        .filter((v) => turnOk(v.t) && (!r.short || v.t >= 108) && plain(v.title) && plain(v.say))
        .map(({ t, title, say }) => ({ t, title: plain(title, 120), say: plain(say, 180) }))
    if (r.ten?.echo) {
      const { t, title, say, text } = r.ten.echo
      r.ten.echo = turnOk(t) && (!r.short || [116, 128].includes(t)) && [title, say, text].every((v) => plain(v))
        ? { t, title: plain(title), say: plain(say), text: plain(text) } : null
    }
    if ('because' in r)
      r.because = rowsOf(r.because, 3)
        .filter((m) => turnOk(m.t))
        .map((m) => ({ t: m.t, title: plain(m.title), say: plain(m.say), got: plain(m.got), fit: m.fit > 0 ? 1 : -1, name: plain(m.name, 40), why: plain(m.why), else: plain(m.else), turned: !!m.turned }))
    if ('natures' in r) r.natures = rowsOf(r.natures, natures.length).filter((v) => typeof v.key === 'string' && Object.hasOwn(natureWords, v.key)).map((v) => ({ key: v.key, name: plain(v.name, 40) }))
    if ('roads' in r) r.roads = roadRows(r.roads)
    return r
  }
  return { keep, delegated, rememberChoice, pick, yearOf, others, left, saw, mend, mendEnd, plain, elsewhere, yearly }
})()
