'use strict'
// 몸에 붙은 힘의 글. 셈은 engine/gifts.js, 멈추는 날의 화면은 screen/giftday.js 가 한다.
//   first  열두 번쯤 했을 때 아이가 먼저 해 보이는 날. 도장은 없다
//   ask    첫봄에 아이가 해 보고 싶다고 한 것. 그 취미를 실제로 한 집에서만 같은 얘기로 이어진다.
//   up     1단계와 3단계가 된 날의 줄(도장이 찍힌다)
//   shown  2단계가 넘은 뒤 몇 달에 한 번 그 힘이 보이는 날
//   last   고3 가을에 돌아오는 줄
//   day    2단계가 된 날 멈춰서 어디에 쓸지 고르는 이야기. a 와 b 가 보기다
// 줄마다 home: 1 이면 아이가 집에 있는 주에만, st 는 나오는 때(0 초등, 1 중학교, 2 고등학교, 3 재수).
// 이름표: {언제} 그 취미를 저녁에 처음 한 학년, {번} 지금까지 한 저녁 수
const giftLines = {
  run: {
    first: [
      { t: '{아이}이/가 양말을 신은 채로 거실 끝에서 끝까지 뛰었다. “어제보다 두 걸음 줄었어.” 바닥에 테이프로 줄까지 그어 놨다.', place: 'living', run: 'cheer', face: 'proud', home: 1 },
      { t: '저녁을 먹던 {아이}이/가 의자에서 내려와 한 발로 섰다. 내가 밥을 다 먹을 때까지 발을 안 내리겠다고 해서 나는 일부러 천천히 먹었다.', place: 'dinner', run: 'cheer', face: 'giggle', home: 1 },
      { ask: '나 줄넘기 백 개만 넘으면 좀 멋있겠지?', reply: '나중에 세어 줘. 입으로만 세면 돼. 뛰는 건 내가 할게.', t: '{아이}이/가 줄넘기를 하는 동안 옆에서 세어 줬다. 한 번도 안 걸리고 백 개. 내가 박수를 쳤더니 아직도 폴짝폴짝 뛰면서 소리친다. “그다음도 세 줘!”', place: 'playground', who: 'me', run: 'cheer', face: 'proud', home: 1 },
      { t: '두부를 사러 간 {아이}이/가 7분 만에 왔다. 지난번에는 9분이 걸렸다고 한다. 두부는 한쪽이 찌그러져 있었다.', place: 'door', run: 'cheer', face: 'proud', home: 1 },
      { t: '{아이}이/가 벽에 등을 대고 의자도 없이 앉았다. 다리가 덜덜 떨리는데 광고가 끝날 때까지는 버티겠단다. 그날따라 광고가 길었다.', place: 'living', run: 'rest', face: 'focus', home: 1 },
      { ask: '나랑 철봉에 누가 더 오래 매달리나 해 볼래?', reply: '지고 나서 손 아팠다고 하기 없기다.', t: '철봉에서 손을 놓고 {아이}한테 한 판 더 하자고 했다. 대답이 없어서 고개를 들어 보니 아직 매달려 있다. “나 첫 판 안 끝났는데?”', place: 'playground', who: 'me', run: 'cheer', face: 'giggle', light: 'day', home: 1 },
      { t: '신호등 앞에서 {아이}이/가 제자리 뛰기를 한다. 멈추면 다리가 식는단다. 파란불이 켜졌는데 몇 번 뛰었는지 세느라 못 건넜다.', place: 'street', who: 'me', run: 'cheer', face: 'giggle', light: 'day', home: 1 },
    ],
    up: {
      1: [
        { t: '{아이}이/가 학교 운동장 열 바퀴를 안 쉬고 뛰었다. 작년 여름에는 두 바퀴에 주저앉던 애다.', place: 'field', run: 'walk', face: 'proud', light: 'dusk' },
        { t: '장을 보고 오는데 {아이}이/가 내 장바구니까지 들고 앞서 갔다. 나는 가다가 한 번 쉬었는데 {아이}은/는 벌써 현관문을 열어 놨다.', place: 'door', run: 'cheer', face: 'giggle', home: 1 },
        { st: [0, 1], t: '체육 시간에 오래달리기를 했는데 {아이}이/가 끝까지 안 걸었단다. 반에서 네 번째로 들어왔다는 말을 저녁 내내 세 번 했다.', place: 'dinner', run: 'talk', face: 'proud', home: 1 },
        { st: [2, 3], t: '{아이}이/가 독서실에서 집까지 뛰어왔다. 버스보다 빨랐다는데 숨도 별로 안 차 한다. 여름에는 반도 못 와서 걷던 길이다.', place: 'door', run: 'cheer', face: 'proud', home: 1 },
        { t: '{아이} 줄넘기가 가운데부터 닳아서 끊어졌다. 묶어서 쓰고 있길래 새것을 사 줬다. 헌 줄은 안 버리고 서랍에 넣는다.', place: 'living', run: 'cheer', face: 'proud', home: 1 },
        { t: '정류장까지 {아이}과/와 달리기를 했다. 전에는 내가 일부러 져 줬다. 오늘도 져 주려고 했는데 그럴 틈이 없었다.', place: 'busStop', who: 'me', run: 'cheer', face: 'cheer', light: 'day', home: 1 },
      ],
      3: [
        { t: '새벽에 {아이}이/가 혼자 일어나 뛰고 왔다. 내가 알람을 끄고 나와 보니 벌써 신발을 신고 있었다.', place: 'door', run: 'walk', face: 'proud', light: 'dusk', home: 1 },
        { t: '“나 오래달리기 1등 했어.” {아이}은/는 먼저 들어와서 뒤에 오는 애들 물까지 떠다 줬다고 한다.', place: 'field', run: 'cheer', face: 'cheer', light: 'day' },
        { t: '체육 대회에서 {아이}이/가 네 경기를 다 뛰었다. 이튿날 반 애들은 다리를 절면서 왔는데 {아이}은/는 계단을 두 칸씩 올라갔다고 한다.', place: 'field', run: 'cheer', face: 'giggle', light: 'day' },
      ],
    },
    shown: [
      { t: '온 식구가 감기에 걸렸는데 {아이}만 멀쩡하다. 나한테 물을 떠다 주고 학교에 갔다.', place: 'living', run: 'walk', face: 'school', home: 1 },
      { t: '버스를 놓친 {아이}이/가 세 정거장을 뛰어서 버스보다 먼저 도착했다. “버스는 신호에 다 걸리더라.”', place: 'street', run: 'walk', face: 'proud', light: 'day' },
      { t: '밤늦게까지 시험공부를 한 이튿날에도 {아이}은/는 5교시에 안 졸았다. “우리 줄에서 눈 뜨고 있는 애가 나밖에 없었어.”', place: 'classroom', run: 'write', face: 'focus', st: [1, 2, 3] },
      { t: '10킬로그램짜리 쌀을 {아이}이/가 혼자 들고 들어왔다. 나는 문만 잡아 줬다. 안 무겁냐고 물으니 “하나 더 있어?” 한다.', place: 'door', run: 'cheer', face: 'proud', home: 1 },
      { t: '밤에 {아이} 종아리에 쥐가 났다. 제 손으로 발끝을 당겨 풀더니 도로 잔다. 놀라서 뛰어간 나만 한참 못 잤다.', place: 'room', run: 'rest', face: 'sleepy', light: 'night', home: 1 },
    ],
    last: [
      { t: '여섯 시에 일어났더니 {아이}이/가 벌써 운동장을 돌고 와서 물을 마시고 있었다. {언제} 때부터 뛰던 애라 고3이 되어서도 뛴다.', place: 'kitchen', run: 'rest', face: 'home', light: 'dusk', home: 1 },
      { t: '점심을 먹고 나면 고3 교실은 다 엎드려 잔다. {아이}은/는 그 시간에 운동장을 세 바퀴 돌고 와서 5교시를 듣는다고 한다. {언제} 때부터 뛰던 애다.', place: 'field', run: 'walk', face: 'focus', light: 'day' },
    ],
    fx: '피로-4',
    day: {
      title: '{구청} 달리기 대회 신청서',
      text: '운동장에서 늘 마주치는 달리기 모임 아저씨가 {아이}한테 {구청} 달리기 대회 신청서를 주셨다. {아이}은/는 대회는 떨린다면서도 신청서를 안 버리고 식탁에 올려놨다.',
      scene: { place: 'field', who: 'child', face: 'proud', light: 'dusk' },
      a: {
        name: '오래 버티게',
        say: '“대회는 안 나가도 돼. 지금처럼 뛰자.”',
        gain: '{아이}이/가 덜 지쳐요. 피곤함이 3 더 내려가요.',
        loss: '',
        then: '{아이}이/가 신청서를 반으로 접어서 재활용 통에 넣었다. 그러고는 운동화 끈을 묶더니 오늘은 열두 바퀴를 뛰겠다고 했다.',
        fx: '신뢰+3 스트레스-4',
        scene: { place: 'field', who: 'child', face: 'home', light: 'dusk' },
      },
      b: {
        name: '시합에 나가게',
        say: '“나가 보자. 내가 태워다 줄게.”',
        gain: '{아이} 의욕이 5 더 오르고, 가을 무대에서 덜 떨어요.',
        loss: '대신 {아이}이/가 조금 더 지쳐요. 피곤함이 2 올라가요.',
        then: '일요일 아침에 {구청} 운동장까지 태워다 줬다. {아이}은/는 마흔 명 가운데 열한 번째로 들어왔다. 숨도 다 안 돌아왔는데 다음 대회가 언제냐고 물었다.',
        fx: '의욕+6 신뢰+2 피로+4',
        scene: { place: 'field', who: 'child', face: 'cheer', light: 'day' },
      },
    },
  },
  read: {
    first: [
      { ask: '내가 책 읽어 줄까? 나 할머니 목소리 잘 내.', reply: '할머니 나오는 데부터 읽는다? 앞에는 내가 대충 얘기해 줄게.', t: '{아이}이/가 할머니 목소리로 동화책을 읽어 준다. “이놈아, 손은 씻었냐?” 나도 모르게 “네” 하고 대답했다. 둘이 웃다가 어디까지 읽었는지 잊었다.', place: 'kitchen', who: 'me', run: 'talk', face: 'giggle', home: 1 },
      { t: '자는 줄 알았던 {아이}이/가 이불 속에서 웃었다. 들춰 보니 책이 있었다. 뭐가 웃기냐고 물었더니 처음부터 얘기해 줬다.', place: 'room', run: 'talk', face: 'giggle', light: 'night', home: 1 },
      { t: '{아이}이/가 시리얼을 먹으면서 상자 뒤에 적힌 글을 끝까지 읽었다. 다 읽더니 틀린 글자를 하나 찾았다고 보여 준다.', place: 'kitchen', run: 'talk', face: 'proud', home: 1 },
      { t: '버스에서 내릴 때가 됐는데 {아이}이/가 책을 안 덮는다. 한 정거장을 더 가서 내렸다. 걸어오면서 그 뒤 얘기를 다 해 줬다.', place: 'busStop', who: 'me', run: 'talk', face: 'home', light: 'day', home: 1 },
      { t: '밥 먹을 때 책은 안 된다고 했더니 {아이}이/가 책을 덮어 놓고 표지만 읽는다. 밥을 다 먹었을 때는 지은이 고향까지 알고 있었다.', place: 'dinner', run: 'rest', face: 'focus', home: 1 },
      { ask: '이번엔 책 다 읽기 전에 범인 맞혀 볼래.', reply: '뒷장 먼저 보면 반칙이야. 나도 안 볼게.', t: '추리 소설을 반쯤 읽고 {아이}이/가 써 둔 쪽지를 폈다. 범인을 맞혔다. 그 아래 한 줄이 더 있다. ‘{나}은/는 아마 경비 아저씨라고 할 거임.’ 그것도 맞았다.', place: 'living', who: 'me', run: 'talk', face: 'giggle', home: 1 },
      { t: '도서관에서 {아이}이/가 읽던 책을 책장 맨 뒤에 숨겼다. 다음 주에 와서 마저 읽을 거란다. 빌려 가면 되지 않냐고 했더니 눈이 커졌다.', place: 'library', who: 'me', run: 'talk', face: 'startled', light: 'day', home: 1 },
    ],
    up: {
      1: [
        { t: '{아이}이/가 읽던 책을 화장실까지 들고 갔다. 밖에서 세 번을 불러도 “이 쪽만” 하고 안 나온다.', place: 'house:8', run: 'write', face: 'focus', home: 1 },
        { t: '{아이}이/가 도서관에서 빌린 책 다섯 권을 일주일 만에 다 읽고 돌려줬다. 작년에는 한 권을 빌려서 반도 못 읽었다.', place: 'library', run: 'write', face: 'proud', light: 'day' },
        { t: '국어 시간에 소설을 끝까지 읽어 온 사람이 {아이}뿐이었다. 선생님이 결말을 물으시자 반 애들이 말하지 말라고 소리를 질렀다고 한다.', place: 'classroom', run: 'write', face: 'shy', light: 'day' },
        { t: '{아이}이/가 전기밥솥 설명서를 처음부터 끝까지 읽었다. 재미있냐고 물으니 7쪽이 좀 웃기단다. 그 덕에 우리 밥솥이 케이크도 된다는 걸 알았다.', place: 'kitchen', run: 'write', face: 'focus', home: 1 },
        { t: '할머니 댁에 가는 차에서 {아이}이/가 책을 읽어 줬다. 휴게소에 왔는데 아무도 안 내렸다. 두 쪽이면 끝이라고 해서 다 듣고 내렸다.', place: 'carBack', who: 'me', run: 'talk', face: 'home', home: 1 },
      ],
      3: [
        { t: '{아이}이/가 세 권짜리 소설을 3일 만에 다 읽었다. 끝이 마음에 안 든다면서 공책에 다시 써 놨다.', place: 'library', run: 'write', face: 'focus', light: 'day' },
        { t: '내가 회사에 낼 글을 {아이}이/가 읽어 보더니 두 줄을 지웠다. “같은 말을 두 번 했어.” 지우고 나니 훨씬 나았다.', place: 'living', run: 'talk', face: 'proud', home: 1 },
        { t: '학교 도서관에서 책을 제일 많이 빌린 사람으로 {아이} 이름이 붙었다. 사서 선생님이 새 책이 들어오면 {아이}한테 먼저 알려 주신단다.', place: 'library', run: 'cheer', face: 'shy', light: 'day' },
      ],
    },
    shown: [
      { t: '{아이}이/가 보험 약관을 나보다 먼저 다 읽었다. “{나}, 치과는 안 된다고 여기 적혀 있어.” 나는 그 줄을 못 봤다.', place: 'moments4:3', run: 'talk', face: 'proud', home: 1 },
      { t: '모둠에서 긴 글을 나눠 읽는데 {아이}이/가 제 몫을 10분 만에 끝내고 옆 사람 것까지 읽어 줬단다.', place: 'classroom', run: 'write', face: 'focus', light: 'day' },
      { t: '국어 모의고사에서 {아이}은/는 시간이 8분 남았다고 한다. 남은 시간에 답을 두 개 고쳤는데 하나는 처음 게 맞았다.', place: 'classroom', run: 'write', face: 'proud', light: 'day', st: [2, 3] },
      { t: '주말에 갈 숙소를 찾는데 {아이}이/가 후기를 백 개 넘게 읽었다. “별 다섯 개 준 사람들이 다 같은 날 썼어.” 거기는 안 갔다.', place: 'living', run: 'phone', face: 'focus', home: 1 },
      { t: '할머니 약 봉투에 적힌 글씨가 너무 작다. {아이}이/가 읽어 보고 종이에 크게 다시 써 드렸다. ‘아침. 밥 먹고. 노란 것만.’', place: 'grandma', who: 'grandma', run: 'write', face: 'home' },
    ],
    last: [
      { t: '{아이}이/가 수능 국어의 긴 글을 한 번만 읽고 바로 문제로 내려갔다. {언제} 때부터 책을 끼고 살던 애다.', place: 'desk', run: 'write', face: 'focus', light: 'night', home: 1 },
      { t: '국어 시간에 두 쪽짜리 글이 나왔는데 {아이}이/가 재미있다고 했다가 반 애들이 다 쳐다봤다고 한다. {언제} 때부터 책을 읽은 저녁이 {번}번이다.', place: 'classroom', run: 'write', face: 'giggle', light: 'day' },
    ],
    fx: '의욕+3',
    day: {
      title: '도서관 소식지에 실릴 글',
      text: '동네 도서관 사서 선생님이 소식지에 실을 책 소개를 {아이}한테 부탁하셨다. {아이}은/는 쓰는 건 귀찮다면서 벌써 첫 줄을 두 번 고쳐 썼다.',
      scene: { place: 'library', who: 'child', face: 'shy', light: 'day' },
      a: {
        name: '빨리 읽게',
        say: '“글은 안 써도 돼. 읽고 싶은 거 더 읽어.”',
        gain: '학교 시험에서 국어와 사회가 1점씩 더 나와요.',
        loss: '',
        then: '{아이}이/가 그날 저녁에 책 한 권을 더 끝냈다. 요즘은 두 시간이면 한 권을 읽는다.',
        fx: '의욕+4 신뢰+3',
        scene: { place: 'room', who: 'child', face: 'focus', light: 'night' },
      },
      b: {
        name: '쓰게',
        say: '“한번 써 봐. 내가 제일 먼저 읽을게.”',
        gain: '{아이}이/가 말을 잘하게 돼요. 달마다 조금씩 늘고, 면접에서 덜 막혀요.',
        loss: '',
        then: '소식지 셋째 쪽에 {아이} 이름이 실렸다. 책이 재미없었다는 말로 시작하는데 읽다 보면 그 책을 읽고 싶어진다. 내가 오려서 냉장고에 붙였다.',
        fx: '의욕+4 신뢰+2 피로+3',
        scene: { place: 'fridge', who: 'child', face: 'proud' },
      },
    },
  },
  dig: {
    first: [
      { ask: '물컵으로 노래도 칠 수 있대. 나 컵 좀 써도 돼?', reply: '물은 내가 받을게. 혹시 모르니까 수건도 옆에 놔두고.', t: '{아이}이/가 물 높이를 맞춘 컵을 젓가락으로 두드리는데 아는 노래다. 신이 나서 따라 부르다 목이 말라 한 모금 마셨다. “아, 그거 솔인데.”', place: 'kitchen', who: 'me', run: 'talk', face: 'startled', home: 1 },
      { t: '냉동실에서 이름표가 붙은 그릇이 나왔다. ‘소금물, 열지 마.’ {아이}이/가 언제 어는지 보는 중이라고 했다.', place: 'kitchen', run: 'talk', face: 'proud', home: 1 },
      { t: '창가 접시에 얼음이 세 개 놓여 있다. 하나는 수건에 싸고 하나에는 소금을 뿌렸다. {아이}이/가 그 앞에 턱을 괴고 앉아서 밥 먹으라는 말도 못 듣는다.', place: 'kitchen', run: 'rest', face: 'focus', home: 1 },
      { ask: '종이비행기 접는 법을 바꾸면 현관까지 갈까?', reply: '그럼 우편함에 오는 전단지 있잖아. 그거 버리지 마.', t: '현관에서 신발을 벗는데 종이비행기 한 대가 발등에 내려앉았다. 거실 끝에서 {아이}이/가 두 팔을 번쩍 들었다. 날개에 조그맣게 ‘마중 7호’라고 쓰여 있다.', place: 'door', run: 'talk', face: 'shy', home: 1 },
      { t: '{아이}이/가 장난감 자동차에서 모터를 꺼내 빨대를 꽂았다. 선풍기라면서 내 얼굴에 갖다 댄다. 바람은 안 나오고 소리만 크다.', place: 'living', who: 'me', run: 'talk', face: 'proud', home: 1 },
      { t: '{아이}이/가 달걀 두 개를 식탁에서 돌려 보고 하나를 집었다. “이게 삶은 거야.” 까 보니 맞았다. 신이 나서 하나 더 했는데 그건 날달걀이었다.', place: 'kitchen', run: 'talk', face: 'startled', home: 1 },
    ],
    up: {
      1: [
        { t: '{아이}이/가 달걀을 식초에 담가 놓고 3일 동안 들여다봤다. 껍데기가 없어진 달걀을 나한테 만져 보라고 했다.', place: 'kitchen', run: 'write', face: 'giggle', home: 1 },
        { t: '과학 시간에 불이 안 켜지던 꼬마전구를 {아이}이/가 켰다고 한다. “전선 속이 끊어져 있었어. 겉만 보면 멀쩡해.”', place: 'lab', run: 'cheer', face: 'proud', light: 'day' },
        { t: '{아이}이/가 라면 물 끓는 시간을 뚜껑 덮고 한 번, 열고 한 번 쟀다. 냉장고에 ‘덮으면 1분 10초 빠름’이라고 붙여 놨다.', place: 'kitchen', run: 'write', face: 'focus', home: 1 },
        { t: '{아이}이/가 콩 네 알을 컵마다 따로 심었다. 하나는 신발장 안에 넣어 놨다. 빛이 없으면 어떻게 되는지 본단다. 그날부터 신발장 문을 살살 연다.', place: 'door', run: 'write', face: 'focus', home: 1 },
        { t: '{아이}이/가 자석을 들고 다니면서 집에 있는 숟가락을 다 대 봤다. 붙는 게 있고 안 붙는 게 있다. 10년을 쓴 숟가락인데 나도 처음 알았다.', place: 'kitchen', run: 'write', face: 'startled', home: 1 },
      ],
      3: [
        { t: '{아이}이/가 안 돌아가는 선풍기를 뜯어서 까맣게 탄 선을 찾아냈다. 고치지는 못했는데 왜 안 도는지는 이제 우리 식구가 다 안다.', place: 'living', run: 'write', face: 'focus', home: 1 },
        { t: '과학 선생님이 실험 준비를 {아이}한테 맡기셨다. {아이}은/는 다른 반이 할 실험까지 미리 다 해 봤다고 한다.', place: 'lab', run: 'write', face: 'proud', light: 'day' },
        { t: '세탁기에서 덜그럭 소리가 나는데 {아이}이/가 듣더니 거름망에 동전이 걸렸을 거라고 했다. 열어 보니 백 원짜리가 세 개 나왔다.', place: 'living', run: 'talk', face: 'proud', home: 1 },
      ],
    },
    shown: [
      { t: '인터넷이 느리다고 {아이}이/가 방마다 다니면서 속도를 적었다. 공유기를 신발장에서 꺼내 놓으니 내 방에서도 잘 된다.', place: 'living', run: 'write', face: 'focus', home: 1 },
      { t: '{아이}이/가 실험 보고서에 왜 틀리게 나왔는지까지 적어 냈다. 선생님이 그 쪽을 복사해서 반에 나눠 주셨다고 한다.', place: 'lab', run: 'write', face: 'shy', light: 'day' },
      { t: '과학 모의고사에서 {아이}이/가 표를 읽는 문제를 다 맞혔다. “우리 반에서 표는 내가 제일 많이 그려 봤을걸.”', place: 'classroom', run: 'write', face: 'proud', light: 'day', st: [2, 3] },
      { t: '냉장고에서 나는 소리를 {아이}이/가 시계를 보고 적었다. 43분에 한 번씩 난다. 고치러 온 기사님이 그 종이를 보더니 바로 부품을 가지러 가셨다.', place: 'kitchen', run: 'write', face: 'proud', home: 1 },
      { t: '전기 요금이 왜 올랐는지 {아이}이/가 찾아냈다. 코드를 하나씩 뽑아 보면서 적었단다. 범인은 내 전기방석이었다.', place: 'living', who: 'me', run: 'talk', face: 'giggle', home: 1 },
    ],
    last: [
      { t: '{아이}이/가 틀린 문제를 표로 만들어 책상 앞에 붙였다. 세 번 틀린 것만 빨간색이다. {언제} 때도 실험한 것을 저렇게 표로 그렸다.', place: 'desk', run: 'write', face: 'focus', light: 'night', home: 1 },
      { t: '과학 시험에 처음 보는 실험이 나왔는데 {아이}은/는 비슷한 걸 해 봤다고 한다. {언제} 때부터 실험한 저녁이 {번}번이다.', place: 'classroom', run: 'write', face: 'proud', light: 'day' },
    ],
    fx: '집중+3',
    day: {
      title: '다 쓴 실험 공책',
      text: '{아이}이/가 실험 공책 한 권을 끝까지 다 썼다. 과학관 선생님이 보시더니 청소년 탐구 대회에 이걸로 내 보라고 하셨단다. {아이}은/는 어려운 문제를 푸는 것도 재미있다고 한다.',
      scene: { place: 'lab', who: 'child', face: 'proud', light: 'day' },
      a: {
        name: '문제를 풀게',
        say: '“그럼 제일 어려운 문제 하나만 붙잡아 봐.”',
        gain: '학교 시험에서 수학도 1점 더 나와요.',
        loss: '',
        then: '{아이}이/가 한 문제를 4일 동안 붙들고 있었다. 밥 먹다가 일어나서 방으로 들어가더니 풀었다고 소리를 질렀다.',
        fx: '의욕+4 집중+3 피로+3',
        scene: { place: 'desk', who: 'child', face: 'cheer', light: 'night' },
      },
      b: {
        name: '탐구를 쓰게',
        say: '“공책에 적은 걸로 대회에 내 보자.”',
        gain: '대학 원서에 넣을 활동 기록이 늘어요.',
        loss: '',
        then: '보고서가 열네 쪽이 됐다. 상은 못 받았다. 심사한 선생님이 끝까지 읽은 보고서는 이것뿐이라고 뒷장에 적어 주셨다.',
        fx: '스스로+4 의욕+2 피로+4',
        scene: { place: 'desk', who: 'child', face: 'shy', light: 'night' },
      },
    },
  },
  make: {
    first: [
      { t: '현관에 못 보던 문패가 걸렸다. {아이}이/가 상자를 잘라 만든 것이다. 우리 식구 이름 옆에 작은 얼굴이 하나씩 있었다.', place: 'door', run: 'talk', face: 'proud', home: 1 },
      { t: '{아이}이/가 내 손을 잡아당겨 종이에 대고 그렸다. 손가락마다 다른 옷을 입혀 놓고 누가 누구인지 설명해 줬다.', place: 'living', run: 'write', face: 'giggle', home: 1 },
      { t: '{아이}이/가 양말에 단추 눈을 달아서 손에 끼고 왔다. 양말이 나한테 오늘 저녁은 뭐냐고 물었다. 나머지 한 짝은 아직 못 찾았다.', place: 'living', who: 'me', run: 'talk', face: 'giggle', home: 1 },
      { memory: 'fish', ask: '내가 만화 영화 만들면 제일 먼저 봐 줄 거지?', reply: '그럼 맨 앞에 앉아. 근데 찍을 때는 오면 안 돼.', t: '{아이}이/가 종이에 그린 물고기를 내 휴대폰으로 한 장씩 찍었다. 이어서 보니 물고기가 헤엄을 친다. 끝에 자막도 뜬다. ‘카메라 빌려주신 분’에 내 이름이 있다.', place: 'living', who: 'me', run: 'phone', face: 'proud', home: 1 },
      { ask: '펼치면 뭐가 튀어나오는 카드 있잖아. 그거 해 볼래.', reply: '누구 줄 건지는 비밀이야. 지금부터 내 책상 보지 마.', t: '생일도 아닌데 {아이}이/가 카드를 줬다. 펼치니까 종이 케이크가 일어선다. 초가 내 나이보다 여덟 개 적다. 종이가 모자랐단다.', place: 'living', who: 'me', run: 'talk', face: 'shy', home: 1 },
      { t: '{아이}이/가 우유갑으로 배를 만들어 세면대에 띄웠다. 돛에 내 이름이 적혀 있다. 3분 만에 가라앉았는데 선장은 살았다고 한다.', place: 'house:8', run: 'talk', face: 'proud', home: 1 },
    ],
    up: {
      1: [
        { t: '{아이}이/가 만든 15초짜리 영상을 할머니한테 보냈다. 할머니가 끄는 법을 몰라서 하루 종일 보셨단다.', place: 'living', run: 'phone', face: 'giggle' },
        { t: '{아이}이/가 택배 상자로 만든 집에 창문을 열두 개나 뚫었다. 버리지 말라고 지붕에 크게 적어 놨다.', place: 'living', run: 'write', face: 'focus', home: 1 },
        { t: '교실 뒤 게시판에 {아이} 그림이 붙었다. 다른 그림은 다 바뀌었는데 {아이} 것은 선생님이 그대로 두셨다고 한다.', place: 'classroom', run: 'cheer', face: 'shy', light: 'day' },
        { t: '{아이}이/가 안 입는 청바지를 잘라 필통을 만들었다. 바늘에 두 번 찔렸단다. 뒷주머니가 그대로 있어서 지우개는 거기 넣는다.', place: 'desk', run: 'write', face: 'proud', home: 1 },
        { t: '할머니 댁 벽에 {아이}이/가 그린 할머니 얼굴이 걸렸다. 주름을 하나도 안 그렸다. 할머니는 손님이 오면 꼭 그 앞에 앉히신다.', place: 'grandma', who: 'grandma', run: 'talk', face: 'shy' },
      ],
      3: [
        { t: '동네 분식집 사장님이 {아이}한테 메뉴판 그림을 부탁했다. 그림값은 2만 원이고 떡볶이는 앞으로 공짜란다.', place: 'snack', run: 'write', face: 'proud', light: 'day' },
        { t: '{아이}이/가 할머니 사진을 모아 3분짜리 영상을 만들었다. 할머니는 다 보시고 나서 한 번 더 틀어 달라고 하셨다.', place: 'living', run: 'talk', face: 'shy', home: 1 },
        { t: '올해 학교 축제 포스터는 {아이}이/가 그렸다. 학교에서 포스터에 그린 사람 이름을 적어 준 건 처음이라고 한다.', place: 'hallway', run: 'cheer', face: 'proud', light: 'day' },
      ],
    },
    shown: [
      { t: '{아이}이/가 반 티셔츠 그림을 맡았다. 밤 열한 시까지 세 장을 그려 놓고 셋 다 마음에 안 든다고 한다.', place: 'desk', run: 'write', face: 'focus', light: 'night', home: 1 },
      { t: '{아이}이/가 친구 생일에 영상을 만들어 줬다. 그 친구는 그날 쉬는 시간마다 그것만 봤다고 한다.', place: 'classroom', run: 'phone', face: 'giggle', light: 'day' },
      { t: '모둠 발표 자료를 {아이}이/가 혼자 다 만들었다. 힘들었겠다고 했더니 “남이 만든 거 고치는 게 더 힘들어” 한다.', place: 'classroom', run: 'write', face: 'focus', light: 'day' },
      { t: '할머니 휴대폰 단축 번호에 {아이}이/가 식구들 얼굴을 그려 넣어 드렸다. 이제 할머니가 치과에 전화해서 밥 먹었냐고 묻지 않으신다.', place: 'grandma', who: 'grandma', run: 'phone', face: 'giggle' },
      { t: '{아이}이/가 부러진 의자 다리를 고치면서 고양이 발을 그려 넣었다. 그 뒤로 식구들이 다 그 의자에만 앉으려고 한다.', place: 'kitchen', run: 'write', face: 'proud', home: 1 },
    ],
    last: [
      { t: '{아이}이/가 수능이 끝나면 만들 것을 공책에 적어 놨다. 열네 개다. 다 적고 나서는 그 공책을 서랍에 넣고 문제집을 폈다.', place: 'desk', run: 'write', face: 'focus', light: 'night', home: 1 },
      { t: '{아이}은/는 쉬는 시간 10분에 작은 그림을 하나 그리고 다시 문제를 푼다고 한다. {언제} 때부터 그리던 애라 문제집 귀퉁이마다 그림이 있다.', place: 'classroom', run: 'write', face: 'home', light: 'day' },
    ],
    fx: '의욕+4',
    day: {
      title: '반 애들이 돌려 본 영상',
      text: '{아이}이/가 만든 영상을 반 애들 스물여섯 명이 돌려 봤다. 다음 것도 만들어 달라는 애가 셋이다. {아이}은/는 저녁 내내 휴대폰을 봤다 내려놨다 한다.',
      scene: { place: 'room', who: 'child', face: 'shy', light: 'night' },
      a: {
        name: '혼자 만들게',
        say: '“만들고 싶은 거 만들어. 안 보여 줘도 돼.”',
        gain: '{아이} 집중력이 4 올라가요.',
        loss: '',
        then: '{아이}이/가 방문을 닫고 두 시간을 안 나왔다. 뭘 만드냐고 물으니 다 되면 보여 준다고 한다. 아직 안 보여 줬다.',
        fx: '집중+4 스트레스-4',
        scene: { place: 'room', who: 'child', face: 'focus', light: 'night' },
      },
      b: {
        name: '보여 주게',
        say: '“친구들한테 더 보여 줘.”',
        gain: '{아이} 친구 사이가 4 좋아지고, 가을 무대에서 훨씬 덜 떨어요.',
        loss: '',
        then: '두 번째 영상에는 반 애들이 둘 나온다. 애들이 대사를 외워서 따라 하고 다닌단다. {아이}은/는 재미없다는 댓글 하나를 열 번쯤 다시 읽었다.',
        fx: '친구+5 의욕+3 스트레스+3',
        scene: { place: 'classroom', who: 'child', face: 'giggle', light: 'day' },
      },
    },
  },
  mix: {
    first: [
      { st: [0], ask: '맨날 술래 정하다 싸우는데 나 좋은 생각 났어.', reply: '애들한테 먼저 해 보고, 되면 알려 줄게.', t: '“오늘은 술래 하겠다는 애가 네 명이나 됐어.” {아이}이/가 규칙 하나를 바꿨단다. 술래가 다음에 뭐 하고 놀지 고른다고.', place: 'door', run: 'talk', face: 'proud', home: 1 },
      { t: '{아이}이/가 밥을 먹다가 혼자 웃었다. 낮에 {친구}이/가 한 말이 이제야 웃기단다. 들어 보니 나는 하나도 안 웃겼다.', place: 'dinner', run: 'talk', face: 'giggle', home: 1 },
      { st: [0, 1], t: '두부를 사러 간 {아이}이/가 빈손으로 왔다. 가게 앞에서 처음 만난 애랑 놀았단다. 그 애 이름은 모르고 그 집 강아지 이름만 알아 왔다.', place: 'door', run: 'talk', face: 'giggle', home: 1 },
      { memory: 'calendar', ask: '나 애들 생일 안 까먹는 법 알아냈어.', reply: '우리 집 달력에 나도 뭐 좀 써도 돼? 빨간 날은 안 건드릴게.', t: '{아이}이/가 달력에 친구들 생일을 적어 놨다. 내 생일 칸에만 물음표가 있다. 좀 섭섭하다고 했더니 “그건 선물을 아직 못 골라서 그래.”', place: 'living', who: 'me', run: 'talk', face: 'home', home: 1 },
      { t: '저녁을 차리는데 {아이}이/가 그릇을 하나 더 놓는다. “{친구}도 먹고 간대. 말 안 했나?” 찌개에 물을 한 컵 더 부었다.', place: 'kitchen', who: 'friend', run: 'talk', face: 'giggle', home: 1 },
      { t: '{아이}이/가 친구 셋하고 찍은 사진을 보여 주면서 한 명씩 소개했다. 누가 뭘 못 먹는지까지 말해 준다. 나는 그새 이름 하나를 까먹었다.', place: 'living', who: 'me', run: 'talk', face: 'home', home: 1 },
    ],
    up: {
      1: [
        { t: '놀이터에 처음 보는 애가 있었는데 10분 뒤에 {아이}이/가 그 애 자전거를 타고 있었다.', place: 'playground', run: 'cheer', face: 'cheer', light: 'day', st: [0] },
        { t: '새로 전학 온 애가 급식실에 혼자 앉아 있길래 {아이}이/가 식판을 들고 옆으로 갔다고 한다. 어제는 둘이 먹었고 오늘은 넷이 먹었다.', place: 'cafeteria', run: 'talk', face: 'giggle', light: 'day' },
        { t: '토요일에 {아이} 친구가 여섯 명이나 왔다. 신발이 현관에 다 안 들어가서 두 켤레는 문밖에 뒀다.', place: 'living', run: 'cheer', face: 'cheer', light: 'day', home: 1 },
        { t: '편의점 사장님이 {아이}한테 우산을 빌려주셨다. 인사를 하도 잘해서 이름도 아신단다. 나는 거기를 3년 다녔는데 아직 “저기요”다.', place: 'door', run: 'walk', face: 'home', light: 'rain', home: 1 },
        { t: '{아이} 옆자리 애는 하루에 세 마디를 한단다. 그중 두 마디를 {아이}한테 한다. 뭐라고 하냐고 물으니 “지우개”랑 “고마워”란다.', place: 'classroom', run: 'talk', face: 'giggle', light: 'day' },
      ],
      3: [
        { t: '{아이}은/는 반장 선거에 안 나갔는데 네 표가 나왔다. “나는 나 안 찍었어.” 넷이 누구인지 며칠째 찾고 있다.', place: 'classroom', run: 'cheer', face: 'startled', light: 'day' },
        { t: '{아이}이/가 감기로 하루 결석했는데 필기를 찍어 보낸 애가 다섯이다. 똑같은 수학 공책 사진이 다섯 장 왔다.', place: 'room', run: 'phone', face: 'giggle', home: 1 },
        { t: '학교에 갔더니 처음 보는 애들이 나한테 인사를 했다. “{이름} {나}시죠?” 세 명이 똑같이 물었다.', place: 'gate', who: 'me', run: 'walk', face: 'startled', light: 'day' },
      ],
    },
    shown: [
      { t: '{아이}이/가 버스에서 졸았는데 얼굴만 아는 옆 반 애가 깨워 줘서 제때 내렸다고 한다. {아이}은/는 그 애 이름을 모르는데 그 애는 {아이} 이름을 불렀다.', place: 'busStop', run: 'walk', face: 'startled', light: 'dusk' },
      { t: '싸운 애 둘이 {아이}한테 따로따로 전화를 했다. {아이}은/는 저녁을 먹다가 전화를 두 번 받더니 내일 셋이 떡볶이를 먹기로 했다고 한다.', place: 'dinner', run: 'phone', face: 'home', home: 1 },
      { t: '반 대항 경기에 나갈 사람을 {아이}이/가 제일 먼저 다 적었다. 반에서 누가 뭘 잘하는지 안 물어봐도 안다.', place: 'classroom', run: 'write', face: 'proud', light: 'day' },
      { t: '{아이}과/와 시장에 갔는데 인사하는 사람이 넷이었다. 하나는 옆 학교 애고 하나는 떡집 딸이란다. 나는 뒤에서 장바구니만 들고 서 있었다.', place: 'street', who: 'me', run: 'walk', face: 'cheer', light: 'day', home: 1 },
      { t: '비가 쏟아졌는데 {아이}이/가 우산도 없이 안 젖고 왔다. 세 명이 번갈아 씌워 줬단다. 마지막 애는 집이 반대쪽이라고 한다.', place: 'door', run: 'walk', face: 'home', light: 'rain', home: 1 },
    ],
    last: [
      { t: '수학 문제에 막힌 {아이}이/가 친구한테 전화를 걸더니 3분 만에 풀었다. 국어는 누구, 과학은 누구한테 물을지 다 정해 놨단다.', place: 'desk', run: 'phone', face: 'giggle', light: 'night', home: 1 },
      { t: '저녁 먹기 전에 {아이}이/가 고3 애들을 데리고 운동장을 한 바퀴 걷는다고 한다. 처음에는 둘이었는데 이제 아홉 명이 따라 걷는다.', place: 'field', run: 'walk', face: 'cheer', light: 'dusk' },
    ],
    fx: '스트레스-4',
    day: {
      title: '토요일마다 모이는 아이들',
      text: '{아이}이/가 토요일마다 애들을 불러 모은다. 지난주에는 여섯이었는데 이번 주에는 열 명이 온다. 그런데 {친구}은/는 둘이서만 놀던 때가 더 좋았다고 했단다.',
      scene: { place: 'playground', who: 'friend', face: 'cheer', light: 'day' },
      a: {
        name: '여럿이',
        say: '“다 같이 놀아. 먹을 건 내가 살게.”',
        gain: '친구 문제가 생겨도 덜 커져요.',
        loss: '',
        then: '열 명이 두 편으로 나눠서 해 질 때까지 놀았다. 치킨 세 마리가 10분 만에 없어졌다. {친구}은/는 먼저 집에 갔다고 한다.',
        fx: '친구+6 현금-6 피로+2',
        scene: { place: 'playground', who: 'friend', face: 'cheer', light: 'dusk' },
      },
      b: {
        name: '깊이',
        say: '“{친구}하고 둘이 노는 날도 만들어.”',
        gain: '{아이} 스트레스가 3 내려가고, 친구와 틀어져도 빨리 풀려요.',
        loss: '',
        then: '{아이}이/가 {친구}과/와 둘이 자전거를 타고 네 시간을 나갔다 왔다. 무슨 얘기를 했냐고 물었더니 비밀이라고 한다.',
        fx: '스트레스-5 친구+3 신뢰+2',
        scene: { place: 'riverBike', who: 'friend', face: 'giggle', light: 'day' },
      },
    },
  },
}
// 2단계 힘이 둘이 된 날 반 애들이 부르는 이름. 앞의 말은 왜 그렇게 부르는지다.
const giftNicks = {
  'run+read': ['운동장 사서', '쉬는 시간마다 운동장을 한 바퀴 뛰고 들어와서 책을 펴서'],
  'run+dig': ['초시계', '뛸 때마다 몇 초인지 재서 공책에 적어서'],
  'run+make': ['해설 위원', '애들 뛰는 것을 찍어서 해설까지 붙여 줘서'],
  'run+mix': ['주장', '공 하나만 들고 나가면 애들이 다 따라 나와서'],
  'read+dig': ['걸어 다니는 도감', '벌레든 별이든 이름을 물으면 바로 대답해 줘서'],
  'read+make': ['작가님', '지어낸 이야기를 만화로 그려서 반에 돌려서'],
  'read+mix': ['줄거리', '책을 안 읽은 애들한테 쉬는 시간마다 줄거리를 얘기해 줘서'],
  'dig+make': ['발명가', '고장 난 것을 뜯어서 다른 것으로 만들어 와서'],
  'dig+mix': ['수리점', '애들이 뭐가 고장 나면 다 들고 와서'],
  'make+mix': ['감독님', '애들을 불러 모아서 영상을 찍어서'],
}
