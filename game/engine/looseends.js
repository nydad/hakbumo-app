'use strict'
// 벌어진 채로 남은 일을 조용한 주에 한 줄로 매듭짓는다. 한 집에 한 번씩만 나온다.
//   looseEnds.line(s)     이번 주에 나올 줄. 없으면 null
//   looseEnds.split(s)    빚 때문에 돈을 가른 채로 아직 안 합친 집인가. 결말의 부부 글이 이걸 보고 갈린다
//   looseEnds.joined(s)   갈랐다가 다시 합친 집인가
//   s.looseEnds = { 이름: 나온 달 }. 옛 저장에는 없다
const looseEnds = (() => {
  const told = (s, key) => s.looseEnds?.[key] != null,
    joined = (s) => told(s, 'debt'),
    split = (s) => s.affairs?.debt === 'bad' && !joined(s),
    // 고3 원서를 다 낸 9월부터 11월까지
    sent = (s) => s.turn >= 114 && s.turn <= 116 && s.picks?.length > 0 && !on(s, 'hired') && !s.queue.some((q) => q.kind === 'apply')
  // 점집에 다녀온 집의 세탁기에서 나온 과(stories-d.js 의 d-laundry). 원서에는 없는 과라서 왜 지웠는지 적는다.
  const washed = [
    '낸 원서에 고고학과는 없었다. 쓰려던 대학이 올해는 그 과를 안 뽑는단다. 유물 사진이 멋있어서 적어 본 거라 괜찮다고 했다.',
    '낸 원서에 해양학과는 없었다. 쓰려던 대학이 올해는 그 과를 안 뽑는단다. 고래는 그냥 보러 가면 된다고 했다.',
    '낸 원서에 수의학과는 없었다. 쓰려던 대학이 올해는 그 과를 안 뽑는단다. 강아지는 나중에 키우면 된다고 했다.',
    '낸 원서에 무대미술과는 없었다. 쓰려던 대학이 올해는 그 과를 안 뽑는단다. 축제 무대를 보고 적어 본 거였다고 했다.',
  ]
  const ends = {
    // 나쁘게 끝난 빚은 흉터만 글 없이 사라졌다. 부부 사이가 나아진 집에는 다시 합치는 날이 있어야 한다.
    debt: {
      if: (s) => {
        const from = s.seen?.['w-debt-bad'],
          half = s.seen?.['w-debt-half']
        return split(s) && from != null && s.turn - from >= (half != null ? 4 : 6) && s.turn - (half ?? from) >= 2 && s.부부 >= 62 && !on(s, 'separate') && ![...s.queue, ...(s.due || [])].some((q) => q.id === 'w-debt-half')
      },
      row: (s) => ({
        t: '“이거 이제 떼도 되지?” {짝}이/가 냉장고에 붙여 둔 종이를 뗐다. ' +
          ([
            '나 혼자 체험학습비를 냈던 얘기를 꺼냈다. 다음엔 같이 내자고 했다.',
            '준비물값만 모으던 통장에 생활비도 같이 넣기로 했다.',
            '체험학습비를 14만 원씩 내라며 애가 계산기부터 내밀던 날 얘기를 했다.',
          ][pastChoice(s, 'w-debt-half')] || '전기세와 관리비를 나눠 적은 자리엔 자석 자국만 두 개 남았다.') +
          // 5년을 나눠 갚기로 한 빚이다. 그보다 늦게 합친 집에는 남은 빚이 없다.
          (s.turn - s.seen?.['w-debt'] > 58 ? '' : ' 빚은 남았지만') + ' 다음 달부터는 한 통장에서 낸다.',
        place: 'fridge', who: 'couple', face: 'home', run: 'talk',
      }),
      then(s) {
        // 돈을 각자 쓴다는 뒷줄과 걱정거리도 여기서 끝난다.
        if (s.wake?.id === 'debt') s.wake = null
        if (s.scar?.id === 'debt') s.scar = null
        if (s.after) s.after = s.after.filter((x) => affairIdOf(x.id) !== 'debt')
      },
    },
    // 아직 사이가 안 좋아서 못 합친 집. 나중에 사이가 나아지면 위의 debt 줄이 이어서 온다.
    still: {
      if: (s) => split(s) && s.turn - s.seen?.['w-debt-bad'] >= 6 && s.부부 < 62 && !on(s, 'separate') && ![...s.queue, ...(s.due || [])].some((q) => q.id === 'w-debt-half'),
      row: () => ({ t: '냉장고에 붙인 종이가 누렇게 바랬다. 전기세는 아직 내 쪽이고 관리비는 {짝} 쪽이다. 빚은 {짝}이/가 다달이 갚고 있다. 얼마 남았냐고 물으려다가 물만 마셨다.', place: 'fridge', who: 'couple', face: 'quiet', run: 'rest' }),
    },
    // 졸업하면 잠깐 따로 살아 보겠다고 아이한테 말했는데(e-until-after) 재수를 하게 된 집. 왜 아직 한집에 사는지 한 번은 말한다.
    apart: {
      if: (s) => year(s) === 10 && s.flags?.partAfter != null && s.seen?.['e-until-after'] < 119 && !on(s, 'separate'),
      row: () => ({ t: '{아이}이/가 졸업하면 잠깐 따로 살아 보기로 했던 건 두 번째 수능이 끝날 때까지 미뤘다. {짝}이/가 먼저 말했고 나도 그러자고 했다. {아이}한테 얘기하니 “그럼 올해까지는 셋이네” 했다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'talk' }),
    },
    // 좋아하던 아이를 두고 전학한 집. 말없이 사라지지 않게 한다. 좋아한다는 말을 안 한 집(silent)에는 문자가 올 일이 없다. 여름에 옮기기로 한 집은 2학기에 첫날이 온다.
    love: {
      if: (s) => {
        const at = Math.max(s.flags?.newSchool ?? -99, s.flags?.movedFar ?? -99)
        return !!s.heart && s.heart.id !== 'silent' && hearts.state(s) === 'gone' && ['like', 'dating'].includes(s.heart.state) && s.turn - at >= 1 && s.turn - at <= 3 && !isVacation(s) && !schoolOut(s) && hasCell(s) && hearts.tells(s) && s.신뢰 >= 40
      },
      row: () => ({ t: '{아이}이/가 새 학교 첫날 {그애}한테 온 문자를 보여 줬다. ‘거기 급식은 어때?’ 답을 세 번 고쳐서 보냈다는데, 그 뒤로는 문자 얘기를 안 한다.', place: 'room', who: 'child', face: 'quiet', run: 'phone' }),
    },
    // 부산에 가기로 약속한 집만. 전학 전 마지막 금요일과 영상 통화에서 한 말은 줄기가 끝난 뒤에도 남는다.
    busan: {
      if: (s) => {
        const call = s.seen?.['z2-desk-4']
        return call != null && year(s) === year({ turn: call }) && month(s) <= 2 && s.turn > call && pastChoice(s, 'z2-desk-4') === 0
      },
      row: (s) => ({
        t: '부산 다녀온 사진을 넘기다 {아이}이/가 멈췄다. 전학 간 짝꿍이 사 준 돼지국밥 두 그릇. ' +
          ([
            '“아, 김밥은 사진도 못 찍고 다 먹었네.” 이번에도 단무지는 쏙 빼고 싸 갔다.',
            '그 옆에 똑같은 샤프 두 자루가 나란히 놓여 있다. “우리 둘 다 아직 이거 써.”',
            '“걔 갈 땐 내가 제일 많이 울었잖아. 이번엔 걔가 울었어.” 사진은 거기까지다.',
          ][pastChoice(s, 'z2-desk-3')] || '“계산할 때 나보고 가만있으래. 자기가 부산 사람이라고.”'),
        place: 'living', who: 'child', face: 'home', run: 'phone',
      }),
    },
    // 고2 때 진로 칸을 두고 싸우다 아이가 져 준 집(hx-paper-lost)
    paper: {
      if: (s) => sent(s) && s.cruxes?.paper?.end === 'lost' && !s.picks.some((id) => colleges[id]?.major.includes(dreamMajor(s).slice(0, 2))),
      row: (s) => ({ t: `원서를 다 냈는데 ${dreamMajor(s)}는 한 장도 없다. 괜찮냐고 물으니 {아이}이/가 “이제 됐어” 했다.`, place: 'desk', who: 'child', face: 'quiet', run: 'rest' }),
    },
    // 진로 칸 싸움이 풀렸거나 ‘미정’으로 끝난 집(hx-paper-good, scar). 그렇게 가고 싶어 하던 과를 왜 안 썼는지 한 번은 말한다.
    track: {
      // 영상학과를 좋아하던 아이가 언론영상에 넣었으면 그 과를 쓴 것이다.
      if: (s) => sent(s) && ['good', 'scar'].includes(s.cruxes?.paper?.end) && !s.picks.some((id) => colleges[id]?.major.includes(dreamMajor(s).slice(0, 2))),
      row: (s) => ({
        t: `{아이}이/가 ${dreamMajor(s)} 있는 대학 이름을 종이에 한 줄 적었다가 지웠다. 원서에는 왜 안 썼냐고 물으니, 들어가서 그 과 수업도 같이 들을 수 있는 데로 골랐단다. 벌써 하나하나 다 찾아봤다고 한다.`,
        place: 'desk', who: 'child', face: 'quiet', run: 'write',
      }),
    },
    laundry: {
      // 진로 칸 얘기가 나온 달에 같은 말을 또 하지 않는다. 종이에 진짜 원서 이름이 적힌 집(autumnWish)은 접수 날 대화가 따로 매듭짓는다.
      if: (s) => sent(s) && s.flags?.autumnWish == null && s.looseEnds?.paper !== s.turn && s.looseEnds?.track !== s.turn && s.seen?.['d-fortune'] != null && s.seen?.['d-laundry'] != null && s.turn - s.seen['d-laundry'] <= 2,
      row: (s) => ({ t: washed[mainTrack(s)] || washed[0], place: 'kitchen', who: 'child', face: 'home', run: 'talk' }),
    },
    // 고3 여름에 단짝과 인사만 하는 사이로 남은 집(hx-pair-scar). 결과가 나오면 하겠다던 말을 하고 온다. 졸업식에서 다시 단짝으로 나오기 전에 나와야 한다.
    pal: {
      if: (s) => crux.cold(s) && (s.turn > 117 || (s.turn === 117 && s.outcomes?.length > 0)) && !s.queue.some((q) => q.kind === 'decisions'),
      row: (s) => ({
        t: '밤에 나간 {아이}이/가 {친구}과/와 둘이 들어왔다. 결과가 나오면 하겠다던 말을 놀이터에서 다 하고 왔단다. ' +
          // 둘 다 같은 과를 썼고 우리 아이가 확실히 떨어진 집에만 적는다. 원서를 나눠 쓴 집과 예비 번호를 받은 집은 뺀다.
          (s.cruxes.pair.how?.[4] !== 2 && s.outcomes?.some((r) => r.id === s.goal?.id && !r.win && !r.wait) ? '둘 다 떨어졌으니 비긴 거라고 했단다. ' : '') +
          // 어른끼리 원서를 정해서 {친구}이/가 번호를 지운 집
          (s.cruxes.pair.how?.[4] === 2 ? '{친구}이/가 현관에서 “저 번호 다시 저장했어요” 했다.' : '{친구}이/가 현관에서 “저 라면 먹고 가도 돼요?” 했다.') +
          ' 둘 다 코가 빨갰다.',
        place: 'door', who: 'friend', face: 'home', run: 'talk', light: 'night',
      }),
    },
    // 고2 때 7등 쪽지를 받고 내년에도 나가기로 한 집(v-contest-end). 봄에 있던 대회 날이 고3에 어떻게 지나갔는지 적는다.
    contest: {
      if: (s) => year(s) === 9 && month(s) >= 4 && month(s) <= 6 && s.count?.['after/v-contest-end0'] != null,
      // 7등 쪽지를 붙인 뒤에도 혼자 준비하던 아이가 대회 날을 어떻게 보냈는지 들려준다.
      // 대회 종류가 없는 옛 기록이나 부모에게 말을 닫은 동안에는 보여 줬다고 하지 않는다.
      row: (s) => {
        const back = [
          '“다 쓰면 보여 준댔잖아.” {아이}이/가 작년에 두 쪽까지 썼던 소설을 내밀었다. 공모전 마감이 오늘이라고 했더니 “어제 냈어. 이건 {나} 거야” 했다.',
          '비행기 대회를 마치고 온 {아이}이/가 휴대폰을 내밀었다. 화면에서 고무줄 비행기가 자꾸만 돈다. “언제 떨어져?” “끝까지 봐.” 비행기가 아직 떠 있는데 영상이 먼저 끝났다.',
          '심폐소생술 대회를 마치고 온 {아이}이/가 말했다. “나 오늘 옆 사람 것까지 세 줬어.” 옆에서 연습하던 애가 너무 떨려서 자꾸 열일곱 다음에 스물여덟을 부르더란다.',
          '“끝까지 봐. 끝나도 끄지 마.” 영화제에 낸 단편이 끝나고 까만 화면에 이름들이 올라간다. 맨 아래 내 이름도 있다. ‘밤에 조용히 해 주신 분’.',
        ][s.flags.contestKind]
        if (back && !s.cruxMute && s.crux?.id !== 'empty' && s.crux?.id !== 'quit' && s.스트레스 < 80)
          return { t: back, place: 'living', who: 'child', face: 'proud', run: 'talk' }
        return { t: '달력에 연필로 적어 둔 대회 날이 지나갔다. {아이}은/는 그날 모의고사 문제지를 풀었다. 7등 쪽지는 안 떼고 그대로 뒀다.', place: 'desk', who: 'child', face: 'focus', run: 'write' }
      },
    },
  }
  // 진로 칸에 아이가 적었던 과. 옛 저장에는 안 적혀 있어서 지금 좋아하는 쪽으로 찾는다.
  const dreamMajor = (s) => s.cruxes?.paper?.major || cruxText.majors(s)[0]
  function line(s) {
    if (s.hush > 0 || s.week < 1 || examPhase(s) === 0 || awayNow(s)) return null
    for (const [key, end] of Object.entries(ends)) {
      // 아이가 기숙사에 있는 동안에는 부부 둘의 일만 매듭짓는다.
      if (told(s, key) || (!['debt', 'still'].includes(key) && dormTerm(s)) || !end.if(s)) continue
      ;(s.looseEnds ||= {})[key] = s.turn
      end.then?.(s)
      return sceneLine(s, 'after', end.row(s))
    }
    return null
  }
  return { line, split, joined, dreamMajor }
})()
