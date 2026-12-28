'use strict'
// 돌아보는 한 문장. ‘친구들과는 멀어졌지만 수학은 많이 늘었다’처럼 나빠진 것과 좋아진 것을 나란히 말한다.
//   tally.mark(s)              새 학년 첫 달에 그때의 값을 적어 둔다
//   tally.deed(s, 고른 일)      올해 가장 잘한 선택과 가장 아쉬운 선택을 하나씩 남긴다
//   tally.season(s)            지난 세 달. [{ text, good }] 조각들, 별로 바뀐 게 없으면 빈 배열
//   tally.year(s)              한 학년. { head, me, partner, child, best, worst }
//   tally.life(s, 진로)         졸업하는 날. 한 문장
// 적어 둔 값이 없는 옛 저장에서는 그달부터 새로 적고, 그 전의 것은 말하지 않는다.
const tally = (() => {
  // 모두 ‘-지만’, ‘-고’, ‘-다’, ‘-어요’가 뒤에 붙는 꼴로 적는다. on 은 [이 값부터, 그대로였을 때 하는 말]
  const words = {
    신뢰: { who: 'child', up: ['나와 {아이}은/는 더 가까워졌', '{아이}이/가 나한테 말을 더 많이 하게 됐'], down: ['나와 {아이}은/는 서먹해졌', '{아이}이/가 나한테 하는 말이 줄었'], high: [74, '{아이}과/와 나는 내내 잘 지냈'], low: [42, '{아이}과/와 나는 내내 서먹했'] },
    친구: { who: 'child', up: ['{아이}은/는 친구들과 더 가까워졌', '{아이}한테 같이 노는 친구가 늘었'], down: ['{아이}은/는 친구들과 멀어졌', '{아이}이/가 친구를 만나는 날이 줄었'], high: [72, '{아이}은/는 내내 친구들과 잘 지냈'], low: [34, '{아이}은/는 내내 친구 때문에 힘들었'] },
    열정: { who: 'child', up: ['{아이} 의욕은 많이 올라왔', '{아이}이/가 하고 싶어 하는 일이 늘었'], down: ['{아이}은/는 의욕이 많이 떨어졌', '{아이}이/가 하기 싫다는 말을 자주 했'], high: [72, '{아이}은/는 내내 의욕이 넘쳤'] },
    스트레스: { who: 'child', flip: true, up: ['{아이} 스트레스는 많이 풀렸', '{아이}은/는 마음이 한결 편해졌'], down: ['{아이}은/는 스트레스가 많이 쌓였', '{아이}이/가 힘들어하는 날이 늘었'], low: [62, '{아이}은/는 내내 힘들어했'] },
    피로: { who: 'child', flip: true, up: ['{아이}은/는 덜 피곤해졌', '{아이}이/가 잠을 푹 자게 됐'], down: ['{아이}은/는 많이 피곤해졌', '{아이}이/가 아침에 못 일어나는 날이 늘었'], low: [62, '{아이}은/는 내내 피곤했'] },
    성실: { who: 'child', up: ['{아이}은/는 더 꾸준해졌', '{아이}이/가 미루는 일은 줄었'], down: ['{아이}이/가 할 일을 미루는 날이 늘었', '{아이} 꾸준함은 줄었'] },
    자율: { who: 'child', up: ['{아이}이/가 스스로 하는 일이 늘었', '{아이}은/는 혼자서도 잘하게 됐'], down: ['{아이}이/가 스스로 하는 일은 줄었', '{아이}은/는 시키는 것만 하게 됐'] },
    집중: { who: 'child', up: ['{아이}은/는 집중을 더 잘하게 됐'], down: ['{아이}은/는 집중을 잘 못 하게 됐'] },
    체력: { who: 'me', up: ['내 체력은 많이 돌아왔', '나는 몸이 한결 가벼워졌'], down: ['나는 많이 지쳤', '내 체력은 많이 떨어졌'], low: [30, '나는 내내 지쳐 있었'], high: [72, '나는 내내 건강했'] },
    예민: { who: 'me', flip: true, up: ['내 짜증은 많이 줄었', '내가 화내는 날은 줄었'], down: ['내 짜증은 많이 늘었', '내가 화내는 날이 늘었'], low: [55, '나는 내내 짜증이 많았'] },
    현금: { who: 'me', money: true, up: ['통장에는 돈이 좀 모였', '통장은 넉넉해졌'], down: ['통장에서는 돈이 많이 나갔', '모아 둔 돈은 많이 줄었'] },
    부부: { who: 'partner', up: ['우리 부부는 더 가까워졌', '둘이 얘기하는 시간이 늘었'], down: ['우리 부부는 서먹해졌', '둘이 얘기하는 시간은 줄었'], high: [70, '우리 부부는 내내 잘 지냈'], low: [38, '우리 부부는 내내 서먹했'] },
    다른신뢰: { who: 'partner', up: ['{짝}과/와 {아이}은/는 더 가까워졌', '{아이}이/가 {짝}과/와 노는 날이 늘었'], down: ['{짝}과/와 {아이}은/는 서먹해졌', '{아이}이/가 {짝}한테 하는 말은 줄었'], high: [74, '{짝}과/와 {아이}은/는 내내 잘 지냈'] },
    배우자: { who: 'partner', up: ['{짝} 체력은 많이 돌아왔', '{짝}은/는 몸이 한결 좋아졌'], down: ['{짝}은/는 많이 지쳤', '{짝}이/가 일찍 눕는 날이 늘었'], low: [42, '{짝}은/는 내내 지쳐 있었'], high: [74, '{짝}은/는 내내 건강했'] },
  }
  const values = (s) => ({ ...Object.fromEntries(Object.entries(snapshot(s)).map(([k, v]) => [k, Math.round(v)])), 현금: Math.round(s.현금), norm: Math.round(normOf(s)) })
  const vary = (s, key, list) => list[Math.floor(roll(s, 'tally/' + key) * list.length) % list.length]
  // from 부터 지금까지 말할 만한 것들. size 가 클수록 먼저 말한다. still 이면 그대로였던 것도 말한다.
  // 밤에 못 자는 큰일을 겪는 동안 피로가 조금 내렸다고 푹 잔다고 쓰지 않는다.
  const upAtNight = (s, from) =>
    s.crux?.id === 'empty' || s.cruxes?.empty?.turn >= from ||
    ['night', 'skip'].some((id) => s.affair?.id === id || affairEnds(affairs[id]).some((k) => s.seen[k] >= from))
  function found(s, from, still, least = 5) {
    const list = []
    const add = (key, who, good, size, stem) => list.push({ key, who, good, size, stem: tell(s, stem) })
    for (const [key, w] of Object.entries(words)) {
      if (!Number.isFinite(from?.[key]) || !Number.isFinite(s[key])) continue
      if ((key === '부부' || key === '다른신뢰' || key === '배우자') && on(s, 'separate')) continue
      const now = Math.round(s[key]),
        d = (now - Math.round(from[key])) * (w.flip ? -1 : 1)
      if (w.money) {
        if (s.현금 < 0 && now <= from[key]) add(key, w.who, false, 14, '통장은 마이너스가 됐')
        else if (Math.abs(d) >= (still ? 300 : 120)) add(key, w.who, d > 0, Math.min(16, Math.abs(d) / (still ? 60 : 25)), vary(s, key, d > 0 ? w.up : w.down))
        continue
      }
      // 좋아졌어도 아직 위험하면 좋아졌다고만 말하지 않고, 나빠졌어도 아직 아주 좋으면 나빠졌다고 하지 않는다.
      const well = w.flip ? 100 - now : now
      if (Math.abs(d) >= least && !(d > 0 && well < 30) && !(d < 0 && well > 78)) add(key, w.who, d > 0, Math.abs(d), vary(s, key, d > 0 ? (key === '피로' && upAtNight(s, from.turn) ? w.up.slice(0, 1) : w.up) : w.down))
      else if (still && w.high && (w.flip ? now <= w.high[0] : now >= w.high[0])) add(key, w.who, true, 4.5, w.high[1])
      else if (still && w.low && (w.flip ? now >= w.low[0] : now <= w.low[0])) add(key, w.who, false, 6, w.low[1])
    }
    // 과목은 누구나 조금씩 는다. 또래보다 얼마나 더 늘었는지로 말한다.
    if (Number.isFinite(from?.norm) && !on(s, 'hired'))
      skills.forEach((key, i) => {
        const d = s[key] - normOf(s) - (from[key] - from.norm),
          name = subjectName(i) + (i === 5 ? ' 솜씨' : '')
        // 한 해 동안 덜 늘었어도 아직 또래보다 잘하거나 실기로 대학에 붙은 아이한테 뒤처졌다고 하지 않는다.
        if (d < 0 && (s[key] >= normOf(s) || (i === 5 && s.offers?.some((id) => colleges[id]?.kind === '실기')))) return
        if (Math.abs(d) >= 3.5) add(key, 'child', d > 0, Math.min(18, Math.abs(d) * 2), d > 0 ? `{아이} ${name}${particle(name, '은/는')} 많이 늘었` : `{아이} ${name}${particle(name, '은/는')} 또래보다 뒤처졌`)
      })
    return list.sort((a, b) => b.size - a.size)
  }
  // 둘을 잇는다. 좋은 것과 나쁜 것이면 ‘-지만’, 같은 쪽이면 ‘-고’. 나쁜 쪽이 훨씬 컸던 때가 아니면 좋은 말로 끝난다.
  // 같은 사람 얘기가 이어지면 뒤에서는 이름을 되풀이하지 않는다. ‘지우는 많이 피곤해졌지만 의욕은 올라왔다’
  const sameOne = (s, a, b) => {
    for (const name of [tell(s, '{아이}'), tell(s, '{짝}'), '나', '내']) {
      const at = new RegExp(`^${name}(은|는|이|가|한테)? `),
        mine = /^(나는|내가|내) /
      if (/^[나내]$/.test(name) ? mine.test(a) && mine.test(b) : at.test(a) && at.test(b)) return b.replace(/^[나내]$/.test(name) ? mine : at, '')
    }
    return b
  }
  function joined(s, list, end = '다') {
    const good = list.find((v) => v.good),
      bad = list.find((v) => !v.good),
      two = good && bad ? (bad.size > good.size * 2 ? [good, bad] : [bad, good]) : list.filter((v, i) => i < 2 && !(i && v.key === list[0].key))
    return two.map((v, i) => ({ key: v.key, good: v.good, text: (i ? sameOne(s, two[0].stem, v.stem) : v.stem) + (i < two.length - 1 ? (good && bad ? '지만' : '고') : end + '.') }))
  }
  const plain = (parts) => parts.map((p) => p.text).join(' ')
  const season = (s) => (s.since ? joined(s, found(s, { ...s.since, norm: undefined }, false)) : [])

  function mark(s) {
    const y = year(s)
    if (s.tally?.y === y) return
    // 자동으로 지나갔거나 재수로 넘어가서 학년을 닫는 화면을 안 본 해도 한 줄은 남긴다.
    keep(s, true)
    const from = { turn: s.turn, ...values(s) }
    // 키 재는 종이(memories.js)가 같은 해를 편히 지낸 해라고 적지 않게 남긴다.
    const tired = s.tally ? Math.round(s.피로) - Math.round(s.tally.from.피로) : 0
    s.tally = { y, from, tired, first: s.tally?.first || from, lines: s.tally?.lines || [] }
  }
  // 고른 일 하나. 마음과 몸이 가장 크게 좋아진 것과 나빠진 것만 남긴다. 돈은 세지 않는다.
  function deed(s, { title, say, moved }) {
    if (!s.tally || s.tally.y !== year(s) || !say || !title) return
    const seen = moved.filter(([key]) => words[key] && !words[key].money).map(([key, n]) => ({ key, n: n * (words[key].flip ? -1 : 1) })),
      whole = sum(seen.map((v) => v.n))
    if (!seen.length) return
    const top = seen.toSorted((a, b) => (whole > 0 ? b.n - a.n : a.n - b.n))[0],
      kind = whole > 0 ? 'best' : 'worst'
    if (Math.abs(whole) >= 4 && Math.abs(top.n) >= 3 && Math.abs(whole) > Math.abs(s.tally[kind]?.whole || 0))
      s.tally[kind] = { turn: s.turn, title, say, key: top.key, whole: Math.round(whole) }
  }
  function yearOf(s, closed = false) {
    if (!s.tally || (s.tally.y !== year(s) && !closed)) return null
    const all = found(s, s.tally.from, true),
      head = joined(s, all),
      // 위에서 한 말은 사람마다 적는 줄에서 되풀이하지 않는다.
      rest = all.filter((v) => !head.some((h) => h.key === v.key)),
      row = (who) => joined(s, rest.filter((v) => v.who === who)),
      day = (v) => v && { ...v, did: tell(s, words[v.key][v === s.tally.best ? 'up' : 'down'][0]) + '어요' }
    return { head, me: row('me'), partner: on(s, 'separate') ? [] : row('partner'), child: row('child'), best: day(s.tally.best), worst: day(s.tally.worst) }
  }
  // 학년이 끝나는 날 그해의 한 줄을 남긴다. 결말에서 여덟 줄을 이어 본다.
  function keep(s, closed = false) {
    const r = yearOf(s, closed)
    if (!r?.head.length || s.tally.lines.some((v) => v.y === s.tally.y)) return
    s.tally.lines.push({ y: s.tally.y, text: plain(r.head) })
  }
  // 졸업하는 날의 한 문장. 진로가 앞에 오고, 그동안 집이 어떻게 됐는지가 뒤에 온다.
  // chose 는 붙었거나 원서를 안 냈는데 안 가기로 한 집이다. 못 갔다고 하지 않는다.
  function life(s, { made, hired, again, chose }) {
    const way = { key: 'way', good: made || hired, size: 20, stem: hired ? '취직은 했' : made ? (again ? '한 해를 더 해서 대학에 붙었' : '대학에는 붙었') : chose ? '대학에는 안 갔' : again ? '한 해를 더 했는데도 대학은 못 갔' : '대학에는 못 갔' },
      list = [],
      add = (good, size, stem) => list.push({ key: stem, good, size, stem: tell(s, stem) }),
      level = (v, key, high, low) => (v >= high[0] ? add(true, v - high[0] + 6, high[1]) : v < low[0] && add(false, low[0] - v + 6, low[1]))
    level(s.신뢰, '신뢰', [66, '{아이}과/와는 가까운 사이로 남았'], [46, '{아이}과/와는 많이 서먹해졌'])
    if (on(s, 'separate')) add(false, 22, '우리 부부는 따로 살게 됐')
    else level(s.부부, '부부', [68, '우리 부부는 전보다 가까워졌'], [42, '우리 부부는 많이 서먹해졌'])
    level(s.친구, '친구', [72, '{아이} 곁에는 친구가 많이 남았'], [34, '{아이} 친구는 몇 안 남았'])
    if (s.현금 < 0) add(false, 12, '통장은 마이너스로 끝났')
    list.sort((a, b) => b.size - a.size)
    // 관계가 다 고만고만한 집은 초5 봄과 견주어 가장 달라진 것을 말한다.
    const far = list.length || !s.tally?.first ? [] : found(s, s.tally.first, true),
      other = [...list, ...far].find((v) => v.good !== way.good) || list[0] || far[0]
    if (!other) return ''
    return way.stem + (other.good !== way.good ? '지만 ' : '고 ') + other.stem + '다.'
  }
  return { follow: sameOne, mark, deed, season, year: yearOf, keep, life, plain }
})()
