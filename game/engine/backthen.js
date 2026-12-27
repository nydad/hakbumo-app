'use strict'
// 처음 만났을 때와 견주기, 그리고 우리 둘을 챙긴 계절에 짝이 맡아 주는 집안일 하나.
// 계절이 열리는 달에 한 번만 정해서 s.flags.back 에 적어 두고, 계절 화면은 그것을 읽기만 한다.
//   backThen.open(s)   달이 열릴 때(issueMonth). 첫 봄의 실력도 여기서 적어 둔다
//   backThen.row(s)    이번 계절 결과에 붙일 줄 { kind, label, text, from, to, fx }. 없으면 null
//   backThen.exam(s, slip)  시험지를 다 본 자리에 붙일 한 줄. 한 학년에 한 번쯤
const backThen = (() => {
  // 부부가 같이 지낸 세 달 뒤. offer 는 짝이 하는 말, 뒤에 흐르는 줄은 afterBook.favor 의 같은 자리다.
  const favors = [
    { name: '재활용 내놓기', offer: '“재활용은 이번 달부터 내가 내놓을게. 금요일 밤에는 그냥 누워 있어.”' },
    { name: '토요일 아침밥', offer: '“토요일 아침밥은 내가 할게. 열 시까지 자.”' },
    { name: '밤에 데리러 가기', offer: '“학원 끝날 때 {아이} 데리러 가는 거, 금요일은 내가 갈게.”', if: (s) => stage(s) > 0 && lessonCount(s.board) > 0 && !inDorm(s) },
    { name: '장보기', offer: '“이번 달 장은 내가 볼게. 살 거만 적어 줘.”' },
    { name: '학교 알림 챙기기', offer: '“학교 앱에 올라오는 거 나도 볼게. 준비물은 내가 챙긴다.”', if: (s) => year(s) < 9 && !inDorm(s) },
    { name: '할머니께 전화', offer: '“할머니께 드리는 안부 전화는 이번 달에 내가 할게.”' },
    { name: '저녁 설거지', offer: '“저녁 설거지는 내가 할게. 앉아서 귤이나 먹어.”', if: (s) => [11, 12, 1, 2].includes(month(s)) },
    { name: '화장실 청소', offer: '“화장실 청소는 내가 한다. 당신이 하면 허리 아프잖아.”' },
  ]
  // forms 는 같은 일을 다른 날의 모습으로 적은 꼴이다. 앞의 판에서 본 꼴은 뒤로 미룬다(course.js 의 lineForm).
  afterBook.favor = [
    { t: '금요일 밤에 재활용 상자가 벌써 비어 있었다. {짝}이/가 퇴근하면서 다 내놨다고 했다. 나는 그 시간에 드라마를 한 편 봤다.', place: 'living', who: 'meOnly', face: 'home', run: 'rest', light: 'night', forms: [
      { t: '금요일 밤에 {짝}이/가 재활용 봉투를 세 개 들고 나갔다. 20분이 지나도 안 와서 내다보니 남의 집 상자까지 납작하게 접고 있었다.' },
      { t: '재활용을 내놓고 온 {짝} 손에 멀쩡한 빨래 바구니가 들려 있다. 누가 버린 건데 아깝더란다. 버리러 나간 사람이 하나를 도로 가져왔다.' },
      { t: '플라스틱 통마다 상표가 깨끗하게 떼어져 있다. {짝}이/가 드라이기를 들고 하나씩 뗐단다. 금요일 밤마다 식탁에서 그러고 있다.' },
      { t: '금요일 밤 열 시에 벌떡 일어났다가 도로 누웠다. 재활용은 이제 {짝}이/가 내놓는다. 몸이 아직 그 시간을 기억한다.' },
    ] },
    { t: '토요일에 눈을 뜨니 열 시였다. {짝}이/가 {아이}한테 볶음밥을 해 먹였다고 한다. 프라이팬에 밥이 반은 눌어붙어 있었는데 못 본 척했다.', place: 'kitchen', who: 'family', face: 'home', run: 'rest', light: 'day', forms: [
      { t: '토요일 아침에 {짝}이/가 달걀을 여덟 개나 삶아 놨다. 몇 분을 삶는지 몰라서 두 개씩 따로 했단다. 네 번째 냄비 것이 제일 맛있었다.' },
      { t: '토요일 열 시에 나가 보니 식탁에 미역국이 있다. {짝}이/가 마른미역을 한 봉지 다 불려서 냄비가 세 개다. 월요일까지 그걸 먹었다.' },
      { t: '토요일 아침에 {아이}이/가 안방 문을 열고 작게 말했다. “{나}, 더 자. {다른부모}이/가 뭘 태웠는데 지금 창문 열었어.” 시키는 대로 더 잤다.' },
      { t: '토요일 아침은 {짝}이/가 하는 토스트다. 식빵 귀퉁이를 다 잘라 냈길래 왜 그러냐고 물었다. {아이}이/가 안 먹는단다. 나는 여태 몰랐다.' },
    ] },
    { t: '금요일 밤에 {짝}이/가 {아이}을/를 데리러 갔다. 둘이 컵라면을 먹고 와서는 나한테 삼각김밥 하나를 내밀었다.', place: 'door', who: 'family', face: 'giggle', run: 'rest', light: 'night', forms: [
      { t: '금요일 밤에 {아이}을/를 데리러 간 {짝}이/가 40분이 지나서야 왔다. 길이 막혔다는데 둘 다 입가에 떡볶이 국물이 묻어 있었다.' },
      { t: '금요일 밤에 {짝}과/와 {아이}이/가 들어오면서 아직도 웃고 있다. 차에서 {짝}이/가 부른 노래가 웃겼단다. 나한테는 안 불러 주고 씻으러 들어갔다.' },
      { t: '금요일에 {짝}이/가 학원 앞에서 다른 애를 태울 뻔했단다. 뒷모습이 똑같았다고 한다. {아이}은/는 그 얘기를 듣고 며칠째 삐쳐 있다.' },
      { t: '금요일은 {짝}이/가 데리러 가는 날이라 나는 저녁을 먹고 바로 씻었다. 잠옷을 입고 문을 열어 주니까 둘이 부럽다고 했다.' },
    ] },
    { t: '{짝}이/가 장을 봐 왔는데 두부가 네 모다. 적어 준 건 한 모였다. 일주일 내내 두부를 먹었지만 마트에 안 가도 되니 편했다.', place: 'kitchenNight', who: 'couple', face: 'home', run: 'rest', forms: [
      { t: '{짝}이/가 장을 봐 왔다. 적어 준 열두 가지를 다 샀는데 ‘대파’ 옆에 ‘없어서 쪽파’라고 써 놨다. 영수증도 줄을 그어 가며 맞춰 놨다.' },
      { t: '장을 보러 간 {짝}한테서 전화가 다섯 번 왔다. 마지막에는 양배추하고 양상추 사진을 나란히 보냈다. 그래도 나는 소파에서 안 일어났다.', place: 'living', who: 'meOnly' },
      { t: '{짝}이/가 장을 본 뒤로 냉장고에 처음 보는 소스가 세 병 생겼다. 하나를 사면 하나를 더 줬단다. 그러면 네 병이어야 하는데 한 병은 차에서 깨졌다.' },
      { t: '장 볼 것에 ‘과자 조금’이라고 적어 줬더니 {짝}이/가 아홉 봉지를 사 왔다. {아이}은/는 앞으로도 장은 {다른부모}이/가 봤으면 좋겠다고 한다.' },
    ] },
    { t: '체육복 챙기는 날을 {짝}이/가 나보다 먼저 알고 있었다. 학교 앱을 매일 본다고 한다. 편하기는 한데 조금 분했다.', place: 'door', who: 'couple', face: 'home', run: 'rest', light: 'day', forms: [
      { t: '학교 앱에 올라온 급식표를 {짝}이/가 외우고 있다. 아침마다 {아이}한테 오늘은 뭐가 나온다고 먼저 말해 준다. 나는 이제 그 앱을 안 연다.' },
      { t: '학교 앱에 신청이 오늘 밤 열두 시까지라고 떴다. 놀라서 {짝}을/를 깨웠더니 월요일에 벌써 냈단다. 그러고는 도로 잤다.', place: 'living', light: 'night' },
      { atSchool: true, t: '{짝}은/는 학교 앱이 울리면 회의하다가도 본단다. 어제는 다 같이 보는 화면에 ‘물통 챙기기’가 크게 떴다고 한다.', if: (s) => !on(s, 'jobless') },
      { t: '나가기 5분 전에 {아이}이/가 준비물이 뭐냐고 물었다. 나는 아무 말도 못 했다. {짝}이/가 현관에 걸어 둔 종이 가방을 가리켰다. 다 들어 있었다.', if: (s) => schoolToday(s) },
    ] },
    { t: '{짝}이/가 할머니하고 50분을 통화했다. 끊고 나서 할머니 무릎이 어디가 어떻게 아프신지 나한테 다 옮겨 줬다. 다음 전화도 {짝} 차지다.', place: 'living', who: 'couple', face: 'home', run: 'phone', light: 'night', forms: [
      { t: '{짝}은/는 할머니하고 통화하면 목소리가 커진다. 방문을 닫고 있었는데도 할머니가 시장에서 산 신발 얘기를 내가 다 들었다.' },
      { t: '할머니가 나한테 전화하셔서 {짝} 칭찬을 하셨다. 일주일에 두 번은 꼭 전화가 온다고 하신다. 우리가 정한 건 한 번이었다.', who: 'meOnly' },
      { t: '{짝}이/가 할머니하고 통화하면서 종이에 뭘 받아 적었다. 장조림 하는 법이란다. 간장 옆에 ‘넉넉히’라고만 쓰여 있다.' },
      { t: '전화하는 사람이 바뀐 걸 할머니가 이상하게 여기셨다. “너희 싸운 건 아니지?” {짝}이/가 아니라고 세 번을 말하고 나서야 안부를 물을 수 있었다.' },
    ] },
    { t: '설거지를 하던 {짝}이/가 내 컵을 깼다. 아끼던 거라 한마디 하려다가, 저녁마다 앉아 쉬는 게 어디냐 싶어서 참았다.', place: 'kitchenNight', who: 'couple', face: 'home', run: 'rest', forms: [
      { t: '설거지를 마친 {짝}이/가 컵을 다섯 층으로 쌓아 놨다. 건드리지 말라고 해서 그날 물은 밥그릇에 따라 마셨다.' },
      { t: '저녁을 먹고 나도 모르게 일어나 고무장갑을 찾았다. {짝}이/가 벌써 끼고 있었다. 왼손에 오른쪽 장갑을 끼고도 모른다.' },
      { t: '{짝}은/는 라디오를 들으면서 설거지를 한다. 슬픈 사연이 나오면 물소리가 뚝 그친다. 오늘은 두 번 그쳤고 접시 하나가 아직 거품투성이다.' },
    ] },
    { t: '화장실에서 {짝} 콧노래가 30분 넘게 들렸다. 나와서는 줄눈까지 닦았다고 와서 보라고 한다. 세 번을 불려 갔다.', place: 'living', who: 'couple', face: 'giggle', run: 'rest', light: 'day', forms: [
      { t: '화장실 거울이 너무 깨끗해서 내 얼굴을 보고 놀랐다. {짝}이/가 문 앞에 서서 어떠냐고 묻는다. 거울 얘기만 해 줬다.' },
      { t: '{짝}이/가 화장실을 치우다가 세면대 뒤에서 칫솔을 네 개나 찾았다. 다 {아이} 것이다. 언제 잃어버린 건지 맞혀 보자면서 셋이 한참 들여다봤다.' },
      { t: '일요일 아침마다 {짝}이/가 바지를 걷고 화장실에 들어간다. 끝나면 한 시간은 아무도 못 쓰게 한다. {아이}이/가 문 앞에서 발을 구른다.' },
      { t: '화장실을 치우고 나오던 {짝}이/가 미끄러질 뻔했다. 바닥이 그만큼 깨끗하다는 뜻이란다. 다친 데는 없고 자랑이 늘었다.' },
    ] },
  ]
  // 두세 주 뒤가 아니라 몇 달이나 몇 해 뒤에 끝이 나는 일. later 가 그 주를 정해 넣는다.
  afterBook.late = [
    { t: '{짝}이/가 대학원을 마쳤다. 학위복을 입고 셋이 찍은 사진을 거실에 걸었다. {아이}이/가 {다른부모}도 졸업 선물 받아야 한다며 제 용돈으로 볼펜을 사 왔다.', place: 'living', who: 'family', face: 'proud', run: 'rest', emote: '♪', light: 'day' },
    { t: '반장 엄마를 재활용장에서 또 만났다. 네 명 뽑던 과 얘기를 누가 먼저 꺼내나 하다가 둘 다 웃었다. 두 집 다 갈 데가 정해졌다. 그제야 어디로 가는지 물었다.', place: 'playground', who: 'leader', face: 'home', run: 'talk', if: (s) => s.registered != null && s.flags.moved == null },
    { t: '{짝}이/가 대학원 시험을 보고 밤 열한 시에 왔다. {아이}이/가 몇 점 같냐고 물었다. {짝}은/는 배고프다면서 밥부터 찾았다.', place: 'kitchenNight', who: 'family', face: 'sleepy', run: 'rest', light: 'night', if: (s) => !on(s, 'separate') && !inDorm(s) && year(s) < 10 },
    { t: '{짝}이/가 대학원에 다닌 지 1년이 넘었다. 내가 맡은 날 카레는 이제 안 탄다. {아이}은/는 {다른부모}한테는 아직 탄다고 하란다. 그래야 {다른부모}이/가 일찍 온다고.', place: 'dinner', who: 'me', face: 'giggle', run: 'talk', if: (s) => !on(s, 'separate') && !on(s, 'raise') && !inDorm(s) && year(s) < 10 },
    // 한 학기만 내고 다닌 집
    { t: '{짝}의 대학원 첫 학기가 끝났다. 다음 학기 등록금 630만 원을 내라는 종이가 왔다. {짝}이/가 이번에는 쉬겠다고 먼저 말했다. 왜냐고 물었더니 한 학기 동안 잠을 너무 못 잤단다. 책은 안 버리고 책장에 꽂아 놨다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'talk', light: 'night', if: (s) => !on(s, 'separate') },
  ]
  const later = (s, i, turn, ago, title) => (s.after ||= []).push({ id: 'late', i, at: turn * 4, from: weekNo(s), title: tell(s, title), ago, keep: 12 })
  // 그때 고른 말이 남아 있을 때만 구체적으로 기억한다. 어릴 때 혼자 못 했다고 단정하지 않는다.
  function bus(s) {
    const i = pastChoice(s, 's-fare')
    if (i === 0) return '버스에 못 타겠다고 나를 불렀던 {아이}이/가 내 카드를 받아 들었다. “{나}, 이걸로는 집에 못 가.” 같이 충전하러 갔다.'
    if (i === 1) return '버스비가 모자라 걸어왔던 {아이}이/가 오늘은 네 정거장 먼저 내리자고 한다. “나 그때 혼자 이만큼 걸었다니까?” 같이 걸어 보니 꽤 멀다.'
    if (i === 2) return '버스비 하라고 넣어 준 돈으로 떡볶이를 먹었던 {아이}. 지갑에서 천 원짜리 두 장을 보여 줬다. “이번엔 진짜 비상금이야.”'
    return '버스 두 대를 그냥 보내는 {아이}한테 왜 안 타냐고 했다. “다음 거 타야 안 갈아타.” 어디서 갈아탈지 지도만 들여다보던 건 나였다.'
  }
  function chicken(s) {
    if (s.seen['s-order'] == null) return '치킨집 쿠폰을 열 장 모으면 한 마리가 공짜란다. 아홉 장밖에 없다고 했더니 {아이}이/가 내 휴대폰을 뒤집었다. 투명한 케이스 안에 쿠폰이 있다. “여기 한 장 더 있잖아.”'
    const first = s.seen['s-order'] === START && s.flags.beganWith === 's-order' ? s.flags.firstDayAnswer : null
    if (first === '0') return '치킨집에 주소만 대고 무슨 맛인지 빼먹던 {아이}이/가 전화를 끊었다. “오늘도 하나 잊었어.” 바로 다시 건다. “사장님, 저번에 잘 먹었다고요.”'
    if (first === '0:miss') return '“여보세요” 한마디 하고 전화를 끊던 {아이}이/가 오늘은 치킨집 사장님이랑 한참 떠든다. 치킨은 벌써 시켰단다. “사장님, 저 누군지 아시죠?”'
    if (first === '1') return '내가 치킨집 사장님 흉내를 내던 때가 생각나서 옆에서 “양념은 다 떨어졌는데요” 해 봤다. {아이}이/가 전화기를 막고 웃는다. “이번엔 진짜래.”'
    if (first === '1:miss') return '방문을 닫고 치킨을 시키던 {아이}이/가 오늘은 거실에서 전화한다. “반반이요!” 이제는 사장님이 세 번씩 되묻지 않으신다.'
    if (first === '2') return '주문할 말을 다 적어 놨는데 내가 30초 만에 대신 시켜 버린 적이 있다. 오늘은 {아이}이/가 치킨집에 전화를 걸었다가 끊자마자 묻는다. “몇 초 걸렸어?”'
    if (first === 'win') return '치킨무를 하나 더 달라던 {아이}이/가 오늘은 그냥 전화를 끊었다. “하나면 돼?” “사장님이 기억해.” 상자를 열었더니 정말 두 개다.'
    if (first === 'lose') return '주문을 망설이다 치킨집이 문을 닫아서 둘이 라면을 끓여 먹은 적이 있다. 오늘은 {아이}이/가 치킨을 시켜 놓고 묻는다. “그때 그 라면도 끓일까?”'
    return '치킨집에 전화하려고 ‘여보세요’부터 적던 {아이}이/가 지금은 종이도 없이 알아서 시킨다. 쿠폰도 자기가 모은다.'
  }
  const able = [
    [33, (s) => firstSpring.winter(s) || '달걀을 한 손으로 깰 줄 안다며 {아이}이/가 세 개를 연달아 깼다. 그 바람에 저녁은 달걀찜이 됐다.'],
    [51, bus],
    [66, chicken],
    [81, '초5 3월에는 {아이}이/가 셔츠 단추를 한 칸씩 밀려서 채웠다. 지금은 자기 교복을 자기가 다린다. 내 셔츠도 부탁했더니 500원을 달라고 한다.'],
    [96, '초5 3월에는 {아이}이/가 천둥만 치면 베개를 들고 안방으로 왔다. 지금은 내가 {아이} 방에 들어가려면 노크를 두 번 해야 한다.'],
    [108, '초5 3월에는 {아이} 가방을 내가 싸 줬다. 지금은 내가 휴대폰을 어디 뒀는지 까먹으면 {아이}이/가 찾아 준다.'],
  ]
  const tall = [
    '초5 때 신던 실내화를 {아이}한테 신겨 봤더니 발가락만 겨우 들어간다.',
    '이제 싱크대 맨 위 칸 그릇은 {아이}이/가 꺼내 준다.',
    '문틀에 그어 둔 초5 때 키를 보고 {아이}이/가 정말 이렇게 작았냐고 물었다.',
  ]
  const studied = [
    '초5 때 {아이}은/는 한 쪽이 넘는 글이 나오면 책을 덮었다. 지금은 끝까지 읽고, 정답이 왜 이거냐고 나한테 따지기도 한다.',
    '초5 때 {아이}은/는 분수가 나오면 연필부터 내려놨다. 지금은 안 풀리는 문제를 밥상까지 들고 온다.',
    '초5 때 {아이}은/는 영어로 자기 이름만 말하고 나면 더 할 말이 없었다. 지금은 내가 틀리게 부르는 팝송 가사를 고쳐 준다.',
    '초5 때 {아이}은/는 지도에서 우리 동네를 못 찾았다. 지금은 뉴스를 보다가 저 나라가 어디 붙어 있는지 나한테 알려 준다.',
    '초5 때 {아이}은/는 건전지를 거꾸로 끼우고 고장 났다고 했다. 이번에는 내가 버리려던 선풍기를 고쳐 놨다.',
  ]
  // 초등학생 때 내가 했던 일을 고등학생이 된 아이가 내게 해 준다. stories-ho.js의 두 번째 선택 순서다.
  const spring = {
    support: [
      '“오늘 친구랑 무슨 얘기 했어?” 하고 물을 뻔했다. “오늘은 무슨 빵 먹었어?” 했더니 {아이}이/가 웃었다. “아직도 그게 궁금해?” 이번엔 둘이 싸운 얘기까지 해 줬다.',
      '졸업한 중학교에서 후배들한테 해 줄 말을 한 줄 써 달라고 했단다. {아이}이/가 쓴 건 ‘준비물 없다고 결석하지 마.’였다. “진짜야. 교무실에 다 있어.”',
    ],
    'r-desk': [
      '한숨을 쉬며 들어왔더니 {아이}이/가 책상 밑으로 들어오란다. “여기선 회사 얘기 안 물어보잖아.” 이젠 둘이 들어가면 무릎이 삐져나온다.',
      '초등학생 때 그리던 만화에 나오는 내 말풍선이 아직도 비어 있다. 뭘 쓰면 좋겠냐니까 그때 제일 듣기 좋던 말이 있단다. “다음 편 언제 나오냐고 써 줘.”',
    ],
    'r-treat': [
      '오늘은 내가 모임에 빈손으로 가기 뭐하다고 했더니 {아이}이/가 그냥 가 보라면서 내 지갑을 서랍에 넣었다. “나도 그때 재밌게 놀고 왔잖아.”',
      '내 가방에 종이 개구리가 들어 있다. 초등학교 때 친구네 놀러 간다고 같이 접은 모양 그대로다. 등에는 ‘오늘도 옆으로 뛰어도 됨’이라고 적혀 있다.',
    ],
    'w-rice': [
      '부엌에서 밥 먹으라고 부르는 소리가 났다. 일어서려는데 {아이}이/가 “아직 오지 마. 두 번 더 불러 줄게.” 한다.',
      '냉장고에 붙은 낡은 당번표 옆에 토요일 아침 메뉴가 적혀 있다. ‘계란말이 샌드위치’. 내가 웃으니까 {아이}이/가 손을 내젓는다. “이번엔 남은 거 아니야.”',
    ],
    'w-reasons': [
      '설거지하는데 {아이}이/가 수건을 들고 와서 물었다. “내가 누구 좋아한댔는지 그때 들렸어?” 이름을 대니까 접시로 얼굴을 가렸다.',
      '나란히 서서 키를 재다가 {아이}이/가 웃었다. “이제 우리 둘이 짝 하려면 내가 좀 구부려야겠네.” 내 첫사랑 얘기를 아직도 기억한다.',
    ],
    'p-drone': [
      '옛날 드론 영상을 돌려 보던 {아이}이/가 내 박수 소리가 유난히 큰 대목에서 화면을 멈췄다. “내릴 때가 어려운 거, 그땐 알았어?”',
      '주차를 못 해 쩔쩔매는데 {아이}이/가 내려서 손짓을 한다. “조금만 더 왼쪽!” 옛날에 운동장에서 드론 날리던 목소리 그대로다.',
    ],
    'p-wash': [
      '양말 한 짝이 내 무릎에 떨어졌다. “오늘은 몇 점 내기?” 빨래 바구니를 멀찍이 밀어 놨더니 {아이}이/가 한 발 더 물러섰다.',
      '설거지할 때 발판을 딛던 {아이}이/가 이제는 내 손이 안 닿는 찬장에 그릇을 올린다. “오늘은 내 얘기부터 좀 해도 돼?” 물을 약하게 틀었다.',
    ],
  }
  const wait = 6
  const base = (s) => s.flags.first
  const calmHome = (s) => !affairHeavy(s) && !(s.hush > 0) && s.신뢰 >= 30 && s.turn < 114
  // 키, 할 줄 아는 것, 과목을 돌아가며 하나씩. 한 번 한 이야기는 다시 안 한다.
  function compare(s) {
    const first = base(s)
    if (!first || !calmHome(s)) return null
    const since = s.turn - (first.at ?? START + 3)
    // 휴대폰 화면에는 급한 줄이 먼저 온다. 걱정거리가 있는 계절에는 한 번 미룬다.
    if (since < wait || (since < wait * 2 && troublesOf(s).some((t) => t.state === 'on'))) return null
    const told = (first.told ||= []),
      cm0 = s.heights?.[0],
      cm1 = s.heights?.at(-1),
      kinds = {
        able: () => {
          const i = able.findLastIndex(([t]) => s.turn >= t)
          return i >= 0 && !told.includes('able' + i) && { id: 'able' + i, text: tell(s, able[i][1]) }
        },
        tall: () => {
          const i = tall.findIndex((_, k) => !told.includes('tall' + k))
          return i >= 0 && cm0?.turn === START && cm1.cm - cm0.cm >= 6 + i * 6 && { id: 'tall' + i, text: tell(s, tall[i]), name: '키', from: Math.round(cm0.cm) + 'cm', to: Math.round(cm1.cm) + 'cm' }
        },
        study: () => {
          const best = studied
            .map((text, k) => ({ k, text, up: s[skills[k]] - first.skill[k] }))
            .filter((r) => !told.includes('study' + r.k) && r.up >= 8)
            .sort((a, b) => b.up - a.up)[0]
          return best && { id: 'study' + best.k, text: tell(s, best.text), name: subjectName(best.k) + ' 실력', from: Math.round(first.skill[best.k]) + '', to: Math.round(s[skills[best.k]]) + '' }
        },
      },
      order = ['able', 'study', 'tall'],
      from = told.length % 3
    if (s.turn >= 84 && first.spring && !told.includes('spring') && !awayNow(s)) {
      const [id, i] = first.spring,
        text = spring[id]?.[i]
      if (text) {
        told.push('spring')
        first.at = s.turn
        return { kind: 'then', id: 'spring', label: '그때 일을 아직 기억한다', text: tell(s, text) }
      }
    }
    for (const kind of [...order.slice(from), ...order.slice(0, from)]) {
      const r = kinds[kind]()
      if (!r) continue
      told.push(r.id)
      first.at = s.turn
      return { kind: 'then', label: '처음 만났을 때와 지금', ...r }
    }
    return null
  }
  // 앞 회차의 아이가 부모가 된 집: 같은 학년이던 나와 견준다. 수는 앞 회차에서 정말 그랬던 한 해의 평균이다(heir.js 의 was).
  const mineLines = {
    // 부모와의 사이. 지금 이 아이와 더 가깝다, 내가 더 가까웠다, 비슷하다
    closer: [
      '나는 {이맘때} {내부모}한테 먼저 말을 거는 날이 별로 없었다. {아이}은/는 씻다 말고 나와서도 하던 얘기를 마저 한다.',
      '{이맘때} 나는 방문을 닫고 들어가면 저녁까지 안 나왔다. {아이}은/는 문을 열어 놓고 나를 부른다. 물은 자기가 떠다 마셔도 될 텐데.',
      '{이맘때} {내부모}이/가 오늘 어땠냐고 물으면 나는 “그냥”이라고 했다. {아이}은/는 안 물어봐도 말해 준다. 그때 한마디라도 더 해 드릴 걸 그랬다.',
    ],
    farther: [
      '나는 {이맘때} {내부모}한테 별 얘기를 다 했다. {아이}은/는 “몰라” 아니면 “그냥”이다. 뭐가 다른지 설거지를 하면서 생각해 봤다.',
      '{이맘때} 나는 {내부모} 옆에 붙어서 숙제를 했다. {아이}은/는 내가 옆에 앉으면 의자를 조금 옮긴다.',
      '{이맘때}의 나는 속상한 일이 있으면 {내부모}부터 찾았다. {아이}은/는 누구를 찾는지 모르겠다. 나는 아닌 것 같다.',
    ],
    alike: [
      '{아이}이/가 “알았어”를 세 번 했다. 이제 그만하라는 뜻이다. 내가 {이맘때} {내부모}한테 하던 대답이라 나는 안다.',
      '세어 보면 {아이}과/와 나는 딱 {이맘때}의 나와 {내부모}만큼 지낸다. {내부모}도 이 정도면 됐다고 생각하셨을까.',
      '{아이}이/가 나한테 말하는 투가 {이맘때}의 나하고 똑같다. 그때 {내부모}이/가 왜 자꾸 웃으셨는지 알겠다.',
    ],
    // 피곤함
    fresher: [
      '나는 {이맘때} 밥을 먹다가도 졸았다. {아이}은/는 밥을 다 먹고도 떠들 힘이 남아 있다. 그거 하나는 잘한 것 같다.',
      '{이맘때} 찍은 내 사진은 다 눈이 반쯤 감겨 있다. 어제 찍은 {아이} 사진은 눈이 또렷하다.',
    ],
    wearier: [
      '“나도 네 나이 때 다 했어” 하려다가 {아이} 얼굴을 보고 말았다. 나는 {이맘때} 저렇게까지 지쳐 있지는 않았다.',
      '{이맘때}의 나는 일요일이면 열두 시까지 잤다. {아이}은/는 일요일에도 알람을 맞춘다. 이번 주에는 그 알람을 내가 껐다.',
    ],
  }
  function mine(s) {
    const y = year(s),
      was = nextKid(s) && s.elder.was?.[y]
    if (!was || !Number.isFinite(was.trust) || !base(s) || !calmHome(s) || inDorm(s)) return null
    const told = (base(s).mine ||= [])
    if (told.some((r) => r.y === y)) return null
    const now = { trust: Math.round(s.신뢰), tired: Math.round(s.피로) },
      gap = now.tired - was.tired,
      // 피곤함은 차이가 클 때만, 두 해에 한 번쯤 말한다.
      // 피곤하지 않은 수 둘을 견주면서 지쳤다고 적지 않는다.
      tired = Math.abs(gap) >= 12 && Math.max(was.tired, now.tired) >= 50 && !['fresher', 'wearier'].includes(told.at(-1)?.kind) && roll(s, 'mine/what') < 0.5,
      near = now.trust - was.trust,
      // 둘 다 가까운데 수만 벌어졌으면 말을 안 했다거나 피한다고 적지 않는다.
      kind = tired ? (gap < 0 ? 'fresher' : 'wearier') : Math.abs(near) < 8 ? 'alike' : near > 0 && was.trust < 55 && now.trust >= 50 ? 'closer' : near < 0 && now.trust < 55 && was.trust >= 50 ? 'farther' : '',
      open = (mineLines[kind] || []).filter((_, i) => !told.some((r) => r.kind === kind && r.i === i))
    if (!open.length) return null
    const text = pickOne(s, 'mine/line', open),
      key = tired ? 'tired' : 'trust'
    told.push({ y, kind, i: mineLines[kind].indexOf(text) })
    return {
      kind: 'then',
      id: 'mine' + y,
      label: `${grades[y]} 때의 나와 지금 {아이}`.replace('{아이}', calledName(s.name)),
      text: tell(s, text),
      name: tired ? '피곤함' : '부모와의 사이',
      from: was[key] + '',
      to: now[key] + '',
    }
  }
  // 지난 세 달에 두 달 넘게 우리 둘을 챙겼으면 짝이 집안일 하나를 맡는다. 내 체력이 조금 돌아온다.
  function favor(s) {
    if (on(s, 'separate') || s.부부 < 30 || s.turn >= 118) return null
    if (s.history.filter((h) => h.turn >= s.turn - 3 && h.role === 'us').length < 2) return null
    const done = (s.flags.favors ||= []),
      may = favors.map((_, i) => i).filter((i) => !done.includes(i) && (!favors[i].if || favors[i].if(s)))
    if (!may.length) return null
    // 앞의 판에서 짝이 맡았던 일은 뒤로 미룬다.
    const i = pickOne(s, 'favor', unmetRows(s, 'favor', may, (n) => favors[n].name))
    done.push(i)
    lineRead('favor', favors[i].name)
    const fx = applyEffects(s, '체력+3'),
      name = tell(s, `{짝}이/가 맡은 ${favors[i].name}`)
    ;(s.after ||= []).unshift({ id: 'favor', i, at: weekNo(s) + 2, keep: 18, from: weekNo(s), title: name, by: true })
    return { kind: 'favor', label: name, text: tell(s, favors[i].offer), fx }
  }
  function open(s) {
    if (s.turn === START && !s.since) s.flags.first ||= { turn: s.turn, skill: skills.map((k) => round(s[k])) }
    if (s.since && needsSeason(s)) {
      const row = favor(s) || mine(s) || compare(s)
      // 빈 값을 넣어 두면 저장했다 열 때 사라져서 앞뒤 순서가 달라진다. 없을 때는 지운다.
      if (row) s.flags.back = { turn: s.turn, ...row }
      else delete s.flags.back
    }
  }
  const row = (s) => (s.flags.back?.turn === s.turn ? s.flags.back : null)
  // 그림 속 아들은 중학생부터 안경을 쓴다. 교복을 맞추기 전인 초6 겨울에 안경 맞춘 이야기를 넣는다.
  const specs = { t: '{아이}이/가 칠판 글씨가 두 개로 보인다고 해서 안경점에 갔다. 양쪽 다 0.4였다. 안경을 쓰고 나오더니 길 건너 간판을 하나씩 다 읽었다.', place: 'street', who: 'me', face: 'startled', run: 'rest', light: 'day', forms: [
    { t: '{아이}이/가 텔레비전을 보면서 자꾸 앞으로 나온다. 안경점에 데려갔더니 벌써 썼어야 했다고 한다. 안경을 쓰고 집에 와서는 “우리 집 벽지에 무늬가 있었네.” 했다.' },
    { t: '{아이}이/가 학교에서 안경을 맞추라는 종이를 받아 왔다. 테를 고르는 데만 한 시간이 걸렸다. 나와서 내 얼굴을 빤히 보더니 “{나}, 점이 거기 있었어?” 한다.' },
    { t: '{아이}이/가 버스 번호를 자꾸 틀리게 읽었다. 장난인 줄 알았는데 안경점에서 재 보니 정말 안 보인 거였다. 안경을 맞춘 날은 지나가는 버스마다 번호를 불러 줬다.', place: 'busStop' },
    { t: '안경을 맞추고 나온 {아이}이/가 가로수 앞에 섰다. “가지가 다 따로 있어.” 그동안은 뭉쳐 보였단다. 왜 말을 안 했냐고 하니 다들 그런 줄 알았다고 한다.' },
  ] }
  function specsLine(s) {
    if (s.family.girl || s.flags.specs || s.turn < START + 21 || s.turn > START + 23) return null
    s.flags.specs = s.turn
    return sceneLine(s, 'life', lineForm(s, 'specs', specs, (r) => !amiss(s, r.t)))
  }
  // 재수하는 아이가 그만두고 싶어 하던 5월과 7월. 12월 첫 잔(e-soju)에서 그 얘기를 하므로 그 전에 한 번씩 꼭 보인다. 기숙 학원에 있는 아이는 볼 수가 없다.
  const slumps = [
    { t: '가방을 메고 나간 {아이}이/가 십 분 만에 도로 들어왔다. 뭘 두고 갔냐고 물으니 아니라고 하고 물만 마시고 다시 나갔다.', place: 'door', who: 'child', face: 'quiet', run: 'walk', light: 'day' },
    { t: (s) => (countryside(s) ? '읍내에 장을 보러 갔더니 {아이}이/가 버스 터미널 의자에' : '재활용을 버리러 나갔더니 {아이}이/가 놀이터에') + ' 앉아 있었다. 공부하고 있을 시간이다. 저녁에 들어와서는 오늘 잘됐다고 했다. 나는 본 얘기를 안 했다.', place: 'playground', who: 'child', face: 'quiet', run: 'rest', emote: '...', light: 'day' },
  ]
  function slumpLine(s) {
    const i = { 122: 0, 124: 1 }[s.turn],
      key = ['slumpMay', 'slumpJuly'][i]
    if (!key || s.repeatMode === 3 || !s.week || s.flags[key] != null) return null
    s.flags[key] = s.turn
    return sceneLine(s, 'life', i && countryside(s) ? { ...slumps[i], place: 'busStop' } : slumps[i])
  }
  // 첫 시험과 견준다. 학교마다 평균이 달라서 점수가 아니라 전교 평균과 벌어진 만큼을 본다.
  function exam(s, slip) {
    const log = s.marksLog || [],
      was = log[0]
    if (!was || was.turn === slip.turn || year(was) >= year(slip) || slip.avg == null || was.avg == null) return ''
    const told = (s.flags.examBack ||= [])
    if (told.some((r) => r.year === year(slip) && r.turn !== slip.turn)) return ''
    const side = (r) => Math.round(r.mean - r.avg),
      [a, b] = [side(was), side(slip)]
    if (b - a < 3) return ''
    if (!told.some((r) => r.turn === slip.turn)) told.push({ year: year(slip), turn: slip.turn })
    const say = (n) => (n ? `${Math.abs(n)}점 ${n > 0 ? '높' : '낮'}` : '')
    return `${grades[year(was)]} 첫 시험 평균은 전교 평균${a ? `보다 ${say(a)}았어요` : '과 같았어요'}. 이번에는 ${b ? `${say(b)}아요` : '전교 평균과 같아요'}.`
  }
  return { open, row, exam, specsLine, slumpLine, slumps, specs, favors, later, able, studied, tall, mineLines }
})()
