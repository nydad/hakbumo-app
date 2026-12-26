'use strict'
// 몸과 마음이 위험한 데로 가는 주에 알려 주고, 그 자리에서 바꿀 것을 권한다. 나, 짝, 아이 셋을 다 본다.
// 새로 주는 상은 없다. 언제든 하던 일(내 일, 저녁 하나, 한 달에 한 번 나서기)을 때맞춰 꺼내 줄 뿐이다. 화면은 flow.js 의 careSheet.
const care = (() => {
  // [이번 주 값이 넘었나, 이대로 두어도 안 돌아오나]
  function needs(s) {
    const to = pressure(s).aims
    return {
      me: s.체력 <= 34 && to.체력[0] < 50 ? '체력' : s.예민 >= 45 && to.예민[0] >= 38 ? '예민' : '',
      partner: !on(s, 'separate') && s.배우자 <= 50 && to.배우자[0] < 56 ? '배우자' : '',
      child: s.피로 >= 62 && to.피로[0] >= 58 ? '피로' : s.스트레스 >= 64 && to.스트레스[0] >= 58 ? '스트레스' : s.열정 <= 36 && slideMark(s, '열정') === 'down' ? '열정' : '',
    }
  }
  // 계절 카드가 막 왔거나 곧 올 주, 시험, 큰일, 일주일 안에 다른 일이 있는 주에는 묻지 않는다.
  const calm = (s) =>
    s.turn >= 26 && !finished(s) && !awayNow(s) && s.repeatMode !== 3 && s.turn % 3 !== 0 && !(s.turn % 3 === 2 && s.week > 1) &&
    examPhase(s) == null && !affairHeavy(s) && !s.queue.some((q) => (q.week ?? 0) <= s.week + 1)
  function hardNight(s, key) {
    const board = [...s.board]
    let hard = -1
    board.forEach((k, i) => {
      if (lessonKind(k) && (hard < 0 || slotLoad(s, k, i) > slotLoad(s, board[hard], hard))) hard = i
    })
    if (hard < 0) return null
    board[hard] = key
    const next = allowed(s, board)
    return next.join() === s.board.join() ? null : { board: next, day: hard }
  }
  function ways(s, who, key) {
    const list = [],
      us = () => s.role !== 'us' && !on(s, 'separate') && list.push({ id: 'us', role: 'us' }),
      night = (id, slot) => {
        const to = hardNight(s, slot)
        if (to) list.push({ id, ...to })
      },
      once = (id) => {
        const raw = nudges.find((n) => n.id === id)
        if (s.flags.nudged !== s.turn && (!raw.if || raw.if(s)) && !pickReason(s, raw)) list.push({ id, nudge: id })
      }
    if (who === 'me') us(), once('cafe')
    if (who === 'partner') us(), once('chores')
    if (key === '피로') night('rest', 'rest'), once('dayoff')
    if (key === '스트레스') night('family', 'family'), night('hobby', 'hobby:' + favoriteHobby(s)), once('karaoke')
    if (key === '열정') night('hobby', 'hobby:' + favoriteHobby(s)), once('praise')
    return list.slice(0, 3)
  }
  function why(s, who, key) {
    const many = lessonsOf(s) >= 4
    if (who === 'me' && key === '체력') return on(s, 'separate') ? 'alone' : s.role === 'work' ? 'work' : s.role === 'near' && outNights(s) >= 3 ? 'ride' : 'etc'
    if (who === 'me') return s.현금 < 0 ? 'money' : s.부부 < 45 ? 'couple' : s.스트레스 >= 58 ? 'child' : s.체력 < 45 ? 'body' : 'etc'
    if (who === 'partner') return s.partner?.mode === 'work' ? 'work' : s.role === 'work' ? 'house' : outNights(s) >= 3 && s.role !== 'near' ? 'ride' : 'etc'
    if (key === '피로') return many ? 'many' : 'etc'
    if (key === '스트레스') return many ? 'many' : s.피로 >= 58 ? 'tired' : s.부부 < 45 ? 'couple' : 'etc'
    return many ? 'many' : s.스트레스 >= 55 ? 'stress' : s.피로 >= 55 ? 'tired' : 'etc'
  }
  // 이번 주에 물을 것이 있으면 { who, key, why, ways }
  function due(s) {
    const did = s.flags.care || {},
      now = weekNo(s)
    if (now - (did.any ?? -99) < 8 || (did.year === year(s) && did.n >= 2) || !calm(s)) return null
    const need = needs(s)
    for (const who of ['me', 'partner', 'child']) {
      const key = need[who]
      if (!key || now - (did[who] ?? -99) < 13) continue
      const list = ways(s, who, key)
      if (list.length) return { who, key, why: why(s, who, key), ways: list }
    }
    return null
  }
  function done(s, who) {
    const did = (s.flags.care ||= {})
    did.n = did.year === year(s) ? did.n + 1 : 1
    did.year = year(s)
    did.any = did[who] = weekNo(s)
  }
  // 두 달 뒤 어림. forecast 와 같은 셈이고 이야기에서 생기는 일은 안 들어간다.
  function ahead(s, change, key) {
    const z = { ...s, flags: { ...s.flags }, root: { ...s.root }, ...change }
    if (s.affair) z.affair = { ...s.affair }
    for (let i = 0; i < 8; i++) {
      z.turn = s.turn + Math.floor((s.week + i) / 4)
      z.week = (s.week + i) % 4
      slideAhead(z)
      passWeek(z, false)
      coolAhead(z)
      if (z.week === 3) wearRoots(z)
    }
    return Math.round(z[key])
  }
  return { due, done, ahead, ways }
})()
