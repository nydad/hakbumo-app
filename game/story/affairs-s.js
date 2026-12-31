'use strict'
// 편이 갈리는 큰일 여덟. 한쪽 말만 들으면 다른 쪽이 서운해서 찾아온다(engine/forms.js 의 side).
// 원래 있던 이야기의 보기마다 누구 쪽을 든 것인지 적고, 서운한 사람이 찾아오는 이야기를 쪽마다 하나씩 새로 썼다.
// 찾아온 이야기의 보기는 셋 다 같은 차례다. 그 사람 말을 듣는다, 둘 다 챙긴다(힘이 많이 든다), 모른 척한다.
{
  const page = (id, e) => ({
    id,
    chain: true,
    ...e,
    pick: e.pick.map((p, i) => ({ heat: [-8, -12, 10][i], ...p })),
  })
  // 첫날 방문을 열었을 때 본 것, 아랫집에서 함께 들은 것, 이미 정한 시간을 차례대로 짚는다.
  const feet = (s) => {
    const { cause, open, ten, mat, heard, visited } = floorRecord(s)
    const start = '{아이}이/가 까치발로 벽을 짚고 화장실에 간다. 왜 그러냐고 했더니 발꿈치를 든 채로 돌아봤다. '
    if (cause === 'next' && heard) return start + '“내가 안 움직일 때도 쿵 했잖아. 근데 왜 우리만 살살 걸어야 돼?”'
    if (cause === 'baby' && visited) return start + '“아기 깰까 봐. 근데 나 화장실 물은 내려도 돼?”'
    if (ten) return start + '“열 시 지났잖아. 이 시간엔 물 한 잔 마시는 것도 시끄러울까 봐.”'
    if (open === 0) {
      if (cause === 'ours') return start + '“그날 내 방에서 소리 난 건 맞아. 근데 어제는 진짜 안 뛰었어. 그것도 나야?”'
      if (cause === 'next') return start + '“그날 나 침대에서 책 보고 있던 거 {나}도 봤잖아. 또 나라고 하면 어떡해?”'
      return start + '“그날 나 숙제하고 있는 거 봤잖아. 물 마시러 나온 것도 들렸대?”'
    }
    if (mat) return start + '“매트가 여기서 끝나잖아. 여기부터는 내 발소리 들릴 거 아냐.”'
    if (open === 1 && cause === 'next') return start + '“그때 나 누워 있었다고 했잖아. 근데 왜 죄송하다고 했어?”'
    if (open === 2) return start + '“또 인터폰 오면 우리 집 아니라고 해 줄 거지?”'
    return start + '“아랫집에서 또 시끄럽다고 하면 나 때문이라고 할까 봐.”'
  }
  const askFeet = (s) => {
    const { cause, open, heard, ten } = floorRecord(s)
    if (cause === 'next' && heard) return '“네가 안 움직일 때도 났지. 나도 들었어.” 그랬더니 {아이}이/가 두 발을 바닥에 딱 붙였다. 손을 잡아 달래서 화장실 앞까지 갔다.'
    if (ten) return '“열 시에 걸으면 안 된다는 뜻은 아니야.” 내가 먼저 맨발로 걸었다. {아이}이/가 내 뒤를 바짝 따라왔다. 먼저 한 바퀴 더 돌자고 한 건 나다.'
    if (cause === 'ours') return (open === 0 ? '“그날하고 어제는 다른 날이지.” ' : '어젯밤에 뭘 했는지 끝까지 들었다. ') +
      '의자를 끌고 뛰어다닌 날도 있고, 불을 끄고 누워만 있던 날도 있단다. “내가 자고 있을 때도 울린 거 알아?” 인터폰 소리에 깨서 방문 뒤에 서 있었단다.'
    if (cause === 'baby') return '물 마시러 갈 때도 참을 만큼 참는다고 했다. “그건 참지 마. 꼭 가.” 불을 켜 주려고 일어났더니 {아이}이/가 먼저 스위치를 눌렀다.'
    return '“나 책 한 쪽도 못 읽었어.” 쿵 소리가 나면 다음엔 인터폰이 울리나 싶어서 같은 줄만 읽었단다. 오늘은 나도 옆에 누워 같이 읽었다.'
  }
  const downstairs = (s) => {
    const { cause, visited, note, ten, mat } = floorRecord(s)
    const first = '아랫집 아저씨가 약 봉투를 들고 올라오셨다. “집사람이 잠을 못 자서 병원에 갔어요. '
    if (visited && cause === 'baby') return first + '아기 봐 주느라 낮에도 못 자는데 밤만이라도 좀 부탁드려요.”'
    if ((visited && cause === 'next') || note === 0) return first + (cause === 'next'
      ? '관리실에서도 아직 소리 나는 데를 못 찾았대요. 같이 좀 알아봐 주시겠어요?”'
      : '저번에 내려와 주셔서 고마웠는데 아직도 밤이면 깜짝깜짝 놀라요.”')
    if (ten) return first + '열 시 넘으면 조심해 주신다고 하셨는데 어제도 소리가 났어요.”'
    if (mat) return first + '요 며칠은 조용하다가도 쿵 하는데 혹시 들으셨어요?”'
    return first + '언제 어떤 소리가 들리는지 한 번만 들어 봐 주시겠어요?”'
  }
  const listenBelow = (s) => {
    const { cause, note, mat } = floorRecord(s)
    if (cause === 'next') return '주스를 한 병 사 들고 내려갔다. {아이}이/가 걸을 때는 조용했다. 걸음을 멈췄다는 전화를 받는 순간 벽 너머로 쿵 소리가 났다. 아저씨랑 나랑 동시에 옆을 봤다.'
    if (cause === 'baby') return '과일을 사 들고 내려갔다. {아이}한테 걸어 보라고 했더니 작은 발소리가 났다. 그러자 안방에서 아기가 울고 누가 급히 자장가를 불렀다.'
    const where = note === 0 ? '지난번엔 관리실 분과, 이번엔 아저씨와 같이 들었다. ' : '{아이}한테 평소처럼 걸어 보라고 하고 내려가 같이 들었다. '
    return where + (mat ? '매트 위는 조용했다. 의자 발에 붙인 천이 떨어졌는지 드르륵 소리가 났다. ' : '의자 끄는 소리가 제일 크게 났다. ') + '의자 발에 끼울 고무를 사러 밤에 마트까지 갔다 왔다.'
  }
  // 뒷말로 싸운 상대와 실제로 얘기를 나눈 집인가.
  const heardThem = (s) => on(s, 'talkMoms') || s.seen['w-talk-hurt-you'] != null
  affairStories.push(
    page('w-three-hurt-me', {
      keepAnswer: true,
      topic: '가족', place: 'room', who: 'child', face: 'sulky', tone: 'awkward', alarm: 'talk',
      title: '“왜 걔네 편만 들어?”',
      text: (s) => pastChoice(s, 'w-three-open') === 2
        ? '“다른 애랑 놀면 된다며. 그럼 ' + (schoolToday(s) ? '내일 아침에 누구랑 학교 가?' : '학교 갈 땐 누구랑 같이 가?') + '” {아이}이/가 방에서 나와 따졌다. “{나}은/는 왜 걔네 생각만 해? 나도 속상하단 말이야.” 내가 쉽게 한 말을 여태 담아 두고 있었다.'
        : '{아이}이/가 방에서 나오더니 따졌다. “{나}은/는 왜 맨날 {친구}이랑/랑 {상대} 편만 들어? 나도 속상하단 말이야.” 셋이 싸운 뒤로 내가 제 속은 제대로 안 물어봐 준 게 서운했던 모양이다.',
      pick: [
        { say: '하던 일을 놓고 {아이} 말부터 다 듣는다', mark: '묻기', fx: '신뢰+9 체력-7', then: '{아이}은/는 배드민턴 치던 날 얘기부터 다시 했다. 나는 벌써 들은 얘기인데도 처음 듣는 데가 두 군데나 있었다. 말을 끊지 않으니까 삼십 분을 혼자 떠들었다.' },
        { say: '{아이} 말을 듣고 두 애도 불러 밥을 먹인다', mark: '함께', fx: '신뢰+5 친구+5 체력-15 현금-4', place: 'dinner', then: '낮에는 {아이} 얘기를 듣고 저녁에는 셋을 앉혀 놓고 볶음밥을 해 줬다. 처음 십 분은 숟가락 소리만 났다. 그러다 {상대}이/가 계란을 더 달라고 해서 다들 웃었다.' },
        { say: '“너도 잘한 거 없잖아”라고 한다', mark: '밀기', fx: '짜증-6 체력+4 신뢰-12', then: '{아이}은/는 “그럴 줄 알았어” 하고 문을 닫았다. 다들 조금씩 잘못했다는 뜻이었는데 저녁밥을 푸다가 후회했다. {아이}은/는 밥을 반도 안 먹고 일어났다.' },
      ],
    }),
    page('w-three-hurt-you', {
      atSchool: true,
      topic: '친구', place: 'street', who: 'friend', tone: 'awkward', alarm: 'bell',
      title: '{친구}이/가 나를 보고 돌아갔다',
      text: '집 앞에서 {친구}이랑/랑 {상대}을/를 만났다. 늘 먼저 인사하던 애들인데 나를 보고 길을 건너가 버린다. {아이} 말로는, 내가 자기들을 나쁜 애로 볼까 봐 둘이 나를 피하는 거란다.',
      pick: [
        { say: '따라가서 음료수를 사 주고 얘기를 듣는다', mark: '묻기', fx: '친구+8 현금-1 체력-6 신뢰-3', place: 'store', then: '편의점 앞에서 {친구}이/가 말했다. “저희도 셋이 놀고 싶은데 자꾸 한 명이 남아요.” 듣고 보니 그 말도 맞다. 집에 오니 {아이}은/는 걔네랑 무슨 얘기를 했냐고 두 번 물었다.' },
        { say: '집에 데려와 {아이}까지 셋이 얘기하게 한다', mark: '함께', fx: '친구+7 스트레스-5 신뢰+4 체력-10 짜증+3', place: 'living', then: '셋을 거실에 앉혀 놓고 나는 부엌에서 안 듣는 척했다. 큰소리가 한 번 나서 뛰어나갈 뻔했다. 한 시간 뒤에 나가 보니 셋이 과자 봉지를 놓고 휴대폰을 보고 있었다.' },
        { say: '모른 척하고 그냥 집에 들어간다', mark: '기다리기', fx: '체력+7 짜증-5 친구-6 스트레스+3', then: (s) => '애들 싸움 때문에 어른이 길에서 말을 거는 것도 이상해서 그냥 왔다. ' + (s.turn < 60 && s.forks?.far1?.i === 0 ? '다음 날 교문 앞에 내려 주는데 {친구}이/가 안 기다리고 있었다. {아이}은/는 혼자 교실로 들어갔다.' : '다음 날부터 {친구}은/는 {아이}을/를 데리러 우리 집에 안 온다. {아이}은/는 혼자 학교에 갔다.') },
      ],
    }),
    page('w-talk-hurt-me', {
      topic: '사춘기', place: 'shutDoor', who: 'me', face: 'sulky', tone: 'upset', alarm: 'knock',
      keepAnswer: true,
      title: '“{나}도 내 말 안 믿어?”',
      text: (s) => {
        const who = heardThem(s) ? '“{상대}네 얘기는 다 들어 주면서.”' : '“내 편은 하나도 안 들어 주고.”'
        const what = on(s, 'talkSorry') ? '“내가 미안하다고 했다고 다 내 잘못은 아니잖아.”'
          : on(s, 'talkClear') ? '“그거 내가 한 말 아니라는 거 이제 알잖아.”'
          : '“{나}도 나 때문에 셋이 싸웠다고 생각하지?”'
        return '저녁 먹으라고 불렀는데 {아이}이/가 문을 안 연다. ' + what + ' ' + who
      },
      pick: [
        { say: '문 앞에 앉아서 {아이} 얘기를 듣는다', mark: '기다리기', fx: '신뢰+9 체력-8', then: (s) =>
          '문 앞에 앉았다. ' + ({
            said: '“흉본 건 맞아. 근데 {셋째}이/가 속상하대. 그럼 나보고 걔 편도 들지 말라고?”',
            heard: '“애들 앞에서 내가 소리 지른 건 다들 기억해. 걔가 내 흉본 건 아무도 얘기 안 하고.”',
            added: '“서먹하다고 했어. 싫다고 안 했어. 그게 어떻게 같은 말이야.”',
          })[truthOf(s, 'talk')] + ' 국이 다 식고 다리가 저릴 때쯤, 문이 살짝 열렸다.' },
        { say: '{아이} 말을 받아 적어 {상대}네에 전화한다', mark: '함께', fx: '신뢰+6 스트레스+4 체력-14 짜증-3', then: (s) => !heardThem(s) ? '{아이}이/가 부르는 대로 받아 적었다. 그걸 들고 전화하니 {상대}네도 자기네가 들은 말을 읽어 줬다. 두 가지는 같았고 하나는 서로 다르게 알고 있었다. {아이}한테 숨기지 않고 다 말해 줬다. 전화를 끊으니 열 시였다.' : '{상대}네에서 들은 말을 {아이}한테 숨기지 않고 다 말해 줬다. {아이}은/는 두 가지는 맞고 하나는 아니라고 했다. 그걸 적어서 그 집에 전화하니 그쪽도 하나는 잘못 들었다고 했다. 전화를 끊으니 열 시였다.' },
        { say: '“너는 잘못한 거 없어?” 하고 문밖에서 묻는다', mark: '밀기', fx: '짜증-5 신뢰-13 체력+3', then: (s) => '방에서 아무 소리도 안 났다. 저녁상을 치우고 나서 보니 ' + (hasCell(s) ? '{아이} 휴대폰' : '집 태블릿') + '에 저장된 내 이름이 바뀌어 있었다. 뭐라고 바꿨는지는 말하고 싶지 않다.' },
      ],
    }),
    page('w-talk-hurt-you', {
      atSchool: true,
      topic: '이웃', place: 'living', who: 'meOnly', face: 'uneasy', tone: 'call', alarm: 'phone',
      title: '{상대} 엄마가 울면서 전화했다',
      keepAnswer: true,
      text: (s) => (on(s, 'talkMoms') || pastChoice(s, 'w-talk-hurt-me') === 1
        ? '{상대} 엄마한테서 다시 전화가 왔다. “지난번에 전화 끊고 나서 내내 마음에 걸렸어요.”'
        : '{상대} 엄마한테서 전화가 왔다. “저희 애 얘기도 좀 들어 보세요.”') +
        (s.seen['w-talk-moms'] != null ? ' 단톡방에 글이 올라온 뒤로 {상대}이/가 밥을 잘 못 먹는다고 한다.' : ' 며칠째 {상대}이/가 밥을 못 먹는다고 한다.') + ' 수화기 너머로 코 푸는 소리가 났다.',
      pick: [
        { say: '{상대}이/가 들은 말부터 끝까지 듣는다', mark: '묻기', plain: true, fx: '친구+5 체력-7 신뢰-4 짜증-3', then: '{상대}이/가 들었다는 말은 내가 알던 것보다 심했다. 미안하다고 했더니 {상대} 엄마도 목소리가 풀렸다. {아이}은/는 내가 왜 사과하냐며 입이 나왔다.' },
        { say: '두 집이 애들을 데리고 같이 만난다', mark: '함께', plain: true, fx: '친구+6 체력-15 현금-3 짜증-3', place: 'snack', who: 'friend', face: 'quiet', tone: 'listen', then: '분식집에 넷이 앉았다. 애들은 떡볶이만 뒤적였고 말은 어른 둘이 다 했다. 그래도 나올 때 {상대}이/가 {아이}한테 휴지를 건네줬다. 집에 오니 어깨가 딱딱하게 뭉쳐 있었다.' },
        { say: '“저희 애도 힘들어요” 하고 끊는다', mark: '나서기', fx: '짜증-7 신뢰+3 친구-11', place: 'living', who: 'me', face: 'quiet', tone: 'listen', then: '끊고 나니 속은 시원했다. 그런데 다음 날 다른 엄마한테서 {상대} 엄마가 많이 울었다는 얘기를 들었다. {상대}이랑/랑 친한 애들은 이제 {아이}한테 말을 안 건다.' },
      ],
    }),
    page('w-moms-hurt-one', {
      topic: '이웃', place: (s) => (countryside(s) ? 'busStop' : 'elevator'), who: 'moms', tone: 'awkward', alarm: 'talk',
      title: '{이웃} 엄마가 한마디 했다',
      text: (s) => {
        const called = pastAffairChoice(s, 'w-moms-open') === 1
        const crossed = s.seen['w-moms-mart'] != null
        return (countryside(s) ? '정류장에서 버스를 기다리는데' : '엘리베이터 문이 닫히는데') + ' {이웃} 엄마가 앞만 보고 말했다. ' +
          (pastAffairChoice(s, 'w-moms-post') === 0 ? '“단톡방에 쓰신 글, 세 번 읽었어요. 저도 할 말이 있어요.”'
            : on(s, 'momsDenied') ? '“같이 앉아서 맞춰 보자고 하셨잖아요, 마트에서. 저는 연락 기다렸는데.”'
            : crossed ? '“마트에서 하신 말씀, 그게 다예요? 전 할 말이 더 있었는데.”'
            : called ? '“그날 전화는 제가 끊었죠. 다시 걸어서 뭐라고 할지 모르겠더라고요.”'
            : s.seen['w-moms-coffee'] != null ? '“{친구} 엄마랑은 카페도 가셨다면서요. 저한테는 안 물어보시고.”'
            : '“저한테는 궁금한 거 없으세요?”')
      },
      pick: [
        { say: (s) => (countryside(s) ? '버스를 한 대 보내고 그 집 얘기를 듣는다' : '같이 내려서 그 집 얘기를 듣는다'), mark: '묻기', plain: true, flag: 'momsTalked', fx: '짜증-7 체력-8 스트레스+2', then: (s) => (countryside(s) ? '정류장 의자에 앉아 버스 두 대를 더 보냈다. ' : '놀이터 의자에 앉아 한 시간을 들었다. ') +
          (pastAffairChoice(s, 'w-moms-open') === 1 ? '“실은 그날 전화도 받지 말까 했어요. 목소리 들으면 울 것 같아서요.” 그 말은 처음 들었다.' : '“눈만 마주치면 피하시니까 저도 모르게 오기가 나더라고요.” 나도 그랬다고 했다.') +
          // 애들이 먼저 틀어진 집에서 아직 그걸 모르면 여기서 한마디를 듣는다.
          (truthOf(s, 'moms') === 'kids' && pastAffairChoice(s, 'w-moms-child') !== 0 && !on(s, 'momsHeard') && !on(s, 'momsMet') ? ' 헤어질 때 애들 얘기는 {아이}한테 물어보라고 했다.' : '') +
          ' 집에 오니 {아이}이/가 배고프다며 시계를 가리켰다.' },
        { say: '{친구} 엄마까지 불러 셋이 커피를 마신다', mark: '함께', flag: 'momsTalked', fx: '짜증-10 체력-15 현금-2', place: 'moms', then: '셋이 앉으니 처음에는 커피 얘기만 했다. {친구} 엄마가 먼저 자기가 말을 옮겼다고 했다. 다들 집에 갈 시간이 지나서야 일어났다. 저녁은 시켜 먹었다.' },
        { say: (s) => (countryside(s) ? '“바빠서요” 하고 먼저 일어난다' : '“바빠서요” 하고 먼저 내린다'), mark: '기다리기', fx: '체력+6 짜증+7', then: (s) => countryside(s) ? '집까지 두 정거장을 걸었다. 생각하니 내가 타야 할 버스였다. 그 뒤로 {이웃} 엄마는 내가 서 있으면 정류장 뒤쪽에 가서 선다.' : '내려서 생각하니 우리 층도 아니었다. 계단으로 두 층을 걸어 올라갔다. 그 뒤로 {이웃} 엄마는 내가 타 있으면 다음 엘리베이터를 기다린다.' },
      ],
    }),
    page('w-moms-hurt-two', {
      topic: '이웃', place: 'store', who: 'moms', tone: 'awkward', alarm: 'chat',
      title: '{친구} 엄마가 답을 안 한다',
      text: (s) => {
        // {이웃} 엄마한테 전화 한 통 건 것이 다인 집에서는 그 전화를 두고 서운해한다.
        const only = pastAffairChoice(s, 'w-moms-open') === 1 && ['child', 'mart', 'post', 'bell', 'hurt-one'].every((k) => s.seen['w-moms-' + k] == null)
        return (classWeek(s) ? '' : '개학 ') + '준비물을 물어보려고 {친구} 엄마한테 문자를 했는데 하루가 지나도 답이 없다. 마트에서 마주친 {친구} 엄마가 말했다. “' +
          (only ? '저한테는 말도 없이 {이웃} 엄마한테 바로 전화하셨다면서요.' : '요즘 {이웃} 엄마 걱정만 하신다면서요.') + ' 말 전한 저만 이상한 사람 됐네요.”'
      },
      pick: [
        { say: '장바구니를 내려놓고 그 말부터 듣는다', mark: '묻기', fx: '체력-6 짜증+1', then: '두부 앞에 서서 이십 분을 들었다. {친구} 엄마는 말을 전한 게 미안해서 먼저 연락한 건데 자기만 빠진 것 같았다고 했다. 준비물은 그 자리에서 알려 줬다.' },
        { say: '다음 모임을 다 같이 하자고 문자를 돌린다', mark: '함께', fx: '짜증-7 체력-14 현금-3', place: 'chat', then: '한 명씩 따로 다섯 번을 쓰고, 모일 자리도 내가 3만 원을 내고 빌렸다. {이웃} 엄마는 일이 있어서 못 온다고 했다. 그날 온 사람은 {친구} 엄마랑 {상대} 엄마 둘이었다. 그래도 빌린 두 시간을 꽉 채우고 나왔다.' },
        { say: '“그런 거 아니에요” 하고 계산하러 간다', mark: '기다리기', plain: true, fx: '체력+5 신뢰-2 스트레스+4', then: (s) => '계산대에서 뒤를 보니 {친구} 엄마는 벌써 가고 없었다. 준비물은 끝내 못 물어봤다. ' + (classWeek(s) ? '다음 날 {아이}은/는 리코더를 옆 반에서 빌렸다고 한다.' : '저녁에 {아이}이/가 서랍에서 구겨진 안내문을 찾아 왔다.') },
      ],
    }),
    page('w-granny-hurt-her', {
      // 할머니 댁에서 벌어지는 이야기라 우리 집에 모셔 온 뒤에는 오지 않는다.
      if: (s) => !on(s, 'grannyHome'),
      topic: '할머니', place: 'grandma', who: 'grandmaMe', tone: 'awkward', alarm: 'phone',
      title: '“나 없는 데서 정했더구나”',
      // 어디서 지내실지는 검사 결과가 나온 뒤에야 얘기한다.
      text: (s) => '할머니 댁에 반찬을 갖다드리러 갔는데 할머니가 냉장고 문도 안 열어 보신다. “' + (s.seen['w-granny-result'] != null ? '병원 갈 일도, 내가 지낼 데도 너희끼리' : '나를 병원에 데려간다고 너희끼리') + ' 다 정했더구나. 나한테는 왜 안 물어보니.” 큰집에서 들으신 모양이다.',
      pick: [
        { say: '앉아서 어떻게 하고 싶으신지 여쭤본다', mark: '묻기', plain: true, fx: '짜증-5 신뢰+3 체력-10', then: '할머니는 집에서 화분 물을 주면서 지내고 싶다고 하셨다. 같은 말씀을 네 번 하셨는데 네 번 다 똑같았다. 큰집에서 전화가 두 통 왔는데 못 받았다.' },
        { say: '큰집을 불러 할머니 앞에서 같이 정한다', mark: '함께', fx: '부부+5 짜증-4 체력-15 현금-5', then: (s) =>
          // 검사를 받으러 가기 전인지, 결과까지 들은 뒤인지에 따라 하시는 말씀이 다르다.
          '큰집 식구들이 과일을 사 들고 왔다. 저녁거리는 내가 5만 원어치 사 갔다. 다 같이 여쭤보니 할머니가 ' +
          (s.seen['w-granny-result'] != null ? '약은 시키는 대로 먹을 테니 집에서 지내고 싶다고' : s.seen['w-granny-test'] != null ? '큰 병원까지는 가 보겠다고' : '병원은 좀 더 생각해 보겠다고') +
          ' 하셨다. 설거지를 하고 나니 허리가 안 펴졌다.' },
        { say: '“다 어머니 생각해서 그런 거예요” 한다', mark: '밀기', plain: true, fx: '체력+5 짜증+6 신뢰-3', then: '할머니는 그러냐고 하시고 텔레비전을 켜셨다. 반찬통은 식탁에 그대로 있었다. 다음 날 전화를 드렸더니 바쁘다고 먼저 끊으셨다.' },
      ],
    }),
    page('w-granny-hurt-kin', {
      topic: '가족', place: 'kitchenNight', who: 'meOnly', tone: 'call', alarm: 'phone',
      title: '큰집에서 서운하다고 전화가 왔다',
      text: (s) =>
        '밤에 큰집에서 전화가 왔다. “할머니 일을 왜 우리는 제일 나중에 들어? 우리는 자식 아니야?” ' +
        // 우리 집으로 모셔 온 집과, 앞에서 큰집에 한 번이라도 알린 집. 할머니가 서운해하신 날(hurt-her)에는 벌써 큰집이랑 통화한 뒤다.
        (on(s, 'grannyHome') && pastChoice(s, 'w-granny-room') !== 1
          ? '할머니를 우리 집으로 모셔 왔다는 말을 아직 못 했다.'
          : ['open', 'result', 'room'].some((id) => pastChoice(s, 'w-granny-' + id) === 1)
          ? '지난번에는 바로 알렸는데, 그 뒤에 있었던 일은 미루다가 아직 말을 못 했다.'
          : s.seen['w-granny-hurt-her'] != null || s.seen['w-granny-kin'] != null
          ? '할머니가 길을 잃으신 건 큰집도 아는데, 그 뒤에 있었던 일은 미루다가 아직 말을 못 했다.'
          : '길을 잃으신 뒤로 할머니 말씀대로만 하느라 큰집에는 말을 못 했다.'),
      pick: [
        { say: '있었던 일을 처음부터 다 말해 준다', mark: '맡기기', fx: '부부+6 체력-6 짜증+4', then: '한 시간 가까이 통화했다. 큰집은 다음 병원 날에는 자기네가 모시고 가겠다고 했다. 할머니께 말씀드리니 걔네 차는 멀미가 난다며 싫어하셨다.' },
        { say: '달력을 만들어 할머니와 큰집에 다 보낸다', mark: '규칙', fx: '부부+9 체력-14', place: 'fridge', tone: 'tired', then: (s) => (on(s, 'grannyHome') ? '누가 언제 할머니를 모시는지 색깔별로 적었다. 우리 집 냉장고에도 글씨를 크게 써서 붙였다. ' : '누가 언제 가는지 색깔별로 적었다. 할머니 댁 냉장고에는 글씨를 크게 써서 붙여 드렸다. ') + '만드는 데 이틀 밤이 걸렸다. 큰집에서는 왜 자기네만 회색이냐고 문자가 왔다.' },
        { say: '“저희도 바빴어요” 하고 끊는다', mark: '기다리기', fx: '체력+5 짜증-3 부부-10', who: 'family', face: 'quiet', tone: 'listen', then: '전화를 끊고 나니 옆에서 듣던 식구들이 다 나를 봤다. 다음 달 할머니 병원비를 나누자는 문자에 큰집은 아직 답이 없다.' },
      ],
    }),
    page('w-floor-hurt-them', {
      topic: '이웃', place: 'door', who: 'meOnly', tone: 'awkward', alarm: 'knock',
      title: '아랫집 아저씨가 올라오셨다',
      keepAnswer: true,
      text: downstairs,
      pick: [
        { say: '언제 제일 시끄러운지 여쭤보고 적는다', mark: '묻기', plain: true, fx: '짜증-4 체력-7 스트레스+4', then: '밤 열 시 사십 분과 아침 여섯 시라고 하셨다. 날짜까지 적어 오셨다. {아이}은/는 문 뒤에서 듣다가 발끝으로 걸어 들어갔다.' },
        { say: '아랫집에 내려가 {아이} 방 소리를 같이 듣는다', mark: '함께', plain: true, fx: '짜증-6 스트레스-4 체력-13 현금-2', place: 'living', then: listenBelow },
        { say: '“저희도 조심하고 있어요” 하고 문을 닫는다', mark: '나서기', plain: true, fx: '체력+5 신뢰+2 짜증+7', then: '문을 닫았는데 아저씨가 내려가시는 소리가 안 들렸다. 나도 문 앞에 그대로 서 있었다. 그날 밤에는 천장을 치는 소리가 났다.' },
      ],
    }),
    page('w-floor-hurt-me', {
      topic: '가족', place: 'roomDay', who: 'child', face: 'sulky', tone: 'awkward', alarm: 'talk', light: 'night',
      title: '집에서 까치발로 다니는 아이',
      text: feet,
      pick: [
        { say: '“발끝으로 다닐 필요 없어” 하고 이야기를 듣는다', mark: '묻기', fx: '신뢰+9 스트레스-4 체력-7', then: askFeet },
        { say: (s) => floorRecord(s).ten ? '열 시 뒤에도 편히 다닐 길을 같이 만든다' : '밤에도 편히 다닐 길을 같이 만든다', mark: '규칙', fx: '스스로+6 신뢰+4 체력-12 현금-3', then: (s) =>
          (on(s, 'floorMat') ? '매트가 끝나는 데부터 화장실까지 짧은 매트를 한 장 더 깔았다. ' : '방에서 화장실까지 길게 깔 수 있는 매트를 한 장 샀다. ') +
          '“여기서는 발뒤꿈치까지 다 내려놔도 돼.” {아이}이/가 내 발등에 두 발을 다 올려놨다. 무거워서 내가 못 걸었다.' },
        { say: '“조심하면 좋지 뭐” 하고 넘어간다', mark: '기다리기', fx: '체력+6 짜증-6 신뢰-7', then: '{아이}은/는 그 뒤로 집에 오면 침대에서 안 내려온다. 물도 방에 갖다 놓고 마신다. 집이 조용해진 건 맞는데 밥 먹을 때도 조용하다.' },
      ],
    }),
    page('w-insult-hurt-me', {
      topic: '사춘기', place: 'room', who: 'child', face: 'sulky', tone: 'upset', alarm: 'talk',
      title: '“나도 심한 말 들었잖아”',
      // 속사정에 따라 {상대}은/는 욕을 안 했을 수도 있다. 어느 집에나 온 첫날의 문자(w-insult-open)를 불러온다.
      text: '{아이}이/가 휴대폰을 침대에 던졌다. “걔가 나보고 이제 대학 못 간다고 했잖아. 근데 {나}은/는 내가 잘못한 얘기만 해.” 욕 문자로 신고된 날 {아이}이/가 나한테 문자로 물어본 말이다. 그날 뒤로 다른 일부터 챙기느라 그 말은 그냥 넘겼다.',
      pick: [
        { say: '{아이}이/가 들은 말을 하나씩 다 듣는다', mark: '묻기', fx: '신뢰+10 체력-8 짜증+4', then: (s) =>
          // 웃는 이모티콘만 보낸 집(laugh)에서 욕은 {셋째}이/가 썼다.
          '{아이}이/가 옮겨 주는 말을 듣는데 나도 얼굴이 화끈거렸다. 그래도 ' + (truthOf(s, 'insult') === 'laugh' ? '옆에서 같이 웃은 게' : '{아이}이/가 보낸 욕이') + ' 없던 일이 되지는 않는다고 말해 줬다. {아이}은/는 “그건 나도 알아” 했다.' },
        { say: '두 애가 한 말을 나란히 적어 본다', mark: '정보', fx: '신뢰+5 스스로+5 체력-13 스트레스+4', place: 'desk', then: (s) =>
          truthOf(s, 'insult') === 'laugh'
            ? '왼쪽에는 {아이}이/가 보낸 것, 오른쪽에는 들은 말을 적었다. 왼쪽은 웃는 이모티콘 하나뿐이었다. {아이}은/는 웃는 입만 손가락으로 가려 보더니 ' + (on(s, 'insultSettle') ? '그래도 사과하기를 잘했다고 했다.' : '그래도 웃은 건 사과하겠다고 했다.')
            : '왼쪽에는 {아이}이/가 보낸 말, 오른쪽에는 들은 말을 적었다. 다 적고 보니 왼쪽이 두 줄 더 길었다. {아이}은/는 그걸 세 번 읽더니 ' + (on(s, 'insultSettle') ? '사과하기를 잘했다고 했다.' : '사과할 건 하겠다고 했다.') },
        { say: '“네가 신고당했잖아” 하고 나온다', mark: '밀기', fx: '짜증-6 체력+4 신뢰-13', then: '문을 닫는데 안에서 울음을 참는 소리가 났다. 그 뒤로 {아이}은/는 학교에서 온 종이를 나한테 안 주고 식탁에 올려놓기만 한다.' },
      ],
    }),
    page('w-insult-hurt-you', {
      keepAnswer: true,
      // 서로 말을 안 걸기로 하고 학교에서 끝낸 뒤에는 오지 않는다.
      if: (s) => !on(s, 'insultSettle'),
      topic: '학교', place: (s) => onWorkLeave(s) ? 'living' : 'office', who: 'meOnly', tone: 'text', alarm: 'chat',
      title: '{상대} 아빠한테서 온 문자',
      text: '점심을 먹다가 {상대} 아빠한테서 문자를 받았다. ‘저희 애는 아직 잠을 못 잡니다. 그런데 그 댁은 {아이} 억울한 얘기만 하신다면서요.’ 답을 썼다 지웠다 하느라 점심시간이 다 갔다.',
      pick: [
        { say: '{상대}은/는 요즘 어떤지부터 묻는다', mark: '묻기', plain: true, fx: '짜증-6 체력-5 신뢰-3', then: '답은 길게 왔다. {상대}이/가 밤마다 그 문자를 다시 읽는다고 한다. 저녁까지 그 말이 머리에서 안 나갔다. {아이} 얼굴을 보는데 바로 말이 안 나왔다.' },
        { say: '선생님을 모시고 두 집이 만나자고 한다', mark: '맡기기', plain: true, fx: '스트레스-7 체력-10 짜증-4', place: 'counsel', who: 'friend', face: 'quiet', tone: 'listen', then: '상담실에서 한 시간을 앉아 있었다. {상대} 아빠가 화를 한 번도 안 내서 더 미안했다. 두 애가 앞으로 안 할 것을 하나씩 적었다. 둘 다 자기 종이를 반으로 접었다.' },
        { say: '“학교에서 정할 일이죠” 하고 답한다', mark: '나서기', fx: '체력+4 짜증-1', then: '보내고 나서 다시 읽어 보니 차가운 말이었다. {상대}네는 그 문자를 그대로 찍어서 학교에 냈다. 담임 선생님이 앞으로는 문자를 보내지 말아 달라고 하셨다.' },
      ],
    }),
    page('w-scold-hurt-teacher', {
      atSchool: true,
      keepAnswer: true,
      topic: '학교', place: 'counsel', who: 'teacherMe', tone: 'awkward', alarm: 'phone',
      title: '담임 선생님이 만나자고 하신다',
      text: (s) => {
        const paper = pastAffairChoice(s, 'w-scold-paper')
        const call = paper === 2 ? '“안 간다며?” {아이}이/가 입을 내밀었다. 상담 신청은 안 했는데 이번엔 담임 선생님이 먼저 만나자고 연락하신 거다.'
          : paper === 0 ? '“저번에 상담할 때 못 보여 드린 게 있어서요.” 담임 선생님이 다시 만나자고 하셨다.'
          : pastAffairChoice(s, 'w-scold-open') === 1 ? '“지난번 전화로는 다 말씀을 못 드려서요.” 담임 선생님이 만나자고 하셨다.'
          : '담임 선생님이 잠깐 만나자고 하셨다. “저도 매일 고민합니다.”'
        return call + ' 책상 위에 {아이} 이름을 적은 공책이 있다. 날짜가 빼곡하다.'
      },
      pick: [
        { say: '공책에 뭐가 적혀 있는지 여쭤본다', mark: '묻기', plain: true, fx: '짜증-7 체력-5 신뢰-2', then: '혼낸 날만 있는 줄 알았는데 잘한 날도 적혀 있었다. 화요일에는 급식 당번을 끝까지 했다고 한다. 집에 와서 말했더니 {아이}은/는 그런 걸 왜 적냐고 했다.' },
        { say: '{아이}을/를 불러 셋이 같이 얘기한다', mark: '함께', fx: '신뢰+7 체력-9 스트레스-1', then: '{아이}은/는 처음에 바닥만 봤다. 선생님이 “나도 이름을 너무 자주 불렀지” 하시니까 그제야 고개를 들었다. 나오는데 내 등이 다 젖어 있었다.' },
        { say: '“애가 억울하대요” 하고 할 말만 한다', mark: '나서기', fx: '짜증-5 신뢰+4 의욕-6', then: '선생님은 공책을 덮으셨다. 그 뒤로 {아이}은/는 혼나지 않는다. 그런데 손을 들어도 안 시켜 주시고 숙제를 안 해 가도 아무 말씀이 없다고 한다.' },
      ],
    }),
    page('w-scold-hurt-me', {
      atSchool: true,
      keepAnswer: true,
      topic: '가족', place: 'carBack', who: 'child', face: 'sulky', tone: 'awkward', alarm: 'talk',
      title: '“그럼 선생님이랑 살아”',
      // 첫날 아이 말을 들어 준 집은 그 뒤에 선생님을 만나고 나서 서운해진 것이다.
      text: (s) =>
        '뒷자리에 앉은 {아이}이/가 말했다. “{나}은/는 선생님 말이 다 맞지? 그럼 선생님이랑 살아.” ' +
        (pastAffairChoice(s, 'w-scold-paper') === 0
          ? '상담에 가지 말라고 했는데도 다녀와서 선생님 얘기만 한다는 거다. 나는 학교에서 들은 걸 전해 주려던 건데.'
          : s.storyAnswers?.['w-scold-open']?.missed ? '첫날 “선생님도 이유가 있으시겠지” 했을 때 나도 똑같다며 방에 들어가 버린 게 생각났다.'
          : pastAffairChoice(s, 'w-scold-open') === 2 ? '선생님도 이유가 있으시겠다고 한 내 말이 서운했나 보다. 그럼 자기 편은 누가 들어 주냐는 거다.'
          : '처음에는 자기 말을 들어 주더니 요즘은 선생님 얘기만 한단다. 생각해 보니 정말 그랬다.'),
      pick: [
        { say: '차를 세우고 {아이} 말부터 듣는다', mark: '묻기', fx: '신뢰+9 체력-7', then: '편의점 앞에 차를 세우고 삼십 분을 들었다. 혼난 것보다 애들이 웃은 게 더 싫었다고 했다. 다 말하고 나서 {아이}은/는 앞자리로 옮겨 앉았다.' },
        { say: '{아이} 말을 같이 적어서 선생님께 보낸다', mark: '맡기기', plain: true, fx: '신뢰+5 스스로+5 체력-12 스트레스+3', place: 'desk', then: '{아이}이/가 부르고 내가 받아 적었다. ‘제가 떠든 날도 있지만 안 떠든 날도 있어요.’ 선생님은 그 문장이 제일 기억에 남는다고 답을 주셨다. 고쳐 쓰느라 열한 시가 넘었다.' },
        { say: '웃고 라디오 소리를 키운다', mark: '웃기', fx: '짜증-4 체력+4 신뢰-10', then: '집에 도착하자 {아이}은/는 차에서 내려 문을 세게 닫았다. 저녁에 가방에서 반성문이 한 장 나왔다. 나한테 보여 주라고 적혀 있는데 {아이}은/는 말을 안 했다.' },
      ],
    }),
    page('w-copy-hurt-me', {
      keepAnswer: true,
      topic: '가족', place: 'desk', who: 'child', face: 'sulky', tone: 'awkward', alarm: 'talk',
      title: '“{나}도 {상대} 편이잖아”',
      text: pencilCase.child,
      pick: [
        { say: '필통을 고르던 날 얘기부터 듣는다', mark: '묻기', fx: '신뢰+9 스트레스-3 체력-7', then: pencilCase.listen },
        { say: '두 애 필통에 서로 다른 장식을 달아 준다', mark: '함께', fx: '친구+7 신뢰+7 체력-9 현금-1', then: '펠트를 오려서 {아이}한테는 고양이, {상대}한테는 별을 만들어 줬다. 바늘에 두 번 찔렸다. {상대}도 고맙다고 문자를 보냈다. {아이}은/는 별이 더 예쁘다며 아쉬워했다.' },
        { say: '“필통 가지고 유난이다”라고 한다', mark: '밀기', fx: '체력+6 짜증-6 신뢰-8', then: '{아이}은/는 필통을 도로 쓰레기통에 넣었다. 다음 날부터 연필 두 자루를 고무줄로 묶어서 들고 다닌다. 나 보라고 그러는 것 같다.' },
      ],
    }),
    page('w-copy-hurt-you', {
      keepAnswer: true,
      if: (s) => classWeek(s),
      topic: '친구', place: 'gate', who: 'friend', face: 'uneasy', tone: 'awkward', alarm: 'talk',
      title: '{상대}이/가 교문에서 기다렸다',
      text: pencilCase.gate,
      pick: [
        { say: '벤치에 같이 앉아 {상대} 얘기를 듣는다', mark: '묻기', fx: '친구+10 체력-6 신뢰-4', face: 'uneasy', then: (s) => (truthOf(s, 'copy') === 'they' ? '“사실은 예뻐서 저도 사 달라고 했어요.” {상대}이/가 작게 말했다. 친해지고 싶어서 그런 건데 그 말을 아무도 안 들어 줬단다.' : '{상대}은/는 자기가 필통을 살 때는 반에 똑같은 걸 쓰는 애가 없었다고 했다. 그 말을 아무도 안 들어 줬단다.') + ' 뒤에서 보고 있던 {아이}은/는 집에 가는 내내 왜 걔 편을 드냐고 했다.' },
        { say: '둘을 데리고 가서 어묵을 사 먹인다', mark: '함께', fx: '친구+7 스트레스-3 체력-12 현금-2', place: 'snack', face: 'home', then: pencilCase.snack },
        { say: '“{아이}한테 직접 말해” 하고 온다', mark: '밀기', fx: '체력+4 스스로+3 친구-10', face: 'quiet', then: '{상대}은/는 고개를 숙이고 혼자 갔다. 다음 날 반 단톡방에서 {상대}이/가 나갔단 얘기를 들었다. {아이}은/는 책상만 내려다봤다.' },
      ],
    }),
  )

  const hurt = [[0, 2, null], [1, 2, null]],
    add = (id, way, rows) => bigForms.add(id, 'side', way, { ...rows, [way.hurt[0]]: hurt[0], [way.hurt[1]]: hurt[1] })
  add(
    'three',
    { names: ['{아이}', '두 친구'], hurt: ['w-three-hurt-me', 'w-three-hurt-you'], cost: ['신뢰-8', '친구-8'], both: '신뢰+4 친구+4' },
    {
      'w-three-open': [0, 1, null],
      'w-three-bus': [2, 1, 0],
      'w-three-room': [2, 1, 0],
      'w-three-monday': [2, null, null],
      'w-three-told': [0, 1, null],
      'w-three-early': [0, 2, 1],
      'w-three-mom': [1, null, 0],
      'w-three-group': [1, 0, 2],
      'w-three-chat': [0, 1, null],
    },
  )
  add(
    'talk',
    { names: ['{아이}', '{상대}네'], hurt: ['w-talk-hurt-me', 'w-talk-hurt-you'], cost: ['신뢰-8', '친구-8'], both: '신뢰+4 친구+4' },
    {
      'w-talk-open': [0, 1, 1],
      'w-talk-mouth': [2, 0, null],
      'w-talk-capture': [2, 0, null],
      'w-talk-post': [null, 0, 0],
      'w-talk-moms': [1, 0, 0],
      'w-talk-group': [null, null, 0],
      'w-talk-blind': [1, null, null],
      'w-talk-teacher': [2, 0, 0],
      'w-talk-third': [0, 2, 0],
      'w-talk-sorry': [1, 2, 0],
    },
  )
  add(
    'moms',
    { names: ['{이웃} 엄마', '{친구} 엄마'], hurt: ['w-moms-hurt-one', 'w-moms-hurt-two'], cost: ['짜증+8', '정보-7'], both: '짜증-5 정보+4' },
    {
      'w-moms-open': [2, 0, null],
      'w-moms-coffee': [1, 1, null],
      'w-moms-child': [0, 0, null],
      'w-moms-mart': [0, 1, 2],
      'w-moms-post': [1, 0, null],
      'w-moms-bell': [0, 0, null],
    },
  )
  add(
    'granny',
    { names: ['할머니', '큰집'], hurt: ['w-granny-hurt-her', 'w-granny-hurt-kin'], cost: ['짜증+8', '부부-8'], both: '부부+5 짜증-4' },
    {
      'w-granny-open': [0, 1, null],
      'w-granny-test': [0, 1, 0],
      'w-granny-kid': [0, 2, null],
      'w-granny-result': [0, 1, 0],
      'w-granny-grade': [1, null, 0],
      'w-granny-pills': [2, 0, 0],
      'w-granny-room': [2, 0, null],
      'w-granny-kin': [2, 1, 0],
    },
  )
  add(
    'floor',
    { names: ['아랫집', '{아이}'], hurt: ['w-floor-hurt-them', 'w-floor-hurt-me'], cost: ['짜증+8', '신뢰-8'], both: '짜증-5 신뢰+4' },
    {
      'w-floor-open': [2, 0, 1],
      'w-floor-note': [0, 2, 1],
      'w-floor-lift': [0, 0, 1],
    },
  )
  add(
    'insult',
    { names: ['{아이}', '{상대}네'], hurt: ['w-insult-hurt-me', 'w-insult-hurt-you'], cost: ['신뢰-8', '친구-8'], both: '신뢰+4 스스로+4' },
    {
      'w-insult-open': [2, 1, 0],
      'w-insult-paper': [1, 2, 0],
      'w-insult-sorry': [1, 2, 0],
      'w-insult-counter': [0, 0, 1],
      'w-insult-promise': [1, 0, null],
      'w-insult-day': [1, 0, 0],
      'w-insult-class': [null, 0, null],
    },
  )
  add(
    'scold',
    { names: ['선생님', '{아이}'], hurt: ['w-scold-hurt-teacher', 'w-scold-hurt-me'], cost: ['정보-7', '신뢰-8'], both: '정보+4 신뢰+4' },
    {
      'w-scold-open': [1, 1, 0],
      'w-scold-paper': [0, null, 1],
      'w-scold-seat': [2, 0, 1],
    },
  )
  add(
    'copy',
    { names: ['{아이}', '{상대}'], hurt: ['w-copy-hurt-me', 'w-copy-hurt-you'], cost: ['신뢰-8', '친구-8'], both: '신뢰+4 친구+4' },
    {
      'w-copy-open': [0, 0, 1],
      'w-copy-bag': [1, 0, null],
      'w-copy-hair': [0, 2, 0],
    },
  )
}
