'use strict'
// 고3 봄과 여름에 시작해서 9월 원서로 이어지는 일. 글은 story/affairs-u.js, 꿈꾸던 대학을 다시 꺼내는 장면은 story/stories-u.js 에 있다.
// 큰일 달력(affairs.js 의 planAffairs)은 고2 11월에서 끝나서, 고3의 셋은 여기서 따로 뽑는다. 집마다 많아야 하나, 절반쯤의 집에 온다.
//   seniorYear.pick(s, 될까)   이번 주에 시작할 큰일의 id. 없으면 ''
//   seniorYear.quiet(s)        6월부터 원서 얘기를 피할 집인가
//   seniorYear.full(s)         이 이야기들로 바빠서 보통 이야기가 비킬 달인가
//   seniorYear.close           이 주부터는 조짐도 끝도 기다리지 않는다. 원서를 내는 주(고3 9월 셋째 주) 전에 끝나야 한다
//   seniorYear.letters(s)      올해 쓸 수 있는 수시 원서의 수
//   seniorYear.bars(s, 대학)   이 일 때문에 못 쓰는 까닭. 쓸 수 있으면 ''
//   seniorYear.bonus(s, 대학)  종합 전형 점수에 더하는 몫
//   seniorYear.aid(s)          미리 신청해 둔 장학금(한 학기, 만 원)
//   seniorYear.desk(s)         원서 책상에 적는 줄
//   seniorYear.teacher(s, 대학) 담임이 그 봉투를 얹으며 하는 말
//   seniorYear.turnLine(s)     수능만 보기로 한 집이 9월에 마음을 바꾸는 한 줄. turned(s) 그렇게 쓴 원서인가
//   seniorYear.lost(s)         꿈꾸던 대학을 수시로 못 가게 된 까닭: rec 추천을 못 받음, gone 추천을 넘기거나 뺏김, fail 떨어짐, missed 시험 불참, far 안 씀
//   seniorYear.sister(s)       추천이 없어도 되는 같은 대학의 다른 과. 없으면 다른 대학의 같은 과
//   seniorYear.wish(s, 정시인가), echo(s, 간 대학)  그 이야기에서 정한 원서 한 장과, 결말의 한 줄
const seniorYear = (() => {
  const odds = 0.56,
    close = 114 * 4 - 1,
    // 여는 이야기가 이 주를 넘기면 9월 전에 못 끝낸다.
    latest = 112 * 4 + 2,
    has = (s, flag) => year(s) === 9 && on(s, flag),
    weigh = (s, id) => ((w) => (typeof w === 'function' ? w(s) : w ?? 1))(affairs[id].weight) * affairLean(s, id),
    ids = () => Object.keys(affairs).filter((id) => affairs[id].senior)
  function pick(s, ready) {
    if (year(s) !== 9 || s.turn > 112 || hiredNow(s) || crux.senior(s) || ids().some((id) => s.affairs?.[id] != null || s.eased?.[id] != null) || roll(s, 'senior', 0) >= odds) return ''
    const lot = ids()
        .map((id) => ({ id, at: roll(s, 'senior/' + id, 0) ** (1 / weigh(s, id)) }))
        .sort((a, b) => b.at - a.at)
    for (const { id } of lot) {
      const [from, to] = spansOf(affairs[id])[0]
      if (s.turn > to) continue
      if (s.turn < from) return ''
      if (ready(id)) return id
      // 추천을 받는 날처럼 그달 안에 형편이 바뀔 수 있어서 첫 달은 기다린다.
      if (s.turn === from) return ''
    }
    return ''
  }
  // 6월에 원서 얘기를 피하기 시작할 집인가. 그런 집에는 아이가 밥상에서 원서를 두고 맞서는 이야기(u-june)가 안 온다.
  function quiet(s) {
    if (year(s) !== 9 || s.turn > 111 || csatOnly(s) || hiredNow(s) || crux.senior(s) || s.affair || ids().some((id) => s.affairs?.[id] != null) || roll(s, 'senior', 0) >= odds) return false
    const at = (id) => roll(s, 'senior/' + id, 0) ** (1 / weigh(s, id))
    return !affairs.rival.when(s) || at('susi') > at('rival')
  }
  // 이 이야기들로 바쁜 달인가. 큰일이 끝난 집도 원서를 내기 전까지는 다른 이야기가 비킨다.
  const full = (s) => year(s) === 9 && s.turn < 114 && (ids().some((id) => s.affair?.id === id || s.affairs?.[id] != null) || s.queue.some((q) => /^u-dream-/.test(q.id)) || ['u-dream-bus', 'u-dream-way'].some((id) => s.seen?.[id] >= s.turn - 1))
  const letters = (s) => (has(s, 'fourOnly') ? 4 : 6)
  function bars(s, c) {
    const left = crux.bars(s, c)
    if (left) return left
    // 단짝에게 간 추천은 그 대학 것뿐이다. 추천을 받은 적이 없는 대학은 학교 추천이 없다고만 한다(school.js 의 canApply).
    if (c.recommended && has(s, 'recGone') && s.recommendations?.includes(c.school)) return tell(s, '추천은 {친구}이/가 받게 됐어요')
    if (has(s, 'homeOnly') && !c.national && !c.free && !offerCosts(s, c).local) return '집에서 다닐 데와 국립대만 쓰기로 했어요'
    return ''
  }
  function bonus(s, c) {
    if (c.kind !== '종합') return 0
    return crux.bonus(s) + (has(s, 'selfWrote') ? 2 : 0) + (has(s, 'recSwap') && hasInterview(c) ? 1.5 : 0) - (has(s, 'momWrote') ? 3 : 0)
  }
  const aid = (s) => (has(s, 'feeSet') ? 40 : 0)
  // 여름에 두 아이가 정한 목표와 부모가 식탁에서 한 약속은 별개다.
  const pairGoal = (s) => year(s) === 9 && ['good', 'scar'].includes(s.cruxes?.pair?.end) ? dream(s) : null
  function pairDesk(s) {
    const c = pairGoal(s)
    if (!c) return ''
    const why = canApply(s, c.id, []),
      talk = currentApplicationTalk(s, false)
    if (why) return '{친구}과/와 같이 쓰려던 {목표} 원서예요. ' + why + '.'
    if (talk?.id === c.id && talk.turnedDown && !s.picks.includes(c.id))
      return '{친구}과/와 같이 쓰려던 {목표} 원서는 식탁에서 빼기로 했어요.'
    if (talk?.id === c.id && talk.promise && !s.picks.includes(c.id))
      return '{친구}과/와 같이 쓰기로 한 {목표} 원서가 빠졌어요. {아이}한테 넣어 주겠다고 약속했어요.'
    return '{친구}과/와 {목표}에 같이 지원하기로 했어요.'
  }
  function pairReceipt(s, entries) {
    const c = pairGoal(s)
    if (!c || s.cruxes.pair.fall) return ''
    // 출결과 면접 조건은 9월 이후에도 달라진다. 겨울에 다시 계산하지 않는다.
    const sent = entries.includes(c.id),
      blocked = !sent && canApply(s, c.id, []),
      why = !blocked ? '' : s.school && highBars(s, c) ? 'school' : crux.block(s, c) || (c.recommended ? 'rec' : 'other')
    s.cruxes.pair.fall = { id: c.id, sent, why }
    return tell(s, sent
      ? '“{친구}한테 나 원서 냈다고 할까?” {아이}이/가 {목표} 접수 번호를 따로 적었다.'
      : why
        ? '“{친구}한테는 내가 말할게. 나 {목표}에 원서 못 냈다고.”'
        : '“{친구}한테는 내가 말할게. 나 {목표}에는 원서 안 냈다고.”')
  }
  const desk = (s) =>
    [
      pairDesk(s),
      ...crux.desk(s, pairGoal(s)),
      has(s, 'fourOnly') && '{아이}과/와 정한 대로 수시는 네 장만 써요. 봉투 두 장은 비어 있어요.',
      has(s, 'selfWrote') && '{아이}이/가 왜 가고 싶은지 직접 쓴 글이 생활기록부에 들어갔어요. 종합 전형에서 조금 유리해요.',
      has(s, 'momWrote') && '여섯 군데를 내가 대신 골랐어요. 면접에서 {아이}이/가 할 말이 적어서 종합 전형에서 조금 불리해요.',
      has(s, 'recGone') && '추천은 {친구}이/가 받아서, 추천이 있어야 하는 대학은 못 써요.',
      has(s, 'homeOnly') && '{아이}이/가 집에서 다닐 데와 국립대만 쓰겠다고 했어요.',
      has(s, 'dreamWinter') && '정시에 {목표}을/를 쓰려면, 붙어도 안 갈 대학은 수시에 넣지 마세요.',
      has(s, 'feeSet') && '장학금 서류를 미리 내서 어느 대학에 가든 한 학기에 40만 원까지 덜 내요.',
    ]
      .filter(Boolean)
      .map((t) => tell(s, t))
  function teacher(s, c) {
    if (c.recommended && has(s, 'recKept')) return '“{친구}이랑/랑 겨뤄서 받은 자리예요. 이건 꼭 넣으세요.”'
    if (c.kind === '종합' && has(s, 'selfWrote')) return '“{아이}이/가 써 온 글을 제가 두 번 읽었어요. 여기에 맞아요.”'
    if (c.kind === '종합' && has(s, 'momWrote')) return '“왜 여기냐고 물었더니 {아이}이/가 대답을 못 하더라고요.”'
    if (has(s, 'homeOnly')) {
      if (offerCosts(s, c).local) return '“여긴 집에서 다닐 수 있어요. {아이}이/가 통학 시간부터 묻더라고요.”'
      if (c.free) return '“거리는 좀 있지만 등록금 부담이 없는 곳이라 같이 봤어요.”'
      return '“여기는 좀 멀어도 국립대라서 {아이}이/가 목록에 남겨 뒀어요.”'
    }
    if (has(s, 'feeSet')) return '“장학금 서류는 벌써 내셨다면서요. 여기도 넣어 보세요.”'
    return ''
  }
  // 학교 시험을 버리고 수능만 보겠다던 집도 9월 원서는 쓸 수 있다. 까닭 없이 쓰지 않게 그 앞에 한 줄이 온다.
  const turned = (s) => on(s, 'jeongsi') || on(s, 'jeongsiTurn') || on(s, 'essayFirst')
  function turnLine(s) {
    // 논술이면 생각해 보겠다던 집(u-nosusi-late)이 왜 내신으로도 쓰는지 적는다.
    const essay = on(s, 'essayFirst') && !on(s, 'jeongsiTurn')
    if (s.turn !== 114 || !(essay || csatOnly(s)) || !s.queue.some((q) => q.kind === 'apply')) return null
    delete s.flags.jeongsi
    s.flags.jeongsiTurn = true
    if (essay)
      return sceneLine(s, 'after', {
        t: '논술 볼 대학을 적어 들고 담임 선생님을 만났다. 선생님이 내신으로 넣어 볼 만한 데도 적어 주셨다. {아이}이/가 종이를 한참 보다가 “이것도 넣자. 여섯 장이잖아” 했다.',
        place: 'counsel',
        who: 'teacherMe',
        face: 'home',
        run: 'talk',
      })
    return sceneLine(s, 'after', {
      t: '담임 선생님이 원서 때문에 전화하셨다. 수시를 안 쓰면 여섯 장이 그냥 없어진다고 하신다. 수능만 보겠다던 {아이}이/가 옆에서 듣다가 “그럼 몇 장은 써 볼게” 했다.',
      place: 'living',
      who: 'me',
      face: 'home',
      run: 'phone',
    })
  }
  // ── 꿈꾸던 대학 ──
  const dream = (s) => colleges[s.goal?.id]
  function lost(s) {
    const c = dream(s)
    if (!c || year(s) !== 9 || hiredNow(s) || c.special) return ''
    if (s.offers?.includes(c.id)) return ''
    if (s.turn >= 117 && s.picks?.includes(c.id)) return s.flags.forgone === c.id ? 'missed' : 'fail'
    if (c.recommended && has(s, 'recGone') && s.recommendations?.includes(c.school)) return 'gone'
    if (c.recommended && s.turn > 110 && !s.recommendations?.includes(c.school)) return 'rec'
    if (s.turn < 117 || !s.outcomes?.length) return ''
    return 'far'
  }
  const sister = (s) => {
    const c = dream(s)
    if (!c) return null
    const far = (x) => (x.school === c.school ? 0 : 50) + Math.abs(x.cut - c.cut)
    // 추천을 못 받은 대학보다 많이 높은 과는 말이 안 된다.
    return colleges
      .filter((x) => x.id !== c.id && (x.school === c.school || x.major === c.major) && x.cut <= c.cut + 2 && !x.recommended && !x.special && suits(s, x) && !canApply(s, x.id, []))
      .sort((a, b) => far(a) - far(b))[0]
  }
  // 정시로 견주면 작년에 붙은 아이들보다 백분위가 얼마나 모자라나. 모의고사를 안 본 집은 null
  function gap(s) {
    const c = dream(s),
      exam = s.sat || s.mock?.at(-1)
    return c && exam ? { need: Math.round(c.pct), mine: Math.round(pctNow(exam)), short: Math.round(c.pct) - Math.round(pctNow(exam)), group: c.group } : null
  }
  const erased = (s, id) => has(s, 'dreamErased') && id === s.goal?.id
  // 꿈꾸던 대학 이야기에서 정한 원서 한 장. 원서 식탁에서 아이가 먼저 말한다(aspiration.js 의 childCard).
  function wish(s, regular) {
    if (year(s) !== 9) return null
    if (!regular) {
      if (has(s, 'dreamSide')) {
        const c = colleges[s.flags.sideId] || sister(s)
        return c && !canApply(s, c.id, []) ? c : null
      }
      const pair = pairGoal(s)
      return pair && !canApply(s, pair.id, []) ? pair : null
    }
    const c = dream(s)
    return c && has(s, 'dreamWinter') && !erased(s, c.id) && !eligibility(s, c) ? c : null
  }
  // 결말의 원서 한 줄. 꿈꾸던 대학에 못 가게 된 뒤에 그 얘기를 다시 꺼낸 집에만 나온다.
  function echo(s, finalId) {
    const c = dream(s)
    if (!c || !['u-dream-bus', 'u-dream-way', 'u-dream-winter'].some((id) => s.seen?.[id] != null)) return ''
    if (finalId === c.id) {
      if (s.admission !== '정시') return `“고1 때부터 가고 싶던 ${c.title}에 붙었잖아. 첫 수업 가던 날 그 앞에서 사진을 찍었어.”`
      const fall = papersOf(s)
      const then = fall.picks.has(c.id)
        ? fall.forgone === c.id ? '수시 때는 시험 날이 겹쳐서 못 갔잖아.' : '수시 때 한 번 떨어졌잖아.'
        : '수시 때는 원서를 안 냈잖아.'
      return `“${c.title} 말이야. ${then} 정시로 붙은 날은 정말이지 몇 번을 다시 봤어.”`
    }
    if (colleges[finalId]?.school === c.school) return `“${c.major}에 가진 않았어도 ${c.school}에 갔잖아. 버스가 정문에 서면 내가 제일 먼저 내렸어.”`
    // 대학에 안 간 아이는 학교에서 만난 애들 얘기를 할 수 없다.
    const went = colleges[finalId] || s.junior
    return tell(
      s,
      homeLater.choose(s, 'dream/bus', [
        `“버스가 {대학} 앞에 서면 나 아직도 창밖을 봐. ${went ? '그래도 내가 다닌 학교에서 만난 애들이 더 많이 생각나.' : '속상해서 그러는 건 아니고, 그냥 한 번 보게 돼.'}”`,
        '“{대학} 이름 들으면 아직도 좀 반가워. 뉴스에 나오면 나도 모르게 소리를 키워.”',
        '“고3 때 {대학} 얘기 진짜 많이 했잖아. 막상 지금은 거기 왜 그렇게 가고 싶었는지 잘 생각이 안 나.”',
      ], undefined, 0),
      { 대학: c.school },
    )
  }
  return { pick, quiet, full, close, latest, letters, bars, bonus, aid, desk, pairGoal, pairReceipt, teacher, turned, turnLine, dream, lost, sister, gap, erased, wish, echo }
})()
// ── 고등학교의 위기(crux) ── 글은 story/stories-hx.js 에 있다.
// 고1과 고2에는 네 달을 끄는 긴 큰일(affairs.js 의 pickLong)이 한 해에 온다. 위기는 긴 큰일이 없는 다른 한 해에 온다. 고3에는 위의 셋이 안 오는 집에 온다.
// 다섯 장면을 한두 주에 하나씩 겪고 여섯 번째에 끝난다. 한 집에 한 해 하나까지다.
//   s.crux     { id, step 다음 장면, from 시작한 주, at 마지막으로 고른 주, how [장면마다 고른 자리], score 고른 것의 몫, k 걸린 과목, side 속마음, told }
//   s.cruxes   { 이름: { end: good · scar · lost, turn 끝난 달, from 시작한 달, k, how 고른 보기, major 진로 칸에 아이가 적은 과 } } (뒤의 둘은 옛 저장에 없다)     s.cruxPlan [{ y 몇 학년, id, from, to }]
//   s.cruxWake 끝난 뒤 흐를 줄     s.cruxDrop 앞으로 받을 성적표에서 깎일 과목     s.cruxMute 아이가 먼저 말을 안 거는 세 달
// 갈림길에서 아이가 앞에서 한 말에 맞게 고르고 그동안 고른 것도 괜찮았으면 good, 하나만 되면 scar, 둘 다 안 되면 lost 다.
const crux = (() => {
  const book = () => (typeof cruxBook === 'undefined' ? {} : cruxBook),
    past = (s, id) => s.cruxes?.[id]?.end || '',
    // 장면 사이에 쉬는 주. 시험이나 다른 일이 있으면 한 주쯤 더 밀린다.
    gaps = [0, 1, 1, 1, 1, 1],
    // 고3은 원서를 내기 전에 끝나야 한다.
    latest = 113 * 4,
    // 기숙사에 살거나 회사에 가는 아이의 집에서는 장면이 안 맞는다.
    ours = (s) => !highs[highKind(s)].dorm && highKind(s) !== 'work' && !hiredNow(s)
  // 위기마다 시작할 수 있는 달 [처음, 끝]
  const spans = {
    report: [[89, 92]],
    // 끝까지 두 달 넘게 걸린다. 더 늦게 시작하면 학교에 안 가는 장면이 방학에 걸린다.
    quit: [[90, 91], [97, 98], [102, 103]],
    paper: [[97, 99], [102, 104]],
    empty: [[105, 107]],
    pair: [[110, 111]],
  }
  const longYear = (s) => {
    const open = s.longHigh && affairs[s.longHigh]?.open,
      at = (open && s.seen[open]) ?? longFrom(s)
    return at < 96 ? 7 : 8
  }
  // 고1에 위기가 먼저 오는 집. 이런 집은 긴 큰일이 고2에 온다(affairs.js 의 longFrom).
  const early = (s) => ours(s) && roll(s, 'crux/first', 0) < 0.45
  const senior = (s) => ours(s) && roll(s, 'senior', 0) >= 0.45
  function draw(s, y, list) {
    const at = ({ id }) => roll(s, 'crux/' + id, 0) ** (1 / ((book()[id].lean?.(s) ?? 1) * (s.flags.met?.includes(`hx-${id}-1`) ? 0.25 : 1)))
    const [best] = list
      .filter(({ id }) => book()[id] && !past(s, id) && !s.seen[`hx-${id}-1`])
      .filter(({ id }) => !book()[id].when || y === 7 || book()[id].when(s))
      .sort((a, b) => at(b) - at(a))
    return best ? { y, ...best } : null
  }
  // 그해에 올 위기. 학년이 시작할 때 한 번 정하고, 정한 달을 놓치면 같은 해의 뒷자리로 한 번 옮긴다.
  function planned(s) {
    const y = year(s)
    if (y < 7 || y > 9 || !ours(s)) return null
    // 한 해에 하나까지다. 고2 12월부터 온 것은 고3의 몫이다.
    if (Object.values(s.cruxes || {}).some((r) => (r.from >= 105 ? 9 : year({ turn: r.from })) === y)) return null
    const old = (s.cruxPlan ||= []).find((r) => r.y === y)
    if (old && (old.id === '' || s.turn <= old.to)) return old.id ? old : null
    // 고2 겨울에 시작하는 위기는 고3의 몫이다.
    const rows = (a, b) => Object.keys(spans).flatMap((id) => spans[id].filter(([from, to]) => from >= a && from <= b && to >= s.turn).map(([from, to]) => ({ id, from, to })))
    let row = null
    if (y < 9 && longYear(s) !== y) {
      // 긴 큰일이 고1에 온 집은 그 일이 끝난 고2 2학기에 되도록 온다.
      const list = y === 7 ? rows(84, 95) : rows(roll(s, 'crux/when', 0) < 0.7 || longFrom(s) > 90 ? 101 : 96, 104)
      row = draw(s, y, list.length ? list : rows(s.turn, 104))
    }
    if (y === 9 && senior(s) && !winter(s)) row = draw(s, y, rows(108, 119))
    s.cruxPlan = [...s.cruxPlan.filter((r) => r.y !== y), row || { y, id: '' }]
    return row
  }
  // 고2 12월부터 고3 봄까지 오는 위기. 고3의 위기가 오는 집 가운데 절반쯤이고, 많이 지친 아이의 집에 더 잘 온다.
  const winter = (s) => senior(s) && (s.cruxes?.empty || s.crux?.id === 'empty' || (s.turn < 108 && roll(s, 'crux/empty', 0) < 0.36 * (book().empty?.lean?.(s) ?? 1)))
  function due(s) {
    const row = drawn(s)
    // 배움터에 다니는 학기에는 학교에 내는 점수표를 숨기거나 학교를 그만두겠다는 위기가 오지 않는다.
    return row && ['report', 'quit'].includes(row.id) && awayTerm(s) ? null : row
  }
  function drawn(s) {
    if (s.turn >= 105 && s.turn <= 107 && book().empty && ours(s) && winter(s) && !past(s, 'empty')) return { y: 9, id: 'empty', from: 105, to: 107 }
    return planned(s)
  }
  // 곧 위기가 올 집에는 다른 큰일을 새로 시작하지 않는다.
  function hold(s) {
    if (year(s) < 7 || year(s) > 9 || !ours(s) || s.sat || awaySchool(s)) return false
    const row = due(s)
    return (!!row && s.turn >= row.from - 3) || (s.turn >= 102 && s.turn < 105 && winter(s))
  }
  const open = (s, id, from) => {
    openTale(s, id, from)
    // 저절로 지나가지 않고 내가 고른다.
    s.queue[0].mine = true
    return true
  }
  // 이 집에서 제일 약한 과목. 등급이 나온 적이 있으면 그 과목이다.
  const weakest = (s) => {
    const rows = (s.marksLog || []).filter((r) => r.turn >= 84).at(-1)?.rows
    return rows ? rows.reduce((a, r, k) => ((r.band ?? 0) > (rows[a].band ?? 0) || (r.band === rows[a].band && r.score < rows[a].score) ? k : a), 0) : Math.max(0, skills.slice(0, 5).reduce((a, n, k) => (s[n] < s[skills[a]] ? k : a), 0))
  }
  // 등급이 나쁘거나 원점수와 등급이 함께 떨어졌을 때만 성적 탓을 한다.
  // 어려운 시험에서 계속 전 과목 1등급인 아이에게 원점수만 보고 실패했다고 하지 않는다.
  const slump = (s) => {
    const [was, now] = [null, ...(s.marksLog || []).filter((r) => r.turn >= 84 && r.rows?.length >= 5 && r.rows.slice(0, 5).every((q) => q.band > 0))].slice(-2),
      five = (r, key) => mean(r.rows.slice(0, 5).map((q) => q[key]))
    if (!now) return false
    return five(now, 'band') >= 2.8 || (!!was && five(now, 'band') > five(was, 'band') && five(now, 'score') <= five(was, 'score') - 4)
  }
  // 다른 큰일이 끝났으면 두 달은 쉬고 시작한다. 더 미루면 때를 놓치는 달에만 세 주로 줄인다.
  function start(s) {
    if (year(s) < 7 || year(s) > 9 || s.sat || s.week > 2 || s.crux || awaySchool(s)) return false
    const row = due(s)
    if (!row || s.turn < row.from || s.turn > row.to || weekNo(s) - (s.affairEnd ?? -99) < (s.turn < row.to ? 8 : 3) || weekTaken(s)) return false
    const { id } = row,
      page = storyOf(`hx-${id}-1`)
    if (!page || !fits(s, page) || (id === 'empty' && s.cruxMute) || (book()[id].when && !book()[id].when(s)) || (book()[id].ready && !book()[id].ready(s))) return false
    // 망한 성적을 지우고 싶다는 말은 성적이 정말 나쁘거나 떨어진 아이만 한다. 시험을 새로 봐도 앞에서 한 말이 안 바뀌게 적어 둔다.
    const mind = id === 'quit' && !slump(s) ? 0 : side(s, id)
    s.crux = { id, step: 1, from: weekNo(s), at: weekNo(s), how: [], score: 0, k: weakest(s), side: mind, told: null }
    if (id === 'paper') {
      s.crux.track = mainTrack(s)
      s.crux.major = cruxText.majors(s)[0]
      // 이미 열한 권을 본 저장은 처음 보던 책을 유지한다.
      s.crux.shelf = paperShelfFor(s)
    }
    return open(s, page.id)
  }
  // 벌어지고 있는 위기의 한 주. 때가 되면 다음 장면을 줄에 세운다. 위기가 있으면 true
  function week(s) {
    const c = s.crux
    if (!c) return false
    if (!book()[c.id] || s.sat || finished(s)) {
      s.crux = null
      return false
    }
    if (s.queue.some((q) => String(q.id).startsWith('hx-'))) return true
    // 도움이 되는 카드를 들고 있으면 한 주에 조금씩 보탬이 된다.
    if (s.role === 'near' || helpDirs(c.id).includes(s.dir)) c.score += 0.12
    const id = `hx-${c.id}-${c.step > 5 ? c.end : c.step}`,
      wait = weekNo(s) - c.at - gaps[c.step - 1],
      late = wait > 0 || (year(s) === 9 && c.id !== 'empty' && weekNo(s) > latest - (6 - c.step) * 1.5)
    if (awayNow(s) || examWeek(s) === s.week || (wait < 0 && !late)) return true
    // 시험지를 펴 보고 좋아한 바로 그 주에 학교를 안 가겠다고 하면 앞뒤가 안 맞는다.
    if (c.id === 'quit' && s.queue.some((q) => q.kind === 'marks' && q.week <= s.week + 1)) return true
    if (late || !weekTaken(s)) open(s, id, c.told)
    return true
  }
  const helpDirs = (id) => book()[id]?.dirs || ['easy']
  // 아이의 속마음은 둘 가운데 하나다. 0 이면 갈림길의 첫째 보기, 1 이면 둘째 보기가 맞는다.
  const side = (s, id) => (s.crux?.id === id ? s.crux.side : null) ?? +(roll(s, 'crux/side/' + id, 0) < 0.5)
  // 교복을 안 입은 수요일부터 끝 장면까지 학교에 안 나가는 때
  const away = (s) => s.crux?.id === 'quit' && s.crux.step > 3
  // 단짝과 인사만 하는 사이로 끝난 고3(hx-pair-scar). 수시 발표가 난 뒤에 푸는 줄(looseends.js 의 pal)이 나올 때까지 단짝이 집에 놀러 오지 않는다.
  const cold = (s) => past(s, 'pair') === 'scar' && year(s) === 9 && s.turn < 119 && s.looseEnds?.pal == null && (s.flags.parted ?? -1) <= s.cruxes.pair.turn
  // 이 위기와 말이 안 맞는 이야기. 첫 장면을 겪은 뒤부터 끝날 때까지 미룬다.
  // 말을 걸지 않는 석 달(cruxMute)에는 아이가 먼저 수다를 떠는 이야기도 미룬다.
  const muteMiss = [
      'd-mydream', 's-eggs', 'u-short', 'd-chonghoe', 'd-yearbook', 'z2-red-fee', 'z2-black', 'h-name',
      // 진로 희망서를 낸 바로 그 주에도 먼저 문제지를 뽑아 달라거나 차 안에서 속내를 털어놓지 않는다.
      'v-tonight', 'u-nightcar', 'h-asked', 'h-lie', 'f-villain',
    ],
    clashes = (s, id) => (!!s.cruxMute && muteMiss.includes(id)) || (!!s.crux && s.crux.step > 1 && !!book()[s.crux.id]?.clash?.includes(id)) ||
      // 쓰러져서 책을 치운 두 달에도 그대로 미룬다.
      (s.turn - s.seen?.['hx-empty-lost'] < 2 && !!book().empty?.clash?.includes(id))
  const fits5 = (s, id, i) => i === side(s, id)
  // stories-hx.js 의 보기가 고를 때마다 부른다. step 은 1~5 이거나 끝의 이름이다.
  function chose(s, id, step, i, n, title, say) {
    const c = s.crux
    if (c?.id !== id) return
    // 처음 희망서를 본 뒤 흥미가 바뀌어도, 이미 적혀 있던 학과는 그대로다.
    if (id === 'paper') c.track ??= mainTrack(s)
    if (typeof step === 'string') {
      finish(s, id, step)
      if (id === 'paper') Object.assign(s.cruxes.paper, { track: c.track, reply: i, shelf: c.shelf })
      // 갈림길 뒤에 실제로 한 약속은 how[4]와 다르다. 토요일에 그때의 답을 돌려준다.
      if (id === 'empty') s.cruxes.empty.reply = i
      return
    }
    c.how[step - 1] = i
    c.score += n
    c.step = step + 1
    c.at = weekNo(s)
    c.told = { title, say, turn: s.turn }
    // 위기가 커진 주에 벌써 잡혀 있던 신난 이야기는 지나갈 때까지 미룬다.
    hushQueue(s, `hx-${id}-${step}`)
    // 학교에 안 가는 아이와 시험 전날 밤에 목표를 걸지 않는다. 시험은 보러 가고 점수는 흐르는 줄로 나온다. 약속이 걸린 시험만 그대로 둔다.
    if (away(s) && s.bet?.turn !== s.turn) s.queue = s.queue.filter((q) => q.kind !== 'eve')
    // 이번 주에 벌써 서 있던 축제 무대도 뺀다. 그날 저녁은 course.js 의 stageOffLine 이 한 줄로 적는다.
    if (away(s) && s.queue.some((q) => q.kind === 'stageday' && q.week <= s.week)) {
      s.queue = s.queue.filter((q) => q.kind !== 'stageday')
      s.flags.stageOff = weekNo(s)
    }
    if (step < 5) return
    const total = c.score + (s.신뢰 >= 68 ? 1 : s.신뢰 < 42 ? -1 : 0)
    c.end = fits5(s, id, i) ? (total >= 2 ? 'good' : 'scar') : total >= 1.5 ? 'scar' : 'lost'
  }
  function finish(s, id, end) {
    ;(s.cruxes ||= {})[id] = { end, turn: s.turn, from: Math.floor(s.crux.from / 4), k: s.crux.k, how: s.crux.how, ...(id === 'paper' && { major: cruxText.majors(s)[0] }) }
    s.crux = null
    s.affairEnd = weekNo(s)
    s.affairRest = 10
    // 절교한 집은 새로 사귄 아이의 이름이 다른 글에 나오기 전에 바로 다음 주부터 말한다. 쓰러져서 책을 치운 집은 쉬기로 한 한 달이 지난 뒤부터 말한다.
    s.cruxWake = { id, end, at: weekNo(s) + (end !== 'lost' ? 2 : id === 'pair' ? 1 : id === 'empty' ? 4 : 2), used: 0, met: true }
    // 같은 주에 기다리는 다음 이야기도 이 결말을 알아야 한다. 다음 주 tick까지는 기다릴 수 없다.
    if (id === 'paper' && end === 'lost') {
      s.cruxMute = { until: s.turn + 3, cap: s.신뢰 }
      // 조건이 바뀐 대학 구경과 통장 이야기는 취소한다. 때가 남은 대화는 아래에서 미룬다.
      s.queue = s.queue.filter((q) => !['u-campus', 'u-count', 'u-short', 'v-sigh', 'd-mute'].includes(q.id))
    }
    hushQueue(s, `hx-${id}-${end}`)
    if (end !== 'lost') return
    const drop = (k, left) => (s.cruxDrop = { k, left, from: s.academic.length, why: id })
    if (id === 'report') drop(s.cruxes[id].k, 2)
    if (id === 'empty') {
      drop(s.cruxes[id].k, 1)
      for (const name of ['수학', '영어']) adjust(s, name, -3)
    }
    // 절교한 단짝의 이름은 이 장면의 글을 다 읽은 다음 주에 바뀐다(tick).
    if (id === 'pair') s.cruxPart = true
  }
  // 매주 한 번. 남은 손해를 옮긴다.
  function tick(s) {
    if (s.cruxPart) {
      s.cruxPart = null
      partNow(s)
      s.palSore = weekNo(s) + 11
    }
    const mute = s.cruxMute
    if (mute) {
      s.신뢰 = Math.min(s.신뢰, mute.cap)
      if (s.turn >= mute.until) s.cruxMute = null
    }
    settleDrop(s)
  }
  // 깎일 과목을 방금 받은 성적표에서 깎는다. 성적표를 적을 때(school.js 의 recordTerm) 바로 부르고, 그 전에 받아 둔 옛 저장은 tick 이 깎는다.
  function settleDrop(s) {
    const d = s.cruxDrop,
      r = d && s.academic.length > d.from && s.academic.at(-1)
    if (!r) return
    const row = r.rows[d.k]
    if (row) {
      const was = r.score
      row.score = Math.max(20, row.score - 9)
      if (!row.art) row.level = scoreLetter(row.score)
      if (row.band && row.band < 5) {
        row.band++
        // 등수도 그 등급이 시작하는 자리까지는 내려간다.
        row.rank = Math.max(row.rank, [1, 21, 69, 133, 181][row.band - 1])
        // 0점은 다음 학기에도 이어진다. 두 번째 성적표에는 이번에도 점수가 낮았다고 적는다. 그 뒤로는 다 냈다는 줄(stories-hx.js)이 먼저 오기도 해서 또 안 냈다고는 하지 않는다.
        row.cut = d.why === 'report' && d.left === 1 ? 'late' : d.why || (s.cruxes?.report?.end === 'lost' ? 'report' : 'empty')
      }
      r.score = round(mean(r.rows.filter((q) => !q.art).map((q) => q.score)))
      const at = s.marks.lastIndexOf(was)
      if (at >= 0) s.marks[at] = r.score
    }
    s.cruxDrop = d.left > 1 ? { ...d, left: d.left - 1, from: s.academic.length } : null
  }
  // 성적표에서 등급이 깎인 과목이 있으면 까닭을 한 문장으로 적는다.
  function cutLine(r) {
    const row = r?.rows?.find((q) => q.cut)
    if (!row) return ''
    const name = row.name + particle(row.name.replace('Ⅰ', '1').replace('Ⅱ', '2'), '은/는')
    if (row.cut === 'late') return ` ${name} 밀린 공부를 아직 다 못 따라잡아서 한 등급이 내려갔다.`
    return row.cut === 'report' ? ` ${name} 수행평가를 안 내던 동안 공부를 놓쳐서 한 등급이 내려갔다.` : ` ${name} 쓰러진 뒤로 시험을 제대로 못 봐서 한 등급이 내려갔다.`
  }
  // 석 달 만에 처음으로 편하게 한 말은 새 위기에 덮이지 않게 한다.
  // 존댓말로 대답하던 저녁을 미처 못 본 집도 이미 풀린 뒤에는 그 줄을 건너뛴다.
  function firstWord(s) {
    const w = s.cruxWake
    if (s.cruxMute || w?.id !== 'paper' || w.end !== 'lost' || awayNow(s)) return null
    const r = book().paper.after.lost.slice(w.used).find((row) => row.late)
    if (!r) return null
    s.cruxWake = null
    return sceneLine(s, 'affair', r, { affair: true })
  }
  // 다섯 장면 사이와 끝난 뒤에 흐르는 한 줄
  function line(s) {
    const now = weekNo(s),
      apart = (r) => on(s, 'separate') && /\{(짝|다른부모)\}/.test(String(r.t)),
      say = (r) => sceneLine(s, 'affair', r, { affair: true })
    if (awayNow(s)) return null
    if (s.crux) {
      const c = s.crux,
        rows = book()[c.id]?.lines || []
      if (c.step < 3 || (c.used || 0) >= rows.length || now - c.at < 1 || now - (c.line ?? -9) < 2) return null
      const r = rows[c.used || 0]
      c.used = (c.used || 0) + 1
      c.line = now
      return apart(r) ? null : say(r)
    }
    const w = s.cruxWake,
      r = book()[w?.id]?.after?.[w.end]?.[w.used]
    if (!w) return null
    if (!r) return void (s.cruxWake = null)
    // late 는 아이가 다시 말을 거는 날의 줄이다. 세 달이 지나야 나온다.
    if (now < w.at || (r.late && s.cruxMute)) return null
    w.used++
    if (r.if && !r.if(s)) return null
    w.at = now + 4
    return apart(r) ? null : say(r)
  }
  const heavy = (s) => !!s.crux && s.crux.step > 2
  const sub = (s) => skills[(s.crux?.k ?? Object.values(s.cruxes || {}).at(-1)?.k) ?? weakest(s)]
  // 계절 화면과 냉장고의 걱정거리. 되돌릴 수 없게 된 것은 여섯 달 동안 적어 둔다.
  function trouble(s) {
    const c = s.crux,
      e = book()[c?.id]
    if (e && c.step > 1) {
      const weeks = Math.max(1, weekNo(s) - c.from + 1)
      return { id: 'crux', kind: 'affair', who: 'child', name: tell(s, e.name), aid: tell(s, e.tip), tip: tell(s, e.tip), help: { role: ['near'], dir: helpDirs(c.id) }, state: 'on', phase: c.step > 3 ? 'hot' : 'mid', weeks, fresh: weeks < 5 }
    }
    const [id, r] = Object.entries(s.cruxes || {}).at(-1) || []
    if (r?.end !== 'lost' || s.turn - r.turn >= (id === 'paper' ? 3 : 6) || !book()[id]) return null
    const left = tell(s, book()[id].left(s))
    return { id: 'crux', kind: 'scar', who: 'child', name: tell(s, book()[id].name), aid: left, tip: left, help: { role: ['near'], dir: [] }, state: 'on' }
  }
  // 이름표에 적을 것. 지금까지 겪은 장면과 고른 말도 같이 준다.
  function note(s, counted = false) {
    const c = s.crux,
      e = book()[c?.id]
    if (!e || c.step < 2) return null
    const did = c.how.map((i, n) => {
      const page = storyOf(`hx-${c.id}-${n + 1}`)
      return { title: tell(s, page.title), say: tell(s, page.pick[i]?.say || '') }
    })
    return { name: tell(s, e.name), tip: tell(s, e.tip), weeks: weeksShown(s, c.from, counted), step: c.step - 1, did }
  }
  // ── 원서에 남는 것 ──
  function block(s, c) {
    if (year(s) !== 9) return ''
    if (past(s, 'quit') === 'lost') {
      if (c.recommended) return 'absentRec'
      if (c.kind === '종합' && s.성실 < 65) return 'away'
    }
    if (past(s, 'paper') === 'lost' && c.kind === '종합' && hasInterview(c) && s.신뢰 < 60) return 'interview'
    if (past(s, 'pair') === 'lost' && c.id === s.goal?.id) return 'apart'
    return ''
  }
  function bars(s, c) {
    const key = block(s, c)
    if (!key) return ''
    if (key === 'absentRec') return '무단결석이 있어서 학교 추천은 못 받아요'
    if (key === 'away') return '무단결석이 많아서 못 써요. 꾸준함이 65 이상이면 쓸 수 있어요'
    if (key === 'interview') return '면접에서 할 말이 없어서 못 써요. 나와의 사이가 60 이상이면 쓸 수 있어요'
    return tell(s, '{아이}이/가 수시에는 거기를 안 쓰겠대요')
  }
  const bonus = (s) => (past(s, 'paper') === 'good' ? 2 : past(s, 'paper') ? -1.5 : 0) + (past(s, 'quit') === 'good' ? 1 : past(s, 'quit') ? -1.5 : 0)
  // 냉장고의 안내는 그 일이 벌어진 날의 말이다. 원서 책상에는 고3 9월에 남은 조건만 적는다.
  function desk(s, pair) {
    const shown = pair && !highBars(s, pair) && block(s, pair)
    const rows = []
    if (past(s, 'pair') === 'lost') rows.push(book().pair.left(s))
    if (past(s, 'quit') === 'lost') {
      if (shown !== 'absentRec') rows.push('무단결석 20일이 기록에 남아 학교 추천은 받을 수 없어요.')
      if (s.성실 < 65 && shown !== 'away') rows.push('결석이 많아 종합 전형에 지원하려면 꾸준함이 65 이상이어야 해요.')
    }
    if (past(s, 'paper') === 'lost' && s.신뢰 < 60 && shown !== 'interview')
      rows.push('면접이 있는 종합 전형은 나와의 사이가 60 이상이어야 쓸 수 있어요.')
    if (past(s, 'paper') === 'good') rows.push('{아이}이/가 직접 채운 진로 칸 덕분에 종합 전형에서 조금 유리해요.')
    return rows
  }
  // 졸업 편지에 돌아오는 한 문장. 되돌리지 못한 일, 후련하게 풀린 일, 상처가 남은 일 차례로 꺼낸다. 고2 때 쓴 서랍 편지에는 그 뒤의 일이 안 나온다.
  function echo(s, sad) {
    const rows = Object.entries(s.cruxes || {}).filter(([id, r]) => book()[id] && (!sad || (r.turn < 105 && r.end !== 'good')))
    for (const end of sad ? ['lost', 'scar'] : ['lost', 'good', 'scar']) {
      const row = rows.find(([, r]) => r.end === end)
      const said = row && book()[row[0]].letter[end]
      // 고른 말에 따라 갈리는 편지는 함수로 적혀 있다.
      if (said) return typeof said === 'function' ? said(s) : said
    }
    return ''
  }
  // 고3에 위기가 오는 집인가. 고2에 진로 칸을 두고 싸운 집에는 단짝과 같은 원서(pair)가 안 오므로, 겨울 위기가 없으면 고3의 큰일(위의 셋)에 자리를 내준다.
  const seated = (s) => senior(s) && (!s.cruxes?.paper || !!winter(s) || !!s.crux || !!s.cruxes.pair)
  return { start, week, hold, early, tick, settleDrop, cutLine, firstWord, line, heavy, away, cold, slump, weakest, clashes, senior: seated, side, sub, fits: fits5, chose, trouble, note, block, bars, bonus, desk, echo, past }
})()
