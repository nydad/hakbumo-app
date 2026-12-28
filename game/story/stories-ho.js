'use strict'
// 초5 첫 학기. 동네 이야기가 올 수 있고, 첫 봄의 선택 한 가지는 다음 학기에 다시 꺼낸다.
// 달력에는 없고 아래의 homeTale 이 때를 본다(calendar.js 의 issueMonth 가 부른다). 온 만큼 어느 집에나 나는 이야기가 비킨다.
//   ho-t-  사는 동네   그 동네의 옛 이야기(stories-z.js 의 z-)와 섞어서 하나를 고른다
//   ho-r-, ho-w-, ho-p- 는 원래 대표하던 집에서 더 자주 온다. 형편이 결정적인 교육비와 드론반은 조건을 지킨다.
// 며칠 뒤에 돌아오는 줄(afterBook)은 이 파일 아래에 있다. 초5 겨울의 소소한 하루(s-)가 이듬해 봄에 돌아오는 줄도 거기 있다.
// 학교만 쉬는 금요일. 혼자 있어도 된다는 말은 같지만 무엇을 기대하는지, 그날 실제로 무엇을 했는지는 다르다.
// 다음 해에 아이가 다시 들고 오는 것은 그 집의 물건 하나다. 예전 집에는 그때 읽은 종이만 돌아온다.
const freeFriday = (() => {
  const days = {
    list: {
      title: '혼자 있어도 되는 이유 다섯 가지',
      ask: '누가 휴가를 낼지 십 분째 달력만 보고 있는데 {아이}이/가 종이를 내밀었다. ‘나 혼자 있어도 되는 이유 다섯 가지.’ 마지막 줄에 이렇게 쓰여 있다. ‘{나}이랑/랑 {다른부모} 둘 다 회사에 미안하다는 말을 안 해도 된다.’',
      off: '금요일에 둘이 늦잠을 자고 낮 영화를 봤다. “회사에 미안하다고 했어?” “아니. 월요일에 보자고 했어.” {아이}이/가 팝콘을 먹다 말고 다섯째 줄을 지웠다.',
      later: '다섯째 줄을 지운 종이가 아직 냉장고에 붙어 있다. 밑에 {아이}이/가 새로 썼다. ‘여섯째, 같이 있으면 더 좋다.’',
      back: '작년에 {아이}이/가 ‘나 혼자 있어도 되는 이유 다섯 가지’를 적었던 종이가 아직 냉장고에 붙어 있다. 같이 영화를 보고 와서 다섯째 줄을 지운 그 종이다.',
    },
    show: {
      title: '거실 공연, 관객 한 명 모집',
      ask: '“나 혼자 있어도 돼. 인형들 앉혀 놓지 뭐.” {아이}이/가 식탁 위에 직접 그린 공연표를 뒤집어 놓는다. 금요일 오후 두 시, 우리 집 거실. 관객 한 명 구함.',
      off: '두 시 정각에 거실로 갔다. “늦으셨네요. 한 시 반부터 줄 서셔야 되는데.” 앞줄은 인형들이 다 차지했다. 뒤에서 까치발로 보다가 나도 모르게 앙코르를 외쳤다.',
      later: '냉장고에 초대장이 붙었다. ‘금요일에 제일 크게 박수 쳐 주신 분. 다음 공연은 맨 앞자리.’',
      back: '작년 금요일 거실 공연 때 내 자리를 차지했던 인형이 표 한 장을 안고 있다. 이번에는 내 이름 옆에 ‘맨 앞자리’라고 쓰여 있다.',
    },
    menu: {
      title: '금요일 점심은 내가 차릴게',
      ask: '“점심은?” “내가 차리지.” {아이}이/가 냉장고 문에 메뉴를 써 붙인다. 찬밥에 김, 따뜻한 밥에 김, 김에 싼 밥. 밑에 작은 글씨로 ‘두 분까지 가능’.',
      off: '“나랑 너, 두 명이요.” 금요일 점심을 예약했더니 {아이}이/가 상을 차렸다. 김만 잔뜩 있다. “밥은요?” “손님이 갖고 오셔야죠.” 아침에 밥을 싹 비운 게 그제야 생각났다. 같이 밥부터 안쳤다.',
      later: '냉장고에 새 메뉴가 붙었다. ‘김밥. 오늘은 밥도 드립니다.’ 옆에 한 자리 남았다고 별을 쳐 놨다.',
      back: '작년에 휴가 내고 같이 밥을 안쳤던 날, {아이}이/가 냉장고에 붙인 김밥 메뉴를 다시 꺼내 왔다.',
    },
    clock: {
      title: '오후 네 시에 빈칸이 있다',
      ask: '혼자 잘 지낼 수 있다며 {아이}이/가 금요일 시간표를 읽어 준다. 아홉 시 늦잠, 열 시 만화, 열한 시 간식. “네 시부터는 왜 비었어?” “그때쯤은 누가 오면 좋겠는데.”',
      off: '금요일 아침에 눈을 떴더니 시간표를 새로 짜 놨다. 9시부터 오후 4시까지 ‘{나}이랑/랑 놀기’. “그럼 네 시부터는?” “그때부턴 {나}이/가 뭐 하고 놀지 정해.”',
      later: '토요일 시간표에 내 이름이 있다. 이번에는 아침부터 저녁까지 전부 빈칸이다. 다 나보고 정하란다.',
      back: '작년 학교 쉬는 날에 둘이 온종일 놀았던 시간표가 냉장고에서 떨어졌다. {아이}이/가 테이프를 들고 왔다.',
    },
  }
  const which = (s) => ({ coach: 'clock', shop: 'menu', radio: 'show', diner: 'list', record: 'show', beetle: 'clock', comic: 'menu', rich: 'list' })[firstSpring.key(s)]
  const current = (s) => days[s.flags.freeFriday || which(s)] || days.list
  const saved = (s) => days[s.flags.freeFriday] || days.list
  // 작년에 무엇을 했는지는 저장된 선택으로 정한다. 반차를 나눈 집에는 공연을 봤다거나 밥을 했다고 쓰지 않는다.
  function holiday(s) {
    const pick = pastChoice(s, 'ho-w-reasons')
    return pick < 0 ? s.flags.springPick : pick
  }
  function off(s) {
    if (current(s) === days.menu && firstSpring.key(s) === 'comic')
      return '금요일 점심, {아이}이/가 메뉴판 뒷장을 보여 줬다. 만화 속 나는 밥솥을 안고 울고 있다. “밥은 손님이 갖고 오셔야죠.” 진짜로 밥솥이 비었다. 같이 밥부터 안쳤다.'
    return current(s).off
  }
  function shift(s) {
    return '열두 시 반에 현관에서 {짝}이랑/랑 손뼉을 치고 교대했다. {아이}이/가 “선수 교체!” 하고 소리쳤다. ' + ({
      show: '“두 시 공연은?” “두 번 하지 뭐. 오전에 한 번 했어.”',
      menu: '“점심은?” “아까 두 분 다 예약하셨잖아요.” {아이}은/는 점심을 두 번 먹었다.',
      clock: '“이제 몇 시까지 있어?” “잘 때까지.” 네 시부터 빈칸이던 시간표에 내 이름을 썼다.',
    }[which(s)] || '그날 저녁 종이에 한 줄이 더 생겼다. ‘여섯째, 둘이 반씩 쉬어도 된다.’')
  }
  function photos(s) {
    const day = {
      list: '이유를 다섯 가지 적은 종이도 같이 찍혔다. ‘늦잠 잘 수 있다’ 옆엔 벌써 가위표가 쳐져 있다.',
      show: '두 시에는 거실에 빙 둘러앉은 인형들이 왔다. 두 시 십 분엔 한쪽으로 다 쓰러져 있었다. ‘관객들 잠듦.’',
      menu: '열두 시에는 김에 밥을 싼 사진, 한 시에는 밥에 김을 붙인 사진이 왔다. ‘신메뉴.’',
      clock: '시간표대로 열 시엔 만화책, 열한 시엔 과자 봉지가 왔다. 세 시 쉰아홉 분에 한 통 더 왔다. ‘이제 빈칸이야.’',
    }[which(s)]
    return '한 시간마다 {아이}이/가 집 태블릿으로 사진을 보냈다. ' + day + ' 네 시에 온 사진은 창밖이었다. ‘언제 와?’ 그날은 둘 다 뛰어서 퇴근했다.'
  }
  function windowPhoto(s) {
    // 금요일에 혼자 있기로 한 집만 읽는다. 휴가 내서 같이 했을 일은 붙이지 않는다.
    const sheet = { list: '이유를 적었던 종이', menu: '점심 메뉴', show: '공연표', clock: '금요일 시간표' }[s.flags.freeFriday]
    return '작년에 혼자 집을 보던 날, {아이}이/가 내게 보낸 창밖 사진이 ' + (sheet || '종이 한 장') + '에 붙어 있다.'
  }
  function water(s) {
    const intro = '다음 날 저녁, 밥을 다 먹을 때까지 딴소리만 하더니 설거지를 시작하자 옆에 와 섰다. '
    if (holiday(s) === 1) return intro + '“선수 교체.” 작년처럼 손바닥을 마주치더니 내게서 수세미를 받아 갔다. 접시를 닦다가 물소리보다 작게 이름을 말했다.'
    if (holiday(s) === 2) return intro + '창밖이 어두워지니 유리창에 우리 둘이 비쳤다. “저쪽 봐. 유리에도 나 보이잖아.” 내가 고개를 돌리자 물소리보다 작게 이름을 말했다.'
    const start = (holiday(s) === 0 && {
      show: '“오늘은 맨 앞자리 아니야. 저쪽 보고 있어.” 내가 고개를 돌리자 ',
      menu: '“오늘은 설거지도 해 줘요?” “단골만요.” 나한테서 접시를 받아 들더니 ',
      clock: '“지금 몇 시야?” “여덟 시.” “그럼 말할 때 됐네.” 그릇을 닦다 말고 ',
    }[s.flags.freeFriday]) || '내가 접시를 하나 건네자 물기를 닦으며 '
    return intro + start + '물소리보다 작게 이름을 말했다.'
  }
  function firstLove(s) {
    const start = '어릴 때 좋아하던 애랑 짝이 되고 싶어서 키를 속인 얘기를 했다. '
    if (holiday(s) === 1) return start + '“그래서 짝 됐어?” “응. 근데 한 달 뒤에 자리를 바꿨어.” 웃음을 꾹 참던 {아이}이/가 내 손바닥을 쳤다. “선수 교체!”'
    if (holiday(s) === 2) {
      const photo = s.temper.detail
        ? '단체 사진을 한참 들여다보더니 내 운동화를 콕 짚었다. “뒤꿈치 떴다. 이러니까 들키지.”'
        : s.temper.social
          ? '단체 사진을 보던 {아이}이/가 벌떡 일어나 내 옆에 섰다. 뒤꿈치를 있는 대로 들고는 “우리도 한 장 찍자.”'
          : '둘이 앨범을 넘기는데 {아이}이/가 소리 내 웃었다. 단체 사진에서 나 혼자 까치발을 들고 있었다.'
      return start + '“그때 사진 없어?” ' + photo
    }
    const punch = holiday(s) === 0 && {
      show: '인형 둘을 나란히 세워 놓더니 한쪽 무릎을 굽혔다. “이렇게?” 고개를 끄덕이자 소파에 쓰러져 웃었다.',
      menu: '김밥 메뉴 뒷장에 내 이름까지 적더니 웃음을 터뜨렸다. “키 몇 센티로 해 드릴까요, 손님?”',
      clock: '깔깔대더니 시간표 한 칸을 채웠다. ‘내일 아침, 키 재기.’ “일어나자마자 재면 좀 더 큰 거 알아?”',
      list: '깔깔대던 {아이}이/가 내 앞으로 종이를 밀었다. ‘짝이 돼야 하는 이유 다섯 가지.’ “{나}, 그때 생각하면서 한번 써 봐.”',
    }[s.flags.freeFriday]
    return start + (punch || '깔깔대던 {아이}이/가 갑자기 진지해졌다. “그래서 키를 크게 말했어, 작게 말했어?”')
  }
  function draw(s) {
    return hasCell(s)
      ? '자리를 바꾼 날 {아이}한테 문자가 왔다. ‘실패. 요즘은 제비뽑기야.’ 집에 와서 얼마나 아까웠느냐고 물었더니 손가락 하나를 들었다. “딱 한 칸.”'
      : '자리를 바꾼 날 {아이}이/가 종이쪽지를 내밀었다. “실패. 요즘은 제비뽑기야.” 같이 웃다가 문득 궁금해졌다. 누구 옆에 앉고 싶었을까.'
  }
  return {
    title: (s) => current(s).title,
    askOff: (s) => ({
      list: '회사는 하루쯤 잊고 같이 놀까?',
      show: '두 시 공연에 내가 갈까?',
      menu: '금요일 점심을 예약할까?',
      clock: '네 시 빈칸을 내가 채울까?',
    }[which(s)]),
    text: (s) => '이번 금요일엔 {아이} 학교만 쉰다. {짝}도 나도 출근해야 한다. ' + current(s).ask,
    leave: (s) => { s.flags.freeFriday = which(s) },
    off, shift, photos, windowPhoto, water, firstLove, draw,
    later: (s) => saved(s).later,
    back: (s) => saved(s).back,
    half: (s) => '작년에 {짝}이랑/랑 반차를 나눠 쓴 날이 생각났다. {아이}이/가 그날의 ' +
      ({ show: '공연표', menu: '메뉴', clock: '시간표' }[s.flags.freeFriday] || '종이') + '를 다시 들고 왔다.',
  }
})()

// 간식을 사 주면 친구들이 좋아한다는 말에서, 아이가 생략한 이야기.
const sharedSnack = (() => {
  const scenes = {
    last: {
      title: '“너네 집 부자잖아”',
      text: '{아이} 용돈이 3일 만에 다 없어졌다. 편의점에서 반 애들 간식을 매일 사 줬단다. “너네 집 부자잖아” 하고 애들이 조른다고 한다. 사 주면 좋아한다고 말하는 {아이} 목소리가 작다. 어제 피구 할 때는 {아이}만 빼고 편을 짰단다.',
      listen: '“난 안 먹었어. 애들 피구 심판 보느라.” 안 사 주면 아무도 안 놀아 줄까 봐 그랬다며 결국 울었다. 다 울고 나서 아이스크림을 먹었다. 그건 내가 샀다. “내가 안 사 줘도 {나}은/는 놀아 주네.”',
      back: '간식을 안 사 주면 아무도 안 놀아 줄까 봐 울던 {아이}한테 친구가 놀러 오라고 전화를 했다.',
    },
    seat: {
      title: '“내 자리 좀 맡아 줘”',
      text: '편의점 창가에 애들 다섯이 앉아서 {아이}이/가 사 준 컵라면을 먹고 있다. 정작 {아이}은/는 혼자 서서 포크를 나눠 준다. “나도 자리 좀 맡아 달랬는데.” 이번 주 용돈은 그걸로 다 썼단다.',
      listen: '“한 입씩 먹어 보래. 다섯 입이면 많잖아.” 그럼 누구 옆에 앉고 싶었냐고 물었더니 한참 운동화 끈만 만졌다. “그냥 아무나.” 집에 와서 소파에 바짝 붙어 같이 아이스크림을 먹었다.',
      back: '컵라면을 사 주고도 혼자 서 있던 날, {아이}은/는 누구라도 좋으니 같이 앉고 싶다고 했다. 오늘은 먼저 놀러 오라는 전화가 왔다.',
    },
    coupon: {
      title: '아이스크림 도장이 열 개',
      text: '“나 인기 많아졌어. 편의점 갈 때 다들 나 찾아.” {아이}이/가 아이스크림 도장을 열 개나 모아 왔다. 그걸 다 네가 사 줬냐고 물으니 무료로 한 개 더 먹을 수 있다고만 한다.',
      listen: '“이걸로 먹으려고.” 공짜 쿠폰이 땀에 젖어 있다. “내가 그만 사 주면 애들이 나 안 찾으려나?” 내 돈으로 두 개 샀다. “이건 네가 진짜 먹고 싶은 날 써.” {아이}이/가 쿠폰을 내 지갑에 맡겼다.',
      back: '아이스크림 쿠폰을 내 지갑에 맡겼던 {아이}이/가 오늘은 친구 집에 초대를 받았다.',
    },
    change: {
      title: '백 원만 더 있으면 되는데',
      text: '계산대에서 {아이}이/가 동전을 세 번이나 센다. 뒤에서 애들 다섯이 기다리고 있다. “{나}, 백 원만.” 결국 자기 것만 내려놓는다. 어제도 그제도 이렇게 반 애들 과자를 사 줬단다.',
      listen: '“내 건 다음에 사면 되잖아.” 다음에는 누가 사 주느냐고 물었더니 “나” 하고 대답했다. 둘이 다시 가서 아까 내려놓은 과자를 샀다. 나도 하나 먹으라더니 봉지째 내 쪽으로 밀었다.',
      back: '자기 과자만 내려놓고 친구들 간식을 사 줬던 {아이}이/가 오늘은 친구 집에 초대를 받았다.',
    },
  }
  const key = ({ temper: t }) => t.sensitive ? (t.detail ? 'seat' : 'last') : t.fresh ? 'coupon' : 'change'
  const current = (s) => scenes[s.flags.snackFriend || key(s)] || scenes.last
  return {
    title: (s) => current(s).title,
    text: (s) => current(s).text,
    leave: (s) => { s.flags.snackFriend = key(s) },
    listen: (s) => current(s).listen,
    back: (s) => (scenes[s.flags.snackFriend] || scenes.last).back,
  }
})()

// 마지막 사진을 보고 주고받은 톡. 아이가 부탁한 일과 영상 통화에서 한 일이 맞물린다.
const supperChat = (() => {
  const rows = {
    spoon: [
      '수저 어디다 놓을까', '평소랑 똑같이 놓으면 되지', '아니 {나} 늦으면', '그 자리에 태블릿 놓게',
      '태블릿을 내 자리에 놓고 숟가락까지 내 쪽으로 돌려 준다. {아이}이/가 밥을 한 숟갈 뜨더니 화면에 바짝 갖다 댔다. “한입만 먹어 봐. 물이 좀 많았나 봐.”',
      '내 자리에 태블릿이 앉아 있었다. 숟가락 손잡이도 까만 화면 쪽으로 가 있었다. 내가 앉으려니 둘 다 치워야 했다.',
      '그날 내 자리를 지키던 태블릿이 이번엔 {아이} 자리에 있다.',
      '토요일에는 태블릿을 치우고 내 옆에 앉으란다. “숟가락 헷갈려.”',
    ],
    sound: [
      '밥솥에서 다 됐다고 했어', '벌써 밥을 했어?', '응 근데', '먹으라고는 안 해 주네',
      '“밥 먹자!” 조용한 회의실에서 나도 모르게 소리를 질렀다. {아이}이/가 “이제야 저녁 같다” 하며 밥을 떴다. 옆자리 직원도 김밥을 꺼냈다.',
      '마지막 톡은 녹음이었다. “밥 먹자.” 잠깐 있다가 “응.” 부르는 쪽도 대답하는 쪽도 {아이}였다.',
      '{아이}이/가 밥솥을 톡톡 두드린다. “얘는 내가 안 시키면 말도 안 해.”',
      '토요일엔 자기가 나를 부를 테니 “응” 하고 꼭 대답해 달란다. 두 번이나 다짐을 받았다.',
    ],
    rice: [
      '손등까지 물 부으랬잖아', '응 왜? 넘쳤어?', '그거 누구 손이야?', '밥이 지금 좀 죽 같아',
      '셋이서 카메라에 손을 대 봤다. 손이 제일 작은 {아이}이/가 웃는다. “내 손은 제일 작은데 왜 죽이 됐지?” 다음에는 종이컵으로 재 보기로 했다.',
      '밥 옆에 종이 한 장이 있었다. {아이} 손을 대고 그린 자국 위에 물이 어디까지 왔는지 파란 줄이 그어져 있었다.',
      '그 옆에 손 모양을 따라 그린 종이도 그대로다.',
      '내 차례에 쓸 종이컵을 하나 내민다. “손으로 재면 또 죽 돼.”',
    ],
    wait: [
      '천천히 와', '응 미안해 많이 배고파?', '아니', '천천히 오는데 몇 분 걸려?',
      '화면을 켜자마자 {아이}이/가 삼십 분짜리 타이머를 껐다. “이제 안 기다려도 되지?” 내 김밥이 몇 개 남았는지 세며 한입씩 같이 먹었다.',
      '태블릿에 초시계가 돌아가고 있었다. 두 시간 십칠 분. 내가 “금방”이라고 답한 뒤로 딱 그만큼 지났다.',
      '옆에 작은 글씨로 그날 기다린 시간이 적혀 있다. ‘2시간 17분.’',
      '무슨 요일인지 적고 나서 옆에 몇 시인지도 적으란다. 연필을 건네는데 그날 본 초시계가 생각났다.',
    ],
  }
  // 0~3은 그날의 톡, 4는 영상 통화다. 5~7은 늦은 날, 다음 식탁, 당번표에 이어지는 말이다.
  const kind = ({ temper: t }) => t.order ? (t.detail ? 'rice' : 'spoon') : t.social ? 'sound' : 'wait'
  const meal = (s) => rows[kind(s)]
  const label = '전에 내가 “금방 갈게” 해 놓고 밤 열 시가 넘어 온 날, 밥그릇에 붙여 놓은 ‘{나} 거’ 쪽지가 아직 냉장고에 있다.'
  return {
    lines(s) {
      const [a, b, c, d] = meal(s)
      return [['{아이}', a], ['나', b], ['{아이}', c], ['{아이}', d]]
    },
    video: (s) => '나는 회의실에서 김밥을, {짝}은/는 차에서 샌드위치를 먹었다. ' + meal(s)[4],
    late: (s) => '금방 간다고 해 놓고 집에 오니 밤 열 시가 넘었다. {아이}은/는 자고 있었다. ‘{나} 거’, ‘{다른부모} 거’. 냉장고에서 꺼낸 밥그릇 두 개에 쪽지가 붙어 있었다. ' + meal(s)[5],
    keep: (s) => { s.flags.supperLate = kind(s) },
    back: (s) => label + (rows[s.flags.supperLate] ? ' ' + rows[s.flags.supperLate][6] : ''),
    days: (s) => '내 이름 옆에는 월, 수, 금을 적고 자기 이름 옆에는 토요일 하나를 적었다. ' +
      (rows[s.flags.supperLate]?.[7] || '“나머지는?” “그날은 남은 거 먹자.” 냉장고를 열어 보니 말이 된다.'),
  }
})()

const storiesHo = (() => {
  const tale = (id, topic, more) => ({ id: 'ho-' + id, mine: true, chain: true, plain: true, topic, ...more })
  function comicBook(s) {
    const scene = [
      '첫 장에 손전등을 든 아이 둘이 있다. “얘들도 본부가 책상 밑이야?” “쉿. 비밀인데.”',
      '첫 장에서 반장이 칠판에 쓴 ‘장래 희망’을 통째로 떼어 낸다. “그게 떼어져?” “만화잖아.”',
      '선생님이 열심히 하라고 할 때마다 주인공이 연필을 깎는다. 세 번째 칸에는 지우개만 남았다.',
    ][pastChoice(s, 'ho-r-desk')]
    return '기다렸다는 듯이 공책을 꺼냈다. 같은 반 아이들이 주인공인 만화다. ' +
      (scene ? scene + ' ' : '') + '내가 다음 장을 넘길 때마다 내 얼굴부터 본다. 웃는지 보려고.'
  }
  const spring = [
    // ── 동네 ──
    tale('t-swing', '친구', {
      if: (s) => s.area === 1,
      place: 'playground', who: 'child', face: 'quiet', tone: 'awkward', light: 'day',
      title: '놀이터에 {아이} 혼자다',
      // 학원을 벌써 다니는 집도 있다.
      text: (s) =>
        '토요일 두 시에 놀러 나간 {아이}이/가 네 시가 되도록 놀이터에서 혼자 그네를 탄다. 같이 놀 애가 한 명도 안 왔다. 여기 대치동 애들은 이 시간에 다 학원에 가 있다. {아이}이/가 그네를 멈추고 ' +
        (lessonsOf(s) ? '말했다. “{나}, 나는 학원에 다녀도 놀 애가 없어.”' : '물었다. “{나}, 나도 학원에 다녀야 친구가 생겨?”'),
      pick: [
        { say: '옆 그네에 앉아서 내가 같이 논다', mark: '함께', fx: '신뢰+7 스트레스-4 체력-6', then: '누가 더 높이 올라가나 내기를 했다. 내가 어지러워서 먼저 내려왔다. {아이}이/가 “{나} 못 타네” 하고 배를 잡고 웃었다. 집에 갈 때는 친구 얘기를 한 번도 안 했다.', who: 'me', face: 'giggle' },
        { say: '학원 쉬는 시간에 떡볶이를 들고 가 보라고 한다', mark: '맡기기', fx: '친구+8 스스로+5 현금-1 스트레스+2', then: '{아이}이/가 떡볶이 컵 네 개를 들고 학원 건물 앞에 섰다. 네 시 반에 애들이 우르르 나왔다. 쉬는 시간은 10분이었는데 {아이}은/는 그사이에 이름 셋을 외워 왔다. 토요일에 만날 약속까지 잡았단다.', place: 'places:2', tag: '학원 건물 앞', who: 'friend', face: 'cheer' },
        { say: '놀이터 기둥에 “토요일 5시, 놀 사람” 하고 써 붙인다', mark: '규칙', fx: '스스로+6 친구+4 의욕+2 체력-3', then: '{아이}이/가 종이 맨 밑에 ‘늦게 와도 됨’이라고 덧붙였다. 다섯 시에는 아무도 안 왔다. 다섯 시 반에 학원 가방을 멘 애가 하나 와서 여기 맞냐고 물었다. {아이}이/가 뛰어나갔다.', who: 'child', face: 'proud' },
      ],
    }),
    tale('t-bus', '학원', {
      if: (s) => s.area === 2,
      place: 'academyDesk', who: 'child', face: 'startled', tone: 'call', alarm: 'phone', light: 'day',
      title: '남의 학원에 앉아 있다',
      text: '네 시면 목동 학교 앞에는 노란 학원 버스가 아홉 대 선다. {아이}은/는 반 애들이 타길래 집 쪽으로 가는 줄 알고 따라 탔다. 내려 보니 처음 보는 영어 학원이었다. 학원에서 전화가 왔다. “명단에 없는 학생이 맨 앞에서 제일 열심히 듣고 있어요.”',
      pick: [
        { say: '바로 데리러 간다', mark: '나서기', fx: '신뢰+6 체력-6 스트레스-3', then: '학원에 가 보니 {아이}이/가 이름표까지 달고 앉아 있었다. 선생님이 써 주신 거란다. 집에 오는 길에 왜 안 나왔냐고 물었다. “다들 아는 척하길래 나도 그랬지.” 둘이 걷다 말고 웃었다.', place: 'wayHome', who: 'me', face: 'giggle' },
        { say: '“온 김에 끝까지 듣고 와”', mark: '맡기기', fx: '영어+2 스스로+5 피로+4', then: '{아이}은/는 두 시간을 다 듣고 숙제까지 받아 왔다. 상담 실장님은 다음 달부터 다니라고 전화를 하셨다. {아이}은/는 숙제가 있는 줄 알았으면 안 탔을 거라고 한다.', place: 'door', who: 'child', face: 'sleepy' },
        { say: '기사님께 집 앞에 내려 달라고 부탁한다', mark: '묻기', fx: '스트레스-4 신뢰+4 스스로-3', then: '기사님이 {아이}을/를 옆자리에 태우고 동네를 다 도셨다. 단지마다 애들이 내리고 {아이}이/가 마지막이었다. “오늘 우리 버스 최고 손님이야.” 기사님이 창문을 내리고 손을 흔들어 주셨다.', place: 'gate', who: 'child', face: 'cheer' },
      ],
    }),
    tale('t-field', '학교', {
      if: (s) => s.area === 5,
      place: 'field', who: 'grandmaMe', face: 'cheer', tone: 'call', alarm: 'bell', light: 'day',
      title: '스피커에서 우리 집을 부른다',
      text: '동네 스피커에서 이장님 목소리가 나왔다. “{아이} 집, 운동회에 사람이 모자랍니다. 얼른 오이소.” {아이} 학교는 작아서 운동회에 온 동네가 다 나간다. 운동장에 가 보니 할머니들이 줄다리기 줄을 잡고 나만 기다리신다. {아이}은/는 창피하다고 얼굴을 가렸다.',
      pick: [
        { say: '할머니 팀에 들어가서 줄을 당긴다', mark: '함께', fx: '신뢰+6 스트레스-5 체력-9', then: '밭일하시는 할머니들은 정말 세다. 나는 줄에 매달려만 있었는데 우리 편이 이겼다. 상으로 양파를 한 자루씩 받았다. {아이}이/가 뛰어와서 “봤어? 제일 뒤가 우리 {나}이야/야!” 하고 애들한테 자랑했다.', face: 'cheer' },
        { say: '{아이} 이어달리기를 옆에서 같이 뛴다', mark: '밀기', fx: '의욕+8 신뢰+3 체력-6 피로+3', then: '전교생이 다 뛰는 이어달리기다. {아이}이/가 넘어졌다가 벌떡 일어났다. 나는 줄 밖에서 같이 뛰면서 소리를 질렀다. 꼴찌로 들어왔는데 할머니들이 일등보다 크게 박수를 쳐 주셨다.', who: 'me', face: 'proud' },
        { say: '밥하는 데로 가서 국을 푼다', mark: '기다리기', plain: true, fx: '신뢰+4 친구+4 체력-5', then: '국밥을 백 그릇쯤 펐다. {아이} 반 애들 이름을 그날 다 외웠다. 누구네 집에 강아지가 태어났는지까지 들었다. 다음 날부터 버스 정류장에서 다들 “국밥!” 하고 나한테 인사한다.', place: 'dinner', who: 'friend', face: 'giggle' },
      ],
    }),
    tale('t-sand', '놀이', {
      if: (s) => s.area === 6,
      place: 'living', who: 'child', face: 'focus', tone: 'awkward',
      title: '욕조에 모래가 반이다',
      text: '물이 안 내려가서 욕조를 봤더니 모래가 반쯤 차 있다. 해운대에는 봄마다 모래로 커다란 조각을 만드는 축제가 있다. {아이}은/는 거기 나갈 용을 만드는 중이란다. 학교가 끝나면 주머니에 모래를 담아서 매일 날랐다. 벌써 열흘째다.',
      pick: [
        { say: '양동이를 들고 바다로 같이 나간다', mark: '함께', fx: '신뢰+7 표현+2 체력-7', then: '욕조 모래를 다 퍼서 도로 바다에 갖다 놨다. 백사장에서 만드니 용이 {아이} 키만 해졌다. 지나가던 외국인이 사진을 찍어도 되냐고 물었다. {아이}은/는 용 옆에 서서 브이를 했다.', place: 'beach', who: 'me', face: 'cheer' },
        { say: '“완성하면 네가 다 치워” 하고 둔다', mark: '맡기기', fx: '스스로+7 표현+2 짜증+5', then: '우리 식구는 3일 동안 세면대에서 머리를 감았다. 용은 꼬리까지 다 만들었다. {아이}은/는 사진을 스무 장 찍고 나서 정말로 혼자 다 치웠다. 모래를 담은 봉지가 여덟 개였다.', face: 'proud' },
        { say: '배수구부터 뚫고 모래는 금지한다', mark: '규칙', fx: '꾸준+4 짜증-4 신뢰-4', then: '기사님이 배수구에서 모래를 한 바가지 꺼내셨다. {아이}은/는 옆에서 용 머리를 휴지에 싸서 들고 있었다. 저녁에 보니 용 머리가 책상 위에 있다. 그것까지 버리라고는 못 했다.', place: 'desk', face: 'quiet' },
      ],
    }),
    tale('t-flea', '돈', {
      if: (s) => s.area === 8 && !on(s, 'separate'),
      place: 'playground', tag: '평촌 중앙공원', who: 'child', face: 'proud', tone: 'awkward', light: 'day',
      title: '{짝} 시계를 천 원에 팔았다',
      text: '토요일에 평촌 중앙공원에 벼룩시장이 섰다. {아이}이/가 돗자리를 펴고 앉아서 한 시간 만에 9천 원을 벌었다. 그런데 {짝}이/가 첫 월급으로 산 시계도 천 원에 팔아 버렸다. 멈춰 있어서 안 쓰는 건 줄 알았단다. 산 사람은 아직 공원에 있을 거다.',
      pick: [
        { say: '{아이}이랑/랑 공원을 뛰어다니며 찾는다', mark: '함께', fx: '신뢰+6 체력-8 스트레스+2', then: '분수대 앞에서 시계를 찬 할아버지를 만났다. {아이}이/가 숨을 몰아쉬면서 다 말했더니 웃으면서 풀어 주셨다. 천 원은 끝까지 안 받으셨다. {짝}은/는 그날 바로 시계 약을 갈았다.', who: 'me', face: 'cheer' },
        { say: '{짝}한테 전화해서 사실대로 말하게 한다', mark: '밀기', fx: '스스로+8 짝신뢰+4 스트레스+5', then: '{아이}이/가 전화기를 두 손으로 잡고 말했다. 전화기 너머가 잠깐 조용하더니 {짝}이/가 물었다. “그거 천 원밖에 안 해?” 저녁에 {아이}은/는 번 돈 9천 원을 봉투에 담아 {다른부모} 베개 밑에 넣었다.', place: 'living', who: 'family', face: 'shy' },
        { say: '중고 시계를 사서 도로 넣어 둔다', mark: '돈', fx: '부부+3 현금-6 신뢰-3', then: '비슷한 시계를 6만 원에 구해서 서랍에 넣었다. {짝}은/는 2주 뒤에 시계를 차 보더니 말했다. “이거 왜 가지?” 멈춘 시계가 가니까 들킨 거다. {아이}이/가 제일 먼저 웃어 버렸다.', place: 'living', who: 'family', face: 'giggle' },
      ],
    }),
    tale('t-bread', '놀이', {
      if: (s) => s.area === 9 && !on(s, 'separate'),
      place: 'snack', tag: '줄 선 빵집', who: 'me', face: 'uneasy', tone: 'tired', light: 'day',
      title: '빵 스물네 개를 부탁받았다',
      text: '대전에 산다고 하면 다들 그 유명한 빵집 얘기부터 한다. 이번 주말에 {시댁}에 가는데 부탁받은 빵이 스물네 개다. {아이}이랑/랑 줄을 선 지 한 시간째인데 앞에 아직 마흔 명쯤 있다. {아이}이/가 물었다. “우리는 여기 사는데 왜 맨날 남의 빵만 사?”',
      pick: [
        { say: '한 개를 먼저 사서 {아이}부터 먹인다', mark: '나서기', fx: '신뢰+7 스트레스-5 현금-2', then: '{아이}은/는 빵집 앞 계단에 앉아서 뜨거운 빵을 호호 불어 먹었다. 가루를 입에 잔뜩 묻히고 말했다. “이래서 사 오라는 거구나.” 그러고는 줄을 한 번 더 서자고 했다.', place: 'snack', who: 'child', face: 'cheer' },
        { say: '“줄은 네가 맡아 봐” 하고 돈을 준다', mark: '맡기기', fx: '스스로+8 수학+1 피로+4', then: '{아이}이/가 스물네 개 값을 손바닥에 적어 가며 계산했다. 거스름돈도 백 원까지 맞았다. 뒤에 서 계시던 할머니가 똑똑하다고 하시자 {아이}은/는 빵 봉지를 머리 위로 들고 나왔다.', who: 'child', face: 'proud' },
        { say: '“올해는 못 사 가요” 하고 전화한다', mark: '규칙', fx: '체력+5 짜증-5 부부-3', then: '전화를 끊고 둘이 줄에서 나왔다. 남는 시간에 냇가에서 돌을 던지며 놀았다. {시댁}에 빈손으로 갔더니 다들 {아이} 얼굴보다 내 손부터 봤다. {아이}이/가 “빵은 제가 다 먹었어요” 하고 편을 들어 줬다.', place: 'river', who: 'me', face: 'giggle' },
      ],
    }),
    // ── 넉넉한 집 ──
    tale('r-desk', '가족', {
      if: (s) => !on(s, 'separate'),
      place: 'roomDay', who: 'child', face: 'uneasy', tone: 'awkward', alarm: 'bell', light: 'day',
      title: '{시댁}에서 보낸 책상',
      text: (s) => '현관에 어른 키만 한 상자가 왔다. ' + (s.family.diff === 0 ? '{시댁}에서 사 주신 180만 원짜리 책상이다.' : '{시댁}에서 사 주신 책상이다. 주문하실 때 제일 넓은 걸로 골랐다고 하셨다.') + ' 위에 ‘우리 집 첫 박사님께’라고 쓴 카드가 붙어 있다. 카드를 읽은 {아이}이/가 책상 밑으로 들어가서 안 나온다. “여기 앉으면 나 박사 해야 돼?”',
      pick: [
        { say: '나도 책상 밑으로 들어간다', thought: '옆에 앉으면 뭘 얘기할까?', mark: '함께', fx: '신뢰+8 스트레스-6 체력-4', then: '밑에 둘이 앉으니 무릎이 닿았다. “그럼 여기를 본부로 하자.” {아이}이/가 이불하고 손전등을 가져왔다. 그날 숙제는 책상 밑에서 했다. 위보다 밑이 더 넓다.', who: 'me', face: 'giggle' },
        { say: '“박사는 안 해도 돼” 하고 카드를 뗀다', thought: '카드가 없으면 좀 편해질까?', mark: '나서기', fx: '신뢰+6 의욕+3 부부-4', then: '{아이}이/가 책상 밑에서 나와 의자에 앉아 봤다. 빙글빙글 세 바퀴를 돌더니 마음에 든단다. {짝}은/는 부모님이 아시면 서운해하실 거라고 카드를 주워서 서랍에 넣었다.', face: 'home' },
        { say: '감사하다고 전화를 드리게 한다', thought: '잘 쓰겠다는 말만 해도 될까?', mark: '규칙', fx: '꾸준+5 부부+4 스트레스+6', then: (s) => {
          const pause = s.temper.candor
            ? '전화를 끊자마자 {아이}이/가 물었다. “나 방금 박사 한다고 한 거 아니지?”'
            : '전화를 끊은 {아이}이/가 한숨을 쉬었다.'
          return '“네, 열심히 할게요.” ' + pause + ' 책상에 앉아서 연필만 세 번 깎았다. 그날은 결국 거실 바닥에 엎드려 숙제를 했다.'
        }, place: 'living', face: 'quiet' },
      ],
    }),
    tale('r-treat', '친구', {
      if: (s) => s.family.diff !== 2,
      place: 'store', who: 'child', face: 'quiet', tone: 'listen', light: 'day',
      title: sharedSnack.title,
      text: sharedSnack.text,
      pick: [
        { say: '“한 번 안 사 줘 봐. 누가 남나 보자”', thought: '간식 없이도 같이 놀까?', mark: '맡기기', fx: '스스로+9 친구-3 스트레스+4', then: '다음 날 {아이}은/는 돈이 없다고 말했다. 넷이 가고 하나가 남았다. 남은 애가 가방에서 꽈배기를 꺼내 반으로 잘라 줬단다. {아이}은/는 그 얘기를 하면서 그 애 이름을 세 번 말했다.', place: 'classroom', who: 'friend', face: 'home' },
        { say: '애들을 집으로 불러 한 번 제대로 먹인다', thought: '집에서 같이 놀면 다를까?', mark: '돈', fx: '친구+7 현금-7 체력-6 스스로-2', then: '피자 네 판을 시켰다. 애들이 집을 구경하느라 바빴는데 한 명은 {아이} 그림만 들여다봤다. 다들 간 뒤에 {아이}이/가 말했다. “걔는 피자 안 줘도 또 올 것 같아.”', place: 'dinner', who: 'friend', face: 'cheer' },
        { say: '“너는 뭐 먹었어?” 하고 얘기를 더 듣는다', thought: '자기 몫은 챙겼을까?', mark: '묻기', fx: '신뢰+9 스트레스-5 체력-5', then: sharedSnack.listen, place: 'living', who: 'me', face: 'quiet' },
      ],
    }),
    // ── 맞벌이 집 ──
    tale('w-rice', '가족', {
      if: (s) => !on(s, 'separate'),
      place: 'office', who: 'meOnly', face: 'startled', tone: 'smile', alarm: 'chat', light: 'night',
      title: '메시지가 열한 통 와 있다',
      form: 'chat',
      lines: supperChat.lines,
      text: '저녁 회의가 끝났다. {아이}이/가 집 태블릿으로 보낸 톡이 열한 통. 랩을 씌운 밥그릇 세 개가 사진에 보인다. {짝}도 나도 아직 회사다.',
      pick: [
        // 택시를 잡아 서두른 건 아이가 해 놓은 밥을 같이 먹으려는 일이다.
        { say: '가방을 들고 택시를 잡는다', thought: '밥 식기 전에 갈 수 있을까?', mark: '나서기', plain: true, fx: '신뢰+9 현금-2 체력-5 짜증+2', then: '집에 오니 {아이}이/가 식탁에 엎드려 자고 있었다. 랩을 벗기니 밥이 아직 따뜻했다. 조금 질었는데 두 그릇을 먹었다. 눈을 비비며 일어난 {아이}이/가 “{나}은/는 진밥 좋아하는구나” 했다. 다음부터 우리 집 밥은 진밥이 됐다.', place: 'kitchenNight', who: 'child', face: 'sleepy', light: 'night' },
        { say: '셋이 영상 통화를 켜고 같이 먹는다', thought: '얼굴 보며 먹으면 좀 나을까?', mark: '함께', fx: '신뢰+5 부부+5 짜증-2 체력-3', then: supperChat.video, place: 'office', tag: '회의실', who: 'meOnly', face: 'giggle', tone: 'video', light: 'night' },
        // 여기서는 아이가 부모를 기다렸다. 부모가 기다려 주면 좋아하는 아이인지 알 수 없다.
        { say: '“먼저 먹어. 금방 갈게” 하고 답한다', thought: '금방 간다는 말, 지킬 수 있을까?', mark: '기다리기', plain: true, fx: '스스로+7 신뢰-5 스트레스+3', then: supperChat.late, place: 'kitchenNight', who: 'couple', face: 'quiet', tone: 'tired' },
      ],
    }),
    tale('w-reasons', '집', {
      if: (s) => !on(s, 'separate'),
      place: 'dinner', who: 'family', face: 'uneasy', tone: 'awkward', alarm: 'letter',
      title: freeFriday.title,
      text: freeFriday.text,
      pick: [
        { say: '내가 휴가를 낸다', thought: freeFriday.askOff, mark: '나서기', fx: '신뢰+8 부부+3 체력+3 짜증+5', then: freeFriday.off, place: 'living', who: 'me', face: 'cheer' },
        { say: '오전은 {짝}, 오후는 내가 맡는다', thought: '점심때 둘이 교대하면 어떨까?', mark: '규칙', fx: '부부+7 신뢰+4 체력-6', then: freeFriday.shift, place: 'door', who: 'family', face: 'giggle' },
        { say: '혼자 있게 하고 한 시간마다 사진을 받는다', thought: '사진만 봐도 안심이 될까?', mark: '맡기기', fx: '스스로+9 짜증-3 신뢰-3', then: freeFriday.photos, place: 'living', who: 'child', face: 'home' },
      ],
    }),
    // ── 빠듯한 집 ──
    tale('p-drone', '돈', {
      if: (s) => s.family.diff === 2,
      place: 'desk', who: 'child', face: 'quiet', tone: 'listen', alarm: 'letter',
      title: '‘희망 안 함’에 그린 동그라미',
      text: '방과 후 드론반 신청서가 왔다. 재료비까지 세 달에 21만 원이다. 이번 달 쓸 돈은 벌써 다 정해 놔서 뺄 데가 없다. {아이}은/는 나한테 묻지도 않고 ‘희망 안 함’에 동그라미를 쳐 놨다. “나 드론 별로 안 좋아해.” 그런데 책상 밑에 드론 그림이 세 장이나 있다.',
      pick: [
        { say: '동그라미를 지우고 ‘희망함’에 친다', mark: '돈', fx: '의욕+9 신뢰+6 과학+2 현금-21', then: '{아이}이/가 “진짜? 진짜로?”를 네 번 물었다. 그달에는 외식을 한 번도 못 했다. 첫날 드론이 천장에 부딪쳐서 날개가 부러졌다는데, {아이}은/는 그 얘기를 하는 내내 웃었다.', face: 'cheer' },
        { say: '학교에 지원받을 수 있는지 물어본다', mark: '정보', fx: '신뢰+5 의욕+6 현금-6 체력-5 짜증+3', then: '전화하는 게 부끄러워서 두 번을 망설였다. 담당 선생님은 재료비 6만 원만 내면 된다고 하셨다. “왜 이제 전화하셨어요. 자리 하나 남았어요.” {아이} 그림 세 장은 냉장고로 옮겼다.', place: 'fridge', who: 'me', face: 'home' },
        { say: '“지금은 못 해. 가을에는 꼭 하자”', mark: '규칙', fx: '스스로+5 신뢰+3 의욕-5 짜증+2', then: '“괜찮다니까.” {아이}은/는 그러면서 달력 9월에 작게 드론을 그려 넣었다. 나는 그날부터 커피값을 봉투에 모은다. 봉투에는 ‘드론’이라고 썼다.', place: 'fridge', face: 'shy' },
      ],
    }),
    tale('p-wash', '집', {
      if: (s) => !on(s, 'separate'),
      place: 'store', tag: '빨래방', who: 'family', face: 'home', tone: 'tired', light: 'night',
      title: '밤에 셋이 간 빨래방',
      text: (s) => '세탁기가 또 멈췄다. ' + (s.family.diff === 2 && s.현금 < 10 ? '고치는 데 9만 원이라 월급날까지는 못 고친다.' : '수리 기사님은 다음 주에나 오실 수 있단다.') + ' 밤 아홉 시에 셋이 이불을 이고 빨래방까지 걸었다. 빨래가 도는 40분 동안 할 게 없어서 나란히 앉아 있었다. {아이}이/가 돌아가는 이불을 보면서 말했다. “여기 좋다. 우리 맨날 오자.”',
      pick: [
        { say: '컵라면 두 개를 사서 셋이 나눠 먹는다', mark: '함께', fx: '신뢰+6 부부+5 현금-1 피로+3', then: '한 젓가락씩 돌아가며 먹었다. {짝}이/가 국물을 마시다가 {아이}한테 딱 걸렸다. 이불에서 뜨거운 김이 나는 걸 {아이}이/가 온몸에 둘렀다. 집에 오는 길에는 이불이 걸어 다니는 것 같았다.', who: 'family', face: 'giggle' },
        { say: '“세탁기 고치면 안 와도 돼” 하고 사과한다', mark: '묻기', fx: '신뢰+5 스트레스-3 체력-4', then: '{아이}이/가 이상하다는 얼굴로 나를 봤다. “왜 미안해? 셋이 앉아 있는 거 오랜만인데.” 나는 할 말이 없어서 동전만 하나 더 넣었다. 빨래는 벌써 다 말라 있었다.', who: 'me', face: 'quiet' },
        { say: '남은 이불은 집에서 밟아 빨자고 한다', mark: '아끼기', fx: '꾸준+4 현금+1 스트레스-4 체력-8', then: '다음 날 욕조에 남은 이불을 넣고 셋이 들어가 밟았다. {아이}이/가 노래를 틀고 {짝}이/가 춤을 추다 미끄러졌다. 물이 부엌까지 나왔다. 이불은 덜 빨렸는데 아무도 말을 안 했다.', place: 'living', who: 'family', face: 'cheer' },
      ],
    }),
  ]
  // 첫 봄에 겪은 일을 몇 달 뒤 아이가 다시 꺼낸다. 교육비 지원 안내문은 두 해 뒤에 돌아온다.
  // 앞 장의 실제 보기 번호를 남긴다. 화면에 섞여 나온 순서나 번역한 문장으로 짐작하지 않는다.
  function revisit(id, delay, topic, { before, text, ...scene }) {
    const first = spring.find((e) => e.id === 'ho-' + id)
    first.keepAnswer = true
    first.pick.forEach((p, i) => {
      p.next = 'ho-back-' + id + ':' + delay
      p.leave = (s) => {
        s.flags.springPick = i
        if (id === 'w-reasons') freeFriday.leave(s)
        if (id === 'w-rice' && i === 2) supperChat.keep(s)
        if (id === 'r-treat') sharedSnack.leave(s)
      }
    })
    return sequel(id, topic, {
      ...scene,
      text: (s) => {
        const index = pastChoice(s, first.id)
        const line = before[index < 0 ? s.flags.springPick : index]
        const intro = typeof line === 'function' ? line(s) : line
        return (intro ? intro + ' ' : id === 'w-reasons' ? '{아이}이/가 작년 봄에 썼던 종이 한 장을 가져왔다. ' : '') + text
      },
    })
  }
  function sequel(id, topic, { pick, ...scene }) {
    afterBook['ho-back-' + id] = pick.map((p) => p.after)
    return tale('back-' + id, topic, {
      ...scene,
      pick: pick.map(({ after, ...p }, i) => ({
        ...p,
        // 실제로 고른 보기만 고등학교 때 다시 떠올린다. 그 뒤의 한 줄이 다른 일에 밀려도 선택은 남는다.
        leave(s) {
          const first = s.flags.first
          if (!first || first.spring) return
          first.spring = [id, i]
          // 맡겼어도 아이에게는 있었던 일이다. 고등학교에서 기억하되 졸업 때 내가 고른 말로 보여 주지 않는다.
          if (moments.delegated()) first.springAuto = true
        },
      })),
    })
  }
  return spring.concat([
    // 초5 또는 초6 때 받은 교육비 지원 안내문(stories-a.js). 기한을 넘긴 집에는 다른 이야기를 들려준다.
    sequel('support', '친구', {
      place: 'desk', who: 'child', face: 'quiet', tone: 'listen',
      title: '구겨지지 않은 안내문',
      text(s) {
        const then = on(s, 'supportOnline')
          ? '“나 로봇반 다니고 싶어 했을 때, 집에서 신청하면 반 애들은 모른다고 했잖아.”'
          : on(s, 'supportLate')
            ? '“나 그때 가방에 넣어 뒀다가 날짜 놓쳤잖아. 걔도 그럴까 봐.”'
            : '“그때 나도 친구가 먼저 냈다길래 용기 낸 거잖아.”'
        return '이번엔 교육비 지원 안내문이 반듯하다. 옆자리 애가 이걸 내면 반 애들이 아느냐고 물었단다. ' + then
      },
      pick: [
        { say: '“걔한테 네 얘기를 해 줄 수 있겠어?”', mark: '묻기', fx: '신뢰+5 친구+4 스트레스+2', then: '{아이}은/는 한참 뒤에야 고개를 끄덕였다. 다음 날 그 애랑 매점에 다녀오면서 얘기를 했단다. “걔가 뭐래?” “그건 걔 얘기잖아.” 맞는 말이라 입을 다물었다.', face: 'shy',
          after: { atSchool: true, t: '매점에서 빵을 반씩 나눠 먹는 친구가 생겼단다. 무슨 빵이냐고만 물었다. 팥빵이란다.', place: 'door', who: 'child', face: 'home', run: 'talk' } },
        { say: '담임께 신청 방법을 반 단톡방에 올려 달라고 부탁한다', mark: '나서기', fx: '친구+3 체력-3 신뢰+4', then: '선생님은 누구 얘긴지 묻지 않고 바로 공지를 올려 주셨다. 한참 뒤 {아이}이/가 내 팔을 당겼다. “봐. 벌써 열한 명이 읽었어.”', place: 'chat', face: 'home',
          after: { t: (s) => inClassChat(s) ? '반 단톡방에 준비물 공지가 떴다. 이번엔 {아이}이/가 그 아래에 덧붙였다. ‘학교에서 빌릴 수도 있대.’' : '반 단톡방에 준비물 공지가 떴다. 내 휴대폰으로 읽던 {아이}이/가 옆자리 애한테 전화를 걸었다. “학교에서 빌릴 수도 있대.”', place: 'chat', who: 'child', face: 'proud', run: 'phone' } },
      ],
    }),
    revisit('r-desk', 10, '가족', {
      place: 'roomDay', who: 'child', face: 'quiet', tone: 'listen',
      title: '책상 밑에 쓴 약속',
      before: [
        '책상 밑에 들어가 보니 우리가 손전등을 켜고 숙제하던 자리에 ‘본부’라고 쓰여 있다.',
        '내가 떼 줬던 카드가 책상 밑에 붙어 있다. ‘박사님’에는 줄이 쫙 그어져 있다.',
        '“네, 열심히 할게요” 하고 전화를 끊은 날부터 거실 바닥에서만 숙제하던 {아이}이/가 오늘은 나를 책상 밑으로 부른다.',
      ],
      text: '책상 밑판에 연필로 쓴 글씨가 보인다. ‘여기서는 커서 뭐 할지 안 물어보기.’ 맨 아래에 내 서명란이 있다.',
      pick: [
        { say: '바로 서명하고 내 자리도 그린다', thought: '나도 여기서 좀 쉴까?', mark: '함께', fx: '신뢰+7 스트레스-5 체력-3', then: '이름을 쓰자마자 내 무릎 위로 방석이 떨어졌다. “여기서는 회사 얘기도 안 물어볼게.” 요새 퇴근할 때마다 내 얼굴이 어땠는지 처음 생각해 봤다.', who: 'me', face: 'shy',
          after: { t: '오늘은 내가 먼저 책상 밑에 들어갔다. 잠시 뒤 양말 신은 두 발이 쏙 들어왔다. 둘 다 아무것도 안 물어봤다.', place: 'roomDay', who: 'me', face: 'home', run: 'rest' } },
        { say: '“그럼 무슨 얘기부터 할까?”', thought: '요즘 제일 신나는 일이 뭘까?', mark: '묻기', fx: '표현+3 신뢰+4 꾸준-2', then: comicBook, face: 'proud',
          after: { t: '새로 그린 만화에 내가 나온다. 말풍선이 비어 있길래 왜냐고 물으니 독자가 직접 쓰는 거란다.', place: 'desk', who: 'child', face: 'giggle', run: 'write' } },
      ],
    }),
    revisit('r-treat', 6, '친구', {
      place: 'door', who: 'child', face: 'uneasy', tone: 'awkward',
      title: '오늘은 돈을 두고 간다',
      before: [
        '꽈배기를 반으로 잘라 줬던 그 애가 놀러 오라고 했단다.',
        '피자 먹던 날 그림만 들여다보던 그 애가 이번에는 자기 집으로 오라고 했단다.',
        sharedSnack.back,
      ],
      text: '신발까지 신은 {아이}이/가 지갑을 내 손에 쥐여 준다. “나 오늘은 빈손으로 가 볼까?”',
      pick: [
        { say: '지갑을 받아 서랍에 넣어 둔다', thought: '빈손으로도 마음이 편할까?', mark: '맡기기', fx: '스스로+7 친구+3 스트레스+2', then: '현관 앞에서 한참을 서성이다 나갔다. 두 시간 뒤에 전화가 왔다. “나 좀 더 놀아도 돼? 이 판만 이기고 갈게.” 한 판이 다섯 판이 됐다.', face: 'cheer',
          after: { t: '둘이 종이에 보드게임을 그려 왔다. 출발 칸 옆에 ‘꼴찌가 다음 판 먼저 하기’가 제일 큰 글씨로 적혀 있다.', place: 'desk', who: 'friend', face: 'focus', run: 'write' } },
        { say: '“네가 잘 접는 종이 개구리는 어때?”', mark: '함께', fx: '친구+6 표현+2 체력-4', then: '색종이를 펴고 현관 바닥에 같이 앉았다. 먼저 만든 두 마리를 들고 나가더니 금방 도로 뛰어왔다. “걔도 배우고 싶대. 색종이 더 줘.”', face: 'proud',
          after: { t: '우리 집 복도에 개구리 경주장이 생겼다. 내가 접은 건 자꾸 옆으로 뛰어서 오늘부터 심판이다.', place: 'living', who: 'friend', face: 'giggle', run: 'cheer' } },
      ],
    }),
    revisit('w-rice', 8, '가족', {
      // 저녁마다 어른이 있기로 한 세 달(m-sitter)에는 텅 빈 밥솥이 나오지 않는다.
      waits: (s) => supperPlans.care(s) && [0, 1].includes(pastChoice(s, 'm-sitter')),
      place: 'kitchenNight', who: 'child', face: 'quiet', tone: 'listen', light: 'night',
      title: '오늘은 밥을 안 했다',
      before: [
        '내가 진밥을 두 그릇이나 먹은 뒤로 목요일 저녁밥은 {아이} 담당이다.',
        '영상 통화로 저녁을 먹던 날처럼 밥그릇 앞에 태블릿 거치대가 놓여 있다.',
        supperChat.back,
      ],
      text: '밥솥 뚜껑을 여니 텅 비었다. “나도 한 번쯤은 밥 먹으라고 누가 불러 줬으면 좋겠어.”',
      pick: [
        { say: '방에 가 있으라고 하고 앞치마를 두른다', thought: '밥 냄새 맡으며 쉬게 할까?', mark: '나서기', fx: '신뢰+8 체력-6 스트레스-3', then: '밥이 다 됐다고 불렀는데 안 나온다. 한 번 더 부르니 그제야 뛰어나왔다. “한 번 더 듣고 싶어서.” 계란말이 한쪽이 다 탔다.', who: 'me', face: 'shy',
          after: { t: '저녁상을 차리는데 방문이 빼꼼 열린다. “오늘은 세 번 불러 주면 안 돼?” 밥을 푸다가 웃었다.', place: 'dinner', who: 'child', face: 'giggle', run: 'talk' } },
        { say: '서로 밥을 차려 줄 요일을 고른다', thought: '누가 먼저 불러 줄까?', mark: '규칙', fx: '꾸준+6 스스로+4 체력-3', then: supperChat.days, place: 'fridge', face: 'home',
          after: { t: '토요일 아침에 밥 먹으라는 소리에 깼다. 식빵 두 장 사이에 어제 남은 계란말이가 끼어 있다.', place: 'kitchen', who: 'child', face: 'proud', run: 'rest' } },
      ],
    }),
    revisit('w-reasons', 12, '집', {
      place: 'fridge', who: 'child', face: 'shy', tone: 'listen',
      title: '이번에는 같이 있어야 하는 이유',
      before: [
        freeFriday.back,
        freeFriday.half,
        freeFriday.windowPhoto,
      ],
      text: '뒷면에는 ‘같이 있어야 하는 이유’라고 적혀 있다. 딱 한 줄이다. ‘내일 내가 좋아하는 애 얘기 해 줄 거니까.’',
      pick: [
        { say: '내일 저녁 약속을 미룬다', thought: '둘만 있으면 이름을 말해 줄까?', mark: '기다리기', fx: '신뢰+7 짜증+3 스트레스-4', then: freeFriday.water, place: 'kitchen', who: 'me', face: 'shy',
          after: { t: '설거지할 때마다 {아이}이/가 물기를 닦으러 온다. 물을 잠그면 얘기도 멈춰서 요새는 그릇을 하나씩 헹군다.', place: 'kitchen', who: 'me', face: 'home', run: 'talk' } },
        { say: '“내 첫사랑 얘기도 들을래?”', thought: '내가 먼저 털어놓으면 어떨까?', mark: '웃기', fx: '표현+3 신뢰+4 짜증-3', then: freeFriday.firstLove, face: 'giggle',
          after: { t: freeFriday.draw, place: 'living', who: 'me', face: 'giggle', run: 'talk' } },
      ],
    }),
    revisit('p-drone', 3, '꿈', {
      months: [9, 10, 11], place: 'desk', who: 'child', face: 'focus', tone: 'listen',
      title: '드론을 날릴 사람',
      before: [
        '드론반 첫날부터 날개를 부러뜨렸던 {아이}이/가 가을 발표회 신청서를 받아 왔다.',
        '재료비만 내고 드론반에 다닐 수 있게 도와주신 선생님이 가을 발표회에 나가 보라고 하셨단다.',
        '달력에 작게 드론을 그려 둔 가을이 왔다. 커피값을 모은 봉투를 내밀자 {아이}이/가 웃는다. “이번엔 돈 안 든대.”',
      ],
      text: '학교에서 빌려주는 드론 한 대에 두 명씩 짝을 짓는다. “나는 조종하고 싶은데, 짝도 조종하고 싶대.”',
      pick: [
        { say: '“딱 한 번씩 번갈아 날리면 어때?”', mark: '규칙', fx: '친구+6 꾸준+4 의욕-2', then: '둘이 초시계를 들고 만났다. 시간을 똑같이 나눴더니 바닥에 내려놓고 조종기를 건네는 데 연습 시간을 다 썼다. 덕분에 둘 다 착륙 하나는 기가 막히게 잘한다.', place: 'field', who: 'friend', face: 'giggle',
          after: { t: '발표회에서 드론이 동그라미 한가운데 사뿐히 내려앉았다. 두 아이가 조종기부터 내려놓고 손뼉을 마주쳤다.', place: 'field', who: 'friend', face: 'cheer', run: 'cheer' } },
        { say: '“조종하는 사람 말고 또 누가 필요할까?”', mark: '맡기기', fx: '스스로+6 과학+2 스트레스+3', then: '한 명은 날리고 한 명은 화면을 보며 길을 알려 주기로 했단다. {아이}은/는 종이에 운동장을 그리고는 내 손에 지우개를 쥐여 줬다. “이게 드론이야. 출발!”', who: 'me', face: 'proud',
          after: { atSchool: true, t: '발표회 내내 {아이} 목소리가 운동장에 울렸다. “조금만 더 왼쪽!” 조종하던 짝이 그대로 따라갔다.', place: 'field', who: 'child', face: 'focus', run: 'talk' } },
      ],
    }),
    revisit('p-wash', 7, '집', {
      atSchool: true,
      place: 'living', who: 'child', face: 'shy', tone: 'listen',
      title: '타이머에 찍힌 40분',
      before: [
        '빨래방에서 컵라면을 나눠 먹던 날 사진을 {아이}이/가 꺼내 왔다.',
        '빨래방에 가서 미안하다고 했던 날, {아이}이/가 쓴 일기를 다시 읽었다.',
        '욕조에서 이불을 밟을 때 틀었던 노래가 거실에서 흘러나온다.',
      ],
      text: '“빨래할 땐 40분이나 나랑 놀았잖아.” {아이}이/가 부엌 타이머를 맞추더니 내 쪽으로 밀었다. 저녁 설거지가 산더미다.',
      pick: [
        { say: '고무장갑을 벗고 시작 버튼을 누른다', mark: '함께', fx: '신뢰+7 스트레스-5 체력-5', then: '양말 두 짝을 말아 공을 만들고 빨래 바구니에 던졌다. 나도 모르게 점수를 세다가 타이머가 울렸다. 한 골 차로 지고 있었다. 5분만 더 하자고 한 건 나였다.', who: 'me', face: 'cheer',
          after: { t: '빨래 바구니에 ‘우리 집 농구단’이라고 쓴 종이가 붙었다. 그 밑에 내 이름과 지난 경기 점수도 있다.', place: 'living', who: 'child', face: 'proud', run: 'write' } },
        { say: '설거지를 같이 끝내고 40분을 비운다', mark: '규칙', fx: '스스로+5 꾸준+4 피로+3', then: '내가 그릇을 닦고 {아이}이/가 헹궜다. 그동안 학교에서 있었던 얘기를 다 들었다. 이제 뭐 하고 놀까 물으니 수건으로 손을 닦으며 말했다. “벌써 놀았는데?”', place: 'kitchen', who: 'me', face: 'home',
          after: { t: '싱크대 앞에 작은 발판이 생겼다. {아이}이/가 그 위에 올라서더니 오늘은 자기가 설거지할 테니 내 얘기를 하란다.', place: 'kitchen', who: 'me', face: 'home', run: 'talk' } },
      ],
    }),
  ])
})()
// 4~6월 중에 한 번씩. 4월에만 가능한 동네 이야기도 6월에 이미 봤는지 확인해야 한다.
// 앞 회차의 아이가 있는 집은 3월에 그 집만의 이야기(n-, y-)를 벌써 겪었으므로 하나만 더 온다.
function homeTale(s, taken = [], may = () => true) {
  const at = s.turn - START
  if (at < 1 || at > 3) return ''
  const mine = [storiesHo.filter((e) => e.id.startsWith('ho-t-')), storiesHo.filter((e) => /^ho-[rwp]-/.test(e.id)).concat(storyOf('a-support') || [])]
  // 동네 목록은 달에 따라 줄이지 않는다. 이번 달에 올 수 있는지는 뽑을 때만 거른다.
  mine[0].push(...storiesZ.filter((e) => e.from && /s\.area === \d/.test(String(e.if)) && turnOf(e.from) <= s.turn))
  const came = (list) => list.some((e) => s.seen[e.id] != null || taken.includes(e.id)),
    order = roll(s, 'home/first', 0) < 0.5 ? [0, 1] : [1, 0],
    left = order.filter((k) => !came(mine[k]))
  if (left.length < 2 && (at === 1 || s.elder)) return ''
  for (const k of left) {
    if (k === 0 && roll(s, 'home/local', 0) >= 0.46) continue
    const ready = mine[k].filter((e) => (!e.months || e.months.includes(month(s))) && !affairHushes(s, e) && fits(s, e) && may(e)),
      // 앞에 키운 아이와 겪은 이야기는 못 본 것이 없을 때만 온다.
      fresh = ready.filter((e) => !s.flags.met?.includes(e.id)),
      // 동네에서 할 일을 이미 다 겪었으면 다른 아이의 하루에 자리를 내준다.
      list = fresh.length || k === 0 ? fresh : ready,
      usual = list.filter((e) => e.id === 'a-support' || e.id.startsWith('ho-' + 'rwp'[s.family.diff] + '-')),
      pool = usual.length && roll(s, 'home/usual', 0) < 0.3 ? usual : list
    if (pool.length) return pickOne(s, 'home/tale' + k, pool, 0).id
  }
  return ''
}
Object.assign(afterBook, {
  'ho-t-swing': [
    { w: 4, t: '토요일마다 그네 내기를 하는 게 버릇이 됐다. 오늘은 옆에서 보던 애 둘이 자기들도 끼워 달라고 했다. 나는 심판이 됐다.', place: 'playground', who: 'friend', face: 'cheer', run: 'cheer' },
    { w: 4, t: '학원 앞에서 떡볶이를 나눠 먹은 애 셋이 우리 집 벨을 눌렀다. 이번에는 걔네가 떡볶이를 사 왔다.', place: 'door', who: 'friend', face: 'cheer', run: 'talk' },
    { w: 4, t: '놀이터에 붙여 둔 종이에 이름이 일곱 개로 늘었다. 맨 밑에 누가 ‘나도 됨?’이라고 써 놨다. {아이}이/가 동그라미를 쳤다.', place: 'playground', who: 'child', face: 'proud', run: 'write' },
  ],
  'ho-t-bus': [
    { w: 4, atSchool: true, t: '{아이}은/는 그 영어 학원 이름표를 책가방에 아직 달고 다닌다. 반 애들이 언제부터 다니냐고 물으면 한 번 다녔다고 한단다.', place: 'gate', who: 'child', face: 'giggle', run: 'walk' },
    { w: 4, t: '그날 받아 온 영어 숙제를 {아이}이/가 다 했다. 낼 데도 없는데 아까워서 했단다. 냉장고에 붙여 줬다.', place: 'fridge', who: 'child', face: 'proud', run: 'write' },
    { w: 4, t: '노란 버스가 우리 앞에서 빵빵 했다. 그때 그 기사님이다. {아이}이/가 손을 흔드니 “손님, 오늘은 안 타요?” 하신다.', place: 'gate', who: 'me', face: 'cheer', run: 'talk' },
  ],
  'ho-t-field': [
    { w: 5, t: '운동회에서 받은 양파를 아직 먹는다. 양파국, 양파전, 양파볶음이다. {아이}이/가 내년에는 져 달라고 한다.', place: 'dinner', who: 'me', face: 'giggle', run: 'rest' },
    { w: 5, t: '{아이}이/가 저녁마다 마을 길을 한 바퀴 뛴다. 내년 이어달리기에서는 안 넘어지겠단다. 할머니들이 대문 앞에서 박수를 쳐 주신다.', place: 'wayHome', who: 'child', face: 'proud', run: 'walk' },
    { w: 5, t: '국밥 풀 때 얘기한 집에서 강아지가 눈을 떴다고 연락이 왔다. {아이}이/가 신발도 제대로 안 신고 뛰어나갔다.', place: 'door', who: 'child', face: 'cheer', run: 'walk' },
  ],
  'ho-t-sand': [
    { w: 5, t: '{아이}이/가 만든 모래 용 사진이 모르는 외국인 계정에 올라와 있다. ‘부산에서 만난 꼬마 예술가’란다. {아이}이/가 꼬마는 빼 달라고 한다.', place: 'living', who: 'child', face: 'proud', run: 'phone' },
    { w: 5, t: '욕조는 깨끗해졌는데 {아이} 바지 주머니에서는 아직도 모래가 나온다. 세탁기를 돌릴 때마다 바닷가 냄새가 난다.', place: 'living', who: 'me', face: 'giggle', run: 'rest' },
    { w: 5, t: '책상 위의 용 머리가 다 말라서 부서졌다. {아이}이/가 가루를 작은 병에 담았다. 병에 ‘용’이라고 써 붙였다.', place: 'desk', who: 'child', face: 'quiet', run: 'write' },
  ],
  'ho-t-flea': [
    { w: 5, t: '{짝}이/가 건전지를 갈아 끼운 시계를 매일 차고 다닌다. 회사에서 누가 물으면 천 원짜리라고 자랑한단다.', place: 'door', who: 'partner', face: 'proud', run: 'walk' },
    { w: 5, t: '{짝}이/가 베개 밑에서 나온 9천 원으로 {아이}한테 치킨을 사 줬다. 모자라는 돈은 자기가 냈다. 시계 얘기는 이제 웃으면서 한다.', place: 'dinner', who: 'family', face: 'cheer', run: 'rest' },
    { w: 5, t: '길에서 웬 할아버지가 {아이}한테 손목을 내미셨다. “천 원에 산 시계, 건전지만 갈았더니 아주 잘 가.” {짝}은/는 돌려 달라는 말을 못 했다.', place: 'street', who: 'family', face: 'startled', run: 'talk' },
  ],
  'ho-t-bread': [
    { w: 5, t: '{아이}이/가 그 빵집 앞을 지나다가 줄 선 사람들을 보고 말했다. “아저씨, 뜨거울 때 드세요. 그게 제일 맛있어요.” 여기 사는 사람 같았다.', place: 'street', who: 'child', face: 'proud', run: 'talk' },
    { w: 5, t: '{시댁}에서 전화가 왔다. 빵 심부름을 한 {아이}한테 용돈을 보내셨단다. {아이}은/는 다음에는 서른 개도 살 수 있다고 큰소리를 쳤다.', place: 'living', who: 'child', face: 'cheer', run: 'phone' },
    { w: 5, t: '냇가에서 주워 온 돌이 신발장 위에 다섯 개 있다. {아이}이/가 그날이 빵보다 좋았다고 한다.', place: 'door', who: 'child', face: 'home', run: 'rest' },
  ],
  'ho-r-desk': [
    { w: 5, t: '{시댁}에서 책상 사진을 보내 달라고 하셨다. 책상 밑에서 손전등을 들고 웃는 {아이}을/를 찍어 보냈다. 답장은 ‘거기 넓니?’였다.', place: 'roomDay', who: 'child', face: 'giggle', run: 'rest' },
    { w: 5, t: '{아이}이/가 서랍에서 그 카드를 찾아냈다. ‘박사님’에 줄을 긋고 ‘{아이}한테’라고 고쳐서 책상에 도로 붙여 놨다.', place: 'desk', who: 'child', face: 'proud', run: 'write' },
    { w: 5, t: '새 책상에는 문제집만 쌓여 있고 {아이}은/는 여전히 거실 바닥에서 숙제를 한다. 주말에 책상을 거실로 옮겨 볼까 한다.', place: 'living', who: 'child', face: 'focus', run: 'write' },
  ],
  'ho-r-treat': [
    { w: 5, t: '꽈배기를 나눠 준 그 애가 우리 집에 왔다. 이번에는 {아이}이/가 제 식빵을 반으로 잘라 줬다. 비싼 과자는 둘 다 안 찾는다.', place: 'kitchen', who: 'friend', face: 'cheer', run: 'talk' },
    { w: 5, t: '그림만 보고 있던 그 애가 정말로 또 왔다. 피자는 없었는데 둘이 저녁때까지 그림을 그렸다.', place: 'desk', who: 'friend', face: 'focus', run: 'write' },
    { w: 5, t: '{아이}이/가 용돈 받은 날 아이스크림을 두 개 사 왔다. 하나는 내 거란다. “사 달라고 안 한 사람한테 사 주는 거야.”', place: 'living', who: 'me', face: 'home', run: 'rest' },
  ],
  'ho-w-rice': [
    { w: 5, t: '{아이}이/가 목요일마다 밥을 한다. 여전히 질다. {짝}이/가 된밥이 좋다고 했다가 나한테 발을 밟혔다.', place: 'dinner', who: 'family', face: 'giggle', run: 'rest' },
    { w: 5, t: '늦는 날이면 {아이}이/가 먼저 영상 통화를 건다. 오늘은 태블릿 앞에 숟가락까지 놓아 줬다. 회의실에서 “잘 먹겠습니다” 하고 말해 버렸다.', place: 'office', who: 'meOnly', face: 'giggle', run: 'phone' },
    { w: 5, t: '오늘은 여섯 시에 퇴근했다. {아이}이/가 시계를 보더니 “금방이라고 안 했는데 금방 왔네” 했다. 셋이 따뜻한 밥을 먹었다.', place: 'dinner', who: 'family', face: 'cheer', run: 'rest' },
  ],
  'ho-w-reasons': [
    { w: 5, t: freeFriday.later, place: 'fridge', who: 'child', face: 'shy', run: 'write' },
    { w: 5, t: '설거지하는 {짝} 옆에서 내가 행주를 집었더니 {아이}이/가 “선수 교체!” 하고 끼어들었다. 오늘은 우리 둘이 손뼉을 쳤다.', place: 'kitchen', who: 'family', face: 'giggle', run: 'talk' },
    { w: 5, t: '{짝}이/가 휴대폰 첫 화면을 바꿨다. 혼자 있던 날 {아이}이/가 보낸 창밖 사진이다. 요즘은 둘 가운데 하나는 여섯 시에 나온다.', place: 'living', who: 'partner', face: 'home', run: 'phone' },
  ],
  'ho-p-drone': [
    { w: 5, atSchool: true, t: '드론반 발표 날 {아이} 드론이 운동장을 한 바퀴 돌았다. 부러진 날개에는 반창고가 감겨 있었다. 나는 외식을 세 번 한 것보다 배가 불렀다.', place: 'field', who: 'child', face: 'proud', run: 'cheer' },
    { w: 5, atSchool: true, t: '드론반에서 {아이}이/가 우리 집을 찍어 왔다. 하늘에서 보니 빨래가 널려 있다. 내 양말까지 보인다.', place: 'living', who: 'me', face: 'giggle', run: 'phone' },
    { w: 5, t: '‘드론’ 봉투에 만 원이 더 들어 있다. 내가 넣은 적이 없는 돈이다. 물어보니 {아이}이/가 물만 마시고 있다.', place: 'fridge', who: 'child', face: 'shy', run: 'rest' },
  ],
  'ho-p-wash': [
    { w: 5, t: '세탁기를 고쳤다. {아이}이/가 제일 서운해한다. 한 달에 한 번은 그냥 빨래방에 가기로 했다. 이불은 핑계다.', place: 'living', who: 'family', face: 'home', run: 'rest' },
    { w: 5, atSchool: true, t: '{아이}이/가 일기에 빨래방 얘기를 썼다. 선생님이 ‘선생님도 가 보고 싶네요’라고 적어 주셨다. 그날 미안하다고 한 게 좀 우습다.', place: 'desk', who: 'child', face: 'proud', run: 'write' },
    { w: 5, t: '이제 {아이}은/는 이불 빨래하는 날을 기다린다. 발 닦고 노래까지 골라 놨다. {짝}은/는 허리에 파스를 붙이고 들어간다.', place: 'living', who: 'family', face: 'giggle', run: 'cheer' },
  ],

  // ── 초5 겨울의 소소한 하루(stories-s.js)가 이듬해 봄에 돌아온다 ──
  's-overdue': [
    {
      w: 11, t: '도서관에서 또 문자가 왔다. 책이 늦은 줄 알고 놀랐는데 {아이}이/가 신청한 3권이 들어왔단다. {아이}은/는 저녁밥을 두고 뛰어나갔다.', place: 'library', who: 'child', face: 'cheer', run: 'walk',
      miss: { t: '도서관에서 {아이}이/가 그 책을 또 빌려 왔다. 맨 끝 두 쪽을 읽는 동안 가만히 기다렸다. 책을 덮은 {아이}이/가 말했다. “아, 이래서 2권이 있구나.”', face: 'home' },
    },
    { w: 11, t: '우리 식구가 다시 책을 빌릴 수 있게 됐다. {아이}이/가 제일 먼저 내 책을 골라 왔다. 날짜는 자기가 챙기겠단다.', place: 'library', who: 'me', face: 'proud', run: 'talk' },
    { w: 11, t: '사서 선생님이 {아이}한테 책 꽂는 일을 맡기셨다. 책을 3주나 안 내던 애가 이제 남이 늦은 책을 세고 있다.', place: 'library', who: 'child', face: 'focus', run: 'write' },
  ],
  's-ramen': [
    { w: 11, t: '늦게 퇴근했더니 냄비에 쪽지가 붙어 있다. ‘이번에는 물 조금 넣었음. 그동안 싱거웠다며?’ {아이}이/가 언제 알았는지 모르겠다.', place: 'kitchenNight', who: 'meOnly', face: 'startled', run: 'rest', emote: '♥' },
    {
      w: 11, t: '{아이}이/가 라면에 파를 넣었다. 가위로 잘라서 길이가 다 다르다. 오늘은 내가 국물에 밥까지 말아 먹었다.', place: 'dinner', who: 'me', face: 'cheer', run: 'rest',
      miss: { t: '{아이}이/가 라면 냄비를 내려놓자마자 고맙다고 했다. 한 젓가락을 먹고 나니 물었다. “그 말 말고, 오늘은 물 맞아?” 이번엔 진짜 딱 맞았다.', face: 'home' },
    },
    { w: 11, t: '저녁에 와 보니 식탁에 주먹밥이 네 개 있다. 불을 안 쓰는 걸로 {아이}이/가 혼자 찾아서 만들었단다. 안에 참치도 들었다.', place: 'kitchen', who: 'child', face: 'proud', run: 'talk' },
  ],
  's-gacha': [
    {
      w: 11, t: '문방구 뽑기에서 나온 개구리들로 {아이}이/가 {친구} 생일 목걸이를 만들었다. {친구}이/가 고양이보다 좋다고 했단다.', place: 'desk', who: 'child', face: 'proud', run: 'write',
      slip: { w: 11, t: '창틀에 세워 둔 개구리 열한 마리로 {아이}이/가 {친구} 생일 목걸이를 만들었다. {친구}이/가 고양이보다 좋다고 했단다.', place: 'desk', who: 'child', face: 'proud', run: 'write' },
    },
    {
      w: 11, t: '{아이}이/가 {친구}한테 뽑기 확률을 설명해 주고 있다. 종이에 동그라미를 여덟 개 그렸다. 설명을 듣고 나서 둘이 뽑으러 나갔다.', place: 'desk', who: 'friend', face: 'focus', run: 'write',
      miss: { t: '문방구 앞에서 {아이}이/가 내 소매를 잡았다. “말하지 마. 나 지금 세는 중이야.” 누가 뽑든 개구리가 나오면 손가락을 하나씩 접는다.', face: 'focus', who: 'child', place: 'places:2', run: 'talk' },
    },
    { w: 11, t: '{아이}이/가 봉투에 모은 돈으로 고양이 열쇠고리를 그냥 샀다. 문방구에서 따로 팔고 있었단다. 3천 원이다. 뽑기에 쓴 돈보다 싸다.', place: 'places:2', who: 'child', face: 'startled', run: 'talk' },
  ],
  's-order': [
    {
      w: 11, t: '저녁이 늦어서 미안하다고 전화했더니 {아이}이/가 벌써 치킨을 시켜 놨단다. 이번에는 종이도 안 보고, 양념인지 후라이드인지도 말했다.', place: 'door', who: 'child', face: 'proud', run: 'phone',
      miss: { t: '“여보세요.” {아이}이/가 치킨집에 전화를 걸고 나를 쳐다봤다. 이번엔 내가 입 모양으로만 ‘반반’ 했다. 전화를 끊자마자 둘이 손뼉을 마주쳤다.', face: 'proud', who: 'child', place: 'living', run: 'phone' },
    },
    {
      w: 11, t: '치킨집 사장님이 이제 {아이} 목소리를 아신다. “오늘도 반반이지?” 하셨단다. {아이}이/가 우리 집 주문 담당이 됐다.', place: 'living', who: 'child', face: 'cheer', run: 'phone',
      miss: { t: '방문이 닫히더니 안에서 “양념 반, 후라이드 반이요!” 하는 소리가 들렸다. 치킨집 사장님이 한 번에 알아들으셨단다. 나도 거실에서 다 들었다.', face: 'proud' },
    },
    { w: 11, t: '치킨을 시키려는데 {아이}이/가 전화기를 먼저 집었다. 주머니에서 그때 접어 둔 종이가 나왔다. 첫 줄 ‘여보세요’만 보고 나머지는 외워서 했다.', place: 'living', who: 'child', face: 'proud', run: 'phone' },
  ],
  's-spelling': [
    { w: 11, t: '냉장고에 새 쪽지가 붙었다. ‘{나} 힘들면 쉬어’. 이번에는 틀린 글자가 없다. 다 쓰고 사전을 찾아봤단다.', place: 'fridge', who: 'me', face: 'cheer', run: 'rest', emote: '♥' },
    {
      w: 11, t: '냉장고에 다시 쪽지가 붙었다. ‘{나} 감기 조심. 맞춤법 확인했음.’ 이번에는 빨간 펜 대신 하트를 하나 그려 줬다.', place: 'fridge', who: 'me', face: 'giggle', run: 'write', emote: '♥',
      miss: { t: '냉장고에는 아직도 쪽지가 안 붙는다. 대신 {아이}이/가 내 주머니에 사탕을 하나 넣어 줬다. “목 아프면 먹어.” 이번에는 고맙다는 말만 했다.', face: 'quiet' },
    },
    {
      // 방학 동안 다섯 주가 지나도 개학 뒤 한두 주는 수업에서 다시 만날 기회를 둔다.
      w: 11, keep: 9, t: '학교에서 ‘낫다’와 ‘낳다’를 가려 쓰는 문제가 나왔는데 {아이}이/가 바로 맞혔단다. 이유를 묻는 선생님께는 집안일이라고 했단다.', place: 'classroom', who: 'child', face: 'proud', run: 'write',
      miss: { t: '냉장고에 하트가 하나 더 붙었다. 내가 그 밑에 조그맣게 ‘덕분에 나았어’라고 썼다. 이튿날 보니 내 글씨 주위에도 하트가 그려져 있다.', face: 'home', who: 'me', place: 'fridge', run: 'write' },
    },
  ],
})
