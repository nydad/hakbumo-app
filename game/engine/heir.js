'use strict'
// 새 판은 이전과 성격이 다른 아이를 만나는 독립된 집이다.
// 예전 버전에서 이미 시작한 집은 저장에 들어 있는 가족과 생활비를 끝까지 유지한다.
const heir = (() => {
  const whose = (r) => !!r?.origin?.family && Number.isFinite(r.origin.seed)
  // 앨범에는 남이 준 기록도 있다. 새 집을 만들 수 있는 가족인가
  const sound = (f) => !!presets[f.diff] && [0, 1].includes(Number(f.girl)) && [0, 1].includes(Number(f.mom))
  // 번호를 안 적던 때의 기록은 그 집의 씨앗으로 알아본다.
  const idOf = (r) => {
    if (r.runId) return r.runId
    const { seed, area, family: f = {} } = r.origin || {}
    return ['old', Number.isFinite(seed) ? Math.abs(Math.round(seed)) : 0, +!!f.girl, +!!f.mom, +f.diff || 0, +area || 0].join('-')
  }
  // 졸업한 아이의 성격. 예전 기록에는 없어서 그 집의 씨앗으로 다시 만든다.
  const bornAs = (r) => (r.temper && r.affinity != null ? r : makeFamily({ ...r.origin.family, random: false, area: r.origin.area }, r.origin.seed))
  // 나중에 생긴 성향은 졸업 기록에 없을 수 있다. 그 집의 씨앗으로 채운다.
  const temperOf = (r, born) => ({ ...makeFamily(r.origin.family, r.origin.seed).temper, ...born.temper })
  const unlike = (a, b) => Object.keys(a).filter((k) => a[k] !== b[k]).length
  // 새 집을 지을 때만 최근 두 아이를 본다. 같은 아이로 되돌아갈 때 쓰는 씨앗에는 손대지 않는다.
  function apart(r, from, older = []) {
    if (!whose(r) || !sound(r.origin.family)) return from
    const prev = older.find((x) => whose(x) && x.origin.seed !== r.origin.seed && sound(x.origin.family))
    const kids = [r, prev].filter(Boolean).map((x) => {
      const born = bornAs(x)
      return { temper: temperOf(x, born), affinity: born.affinity }
    })
    for (let i = 0; i < 400; i++) {
      const seed = from + i * 7919,
        z = makeFamily({ ...r.origin.family }, seed)
      if (kids.every((kid) => unlike(z.temper, kid.temper) >= 4 && z.affinity !== kid.affinity && firstSpring.key(z) !== firstSpring.key(kid))) return seed
    }
    return from
  }

  // 예전 저장과 졸업 앨범을 읽을 때만 쓰는 칸들.
  const plainText = (v) => String(v || '').replace(/[<>&"]/g, '').slice(0, 60)
  // 넣은 저장에서 온 것은 모양이 맞는 해만 받는다.
  const checkedWas = (was) =>
    Object.fromEntries(
      Object.entries(was && typeof was === 'object' ? was : {}).flatMap(([y, v]) =>
        /^[2-9]$/.test(y) && v && typeof v === 'object'
          ? [[y, { photo: plainText(typeof v.photo === 'string' ? v.photo : ''), ...([v.trust, v.tired].every((n) => Number.isFinite(n) && n >= 0 && n <= 100) && { trust: v.trust, tired: v.tired }) }]]
          : [],
      ),
    )
  function inherit(s) {
    const left = s.elder?.left
    if (!left) return s
    s.현금 = left.cash
    s.debt = left.debt
    s.보증금 = left.deposit - left.lent
    if (left.lent) s.flags.lent = left.lent
    else delete s.flags.lent
    s.부부 = left.bond
    s.신뢰 = left.trust
    s.정보 = left.info
    return s
  }
  // 첫째가 대학 4년을 마치는 중2 겨울까지. 아들은 군대에 다녀와서 한 해 늦고, 가 있는 동안에는 안 보낸다(stories-n.js 의 bigArmy).
  // 대학에 안 간 아이한테는 일자리를 구할 때까지 1년만 보낸다.
  const upkeepEnds = (s) => (!s.elder?.college ? 36 : s.elder.girl ? 72 : 84)
  const upkeep = (s) => (elderKid(s) && s.turn < upkeepEnds(s) && !on(s, 'bigArmy') ? s.elder.left?.cost || 0 : 0)
  // 다 보낸 달에 알린다. 말없이 통장만 달라지면 왜 살 만해졌는지 모른다. course.js 가 달을 넘길 때마다 부른다.
  function month(s) {
    if (!elderKid(s) || !s.elder.left?.cost || s.turn !== upkeepEnds(s)) return
    ;(s.papers ||= []).push({
      kind: 'note',
      title: tell(s, s.elder.college ? '{첫째}이/가 대학을 졸업했다' : '{첫째}이/가 일자리를 구했다'),
      text: tell(s, `이번 달부터 {첫째}한테 돈을 안 보낸다. 다달이 ${s.elder.left.cost}만 원이 통장에 남는다.`),
    })
  }
  // 남이 준 저장에서 온 것일 수 있다. 셈과 글에 쓰는 칸이 다 제 꼴일 때만 쓴다(keepsafe.js).
  function check(e) {
    const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi,
      word = (v) => typeof v === 'string'
    if (!e || typeof e !== 'object' || !['second', 'next'].includes(e.kind) || !word(e.name) || !e.name) return null
    // 화면에 그대로 놓이는 글이다. 꾸밈 태그도 받지 않는다.
    e = { ...e }
    for (const k of ['name', 'college', 'major', 'job', 'hope', 'own']) if (word(e[k])) e[k] = plainText(e[k])
    if (e.sib && word(e.sib.name)) e.sib = { ...e.sib, name: plainText(e.sib.name) }
    if (!e.name) return null
    // 성향이 일곱 가지이던 때의 저장. 모르는 셋은 그 아이의 성격에서 읽는다.
    if (e.temper && e.natures) e = { ...e, natures: { ...Object.fromEntries(natures.filter((n) => n.key !== 'love').map((n) => [n.key, +!!n.is(e)])), ...e.natures } }
    const ok =
      Object.hasOwn(endings, e.tie) &&
      ['college', 'major', 'job', 'style', 'runId', 'hope', 'from'].every((k) => word(e[k] ?? '')) &&
      Number.isInteger(e.area) && !!towns[e.area] &&
      Number.isInteger(e.diff) && !!presets[e.diff] &&
      num(e.gap, 1, 20) &&
      !!e.temper && !!e.natures && natures.every((n) => !!natureWords[n.key][e.natures[n.key]]) &&
      (!e.sib || word(e.sib.name)) &&
      (e.kind === 'next'
        ? e.left == null
        : !!e.left && ['cash', 'debt', 'deposit', 'lent', 'saved', 'gift', 'cost'].every((k) => num(e.left[k], 0, 1e5)) && ['bond', 'trust', 'info'].every((k) => num(e.left[k], 0, 100)))
    return ok ? { ...e, ...(e.was && { was: checkedWas(e.was) }), sib: e.kind === 'next' ? e.sib || null : null, own: word(e.own) ? e.own : '', girl: +!!e.girl, mom: +!!e.mom } : null
  }
  return { idOf, apart, inherit, upkeep, month, check }
})()
