'use strict'
// 냉장고에 붙인 배치표. 이대로 자라면 원서 쓰는 가을에 어디쯤일지 어림하고, 아직 불이 켜진 칸을 고른다.
// 화면은 fridge.js 가 그린다. 여기서는 셈만 한다.
const rungs = [
  // 이름, 배치표의 자, 그 칸에 가는 아이들의 내신(5등급제)과 수능 백분위. 실제 결과에서 그 칸의 낮은 쪽 학과에 닿는 값이다.
  ['전문대', 0],
  ['지방', 47, 3.3, 45],
  ['수도권', 64, 2.8, 62],
  ['거점 국립', 70, 2.3, 70],
  ['서울', 73, 2, 75],
  ['서울 상위', 81, 1.3, 88],
  ['최상위', 85, 1.1, 93],
]
// 내신 등급과 백분위를 배치표의 자로 옮긴다. 거꾸로도 쓴다.
const gradeSteps = [[20, 5], ...rungs.slice(1).map(([, at, g]) => [at, g]), [89, 1]],
  pctSteps = [[20, 0], ...rungs.slice(1).map(([, at, , p]) => [at, p]), [89, 98], [93, 100]]
const levelOfGrade = (g) => along(gradeSteps, g, 1, 0),
  levelOfPct = (p) => along(pctSteps, p, 1, 0),
  gradeAtLevel = (level) => along(gradeSteps, level),
  pctAtLevel = (level) => along(pctSteps, level)
const rungOf = (score) => rungs.reduce((best, [, from], i) => (score >= from ? i : best), 0)
// 대학이 배치표의 어느 칸인가. 서울에 있으면 서울 칸이다. 의대와 약대는 어디에 있어도 맨 위 칸에 든다.
const rungOfTier = [6, 5, 4, 4, 2, 2, 3, 1, 3, 1, 0]
const rungAt = (c) => (c.pct >= 93 ? 6 : rungOfTier[c.tier])
// 그 대학에 붙는 아이들이 배치표의 자로 어디쯤인가
const levelOf = (c) => (levelOfGrade(c.grade) + levelOfPct(c.pct)) / 2
// 다섯 과목이 같은 학년 보통보다 몇 점 앞서나
const aheadBy = (s) => mean([0, 1, 2, 3, 4].map((k) => s[skills[k]])) - normOf(s)
// 세 달에 pace 점씩 늘면 months 달 뒤 또래보다 얼마나 더 앞서 있나. 또래도 그동안 자란다.
const gainOn = (s, pace, months) =>
  pace == null ? 0 : (pace * months) / 3 + normOf(s) - normOf({ ...s, turn: s.turn + months })
// 한 학년 삼백 명 가운데 몇 번째쯤인지. pace 를 주면 그 빠르기로 months 달을 보낸 뒤의 자리다.
// 백 명으로 세면 세 달에 한두 등밖에 안 움직여서, 어느 카드를 눌러도 같은 등수로 보인다.
const crowd = 300
const rankOf = (s, pace, months = 3) =>
  limit(Math.round(crowd / (1 + Math.exp((aheadBy(s) + gainOn(s, pace, months)) / 4.6))), 1, crowd - 1)
// 원서를 다 쓰고 나면 배치표의 어느 칸에 붙을지 어림한다. 사백마흔다섯 집을 끝까지 돌려, 그 칸보다 위에 붙은 집과 아래에 붙은 집이 반반이 되게 맞췄다.
// 성적만 어림하면 여섯 장 가운데 제일 좋은 데를 고르는 몫이 빠져서, ‘서울’이라던 집 둘에 하나가 최상위에 붙는다.
// 내신을 모의고사보다 무겁게 보는 것은 여섯 장이 거의 다 내신으로 가기 때문이다.
// pace 는 세 달에 한 과목이 몇 점씩 느는지. 방향을 바꾸면 여기가 바뀐다.
const weigh = { grade: 0.717, pct: 0.121, ahead: 0.35, pace: 2.18 }
function outlook(s, pace = s.pace ?? 1.5) {
  const t = s.turn,
    again = year(s) >= 10
  let mid, left
  // 수능을 본 뒤로는 시험 점수가 말한다. 재수하는 해에는 올해 본 모의고사가 먼저다.
  const exam =
    (again || s.sat) && ([...s.mock].reverse().find((m) => again && m.turn >= 120) || s.sat || s.mock.at(-1))
  if (exam) {
    mid = levelOfPct(pctNow(exam))
    left = again && !finished(s) ? Math.max(0, 128 - t) : 0
    return { mid, high: mid + 1 + left * 1.3, low: mid - 1 - left * 0.5, left }
  }
  left = Math.max(0, 114 - t)
  if (s.marks.length) {
    // 고등학교부터는 받아 본 내신과 모의고사, 또래보다 앞선 만큼으로 어림한다.
    const g = levelOfGrade(gradeNow(s)),
      m = s.mock.length ? levelOfPct(pctNow(s.mock.at(-1))) : g
    mid = 70.25 + left * 0.207 + weigh.grade * (g - 73) + weigh.pct * (m - 73) + weigh.ahead * aheadBy(s) + weigh.pace * (pace - 1.2)
  } else
    mid =
      72.8 -
      (t - 24) * 0.136 +
      (1.19 - (t - 24) * 0.003) * aheadBy(s) +
      (1.48 + (t - 24) * 0.015) * ((s.성실 - 55) / 10) +
      2.07 * (pace - 1.5)
  // 어릴수록 위아래로 멀리까지 열려 있다.
  return { mid, high: mid + 1.5 + left * 0.25, low: mid - 1.5 - left * 0.17, left }
}
// 배치표의 ‘이대로면 여기’ 칸. 두 칸의 경계에서 다달이 왔다 갔다 하면 까닭 없는 말이 되니, 선을 0.6점은 넘어야 옮긴다.
// 지금 자리(pace 를 안 준 때)는 달이 바뀔 때만 옮기고, 옮긴 자리는 rungLine 이 한 줄로 알린다(checkRung). 카드를 견줄 때(pace)는 그 카드대로 간 자리다.
const rungEdge = 0.6
function rungAhead(s, mid, pace) {
  const live = rungOf(mid),
    held = s.rung
  if (held == null || live === held || finished(s) || year(s) >= 10 || s.registered != null) return live
  return pace == null || rungOf(mid + (live < held ? rungEdge : -rungEdge)) === held ? held : live
}
// 자석을 지금보다 몇 칸 위에 붙였나. 한 칸 위가 제일 힘이 나고, 멀어질수록 아이가 눌린다.
const wishRung = (s) => s.magnet ?? 4
// 배치표는 초5 봄에, 늦어도 7월에는 냉장고에 붙는다.
const pinned = (s) => s.flags.chart != null || s.turn > START + 3
function greedOf(s) {
  if (finished(s) || !pinned(s)) return 0
  return limit(wishRung(s) - rungAhead(s, outlook(s).mid), -2, 4)
}
const greedStress = [-4, -2, 0, 2, 5, 9, 12],
  greedWill = [-4, -2, 0, 3, 0, -4, -7],
  greedPower = [0.97, 0.985, 1, 1.02, 1.035, 1.045, 1.05]
// 요즘 모의고사로 전국에서 어디쯤인지. 고비 옆에 붙는 짧은 말이고, 정시 합격선과 바로 견주라고 백분위로 적는다.
function paceWord(s) {
  if (finished(s) || stage(s) < 2 || !s.mock.length) return ''
  const pct = mean(s.mock.slice(-2).map(pctNow))
  return `요즘 모의고사는 ${pctText(pct)}${pct >= 99 ? '이에요' : '쯤이에요'}`
}
// 지금 칸 안에서 어디쯤인지(0~7). 원서 쓸 때의 어림에 앞으로 months 달 동안 또래보다 앞서는 만큼을 더한다.
// 카드를 바꿔도 칸 이름은 좀처럼 안 바뀌지만, 이 자리는 등수와 같은 쪽으로 조금씩 움직인다.
function spotOf(s, mid, pace, months) {
  const i = rungOf(mid),
    from = i ? rungs[i][1] : 30,
    to = rungs[i + 1]?.[1] ?? 91
  return i + limit((mid + gainOn(s, pace, months) - from) / (to - from), 0.1, 0.9)
}
// 화면에 그릴 일곱 칸. 정보가 모자라면 지금 자리는 흐릿하다.
function ladder(s, pace, months) {
  const { mid, high, low, left } = outlook(s, pace),
    now = rungAhead(s, mid, pace),
    top = Math.max(now, rungOf(high)),
    // 원서를 낸 뒤로는 낸 곳과 붙은 곳이 보인다.
    sent = (year(s) >= 10 && s.regular?.length ? s.regular : [...(s.picks || []), ...(s.regular || [])])
      .map((id) => colleges[id])
      .filter(Boolean),
    home = colleges[s.registered]
  return {
    mid,
    now: home ? rungAt(home) : now,
    top,
    left,
    rank: rankOf(s),
    then: rankOf(s, pace, months),
    spot: spotOf(s, mid, pace, months),
    wish: wishRung(s),
    greed: greedOf(s),
    dream: s.goal ? rungAt(colleges[s.goal.id]) : -1,
    clear: s.정보 >= 20 || year(s) >= 9,
    near: s.정보 >= 45 || year(s) >= 9,
    // 이대로면 원서 쓸 때 몇 등급에 백분위 얼마쯤인지, 다음 칸은 몇 등급에 얼마부터인지(다음 칸이 없으면 null)
    grade: gradeAtLevel(mid),
    pct: pctAtLevel(mid),
    next: now < 6 ? { name: rungs[now + 1][0], grade: rungs[now + 1][2], pct: rungs[now + 1][3] } : null,
    cells: rungs.map(([name, from], i) => ({
      name,
      mail: sent.filter((c) => rungAt(c) === i).length,
      won: !!home && rungAt(home) === i,
      state: home
        ? rungAt(home) === i
          ? 'lit'
          : 'off'
        : i > top
          ? 'off'
          : (rungs[i + 1]?.[1] ?? 200) <= low
            ? 'safe'
            : 'lit',
    })),
  }
}
// ── ‘이대로면 여기’가 옮겨 간 날 ──
// 그 자리를 정하는 것들(outlook 의 식)을 지난번과 견줘서, 옮겨 간 쪽으로 가장 많이 민 것 하나를 까닭으로 적는다.
const rungParts = (s) => ({
  turn: s.turn,
  gaps: skills.slice(0, 5).map((k) => round(s[k] - normOf(s))),
  steady: Math.round(s.성실),
  pace: round(s.pace ?? 1.5),
  grade: s.marks.length ? round(gradeNow(s)) : null,
  pct: s.mock.length ? Math.round(pctNow(s.mock.at(-1))) : null,
})
// 글에 적을 만한 까닭. 등급과 백분위처럼 눈에 보이는 것과 많이 달라진 한 과목만 말한다. 없으면 빈 글이다.
function rungWhy(s, was, up) {
  const now = rungParts(s),
    side = up ? 1 : -1,
    high = now.grade != null
  // 고등학교 첫 성적표를 받으면 셈하는 바탕이 바뀐다.
  if (high && was.grade == null) return csatOnly(s) ? '' : s.academic.length > 1 ? `고등학교 내신을 다 합치니 ${gradeText(now.grade)}이라` : `고등학교 내신이 ${gradeText(now.grade)}이라`
  const diffs = now.gaps.map((n, k) => n - was.gaps[k]),
    k = diffs.indexOf(up ? Math.max(...diffs) : Math.min(...diffs)),
    sub = skills[k] + particle(skills[k], '이/가'),
    // 화면에 적히는 등급이 그대로면 올랐다고도 떨어졌다고도 하지 않는다.
    moved = high && gradeText(was.grade) !== gradeText(now.grade) && !csatOnly(s)
  const rows = [
    [!high && diffs[k] * side > 2 ? 1.1 * mean(diffs) : 0, `요즘 ${sub} ${up ? '많이 늘어서' : '또래보다 느리게 늘어서'}`],
    [moved ? weigh.grade * (levelOfGrade(now.grade) - levelOfGrade(was.grade)) : 0, `내신이 ${gradeText(was.grade || 5)}에서 ${gradeText(now.grade || 5)}으로 ${up ? '올라서' : '떨어져서'}`],
    [high && was.pct != null && now.pct != null ? weigh.pct * (levelOfPct(now.pct) - levelOfPct(was.pct)) : 0, `모의고사 백분위가 ${was.pct}에서 ${now.pct}${particle(String(now.pct), '으로/로')} ${up ? '올라서' : '떨어져서'}`],
  ].filter(([n]) => n * side > 0.15)
  return rows.length ? rows.reduce((a, b) => (b[0] * side > a[0] * side ? b : a))[1] : ''
}
// 자리를 옮겨 붙이는 것은 사람이다. [글, 이 집에 맞을 때만(s)]. {까닭}이 든 줄은 적을 만한 까닭이 있을 때만 나온다.
const beforeForms = (s) => year(s) === 9 && s.turn <= 114 && !s.picks?.length
const rungSays = {
  up: [
    ['{짝}이/가 냉장고 배치표에서 {아이} 이름표를 ‘{전}’에서 {칸으로} 올려 붙였다. 붙여 놓고도 한참을 그 앞에 서 있다.'],
    ['{아이}이/가 배치표 앞에 서서 제 이름표를 {칸으로} 올렸다. “나 이제 여기 맞지?” 그동안은 ‘{전}’에 붙어 있었다.'],
    ['{까닭} 배치표의 {아이} 이름표를 ‘{전}’에서 {칸으로} 올려 붙였다. 좋아서 국이 넘치는 줄도 몰랐다.'],
    ['{아이}이/가 배치표에서 제 이름표를 {칸으로} 올리다 말고 물었다. “이거 도로 내려갈 수도 있어?” 그럴 수도 있다고 했다.'],
    ['저녁을 차리다가 보니 배치표의 {아이} 이름표가 ‘{전}’에서 {칸으로} 올라가 있다. {아이}한테 네가 옮겼냐고 물으니 웃기만 한다.'],
    ['{까닭} 배치표에서 {아이} 이름표를 {칸으로} 올려 붙였다. {짝}이/가 너무 이른 거 아니냐고 하면서도 도로 내리지는 않는다.'],
    ['배치표에서 {아이} 이름표를 {칸으로} 올려 붙였다. 9월에 원서를 쓸 때까지 여기 있었으면 좋겠다.', beforeForms],
    // 새벽 폰 때문에 학교에서 4교시까지 잔 애(w-night-desk)
    ['배치표의 {아이} 이름표를 ‘{전}’에서 {칸으로} 올려 붙였다. 4교시까지 엎드려 잤다고 담임 선생님이 전화하셨을 땐 한 칸 내려갈 줄 알았다.', (s) => s.affair?.id === 'night' && s.seen?.['w-night-desk'] != null],
  ],
  down: [
    ['{짝}이/가 냉장고 배치표에서 {아이} 이름표를 ‘{전}’에서 {칸으로} 내려 붙였다. {아이}이/가 보기 전에 도로 올릴까 하다가 그냥 뒀다.'],
    ['배치표에 붙은 {아이} 이름표가 ‘{전}’에서 {칸으로} 내려가 있다. 내가 옮긴 게 아니다. {아이}한테 물었더니 “맞잖아” 한다.'],
    ['{까닭} 배치표의 {아이} 이름표를 ‘{전}’에서 {칸으로} 내려 붙였다. {아이}이/가 물을 마시러 왔길래 얼른 앞을 가렸다.'],
    ['{아이}이/가 배치표를 보다가 제 이름표가 왜 {칸으로} 내려왔냐고 물었다. 다른 애들도 다 같이 공부하는 중이라 그렇다고 말해 줬다.'],
    ['{짝}이/가 배치표를 한참 보다가 냉장고 문을 살살 닫았다. {아이} 이름표가 ‘{전}’에서 {칸으로} 내려가 있었다.'],
    ['{까닭} 배치표에서 {아이} 이름표를 {칸으로} 내려야 했다. 떼었다 붙였다 하는데 {아이}이/가 뒤에서 “그냥 내려” 했다.'],
    ['배치표의 {아이} 이름표를 {칸으로} 내려 붙였다. 9월에 원서를 써야 하는데 {짝}도 나도 그 앞에서 말이 없다.', beforeForms],
  ],
}
function checkRung(s) {
  if (finished(s) || year(s) >= 10 || !pinned(s) || on(s, 'hired') || s.registered != null) return
  const live = rungOf(outlook(s).mid),
    was = s.rung,
    old = s.rungAt
  if (was != null && old) {
    const { mid } = outlook(s),
      edge = (n) => rungOf(mid + (live < was ? n : -n)) === was
    // 한 번 옮긴 자리는 세 달 안에는 크게 달라졌을 때만 또 옮긴다. 방금 떠나온 칸으로 되돌아가는 것은 여덟 달을 본다.
    // 칸 끝에 걸린 집에서 두 칸을 자꾸 오가며 같은 말을 되풀이하지 않게 한다.
    if (live === was || edge(rungEdge) || (s.turn - old.turn < (live === old.from ? 8 : 3) && edge(2))) {
      // 첫 내신이 나왔는데 자리는 그대로인 집. 다음에 옮길 때 이 등급과 견준다.
      if (old.grade == null && s.marks.length) Object.assign(old, { grade: rungParts(s).grade, pct: old.pct ?? rungParts(s).pct })
      return
    }
  }
  if (was != null) s.rungMoved = { turn: s.turn, up: live > was }
  s.rung = live
  s.rungAt = { ...rungParts(s), from: was }
}
// 꼴마다 배치표가 무엇인지, 이름표와 하트 자석이 무엇인지를 다 말한다. 뒤의 줄이 그것을 안다고 치고 나온다.
const hangSays = [
  '학원 앞에서 나눠 주던 대학 배치표를 받아 와 냉장고에 붙였다. 점수별로 갈 만한 대학을 일곱 칸에 나눠 놓은 종이다. 지금대로 하면 갈 만한 칸에는 {아이} 이름표를, 내가 바라는 칸에는 하트 자석을 붙였다. 아직 초5인데 둘이 한참 들여다봤다.',
  '서점에서 문제집을 샀더니 대학 배치표를 끼워 줬다. 점수에 따라 갈 만한 대학을 일곱 칸으로 나눈 종이다. 냉장고에 붙이고, 지금대로면 갈 칸에 {아이} 이름표를, 내가 바라는 칸에 하트 자석을 놨다. 둘 사이가 몇 칸인지는 안 셌다.',
  '냉장고에서 피자 전단지를 떼고 대학 배치표를 붙였다. 점수별로 갈 만한 대학을 일곱 칸에 적은 종이다. 지금대로면 갈 칸에 {아이} 이름표를, 내가 바라는 칸에 하트 자석을 붙였다. {아이}은/는 없어진 전단지만 찾는다.',
  '설명회에 다녀온 반장 엄마가 대학 배치표를 한 장 더 받아다 줬다. 점수별로 대학을 일곱 칸에 나눈 종이다. 냉장고에 붙이고, 지금 {아이}한테 맞는 칸에 이름표를, 내가 바라는 칸에 하트 자석을 올렸다. 물을 마실 때마다 눈이 간다.',
  '애를 다 키운 회사 선배가 대학 배치표를 줬다. 점수별로 갈 만한 대학을 일곱 칸에 나눠 놓은 종이다. 냉장고에 붙여서 {아이}이/가 지금대로면 갈 칸에 이름표를, 내가 바라는 칸에 하트 자석을 놨다. {아이}은/는 자석이 예쁘단다.',
]
// 붙이는 날(a-chart)을 못 본 집은 초5 7월에 한 줄로 붙인다. 이 줄이 없으면 배치표가 무엇인지 모른 채 이름표 얘기부터 듣는다.
function hangLine(s) {
  if (s.flags.chart != null || s.turn !== START + 4 || s.count.hangChart || finished(s) || nextKid(s)) return null
  s.count.hangChart = 1
  // 배치표 얘기는 한 달에 하나만 한다.
  s.lampNews = null
  return {
    act: 'lamp',
    text: tell(s, lineForm(s, 'hang', { t: hangSays[0], forms: hangSays.slice(1).map((t) => ({ t })) }, (r) => !amiss(s, r.t) && !(on(s, 'jobless') && r.t.includes('회사')) && !affairMutes(s).some((m) => m.test(r.t))).t),
    out: null,
    day: null,
    key: '',
    place: 'kitchen',
    who: 'me',
    face: 'home',
    run: 'talk',
    emote: '',
    light: '',
    moved: [],
  }
}
// 한 줄. 자리가 바뀔 때마다 적으면 점수판처럼 읽힌다. 고등학교 전에는 한 해에 한 번, 고등학교에서는 여섯 달에 한 번까지만 말하고 나머지는 배치표만 바뀐다.
// 그래서 어디에서 옮겼는지는 지난번에 말한 자리(s.rungTold)와 견준다.
const rungRest = (s) => (year(s) < 7 ? 12 : 6)
function rungLine(s) {
  // 원서를 내고 수능까지 본 뒤에는 시험 결과가 따로 나온다.
  if (s.rung == null || finished(s) || year(s) >= 10 || s.sat || on(s, 'hired') || s.registered != null) return null
  // 처음 자리가 정해진 달과 이 표시가 없던 저장에서는 지금 자리를 적어만 둔다.
  const told = (s.rungTold ||= { ...rungParts(s), at: s.rung, said: null })
  // 바로 앞 칸으로 되돌아온 것은 두 배를 기다린다. 두 칸을 오갈 때마다 말하면 같은 얘기로 들린다.
  if (told.at === s.rung || s.turn - (told.said ?? -99) < rungRest(s) * (told.from === s.rung ? 2 : 1)) return null
  // 정보가 모자라 자리가 안 보이는 집에는 말하지 않는다. 불 얘기를 한 달에도 쉰다.
  if ((s.정보 < 20 && year(s) < 9) || s.lampSaid === s.turn) return null
  const up = s.rung > told.at
  // 방금 옮긴 자리만 말한다. 한참 전에 움직인 이름표를 오늘 붙였다고 하지 않는다.
  if (!s.rungMoved || s.turn - s.rungMoved.turn > 2 || s.rungMoved.up !== up) return null
  const test = s.marksLog?.at(-1)
  // 시험이 있는 달에는 점수가 먼저다. 방금 떨어진 시험 뒤에 자리가 올라갔다고 하면 앞뒤가 안 맞게 들린다. 오른 시험도 마찬가지다.
  if (examName(s) || (test?.diff && s.turn - test.turn < 2 && (up ? test.diff < -2 : test.diff > 2))) return null
  const why = rungWhy(s, told, up),
    key = up ? 'up' : 'down',
    used = ((s.rungUsed ||= {})[key] ||= []),
    // 새벽마다 폰을 하는 동안에는 공부가 늘어서 좋다는 줄을 안 쓴다.
    glad = why && !(up && s.affair?.id === 'night'),
    open = rungSays[key].map(([t, ok], i) => [t, i, ok]).filter(([t, i, ok]) => !used.includes(i) && (!ok || ok(s)) && (glad || !t.includes('{까닭}')) && !(on(s, 'separate') && t.includes('{짝}'))),
    // 그때에만 맞는 줄이 먼저고, 성적표나 모의고사가 까닭이면 그것을 적는다. 한 판에 같은 말은 한 번만 한다.
    row = open.find(([, , ok]) => ok) || (/등급|백분위/.test(why) && open.find(([t]) => t.includes('{까닭}'))) || pickOne(s, 'rung/' + key, unmetRows(s, 'rung', open, (x) => x[0]))
  if (!row) return null
  lineRead('rung', row[0])
  const [from, to] = [rungs[told.at][0], rungs[s.rung][0]]
  used.push(row[1])
  s.rungTold = { ...rungParts(s), at: s.rung, from: told.at, said: s.turn }
  // 배치표 얘기는 한 달에 하나만 한다.
  s.lampNews = null
  return {
    act: 'lamp',
    rung: s.rung,
    text: tell(s, row[0].replace('{까닭}', why), { 전: from, 칸: to, 칸으로: `‘${to}’${particle(to, '으로/로')}` }),
    out: null,
    day: null,
    key: '',
    place: 'kitchen',
    who: row[0].includes('{짝}') ? 'couple' : 'me',
    face: up ? 'cheer' : 'worry',
    run: up ? 'cheer' : 'walk',
    emote: up ? '반짝' : '',
    light: '',
    moved: [],
  }
}
// 달이 바뀔 때 맨 위의 불이 꺼지거나 다시 켜지면 그 주에 한 줄로 알린다.
function checkLamps(s) {
  // 회사에 뽑힌 집은 대학 원서를 안 쓴다.
  if (finished(s) || year(s) >= 10 || !pinned(s) || on(s, 'hired')) return
  const top = rungOf(outlook(s).high),
    was = s.lamp ?? top
  // 두 칸 사이에서 다달이 깜박이는 집이 있다. 한 번 알린 불은 네 달 뒤에도 달라져 있을 때만 다시 알린다.
  s.lamp = was
  if (top === was || s.turn - (s.lampTold ?? -9) < 4) return
  // 방금 본 시험이 크게 올랐는데 불이 꺼졌다고 하면 앞뒤가 안 맞게 들린다. 두 달 뒤에도 꺼져 있으면 그때 말한다.
  const test = s.marksLog?.at(-1)
  if (top < was && test?.diff > 2 && s.turn - test.turn < 3) return
  // 거꾸로 방금 본 시험을 망쳤는데 불이 켜졌다고도 하지 않는다. 첫 시험은 견줄 점수가 없어 평균을 본다.
  if (top > was && test && s.turn - test.turn < 3 && (test.diff == null ? test.mean < 60 : test.diff < -2)) return
  s.lamp = top
  s.lampTold = s.turn
  s.lampNews = { from: was, to: top, turn: s.turn }
}
// [글, 표정, 옆에 선 사람, 이 집에 맞을 때만(s, 칸)]. ‘또’, ‘다시’가 든 줄은 그런 적이 있는 집에서만 나온다.
const lampOnce = (s, way) => (s.count['lamp/' + way] || 0) > 0
// 시험을 한 번이라도 본 집. 초등학교와 중1 1학기에는 점수가 나오는 시험이 없어서 ‘성적’이라는 말이 안 맞는다.
const lampGraded = (s) => (s.marksLog || []).length > 0
// 일반고 성적표에 찍힌 등급이 그 칸의 작년 합격선보다 얼마나 모자라나. 견줄 등급이 없거나 수능만 보기로 한 집이면 null 이다.
const lampShort = (s, k) => (s.academic.length && !csatOnly(s) && ['local', 'work'].includes(highKind(s)) && rungs[k][2] ? gradeNow(s) - rungs[k][2] : null)
const lampLines = {
  off: [
    ['내 자석을 붙여 둔 배치표 ‘{칸}’ 칸의 불이 꺼졌다. 지금대로면 거기는 못 간다는 뜻이다. 자석을 한 칸 내렸다가 도로 올려놨다.', 'worry', 'me', (s, k) => wishRung(s) === k],
    ['냉장고 배치표에서 ‘{칸}’ 칸의 불이 꺼졌다. 지금대로면 거기는 못 간다는 뜻이다. 그동안 받은 성적표를 다 꺼내서 어느 과목이 모자란지 찾아봤다.', 'worry', 'me', lampGraded],
    ['배치표 ‘{칸}’ 칸의 불이 꺼졌다. 작년에 거기는 내신 {선}까지 붙었다는데 {아이}은/는 지금 {우리}이다. 성적표를 몇 번이나 다시 꺼내 봤다.', 'worry', 'me', (s, k) => lampShort(s, k) >= 0.1],
    ['{짝}이/가 저녁 내내 학원비를 알아본다. 배치표에서 ‘{칸}’ 불이 꺼져서, 이대로면 거기가 어렵다는 걸 {짝}도 봤기 때문이다.', 'tired', 'partner'],
    ['배치표 ‘{칸}’ 칸이 어두워졌다. 이대로면 거기는 어렵다는 뜻이다. {아이}한테 어렵게 말을 꺼냈더니 자기는 그저께 벌써 봤다고 한다.', 'worry', 'me'],
    ['배치표에서 ‘{칸}’ 불이 꺼졌다. 이대로면 거기는 어렵다는 뜻이다. {아이}이/가 그걸 보더니 휴대폰을 식탁에 두고 공부하러 들어갔다.', 'calm', 'child', (s) => year(s) > 3 && on(s, 'phone')],
    ['지금대로면 어렵다고 배치표 ‘{칸}’ 불이 꺼진 날, {짝}이/가 밥을 먹다가 “아직 시간 있잖아.” 했다. 나 들으라고 한 말이다.', 'calm', 'partner'],
    ['배치표 ‘{칸}’ 불이 또 꺼졌다. 켜졌다 꺼졌다 하는 걸 보면 될 듯 말 듯한 데인가 보다. 다음 성적표가 나올 때까지 기다려 보기로 했다.', 'worry', 'me', (s) => lampOnce(s, 'on') && lampGraded(s)],
    ['냉장고 배치표 ‘{칸}’ 칸의 불이 꺼졌다. 이대로면 어렵다는 뜻이다. 보기 싫어서 달력으로 가려 놨더니 이튿날 {아이}이/가 치워 놨다.', 'tired', 'me'],
    ['학원비를 낸 날 저녁에 배치표 ‘{칸}’ 불이 꺼졌다. 성적이 제자리라 이대로면 거기는 못 간다. 다음 주로 학원 상담을 잡았다.', 'worry', 'me', (s) => has(s, 'academy') && lampGraded(s)],
    ['원서 쓸 날이 얼마 안 남았는데 지금 성적으로는 어렵다고 배치표에서 ‘{칸}’ 불이 꺼졌다. 다른 학교도 알아보느라 밤늦게까지 못 잤다.', 'worry', 'me', beforeForms],
    ['아직 초등학생인데 배치표 ‘{칸}’ 불이 꺼졌다. 이대로면 거기는 어렵다는 뜻이다. {아이}은/는 그 옆에 공룡 자석을 붙이면서 논다.', 'worry', 'me', (s) => year(s) < 4],
    ['배치표 ‘{칸}’ 불이 꺼졌다. {짝}은/는 아직 초등학생인데 벌써 이걸 보고 있어야 하냐고 한다. 나도 그 말이 맞는 것 같아서 그날은 냉장고를 등지고 앉았다.', 'calm', 'partner', (s) => year(s) < 4],
    ['{아이}이/가 배치표에서 ‘{칸}’ 불은 왜 꺼졌냐고 물었다. 또래들이 더 빨리 늘어서 이대로면 거기는 어렵다고 말해 주기가 참 힘들었다.', 'calm', 'child'],
  ],
  on: [
    ['아침에 물을 마시다가 배치표 ‘{칸}’ 불이 다시 켜진 걸 봤다. 거기도 아직 갈 수 있다. 자는 {짝}을/를 깨워서 냉장고 앞으로 데려왔다.', 'cheer', 'me', (s) => lampOnce(s, 'off')],
    ['배치표 ‘{칸}’ 칸에 불이 들어왔다. 지금대로면 거기도 해 볼 만하다는 뜻이다. {짝}한테 사진을 찍어 보냈더니 바로 전화가 왔다.', 'cheer', 'me'],
    ['배치표에 ‘{칸}’ 불이 다시 켜진 걸 {아이}이/가 먼저 봤다. “{나}, 이거 고장 난 거 아니지?”', 'cheer', 'child', (s) => lampOnce(s, 'off')],
    ['배치표 ‘{칸}’ 칸에 불이 켜졌다. 지금대로면 해 볼 만하다는 뜻이다. {아이}한테 보라고 했더니 무심하게 지나가다가 다시 와서 본다.', 'cheer', 'me'],
    ['배치표 ‘{칸}’ 칸에 불이 들어왔다. 작년에 거기는 내신 {선}까지 붙었다는데 {아이}이/가 지금 {우리}이다. 조금만 더 올리면 된다.', 'cheer', 'me', (s, k) => lampShort(s, k) >= 0.1 && lampShort(s, k) <= 0.4],
    ['배치표에서 ‘{칸}’ 불이 돌아왔다. 지금대로면 거기까지는 해 볼 만하다. 그동안 고생한 게 헛일은 아니었다.', 'cheer', 'me', (s) => lampOnce(s, 'off')],
    ['{짝}이/가 배치표를 보더니 이제 ‘{칸}’도 해 볼 만하다고, 불이 들어왔다고 나를 불렀다. 둘이 냉장고 앞에 서서 좋아했다.', 'cheer', 'partner'],
    ['배치표에 ‘{칸}’ 불이 켜졌다. 지난번에도 켜졌다가 도로 꺼진 적이 있어서 이번에는 덜 좋아하기로 했다.', 'calm', 'me', (s) => lampOnce(s, 'on') && lampOnce(s, 'off')],
    ['배치표 ‘{칸}’ 칸이 밝아졌다. {아이}이/가 그거 보라면서 으스댄다. 오늘은 실컷 으스대게 뒀다.', 'cheer', 'child'],
    ['‘{칸}’까지 배치표 불이 켜졌다. 또래보다 조금 더 늘었다는 뜻이라는데, 고3까지 이대로만 갔으면 좋겠다.', 'cheer', 'me', (s) => year(s) < 9],
  ],
}
function lampLine(s) {
  const news = s.lampNews
  if (!news || s.turn !== news.turn) return null
  s.lampNews = null
  // 이름표를 옮겨 붙인 달에는 불 얘기를 쉰다.
  if (s.rungTold?.said === s.turn) return null
  const up = news.to > news.from,
    // 불은 한 해에도 몇 번씩 바뀐다. 그때마다 말하면 같은 줄로 들리니 한 해 반에 한 번쯤만 말하고 나머지는 말없이 바뀐다.
    // 원서를 쓰는 해에는 어디가 되고 안 되는지가 급하니 여섯 달이면 다시 말한다.
    lately = s.turn - (s.lampSaid ?? -99) < (year(s) === 9 ? 6 : 18),
    way = up ? 'on' : 'off',
    cell = up ? news.to : news.from,
    told = ((s.lampUsed ||= {})[way] ||= []),
    // 한 판에 같은 말은 한 번만. 다 쓴 뒤에는 말없이 불만 바뀐다.
    row = pickOne(
      s,
      'lamp/' + cell,
      unmetRows(s, 'lamp', lampLines[way].filter(([t, , , ok], i) => !told.includes(i) && (!ok || ok(s, cell)) && !(on(s, 'separate') && t.includes('{짝}'))), (x) => x[0]),
    )
  s.count['lamp/' + way] = (s.count['lamp/' + way] || 0) + 1
  // 말없이 켜졌다가 도로 꺼진 칸을 처음 꺼진 것처럼 두 번 말하지 않는다. 켜진 것도 같다.
  if (!row || lately || s.lampLast === way + cell) return null
  s.lampLast = way + cell
  s.lampSaid = s.turn
  told.push(lampLines[way].indexOf(row))
  lineRead('lamp', row[0])
  const [t, face, who] = row
  return {
    act: 'lamp',
    text: tell(s, t, { 칸: rungs[cell][0], 선: gradeText(rungs[cell][2] || 5), 우리: s.academic.length ? gradeText(gradeNow(s)) : '' }),
    out: null,
    day: null,
    key: '',
    place: 'kitchen',
    who,
    face,
    run: up ? 'cheer' : 'walk',
    emote: up ? '반짝' : '',
    light: '',
    moved: [],
  }
}

// ── 세 달 뒤 어림 ──
// 계절 화면의 세 달 뒤는 course.js 의 forecast 가 한 주씩 셈한다. 여기에는 그 셈이 빌려 쓰는 것이 산다:
// 큰일이 식는 빠르기, 이야기로 움직이는 평균 몫, 그래도 남는 오차(폭), 통장이 마이너스일 때 할 말.
// 벌어진 큰일은 이야기를 겪는 동안 한 주에 조금씩 식고, 길어도 정해진 주(max)에는 끝난다. 지금 세기로 세 달을 내리 밀면 너무 나쁘게 나온다.
function coolAhead(z) {
  const a = z.affair,
    e = a && affairOf(z)
  if (!e) return
  a.heat = limit(a.heat + (e.creep ?? 1) - affairCool[affairHelp(z)] - 1.6)
  if (!a.heat || weekNo(z) - a.from >= (e.max ?? 28)) z.affair = null
}
// 이야기와 고비는 언제 무엇이 올지 모르지만 세 달을 모으면 평균은 있다. 함께 겪으며 정이 들고, 그때마다 내 체력이 빠진다.
// [초등, 중학교, 고등학교부터], 그리고 셈이 100에서 이만큼을 당긴다. 아주 높거나 낮은 어림일수록 실제로는 가운데로 온다.
// 여섯 방식 집들을 끝까지 돌려 실제와 견준 값이다.
const taleTide = {
  피로: [[0, 1, 1], 0.05],
  스트레스: [[-1, 0.5, -3], 0.06],
  신뢰: [[22, 22, 22], 0.21],
  열정: [[16, 14.5, 19], 0.15],
  부부: [[13.5, 13, 14.5], 0.2],
  체력: [[-2.5, -3.5, -3.5], 0.04],
}
function tideAhead(z) {
  for (const [k, [by, pull]] of Object.entries(taleTide)) adjust(z, k, by[Math.min(2, stage(z))] - pull * z[k])
}
// 어떤 이야기를 만나 무엇을 고르느냐에 따라 위아래로 이만큼은 어긋난다. 열 번에 일곱 번쯤은 이 폭 안에 든다.
// 한 해를 내다보면 폭도 넓어진다.
const aheadBlur = { 피로: 4, 스트레스: 8, 신뢰: 8, 열정: 7, 부부: 7, 체력: 7 }
const blurOf = (k, weeks = 12) => aheadBlur[k] * (weeks > 12 ? 1.4 : 1)
const aheadSpan = (n, k, weeks) => [Math.round(limit(n - blurOf(k, weeks))), Math.round(limit(n + blurOf(k, weeks)))]
// 화면에 적을 말. 폭 안에서 오르내리는 것은 올랐다고도 내렸다고도 하지 않는다.
function aheadWords(k, was, n, weeks) {
  const [lo, hi] = aheadSpan(n, k, weeks),
    move = n - was,
    size = Math.abs(move) / blurOf(k, weeks)
  return {
    lo,
    hi,
    text: `${lo}~${hi}쯤`,
    way: size < 0.5 ? 'same' : move > 0 ? 'up' : 'down',
    arrow: size < 0.5 ? '＝' : (move > 0 ? '▲' : '▼').repeat(size < 1 ? 1 : size < 2 ? 2 : 3),
  }
}
// 통장이 마이너스거나 곧 그렇게 될 집에 하는 말. 왜 모자라는지, 무엇을 바꾸면 메워지는지 한 번에 적는다.
// z 는 지금 고르고 있는 방향, 내 일, 시간표대로인 집이고, cash 는 지금 통장, net 은 큰돈(bills)까지 나눠 낸 한 달 몫이다.
const monthsWord = (n) => ['', '한 달', '두 달', '세 달', '네 달', '다섯 달', '여섯 달', '일곱 달', '여덟 달', '아홉 달', '열 달', '열한 달', '열두 달'][n] || n + '달'
function redWords(z, cash, net, money, bills, months) {
  const paid = z.board.map((k, day) => ({ day, n: lessonKind(k) ? slotCost(z, k) : 0 })).sort((a, b) => b.n - a.n)[0],
    still = (more) => Math.round(monthMoney({ ...z, ...more }, true).net - bills)
  // 덜 힘든 것부터 늘어놓는다.
  const ways = [
    paid?.n && [{ academy: '학원을', tutor: '과외를', live: '현강을' }[splitSlot(z.board[paid.day])[0]] + ' 하나 빼면', still({ board: z.board.map((k, d) => (d === paid.day ? 'rest' : k)) })],
    z.dir !== 'save' && ['‘돈을 아낀다’를 고르면', still({ dir: 'save', board: planBoard(z, 'save') })],
    z.role !== 'work' && ['‘돈을 더 번다’를 고르면', still({ role: 'work' })],
  ].filter(Boolean)
  if (cash >= 0) {
    const when = months > 3 ? monthsWord(Math.max(1, Math.ceil(cash / -net))) + '이면 통장이 비어요.' : '세 달 안에 통장이 마이너스가 돼요.',
      way = ways.find(([, n]) => cash + n * months >= 0)
    return when + (way ? ` ${way[0]} 마이너스까지는 안 가요.` : '')
  }
  if (net < 1) {
    const way = ways.find(([, n]) => n >= 5) || [...ways].sort((a, b) => b[1] - a[1])[0],
      // 학원비라고 할 만큼 쓰지도 않는 집에 학원비 탓을 하지 않는다.
      why =
        money.tuition >= 30 && money.tuition >= -net * 0.6
          ? `학원비가 ${money.tuition}만 원이라`
          : money.net >= 0
            ? '명절이나 보험료 같은 큰돈이 들어서'
            : money.income < z.salary[0] + z.salary[1]
              ? '월급이 줄어서'
              : '월세와 생활비가 많아서'
    return (
      (net < 0 ? `통장이 마이너스인데 ${why} 한 달에 ${-net}만 원씩 더 모자라요.` : '통장이 마이너스인데 다달이 남는 돈이 없어요.') +
      (!way || way[1] <= net ? '' : way[1] > 0 ? ` ${way[0]} 한 달에 ${way[1]}만 원씩 메워져요.` : ` ${way[0]} 모자라는 돈이 ${-way[1]}만 원으로 줄어요.`)
    )
  }
  const long = Math.ceil(-cash / net),
    // 한 해 안에, 지금보다 훨씬 빨리 메울 길이 있을 때만 권한다.
    fast = long > 8 && ways.map(([how, n]) => [how, Math.ceil(-cash / n)]).find(([, m]) => m > 0 && m <= Math.min(12, long * 0.7))
  return (
    `통장이 마이너스지만 한 달에 ${net}만 원씩 메워져요. 다 메우는 데 ${long > 12 ? '1년 넘게' : monthsWord(long) + '쯤'} 걸려요.` +
    (fast ? ` ${fast[0]} ${monthsWord(fast[1])} 만에 다 메워요.` : '')
  )
}
// 통장이 마이너스면 벌어지는 일. [얼마부터(만 원), 무슨 일]. 셈은 course.js 의 slotReason, monthMoney, seasonal 목표값, cutLessons, sunk 와 같다.
// 수첩의 ‘우리 집’ 쪽과 처음 마이너스가 된 달의 쪽지가 함께 읽는다.
const redSteps = (s) => [
  [0, '이자가 다달이 나가고, 부부 사이는 나빠지고 {나} 짜증은 늘어요. 대학 통장에도 돈이 안 들어가요.'],
  [200, '새 학원이나 과외를 등록할 수 없어요. 다니던 데는 계속 다녀요.'],
  [overdraft(s), '빌릴 수 있는 돈이 끝나요. 비싼 수업부터 저절로 끊겨요.'],
  ...(year(s) < 9 && towns.some((t) => t[2] < towns[s.area][2]) ? [[overdraft(s) * 1.5, '월세가 밀려서 집주인한테 전화가 와요.']] : []),
]
// 다음 칸이 코앞인가. 지금 실력에서 다섯 과목이 조금씩 올랐다고 치고 배치표를 다시 셈해 본다.
// 다섯 과목을 합쳐 4점 안에 다음 칸이 있을 때만 { name, gap(합쳐서 몇 점), pips(눈금 다섯 가운데 찬 칸) }.
// 4점까지로 하면 적힌 집 둘에 하나가 반년 안에 넘고, 10점까지로 하면 다섯에 하나로 떨어진다.
// 멀 때와 결과가 나온 뒤에는 null.
let nearKept = null
function nearOf(s) {
  if (!pinned(s) || s.sat || s.registered != null || year(s) > 9 || on(s, 'hired')) return null
  const key = [s.seed, s.turn, s.week, s.pace, s.rung, s.marks.length, s.mock.length, ...skills.map((k) => s[k])].join()
  if (nearKept?.key === key) return nearKept.found
  const now = rungAhead(s, outlook(s).mid)
  let found = null
  for (let n = 1; n <= 4 && now < rungs.length - 1 && !found; n++) {
    const z = { ...s, ...Object.fromEntries(skills.slice(0, 5).map((k) => [k, s[k] + n / 5])) }
    if (rungOf(outlook(z).mid) > now) found = { name: rungs[now + 1][0], gap: n, pips: 6 - n }
  }
  nearKept = { key, found }
  return found
}
