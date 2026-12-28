'use strict'
// 어릴 때 부모가 고른 한마디가 어른이 된 뒤 어떤 모습으로 돌아왔나.
// 같은 날 같은 말을 했어도 그 뒤에 쌓인 사이에 따라 다른 장면으로 끝난다.
const afterYears = (() => {
  // 책상 밑에서 본 만화의 첫 장은 책상이 처음 왔을 때 한 일에 따라 다르다(stories-ho.js의 comicBook).
  function deskComic(s, far) {
    const first = s.seen?.['ho-r-desk'] < s.seen?.['ho-back-r-desk'] ? pastChoice(s, 'ho-r-desk') : -1
    if (far) {
      const page = [
        '손전등을 든 아이 둘이 책상 밑에서 비밀 회의를 하고 있다. ',
        '반장이 칠판에 쓴 ‘장래 희망’을 통째로 떼어 낸다. ',
        '주인공은 선생님이 열심히 하라고 할 때마다 연필을 깎는다. 세 번째 칸엔 지우개만 남았다. ',
      ][first] || ''
      return '이삿짐 속에서 {아이}이/가 그리던 만화 공책이 나왔다. ' + page +
        '책상 밑에 앉은 내 말풍선이 비어 있다. 연필을 깎아 한마디 써 봤다. ‘다음 것도 보여 줄래?’'
    }
    const page = [
      '책상 밑 비밀 본부에 손전등이 하나 늘었다. 세 번째 손전등을 든 사람은 나였다.',
      '반장이 칠판에서 떼어 낸 ‘장래 희망’ 네 글자가 내 등에 붙어 있었다.',
      '연필을 깎다 지우개만 남긴 주인공이 내게 연필을 빌리러 왔다.',
    ][first] || '책상 밑에서 만화를 보는 내 옆모습이었다.'
    return '{아이}이/가 만화 한 장을 보내왔다. ' + page +
      ' 맨 끝 칸의 내 말풍선은 여전히 비어 있었다. 이번엔 거기다 내가 직접 써 보냈다. “다음 편은 언제 나와?”'
  }
  // stories-ho.js 의 뒷이야기마다 [첫 번째 선택, 두 번째 선택]. 그 안은 [가까운 집, 멀어진 집].
  // 멀어진 집에서는 아이 방에 가거나 못 들었을 속얘기를 아는 체하지 않는다.
  const spring = {
    support: [
      [
        '손님이 가고 나서야 {아이}이/가 부엌에서 팥빵을 반으로 갈랐다. “저 사람 어떻게 아는 사인데?” “옛날에 나랑 매점 가던 애.” 나는 반쪽을 받아 들었다. 더 물어볼 게 없었다.',
        '빵집에서 팥빵을 하나 샀다. 반을 갈라 놓고 보니 “그건 걔 얘기잖아” 하며 입을 다물던 {아이} 생각이 났다. 그때는 무슨 빵을 먹었는지라도 알았는데.',
      ],
      [
        '{아이}이/가 동네 게시판에 공구를 빌리는 법을 적어 붙였다. “누가 빌려 달래?” “아니. 물어보기 좀 그렇잖아.” 내가 반 단톡방에 공지를 부탁했던 날이 생각났다.',
        '동네에 교복을 물려주는 곳이 생겼다. 안내문을 받아 와 아파트 게시판에 붙였다. {아이}이/가 공지 밑에 뜨는 읽은 사람 수를 하나씩 세던 게 생각나서 한참을 서 있었다.',
      ],
    ],
    'r-desk': [
      [
        '책상을 내놓으려고 상판을 뒤집었다. 어릴 때 쓴 약속 밑에 내 서명이 남아 있었다. {아이}이/가 매직을 들고 왔다. “여기 한 줄만 더 쓰자. 언제 결혼할지도 안 물어보기.”',
        '책상을 내놓으려다 밑판에 적은 내 이름을 발견했다. 커서 뭐 할지 안 물어보겠다고 서명까지 해 놓고. 마지막으로 보낸 문자를 찾아봤다. ‘그래서 앞으로 어떻게 할 거니.’',
      ],
      [
        (s) => deskComic(s, false),
        (s) => deskComic(s, true),
      ],
    ],
    'r-treat': [
      [
        '{아이} 집들이에 가려고 뭘 사 갈까 물었다. “지갑은 서랍에 넣고 와.” 가 보니 식탁에 종이로 만든 놀이판이 펴져 있었다. 자정이 다 되도록 한 판만 더 하자는 건 나였다.',
        '서랍 정리를 하다 {아이}의 낡은 지갑을 꺼냈다. 그날 빈손으로 놀러 간 애가 좀 더 놀다 와도 되느냐고 전화했었다. 빈 서랍에 지갑을 도로 넣었다.',
      ],
      [
        '병원 대기실에서 {아이}이/가 번호표로 개구리를 접었다. 내가 접은 건 아직도 옆으로만 뛰었다. 내 차례가 돼서 일어서자 {아이}이/가 두 마리를 다 주머니에 넣어 줬다.',
        '책 한 권을 부치면서 영수증으로 개구리를 접어 끼웠다. 도착했다는 알림이 온 다음 날 사진이 한 장 왔다. 내가 접은 개구리 옆에 더 작은 게 한 마리 앉아 있었다.',
      ],
    ],
    'w-rice': [
      [
        '“{나}, 밥 먹어.” 방문을 열려는데 한 번 더 부른다. 일부러 조금 더 기다렸다. 세 번째에는 둘 다 웃음이 터져서 밥 먹으라는 말이 끝까지 안 나왔다.',
        '밥이 다 되면 빈 방문 쪽으로 고개가 돌아간다. 밥 먹으라는 소리를 한 번 더 듣고 싶어서 안 나오던 애였다. 오늘은 나 혼자 먹을 밥인데도 두 번이나 불렀다.',
      ],
      [
        '토요일 아침에 초인종이 울렸다. {아이}이/가 계란말이 샌드위치를 들고 서 있었다. “아니, 웬일이야?” “오늘 내 당번이잖아.” 냉장고를 바꾼 지가 언젠데 그 표를 다 기억했다.',
        '토요일마다 냉장고에서 달걀을 두 개 꺼낸다. 예전 당번표대로라면 오늘 아침은 {아이} 차례다. 샌드위치를 만들다 말고 사진을 찍었다. 보낼까 하다가 그냥 먹었다.',
      ],
    ],
    'w-reasons': [
      [
        '오랜만에 {아이}이/가 설거지하는 내 옆에 와 섰다. 이번에도 누굴 좋아한단 얘기일까. 잘 들으려고 물을 잠그려는데 {아이}이/가 내 손을 잡았다. “그냥 틀어 놔. 그래야 말이 나와.”',
        '설거지를 하다가 물소리에 휴대폰이 울린 줄 알았다. 옛날에 {아이}이/가 좋아하는 애 이름을 처음 말해 줬을 때도 목소리가 물소리보다 작았다. 물을 잠그고 보니 전화는 오지 않았다.',
      ],
      [
        '“{나}은/는 그때 키를 몇 센티나 속였어?” 뜬금없이 묻기에 왜 그러냐고 했다. {아이}이/가 머쓱하게 휴대폰을 내밀었다. 소개받을 사람한테 보낼 자기소개에 키가 조금 커져 있었다.',
        '초등학교 동창 모임에서 옛날 짝을 만났다. 키를 속여 가며 그 애 옆에 서려고 했다는 얘기에 {아이}이/가 배를 잡고 웃던 날이 생각났다. 집에 와서 그 애 이름을 또박또박 적어 뒀다.',
      ],
    ],
    'p-drone': [
      [
        '공원에서 아버지와 아들이 드론을 날리다 서로 조종기를 달라고 실랑이를 했다. {아이}이/가 내 쪽으로 손을 내밀었다. 내 휴대폰에는 벌써 초시계가 떠 있었다. 둘이 눈이 마주쳐서 웃었다.',
        '드론이 내려앉는 옛날 영상을 틀었다. 애들은 조종기를 바꿔 잡느라 바쁜데 나 혼자 박수를 치고 있었다. 끝난 줄 알았더니 화면이 까매지고 나서 {아이} 목소리가 들렸다. “한 번만 더 봐 줘.”',
      ],
      [
        '이번에는 내가 운전하고 {아이}이/가 옆에 앉았다. 길을 잘못 들자 내비게이션을 끄더니 창문을 내렸다. “저기 왼쪽. 천천히.” 드론 날리던 날처럼 나는 시키는 대로만 했다. 바다가 나왔다.',
        '길을 잘못 들어서 모르는 운동장 앞에 섰다. 창문을 내리니 드론 날리는 소리가 났다. 예전에는 저 소리 사이로도 길을 알려 주는 {아이} 목소리가 또렷이 들렸다.',
      ],
    ],
    'p-wash': [
      [
        '{아이}이/가 빨래를 개다 말고 양말을 뭉쳤다. “들어가면 설거지 면제.” 내가 던진 게 바구니에 들어갔다. {아이}이/가 고무장갑을 끼면서 말했다. “옛날엔 내가 져 줬어.”',
        '빨래를 개다가 양말 두 짝을 뭉쳐 바구니에 던졌다. 쏙 들어갔다. 자랑하려고 뒤를 돌아봤다가 내가 왜 돌아봤나 싶었다. 한 번 더 던졌다.',
      ],
      [
        '“나 오늘 사십 분 돼.” {아이}한테 전화가 왔다. 둘이 각자 집에서 설거지를 하며 통화했다. 다 씻은 그릇을 엎고도 할 말이 남아서 나는 가스레인지까지 닦았다.',
        '휴대폰에 타이머를 맞추려는데 맨 위에 사십 분짜리가 떠 있었다. 설거지를 같이 끝내고 나란히 앉아 있던 시간이다. 그대로 시작을 눌렀다. 혼자 보내려니 꽤 긴 시간이었다.',
      ],
    ],
  }
  // 고3부터 시작한 집에는 첫봄 대신 수능 날 아침과 저녁을 함께 돌려준다.
  // 아침에 얘기를 듣겠다고 한 집은 저녁에 약속을 지켰는지에 따라 다른 이야기가 된다.
  const gate = {
    listen: [
      '“다 말했어?” 내가 묻자 {아이}이/가 붕어빵 봉투를 뒤집었다. “아니. 이거 다 먹을 때까지 하기로 했잖아.” 맨 밑에 꼬리 하나를 남겨 뒀다. 나는 가게로 돌아가 한 봉지를 더 사 왔다.',
      '붕어빵을 사 들고 오는데 그날 들은 얘기가 생각났다. 수학이 어려웠다는 말보다 점심에 친구랑 무슨 반찬을 바꿔 먹었는지 얘기가 더 길었다. 요즘은 그런 얘기를 누구한테 할까.',
    ],
    bag: [
      '일 끝나고 나온 나한테 {아이}이/가 손을 내밀었다. 가방을 주려는데 “또 잊어버렸지?” 하더니 등 뒤에서 붕어빵 봉투를 꺼냈다. “나도 이제 얘기 잘 듣거든. 해 봐.”',
      '가방을 받아 들고도 한참 뒤에야 붕어빵 생각이 났다. 아침에 부탁한 게 그거 하나였는데. 해마다 찬 바람이 불면 그날 손에 들었던 가방 무게가 생각난다.',
    ],
    ask: [
      '“그래서 결과는…” 거기까지 말하고 입을 다물었다. {아이}이/가 웃었다. “이번엔 참네?” 우리 둘 다 그날 저녁을 기억하고 있었다. “응. 그래서 넌 어땠어?”',
      '“내 얘기부터 듣는다며.” 그 말이 아직 귀에 남아 있다. 오늘은 먼저 물어보지 말아야지. 그렇게 맘먹고도 문자 한 줄을 쓰는 동안 물음표를 두 번 지웠다.',
    ],
    check: [
      '기차가 들어오는데 {아이}이/가 다급하게 소리쳤다. “표 챙겼지? 신분증은?” 손에 든 표를 흔들었더니 둘 다 웃음이 났다. 자기는 그런 말 하는 어른이 절대 안 된다더니.',
      '떠나기 전에 표랑 신분증을 챙겼느냐고 묻는 문자를 보냈다. 한참 있다가 사진 한 장이 왔다. 손바닥 위에 두 개가 나란히 놓여 있었다.',
    ],
    hand: [
      '검사 결과를 들으러 가는 날 {아이}이/가 내 손을 잡았다가 깜짝 놀랐다. “아직도 이렇게 차?” 두 손으로 감싸 쥐고 번호가 뜰 때까지 기다려 줬다.',
      '겨울에 손이 시리면 그날 생각이 난다. 교문 앞에서 내 손을 잡았던 {아이} 손은 뜨거울 만큼 따뜻했다. 장갑 안에서 주먹을 한번 쥐었다 폈다.',
    ],
    wave: [
      '기차가 떠날 때까지 {아이}이/가 손을 흔들었다. 내가 창가에서 일어났다 앉았다 하니까 전화가 왔다. “보여, 보여. 나도 안 갈게. 안 보일 때까지.”',
      '그날 교문 안에서 {아이}이/가 딱 한 번 뒤돌아봤다. 사진도 안 찍어 놓은 그 얼굴이, 수없이 들여다본 졸업 사진보다 더 또렷하다.',
    ],
    usual: [
      '처음으로 노래 자랑에 나갔다. 무대 옆에서 {아이}이/가 두 손을 입에 모으고 “평소처럼만 해!” 하고 외쳤다. 평소에 욕실에서만 부르는데, 여기서 어떻게.',
      '긴장한 사람한테 해 줄 말을 생각하다 그날 내가 한 말을 소리 내어 해 봤다. 무슨 대답을 해야 할지 나도 모르겠다. 그러고 보니 {아이}도 웃기만 했었다.',
    ],
    again: [
      '“작년 생각은 하지 마.” 김장하는 날, 소금을 들고 있는 내 옆에서 {아이}이/가 그 말을 돌려줬다. “방금 했잖아. 너 때문에.” 작년에 짜서 못 먹은 김치 얘기로 둘이 한참 웃었다.',
      '작년 수능 생각은 하지 말라고 하면서 나는 작년에 쌌던 반찬까지 다 기억하고 있었다. 그날 {아이}이/가 왜 웃었는지 이제야 알 것 같다.',
    ],
    slip: [
      '“그때는 어떻게 그런 말을 해?” {아이}이/가 이제야 웃으며 따졌다. “그러게. 미안하다.” 가벼운 말투로 받으려 했는데 미안하다는 말에 목이 잠겨 버렸다. 물잔이 내 쪽으로 왔다.',
      '그 아침으로 돌아가면 무슨 말을 할지 생각해 놓은 게 있다. 종이에 써 보니까 딱 네 글자였다. ‘잘 다녀와.’',
    ],
  }
  const playedDay = (s, d) => [116, 128].includes(d?.turn) && d.turn >= (s.jumped ?? 108) && d.turn <= s.turn &&
    ['promise', 'check', 'hand', 'wave', 'usual', 'slip'].includes(d.word) &&
    ['listen', 'bag', 'ask'].includes(d.end) && !!moments.plain(d.said)
  function gateEcho(s, far) {
    const d = s.flags?.examDay
    if (!playedDay(s, d)) return null
    const key = d.word === 'promise' ? d.end : d.word === 'usual' && d.turn === 128 ? 'again' : d.word
    return { t: d.turn, title: '수능 날 교문 앞', say: moments.plain(d.said), text: tell(s, gate[key][+!!far]) }
  }
  // 두 해 모두 수능 날을 직접 보냈을 때만. 같은 첫마디라도 작년에 뭘 먼저 했느냐에 따라 다르게 듣는다.
  function firstExam(s) {
    const d = s.flags?.examDay
    return d?.turn === 128 && d.previous?.turn === 116 && playedDay(s, d) && playedDay(s, d.previous) ? d.previous : null
  }
  // 아침에 골라 준 도시락 가방. 두 해에 걸쳐 직접 찾았으면 아이가 그 차이까지 기억한다.
  const bags = ['초록 체크', '파란 줄무늬', '노란 하트']
  function reunion(s) {
    const day = s.flags?.examDay
    if (!playedDay(s, day)) return ''
    const checked = (r) => Number.isInteger(r?.bag) && bags[r.bag] && ['first', 'other', 'tug'].includes(r.met) ? r : null
    const now = checked(day.reunion)
    if (!now) return ''
    const prev = checked(firstExam(s)?.reunion),
      bag = bags[now.bag] + ' 가방'
    if (!prev) {
      if (now.met === 'tug') return `“${bag} 들고 바로 뒤에 서 있었는데. 나도 한참 같이 찾았어, 나를.”`
      if (now.met === 'other') return `“다른 애한테 인사하는 거 보고 나도 모르게 ${bag}을 머리 위로 번쩍 들었잖아.”`
      return `“걸음걸이 보고 알았다며. 근데 왜 내 얼굴보다 ${bag}부터 봤어?”`
    }
    const watched = prev.bag === now.bag
      ? `두 번 다 ${bag}이었잖아.`
      : `처음엔 ${bags[prev.bag]}, 두 번째는 ${bags[now.bag]}. 아직도 기억나.`
    const said = {
      first: {
        first: '이번에도 한눈에 알아보길래 괜히 좀 뭉클하더라.',
        other: '첫해엔 나부터 찾더니 두 번째는 모르는 애한테 손을 흔들더라?',
        tug: '첫해엔 한눈에 알아보더니 이번엔 등 뒤에 있어도 모르더라.',
      },
      other: {
        first: '이번에도 남의 애 부르면 모른 척하려고 했는데, 딱 나만 보더라.',
        other: '두 번째는 아예 누구한테 먼저 인사하나 구경하다 나왔어.',
        tug: '이번에도 남의 애한테 인사할까 봐 내가 먼저 옷을 잡아당겼어.',
      },
      tug: {
        first: '또 옷자락 잡으려고 손 내밀었는데, 벌써 나를 보고 있더라.',
        other: '첫해엔 내가 먼저 찾았고, 다음 해엔 엉뚱한 애한테 인사하느라 바쁘셨지.',
        tug: '두 번째는 나도 웃으면서 옷자락을 잡았는데, 사실 첫해엔 울 뻔했어.',
      },
    }
    return `“${watched} ${said[prev.met][now.met]}”`
  }
  const walkHome = {
    ask: {
      ask: [
        '“수학은 몇 번까지 풀었어?” 검진을 마치고 나온 나한테 {아이}이/가 물었다. “아이고, 두고두고 놀리겠네.” “두 번만 할 거야. 나도 두 번 들었거든.”',
        '시험이 끝나면 무슨 말을 해 줘야 좋을지 검색해 봤다. 하지 말라는 말 맨 위에 내가 두 해 연달아 한 말이 있었다.',
      ],
      bag: [
        '“두 번째 시험 끝나고 내가 가방을 왜 그렇게 꼭 쥐고 있었게?” “네가 들고 가려고?” “아니. 또 수학 얘기 나오면 가방 던져 주고 도망가려고.” “그래서?” “아무 말도 안 하길래 같이 걸어왔지.”',
        '두 번째 수능 날은 가방부터 받아 들었다. “올해는 수학 얘기 안 해?” 그때 작년엔 미안했다고 할걸. 그 뒤로도 가방을 들어 줄 일은 가끔 있었는데.',
      ],
      listen: [
        '붕어빵집 앞을 지나다 {아이}이/가 내 팔을 잡았다. “여기서 샀어?” “그걸 아직도 기억해?” “응. 입에 팥이 가득 들었는데 수학 몇 번까지 풀었냐고 안 물어봐서 너무 좋았어.”',
        '처음엔 수학을 물었고 그다음 해엔 붕어빵을 내밀었다. 골목에 다시 붕어빵집이 생겼다. 사진을 찍어 보내자 한참 만에 답이 왔다. ‘두 번째가 좋았어.’',
      ],
    },
    bag: {
      ask: [
        '“가방 받아 주던 때가 좋았지.” {아이}이/가 내 가방을 받아 가며 말했다. “그럼 두 번째는?” “수학 몇 번까지 풀었냐고 했잖아. 지금 대답해 줘?” 내가 얼른 가방을 뺏어 들었다.',
        '문득 첫해에는 내가 뭐라고 했느냐고 물었다. “아무 말도 안 했어. 가방만 들어 줬어.” 두 번째 해는 나도 기억했다. 수학 말고는 물어볼 게 없었을까.',
      ],
      bag: [
        '역에서 만나자마자 {아이}이/가 내 가방부터 가져갔다. “인사도 안 해?” “우리 원래 이렇게 인사하잖아.” 수능 끝난 날 내가 두 번 다 그렇게 했단다.',
        '두 해 다 교문 앞에서 가방을 받아 들었다. 첫해엔 가벼웠고 다음 해엔 문제집이 그대로 들어 있었다. 무게까지 기억하는데, 그날 집에 오면서 무슨 얘기를 했는지는 생각이 안 난다.',
      ],
      listen: [
        '“첫해엔 가방 들어 줬잖아. 두 번째엔 왜 붕어빵 사 왔어?” “가방 건네줄 때 네 배에서 꼬르륵 소리가 났거든.” {아이}이/가 손으로 얼굴을 가렸다. “그게 들렸어?”',
        '서랍에서 수험표 두 장이 나왔다. 하나는 모서리가 닳아 있고 하나엔 팥이 묻었다. 가방을 들어 주던 해와 붕어빵을 사다 주던 해. 두 장을 순서대로 포갰다.',
      ],
    },
    listen: {
      ask: [
        '“첫해엔 붕어빵, 그다음엔 수학. 뭐가 더 좋았어?” “지금도 늦지 않았어.” {아이}이/가 손을 내밀었다. 팥 세 개에 슈크림 두 개. 이자까지 쳐서 사 줬다.',
        '붕어빵을 사 와서 하나 먹었다. 첫 수능이 끝나던 날 {아이}이/가 이걸 참 맛있게 먹었다. 다음 해에도 그냥 사 갈걸. 수학 얘기부터 꺼낸 내 목소리가 아직도 생각난다.',
      ],
      bag: [
        '“처음엔 내 손에 붕어빵을 쥐여 주고, 두 번째는 내 가방을 들어 줬지?” {아이}이/가 내 손에서 장바구니를 가져가고 그 자리에 따끈한 종이봉투를 쥐여 줬다. “난 한 번에 다 한다.”',
        '가방을 정리하다 안주머니에서 접힌 종이가 나왔다. 붕어빵 세 개를 그려 놓고 그 밑에 조그맣게 썼다. ‘작년처럼.’ 가방을 받아 줄 때 이걸 봤으면 좋았을 텐데.',
      ],
      listen: [
        '수능 날만 되면 {아이}한테 전화가 온다. “올해도?” 나는 동네 붕어빵집에 줄을 선다. 우리가 시험을 보러 갈 일은 이제 없는데, 둘이 붕어빵 먹는 날은 해마다 돌아온다.',
        '올해도 수능 날에 붕어빵을 샀다. 두 해 연속 사 갔더니 세 번째 해부터는 혼자서도 발이 그리로 간다. 봉투 사진을 찍어 보냈다. 잠시 뒤 다른 동네 붕어빵 사진이 왔다.',
      ],
    },
  }
  function secondWalk(s, far) {
    const first = firstExam(s)
    return first ? tell(s, walkHome[first.end][s.flags.examDay.end][+!!far]) : ''
  }
  function echo(s, far) {
    const pick = s.flags?.first?.spring
    if (s.short || !Array.isArray(pick) || s.flags.first.springAuto) return gateEcho(s, far)
    const [id, i] = pick
    if (!Object.hasOwn(spring, id) || ![0, 1].includes(i)) return null
    const key = 'ho-back-' + id,
      t = s.seen?.[key],
      story = storyOf(key)
    if (!Number.isInteger(t) || t < (s.jumped ?? 0) || t > s.turn || !story?.pick[i]) return null
    return { t, title: tell(s, story.title), say: tell(s, story.pick[i].say), text: tell(s, spring[id][i][+!!far]) }
  }
  // 먼저 가족이 실제로 어떤 사이가 됐는지 보고, 그 안에서 몇 해 동안 이어 온 선택으로 갈린다.
  // 집을 나간 일, 남은 빚, 대입 대신 다른 길을 택한 일은 취미나 한 번의 화해로 지우지 않는다.
  const apart = (tie) => tie === 'twohomes' || tie === 'groupchat'
  const distant = (tie) => ['trophy', 'distance', 'nightshift', 'unlisted'].includes(tie)
  const monthsOf = (s, ...marks) => [...new Set((s.familyDays || []).filter((r) => marks.includes(r.mark)).flatMap((r) => r.months).filter((t) => t < s.turn))]
  const years = (months) => new Set(months.map((t) => Math.floor(t / 12))).size
  const hasHobby = (h, n) => h.board ? h.board.includes('hobby:' + n) : h.hobby === n
  const lighter = (h) => h.dir !== 'study' && (h.board?.includes('rest') || h.board?.includes('family')) && lessonCount(h.board) <= 3
  // seen 에는 다시 겪은 날짜가 덮어써진다. 졸업 때는 처음 답한 날부터 바뀐 생활을 본다.
  // 첫 장면을 보관하지 않던 집에서도 확인할 수 있는 날짜까지는 거슬러 올라간다.
  const strain = (s) => Math.min(
    s.seen?.['h-collapse'] ?? Infinity,
    s.seen?.['h-burnout'] ?? Infinity,
    ...(s.familyScenes || []).filter((r) => subject.get(r.id) === 'health').map((r) => r.t),
  )
  function branch(s, m, home, base) {
    if (s.short || s.jumped != null || s.history.length < 24) return base
    // 이 집에 일어난 일은 그대로 둔다. 그중 부모가 직접 쌓아 온 습관은 졸업식에서 세는 달과 맞춘다.
    const h = s.history.filter((r) => !r.auto)
    const kept = (ok, need, span = 3) => {
      const months = h.filter(ok).map((v) => v.turn)
      return months.length >= need && years(months) >= span
    }
    // 옛 저장에는 어떤 계절이었는지는 없어도 들어준 계절 수가 있다.
    const heard = home.heard >= 0.65 && (kept((r) => r.asked && r.agreed && r.chosen === r.asked, 12, 4) ||
      (h.length === s.history.length && s.pledges >= 17))
    if (base === 'twohomes') return heard && Math.min(m.self, m.partner) >= 57 ? 'groupchat' : base
    if (['table', 'debt', 'comeback', 'myside', 'sameroof', 'trophy', 'listener'].includes(base)) return base
    if (base === 'distance') {
      if (kept((r) => r.dir === 'study' && r.board && lessonCount(r.board) >= 4, 48, 4) && home.heard < 0.2) return 'unlisted'
      return base
    }
    if (base === 'uneven' || (base === 'separate' && m.self < 48)) {
      if (m.self < 48 && s.자율 >= 70 && home.near < 0.15 && kept((r) => r.role === 'work', 42, 4)) return 'nightshift'
      return base
    }
    const at = strain(s)
    if (base === 'breath') {
      const since = h.filter((r) => r.turn > at)
      if (since.length < 9) return base
      if (since.filter((r) => r.dir === 'study').length >= since.length * 0.75 && home.heard < 0.3) return 'wednesday'
      if (since.filter(lighter).length >= Math.max(6, since.length / 2) && monthsOf(s, '쉬게', '기다리기').filter((t) => t > at).length >= 3) return 'dayoff'
      return base
    }
    if (home.ran || home.sick || home.burnt || m.self < 54) return base
    // 같은 횟수로 밀고 기다렸어도 먼저 한 일이 다르면 통화의 끝이 다르다.
    const middle = s.record.filter((r) => r.turn >= 48 && r.turn < 84),
      later = s.record.filter((r) => r.turn >= 84).slice(-18),
      push = monthsOf(s, '밀기', '규칙', '나서기'),
      wait = monthsOf(s, '묻기', '기다리기', '맡기기'),
      early = (t) => t < 84,
      late = (t) => t >= 84
    if (middle.length >= 12 && later.length >= 12 &&
        mean(later.map((r) => r.trust)) >= Math.max(55, mean(middle.map((r) => r.trust)) + 12) &&
        push.filter(early).length >= Math.max(10, wait.filter(early).length) &&
        wait.filter(late).length >= Math.max(9, push.filter(late).length + 2) && years(wait.filter(late)) >= 2)
      return 'doorbell'
    // 부모가 가깝게 지내도 아이와 여러 해 이어 온 일부터 본다.
    if (!['home', 'separate', 'couple'].includes(base) || m.self < 60) return base
    const own = monthsOf(s, '맡기기'),
      trusted = s.자율 >= 74 && own.length >= 12 && years(own) >= 5,
      listened = heard && kept((r) => r.role === 'near', 36, 4)
    if (listened && home.heard >= 0.8) return 'myturn'
    if (trusted && own.length >= 18) return 'keys'
    if (home.red >= 18 && home.owes < 100 && (monthsOf(s, '아끼기').length >= 6 || kept((r) => r.dir === 'save', 18))) return 'coinbox'
    // 친구와 노는 저녁은 수능 뒤에도 기본으로 들어간다. 따로 둔 취미 중 가장 오래 한 것을 먼저 보고,
    // 그런 취미가 없을 때만 초등학교 때부터 네 해 분량을 지킨 친구와의 저녁을 꺼낸다.
    const practice = Object.entries(interests)
      .map(([tie, n]) => [tie, h.filter((r) => hasHobby(r, n)).map((r) => r.turn)])
      .filter(([tie, months]) => tie === 'extraChair'
        ? months.length >= 48 && years(months) >= 5 && months.some((t) => t < 48)
        : months.length >= 36 && years(months) >= 4)
      .sort((a, b) => Number(a[0] === 'extraChair') - Number(b[0] === 'extraChair') || b[1].length - a[1].length)
    if (practice.length && monthsOf(s, '함께', '묻기').length >= 12) return practice[0][0]
    if (trusted) return 'keys'
    if (listened) return 'myturn'
    return base
  }
  // 결말에서 다시 펼칠 장면. 날짜와 말은 그날 기록에서 가져오고, 그 뒤의 성격이나 학교로 재구성하지 않는다.
  const interests = { bookmark: 4, coach: 3, screening: 5, workbench: 2, extraChair: 1 }
  const evenings = {
    1: ['친구와 보낸 저녁', '친구와 놀기로 했다.', '친구와 보내는 시간'],
    2: ['과학 실험을 한 저녁', '과학 실험을 하기로 했다.', '실험 시간'],
    3: ['운동하는 저녁', '운동하러 가기로 했다.', '운동 시간'],
    4: ['책 읽는 저녁', '책을 읽기로 했다.', '독서 시간'],
    5: ['그림과 영상에 쓴 저녁', '그림을 그리거나 영상을 만들기로 했다.', '그림과 영상 시간'],
  }
  // 큰일은 성향을 알아내는 장면이 아니어도 그날 내가 한 말을 나중에 다시 보여 준다.
  // 예컨대 아이가 쓰러진 날은 ‘쉬게’ 횟수에 넣지 않고, 그 뒤 몇 달을 어떻게 보냈는지와 나란히 놓는다.
  const subjects = {
    health: ['h-collapse', 'h-burnout'],
    work: ['h-cup', 'h-work-1', 'h-work-2', 'h-work-3', 'h-near-2', 'a-both-work'],
    money: ['a-bill', 'h-bill', 'h-minus', 'h-enough', 'h-loan', 'e-grant', 'e-parttime', 'e-payback', 'd-yearend'],
    parents: ['h-fight', 'h-fight-car', 'h-rooms', 'h-separate'],
    left: ['h-runaway'],
    bookmark: ['s-overdue', 'a-essay', 's-author', 'c-ghostbook', 'c-ghostbook2', 'f-villain', 'z-dun-novel', 'z-dun-novel2'],
    screening: ['s-subtitle', 'b-movie', 'r-eldest', 'u-film', 'f-oldcomic', 'f-cover', 'f-samehand', 'f-flipbook', 'b-shorts'],
    coach: ['s-longrun', 'a-race', 'a-swim', 'r-swim', 's-relay', 'd-mute'],
    extraChair: ['r-class', 'r-pal-night', 'r-dad-stay', 'z2-meal-3', 'f-leftover', 'f-informant', 'f-apprentice', 'f-gram'],
    workbench: ['c-socks', 's-eggdrop', 'f-robot', 'z-dun-rocket', 'g-lab', 'g-sci-paper'],
  }
  const subject = new Map(Object.entries(subjects).flatMap(([key, ids]) => ids.map((id) => [id, key])))
  const sceneLimit = Object.keys(subjects).length * 4
  const linked = {
    breath: 'health', dayoff: 'health', wednesday: 'health', debt: 'money', coinbox: 'money',
    twohomes: 'parents', groupchat: 'parents', sameroof: 'parents', couple: 'parents',
    comeback: 'left', nightshift: 'work', uneven: 'work',
  }
  // 오래 이어 온 일로 가족 결말이 정해진 뒤, 그 집에서 실제로 고른 대답을 십 년 뒤 장면에 잇는다.
  // 보기의 자리는 바뀔 수 있으니, 그 집에서 본 말까지 맞을 때만 뒷장면을 쓴다.
  const replies = {
    'r-class': [
      '초등학교 반 사진을 찾았다며 {아이}한테서 전화가 왔다. “아직도 넷 다 외워?” 줄줄이 댔다. “그럼 내 짝꿍 엄마는?” 옆에 앉은 사람과 눈이 마주쳤다. “잠깐만. 바꿔 줄게.”',
      '토요일 네 시에 초인종이 울렸다. 그 애들 넷이 피자 세 판을 들고 서 있었다. “오늘은 저희가 사는 날이에요.” 이번에는 다섯 시가 돼도 아무도 마지막 조각에 손을 안 댔다.',
      '냉장고에 붙은 반 사진을 {아이}이/가 또 뒤집어 놨다. 이번에는 얼굴이 보이는 쪽이다. “이젠 뒤에 적힌 이름 안 봐도 되지?” 나는 넷 다 요즘 어디 사는지도 안다.',
    ],
    'c-socks': [
      '벽시계 뒤에 {아이} 글씨로 수리한 날짜가 적혀 있었다. ‘오후 6시 10분, 멈춤. 6시 12분, 다시 감.’ 그 옆에 작은 글씨로 ‘{나}이/가 한 대 쳤음.’',
      '내가 벽시계를 고치다가 톱니를 하나 부러뜨렸다. “이건 비밀로 하자.” {아이}이/가 고개를 저었다. “나 그때도 숫자 고쳤다가 5점 맞았잖아.” “그땐 {나}이/가 잘못했어.” 이 한마디 하는 데 십 년이 넘게 걸렸다.',
      '벽시계를 다 조립했는데 나사가 하나 남았다. “처음부터 다시 할까?” {아이}이/가 주전자를 올렸다. “물 끓이게?” “응. 이번엔 차 마시고 자자. 내일 해도 돼.”',
    ],
    's-longrun': [
      '저녁에 학교 운동장에 갔더니 {아이}이/가 교문에 기대 서 있었다. “여기서 뭐 해?” “기다리지. 혼자 먼저 뛰면 한 바퀴 덜 같이 뛰잖아.”',
      '동네 달리기 대회에서 내가 꼴찌를 했다. 결승선을 접던 사람이 줄을 다시 펴 줬다. 그 너머로 {아이}이/가 떡볶이 봉지를 흔들었다. “꼴찌 해도 사 준다며. 오늘은 내가 사.”',
      '달리면서 숨 쉬는 법을 또 찾아보고 있는데 {아이}이/가 내 휴대폰을 주머니에 넣어 줬다. “그냥 나랑 얘기하면서 가. 대답 못 할 만큼 숨차면 내가 천천히 뛸게.”',
    ],
    's-overdue': [
      '두 쪽만 더 읽으면 되는데 도서관 문 닫을 시간이다. “나 이거 오늘 다 읽어야 되는데.” {아이}이/가 가방에서 똑같은 책을 꺼냈다. “집에 가서 천천히 읽어. 이건 우리 거야.”',
      '도서관에 책을 늦게 돌려줘서 한동안 못 빌린다고 했더니 {아이}이/가 자기 카드를 내밀었다. “두 권까지야.” 집에 와 보니 두 권 다 첫 장에 반납 날짜가 큼직하게 붙어 있었다.',
      '손등에 적어 둔 반납 날짜가 설거지 한 번에 다 지워졌다. {아이}한테 전화를 걸었다. “너 그때 어떻게 했니?” “나는 안 씻었지.” 저쪽에서 한참 웃는 소리가 났다.',
    ],
    's-subtitle': [
      '{아이}이/가 자기 영화에 영어 자막을 달았다며 보러 오란다. 시작도 하기 전에 공책을 꺼냈더니 내 손에 팝콘을 한가득 쥐여 줬다. “오늘은 모르는 거 나와도 안 멈출 거야.”',
      '시사회가 끝나자 {아이}이/가 내 쪽으로 몸을 기울였다. “저 둘이 무슨 사이 같아?” “형제.” “또? 이번엔 원수인데.” 집에 가는 길에 문자가 왔다. ‘형제로 바꿀까?’',
      '화면에 영어로 한마디가 나왔다. 자막이 없어도 알 것 같았다. “헬프!” 내가 먼저 외치자 {아이}이/가 웃었다. 한 박자 늦게 우리말 자막이 떴다. ‘저 좀 도와주세요.’',
    ],
  }
  // 넷을 알게 된 자리가 다른 집(stories-r.js 의 classFaces)의 십 년 뒤. 꼴의 번호마다 대답 셋이고, 나머지 둘은 어느 꼴에서나 같다.
  const faceReplies = {
    // 그 뒤로 따로 살게 된 집에서도 읽는다. 짝이 옆자리에 앉아 있다고 쓰지 않는다. 비워 둔 자리는 처음 꼴의 말이 그대로 맞는다.
    's-subtitle': [, [
      , '시사회가 끝나자 {아이}이/가 물었다. “무슨 얘기 같아?” 나는 은행을 터는 얘기라고 했다. “은행은 나오지도 않았는데?” 그러더니 제 휴대폰을 보여 준다. {다른부모}한테서 온 문자다. ‘사랑 얘기지?’ 이번에도 맞았다.',
      '{아이}이/가 만든 영화를 보다가 내가 제일 먼저 웃었다. 앞줄에 앉은 {아이}이/가 돌아봤다. “방금 뭐라고 했는데?” 나는 가방에서 사과를 하나 꺼내 줬다. “분위기가 웃겼어.”',
    ], [
      , '{아이}이/가 만든 영화에서 남자가 계속 뛰었다. “왜 뛰는 것 같아?” “개 찾으러.” “그건 옛날 영화고.” 집에 가는 길에 문자가 왔다. ‘개도 한 마리 넣을까?’',
      '{아이}이/가 만든 영화는 첫 줄부터 우리말 자막이 나왔다. “영어 숙제 아니니까 편하게 봐.” 끝나기 10분 전에 {아이}이/가 휴지를 내 무릎에 놓고 갔다. 개가 나오는 영화였다.',
    ]],
    'r-class': {
      1: [
        '모르는 번호로 전화가 왔다. “저 누군지 아시겠어요?” 첫마디에 벌써 알았다. 초등학생 때 저녁마다 전화하던 넷 가운데 하나다. “{아이} 지금 씻어. 십 분 있다 다시 해.” 말하고 보니 십 년도 더 된 대답이다.',
        '토요일 네 시에 전화가 왔다. “저희 지금 현관 앞이에요.” 그 애들 넷이 피자 세 판을 들고 서 있었다. 초인종을 두고 전화부터 하는 건 초등학생 때랑 똑같다. 갈 때도 전화하라고 했다.',
        '냉장고를 바꾸는데 뒤에서 종이가 나왔다. 저녁마다 전화하던 네 명 이름과 시간이 적혀 있다. 마침 여섯 시 반이길래 {아이}한테 걸어 봤다. “왜? 누가 나 찾아?”',
      ],
      2: [
        '떡볶이집에서 누가 인사를 했다. 이름을 바로 댔더니 눈이 커졌다. 내친김에 그날 뭐 먹었는지도 맞혀 보겠다고 했다가 틀렸다. 그래도 그 애가 내 떡볶이값을 내고 갔다.',
        '토요일 네 시에 초인종이 울렸다. 그 애들 넷이 떡볶이를 냄비째 들고 서 있었다. “먹는 건 여기가 제일 나아요.” 피자 세 판은 내가 시켰다. 다섯 시에 둘 다 바닥이 났다.',
        '{아이}이랑/랑 걷는데 길 건너에서 누가 손을 흔들었다. 초5 때 떡볶이집에서 인사만 하고 온 애들 가운데 하나다. 이번에는 내가 먼저 길을 건넜다. {아이}이/가 뒤에서 웃으면서 따라왔다.',
      ],
      3: [
        '{아이}이/가 식당 자리를 그려서 보냈다. 동그라미가 여섯 개인데 이름이 없다. ‘맞혀 봐.’ 자리만 보고 넷을 다 댔다. 하나는 {아이}일 테고, 남은 하나는 누구냐고 물었다. ‘{나}. 일곱 시까지 와.’',
        '토요일 네 시에 그 애들 넷이 피자 세 판을 들고 왔다. 방석을 꺼내기도 전에 다들 그때 그 자리에 앉았다. {아이}이/가 종이를 찾더니 그 자리를 그려서 냉장고에 붙였다.',
        '이삿짐에서 교실 그림이 나왔다. 맨 뒤 구석에 ‘{나}’라고 적힌 책상이 그대로 있다. {아이}이/가 펜을 찾더니 그 책상을 맨 앞에 다시 그렸다. “이제 말해도 돼.”',
      ],
      4: [
        '{아이}이/가 전화로 문제를 냈다. “초5 때 내 물건 빌려 간 애 넷.” 줄줄이 댔다. “그럼 {나}이/가 빌린 건?” 천 원이란다. 여태 안 갚았다고 한다. 이자까지 쳐서 저녁을 사기로 했다.',
        '토요일 네 시에 그 애들 넷이 피자 세 판을 들고 왔다. “빌린 거 갚으러 왔어요.” 뭘 빌려 갔는지는 서로 말이 달랐다. 공책을 꺼내 봤더니 아직 안 그은 줄이 하나 있었다.',
        '이삿짐에서 공책 한 장이 나왔다. ‘{나}: 귀. 아직 안 돌려줌.’ 사진을 찍어 {아이}한테 보냈더니 바로 전화가 왔다. 한 시간을 듣기만 했다. 끊고 나서 그 줄에 금을 그었다.',
      ],
      mix: '생일 아침에 {아이} 친구 넷한테서 영상 통화가 왔다. 화면이 넷으로 나뉘었는데 다들 앞머리만 보인다. “안녕하세요” 하고는 할 말이 없는지 웃기만 했다. 누가 누군지는 웃음소리만 듣고도 알았다.',
      again: '이사를 앞두고 집 전화를 끊으려는데 전화가 왔다. “혹시 오늘 저녁에 가도 돼요?” 초5 때 적어 간 우리 집 번호를 아직도 외운단다. 나는 수화기를 막고 {아이}한테 밥 한 공기 더 하라고 했다.',
    },
  }
  // 아이가 직접 나선 날과 두 번째로 키울 때만 열리는 보기. 원래 그 자리에 있던 말은 쓰지 않는다.
  const extraReplies = {
    'c-socks': {
      dig: '벽시계를 고쳐 놓고 보니 부엌 시계가 삼 분 느리다. 시간을 맞추려는데 {아이}이/가 내 손을 잡았다. “잠깐만. 내일은 몇 분 차이 나나 보자.” 냉장고에 벌써 표가 두 장 붙어 있었다.',
      again: '벽시계 뒤에 적힌 수리 날짜 하나에 줄이 그어져 있었다. “왜 지웠어?” “고치다 말았거든. 이유도 적었어.” 안경을 쓰고 읽어 봤다. ‘둘이 얘기하다가 밤이 다 감.’',
    },
    'r-class': {
      mix: '생일 아침에 {아이} 친구 넷한테서 영상 통화가 왔다. 셋이 노래를 부르는데 한 명은 고개만 까딱거렸다. 입에 칫솔을 물고 있었다. 누군지 단번에 알았다.',
      again: '이사를 앞두고 집 전화를 끊으려는데 전화가 왔다. “혹시 오늘 저녁에 가도 돼요?” 초등학교 반 사진 뒤에 적힌 번호를 아직도 외운단다. 나는 수화기를 막고 {아이}한테 밥 한 공기 더 하라고 했다.',
    },
    's-overdue': {
      read: '도서관 입구에 붙은 책 소개를 읽다가 익숙한 글씨를 발견했다. 맨 아래에 한 줄이 덧붙어 있었다. ‘마지막 두 쪽은 집에 와서 읽으세요. 울게 되거든요.’ 나는 그 책을 빌렸다.',
    },
    's-subtitle': {
      read: '시사회 전날 {아이}이/가 영화 대본을 보내왔다. 마지막 열 쪽이 없다고 했더니 답장이 왔다. ‘또 내가 끝을 먼저 말해 버릴까 봐.’ 나는 그 열 쪽이 궁금해서 한숨도 못 잤다.',
    },
  }
  // 그날 고른 말이 몇째 꼴의 몇째 보기인지. 꼴이 여럿이면 제목도 꼴마다 다르다.
  const spoken = (s, id, say) => {
    const story = storyOf(id)
    for (let n = 0; story && n <= (story.faces?.length || 0); n++) {
      const tale = faceStory(story, n),
        i = tale.pick.findIndex((p) => typeof p.say === 'string' && tell(s, p.say) === say)
      if (i >= 0) return { n, i, title: tell(s, tale.title) }
    }
  }
  const reply = (s, { id, say }) => {
    if (!Object.hasOwn(replies, id)) return ''
    const day = spoken(s, id, say)
    if (day) return faceReplies[id]?.[day.n]?.[day.i] || replies[id][day.i] || ''
    // 새 꼴에서 겪어 본 부모가 고른 말과 아이가 먼저 나선 일
    const base = storyOf(id)
    for (let n = 1; base && n <= (base.faces?.length || 0); n++) {
      const { worn } = faceStory(base, n)
      for (const [key, option] of [['again', worn.again], ['mix', worn.gift]])
        if (option?.say && faceReplies[id]?.[key] && say === tell(s, option.say)) return faceReplies[id][key]
    }
    for (const [key, text] of Object.entries(extraReplies[id] || {})) {
      const option = key === 'again' ? againPicks[id] : giftPicks[id]?.[key]
      if (option && say === tell(s, option.say)) return text
    }
    return ''
  }
  function keepsake(s, tie) {
    for (const r of s.familyScenes || []) {
      if (subject.get(r.id) !== tie || r.t < (s.jumped ?? 0) || r.t > s.turn) continue
      const line = reply(s, r)
      if (line) return line
    }
    return ''
  }
  // 앨범을 다시 열 땐 대답과 뒷장면이 모두 일치해야 두 글을 잇는다.
  // 전에 본 글을 피해 다른 장면이 나온 경우나 대사를 모르는 옛 앨범은 그대로 둔다.
  function replyDay(r) {
    if (!r.origin?.family || !r.ten?.kid || !r.choices?.length) return
    const id = Object.keys(replies).find((key) => subject.get(key) === r.tie)
    if (!id) return
    const story = storyOf(id)
    return r.choices.find(({ title, say }) => {
      const day = spoken(r.origin, id, say)
      if (day ? title !== day.title : ![story, ...(story.faces || [])].some((f) => tell(r.origin, f.title) === title)) return false
      const text = reply(r.origin, { id, say })
      // 예전 앨범에서 반 사진의 뒷말까지 일치하면 같은 선택에 잇는다.
      if (id === 'r-class' && text === replies[id][0] && r.ten.kid === tell(r.origin, text.replace('옆에 앉은 사람과 눈이 마주쳤다.', '이번에는 나도 자신 있었다.'))) return true
      return text && r.ten.kid === tell(r.origin, text)
    })
  }
  const storeScene = (s, id, title, say) => {
    const key = subject.get(id)
    if (!key) return
    const old = s.familyScenes || [],
      first = old.find((r) => subject.get(r.id) === key && stage({ turn: r.t }) === stage(s)),
      scene = { id, t: s.turn, title, say }
    // 학교마다 한 장면만 남긴다. 뒷이야기가 따로 있는 날을 우선하되 첫 위기 날짜는 바꾸지 않는다.
    if (!first || (!reply(s, first) && reply(s, scene))) s.familyScenes = [...old.filter((r) => r !== first), scene]
  }
  // 횟수는 결말을 펼쳐 본 사람에게만 보인다. 기록이 시작되기 전 선택을 추측해서 채우지 않는다.
  function counted(s, tie) {
    const rows = s.history.filter((r) => !r.auto && r.turn >= (s.jumped ?? 0) && r.turn < s.turn),
      count = (ok) => rows.filter(ok).length,
      months = (what, n) => n ? what + ' · ' + n + '개월' : ''
    if (interests[tie]) return months(evenings[interests[tie]][0], count((r) => hasHobby(r, interests[tie])))
    if (tie === 'myturn' || tie === 'groupchat') {
      const heard = count((r) => r.asked && r.agreed && r.chosen === r.asked)
      return heard ? '아이의 부탁을 들어준 계절 · ' + heard + '번' : ''
    }
    if (tie === 'couple') return months('부부가 함께 시간을 보낸 달', count((r) => r.role === 'us'))
    if (tie === 'nightshift') return months('야근과 주말 일을 맡은 기간', count((r) => r.role === 'work'))
    if (tie === 'keys') return months('아이에게 직접 결정을 맡긴 달', monthsOf(s, '맡기기').length)
    if (tie === 'coinbox') return months('통장 잔액이 마이너스였던 달', count((r) => r.cash < 0))
    if (tie === 'unlisted') return months('일주일에 나흘 이상 저녁 수업', count((r) => r.dir === 'study' && r.board && lessonCount(r.board) >= 4))
    if (tie === 'doorbell') return months('고등학생이 된 뒤 먼저 묻거나 기다려 준 달',
      monthsOf(s, '묻기', '기다리기', '맡기기').filter((t) => t >= 84).length)
    const after = strain(s)
    if (tie === 'dayoff') return months('아이가 지친 뒤 쉴 틈을 남긴 달', count((r) => r.turn > after && lighter(r)))
    if (tie === 'wednesday') return months('아이가 지친 뒤에도 공부에 힘쓴 달', count((r) => r.turn > after && r.dir === 'study'))
    return ''
  }
  const byTie = {
    myturn: ['묻기', '함께', '맡기기'], groupchat: ['묻기', '함께', '기다리기'],
    keys: ['맡기기'], coinbox: ['아끼기'], nightshift: ['맡기기', '기다리기'],
    unlisted: ['밀기', '규칙'], trophy: ['밀기', '규칙'], debt: ['돈', '아끼기'],
    listener: ['묻기', '기다리기'], quiet: ['맡기기', '기다리기'], separate: ['맡기기'],
    breath: ['쉬게', '기다리기'], home: ['함께', '웃기'], myside: ['묻기', '함께'],
  }
  function scenes(s, tie) {
    const list = [],
      at = strain(s),
      recovery = tie === 'wednesday' || tie === 'dayoff',
      hobby = interests[tie],
      start = s.jumped ?? (s.short ? 108 : 0),
      // 한 학기 안에 쓰러졌다가 시간표를 바꾼 집에서도 두 장면이 같이 보여야 한다.
      chapter = (t) => recovery ? Math.sign(t - at) : s.short ? Math.floor((t - start) / 3) : stage({ turn: t }),
      add = (t, title, say, value) => {
        if (Number.isInteger(t) && t >= start && t <= s.turn && title && say) list.push({ t, title, say, value })
      }
    for (const r of s.familyScenes || []) {
      if (subject.get(r.id) === (linked[tie] || tie)) add(r.t, r.title, r.say, reply(s, r) ? 60 : recovery && r.t !== at ? 28 : 50)
    }
    for (const r of s.familyDays || s.moments || []) {
      // 책상 밑에서 한 약속 같은 첫 봄 이야기는 십 년 뒤 장면에 따로 나온다.
      if (r.id === 'ho-back-' + s.flags?.first?.spring?.[0]) continue
      const wanted = tie === 'doorbell'
        ? r.t < 84 ? ['밀기', '규칙', '나서기'] : ['기다리기', '묻기', '맡기기']
        : recovery
          ? r.t < at || tie === 'wednesday' ? ['밀기', '규칙'] : ['쉬게', '기다리기']
          : hobby ? ['함께', '묻기'] : byTie[tie] || []
      const value = (wanted.includes(r.mark) ? 20 : 3) + (r.say?.includes('“') ? 2 : 0) + Math.min(5, r.months?.length || 1)
      if ((hobby || recovery) && !wanted.includes(r.mark)) continue
      add(r.t, r.title, r.say, value)
    }
    // 계절마다 부모가 따로 골랐던 말 가운데 가장 자주 한 말. 한 번 고른 것은 그해의 큰일에 자리를 양보한다.
    const day = parentDays.memory(s)
    if (day) add(day.t, day.d.name, day.d.say, day.count > 1 ? 42 : 18)
    // 그 달 시간표에 실제로 있던 요일만 꺼낸다. 계절 소원과 그 대답이 들어오기 전 저장은 소원을 짐작하지 않는다.
    for (const h of s.history) {
      if (h.auto) continue
      const t = h.turn,
        board = Array.isArray(h.board) ? h.board : [],
        slot = board.indexOf('hobby:' + hobby),
        when = (day) => weekdays[day] + '요일 저녁',
        season = '새 시간표를 짜던 날'
      if (hobby && slot >= 0) {
        if (h.agreed && h.asked === 'like' && h.chosen === 'like')
          add(t, '좋아하는 걸 더 하고 싶다던 날', when(slot) + '은 ' + evenings[hobby][2] + '으로 남겨 뒀다.', 35)
        else add(t, '저녁 시간표', when(slot) + '에는 ' + evenings[hobby][1], 35)
      }
      if (tie === 'nightshift' && h.role === 'work') add(t, '내가 맡은 일', '야근도 하고 주말 일도 받기로 했다.', 35)
      if (tie === 'coinbox' && h.dir === 'save') add(t, season, '이번에는 교육비를 좀 아껴 보기로 했다.', 35)
      if (tie === 'unlisted' && h.dir === 'study' && lessonCount(board) >= 4) {
        const days = ['나흘은', '닷새는', '엿새는'][lessonCount(board) - 4]
        add(t, '저녁 시간표', (days ? '일주일에 ' + days + ' 저녁에' : '매일 저녁') + ' 수업이 있었다.', 35)
      }
      if (t > at && tie === 'wednesday' && h.dir === 'study') add(t, season, '이번에도 공부부터 챙기기로 했다.', 35)
      if ((tie === 'unlisted' || tie === 'wednesday') && h.asked === 'easy' && h.chosen === 'study')
        add(t, '조금 쉬고 싶다던 날', '아이는 쉬엄쉬엄 가고 싶어 했다. 나는 ‘공부에 힘준다’를 골랐다.', 33)
      if (t > at && tie === 'dayoff' && lighter(h)) {
        const free = board.includes('rest')
        add(t, '저녁 시간표', when(board.indexOf(free ? 'rest' : 'family')) + (free ? '은 푹 쉬도록 비워 뒀다.' : '은 가족과 함께 보내기로 했다.'), 35)
      }
      if (!hobby && !recovery && h.agreed && h.asked === h.chosen && Object.hasOwn(childDirs, h.asked))
        add(t, '아이의 부탁을 들어준 날', '아이 말대로 ‘' + childDirs[h.asked].name + '’를 골랐다.', ['myturn', 'groupchat'].includes(tie) ? 34 : 4)
    }
    const chosen = [],
      topic = (r) => r.title === '좋아하는 걸 더 하고 싶다던 날' ? '저녁 시간표' : r.title
    for (const r of list.sort((a, b) => b.value - a.value || a.t - b.t)) {
      if (chosen.some((v) => chapter(v.t) === chapter(r.t) || v.say === r.say || topic(v) === topic(r))) continue
      chosen.push(r)
      if (chosen.length >= 3) break
    }
    return chosen.sort((a, b) => a.t - b.t).map(({ t, title, say }) => ({ t, title, say }))
  }
  // 한 결말에서 이어지는 글을 함께 둔다. 집을 다시 키워도, 둘째를 키워도 같은 물건이나 버릇이 남는다.
  // home 은 endings.js 의 액자, again 은 다시 본 집, second 는 둘째 집, parent 는 이 아이가 부모가 된 집이다.
  const homes = {
    myturn: {
      home: [
        '이번엔 내 시간표',
        '{아이}이/가 식탁에 문화센터 시간표를 폈다. 내가 수영 칸에 손을 얹었다가 뗐다. 이 나이에 무슨 수영이냐고 했다. “그러니까 해 보고는 싶다는 거지?” 다음 날 새벽에 보니 내 수영 가방 안에 바나나가 하나 들어 있었다.',
        '계절마다 아이한테 뭘 하고 싶은지 먼저 물어봐 준 집이 있었다.',
        'kitchen', 'visit', 'smile',
      ],
      why: '시간표를 짤 때면 저녁에 뭘 할지 되도록 {아이} 뜻에 따랐다. 이번에는 {아이}이/가 내 대답을 기다렸다.',
      again: ['수영을 배워 볼까 했더니 {아이}이/가 새벽반이 좋으냐 저녁반이 좋으냐고 물었다. 예전에 내가 물어보던 말투하고 똑같았다. 저녁반으로 골랐다. 첫날 수업을 마치고 나오니 유리문에 코를 바짝 대고 나를 찾고 있었다.', 'door'],
      second: ['“{형} 때도 물어봤어?” {아이}이/가 수영 강습 신청서를 내 쪽으로 밀며 물었다. 뭘 말이냐니까, 내가 뭘 배우고 싶어 하는지 누가 물어봐 준 적 있느냐고 했다. 생각해 보니 오늘이 처음이었다.'],
      parent: '예전에 {내부모}한테 뭘 배우고 싶냐고 물었다가 수영장에 같이 갔다. 그날 {내부모}이/가 새 수경을 집에서부터 쓰고 나오신 얘기를 {아이}이/가 제일 좋아한다.',
      call: ['{아이}한테서 온 전화', '“{나}, 오늘은 물에 떴어? 진짜? 몇 초나? …아, 몇 초인지는 안 물어볼게.”'],
      letter: ['{나}도 해 보고 싶은 거 생각해 놔. 이번에는 내가 알아볼게. 일단 하나만 골라 봐.', '수료식 날 오면 {나} 하고 싶은 거 하나만 말해 줘. 나 휴가 나가서 같이 하게.'],
      ten: '수영장에 갈 때면 {아이}이/가 묻는다. “오늘은 몇 바퀴?” 나는 꼭 한 바퀴 덜 말한다. 애가 수영복 갈아입고 나오길 기다렸다가 마지막 한 바퀴는 같이 돌려고.',
    },
    workbench: {
      home: [
        '손전등을 드는 사람',
        '고장 난 벽시계를 내다 놓았더니 {아이}이/가 도로 들고 왔다. 공구함도 있겠다, 혼자 고치겠거니 했는데 나를 부른다. “여기 좀 비춰 줘.” “거기 스탠드 있잖아.” “아, 혼자 하면 재미없단 말이야.” 나는 안경부터 찾아 썼다.',
        '실험이 잘 안되는 저녁에도 옆에 앉아 있던 사람이 있었다.',
        'desk', 'visit', 'smile',
      ],
      why: '실험을 하기로 한 저녁이면 부엌이 실험실이 됐다. 몇 해를 그렇게 보냈다. 내가 해 준 건 옆에서 같이 들여다본 게 다였다.',
      again: ['벽시계에서 초침 소리가 났다. 고쳤느냐고 달려갔더니 {아이}이/가 입으로 째깍째깍 소리를 내고 있었다. “이러면 안 버릴 거야?” 나는 손전등을 켰다. 같이 한 번 더 보자고 했다.'],
      second: ['{아이}이/가 드라이버를 내려놓고 {첫째}한테 전화를 걸었다. “우리 집 시계 고치던 거 기억나? 나사 하나가 없어.” 수화기 너머로 한숨 소리가 났다. “{나}한테 주머니 좀 보라고 해.” 거기 있었다.'],
      parent: '어릴 때 뭘 만들면 {내부모}이/가 옆에서 손전등을 비춰 주셨다. 나는 {아이} 옆에서 자꾸 손이 먼저 나간다. 그래서 오늘은 아예 양손으로 손전등을 잡았다.',
      call: ['{아이}한테서 온 전화', '“잠깐만. 들려? 째깍째깍. …응. 드디어 간다.”'],
      letter: ['내가 맨날 실패하는데도 옆에서 계속 보고 있었잖아. 그래서 한 번 더 해 볼 수 있었어.', '휴가 나가면 벽시계 같이 보자. 새로 사지 마. 나 진짜 어디가 고장인지 알 것 같아.'],
      ten: '손전등을 든 내 손이 자꾸 떨렸다. {아이}이/가 말없이 내 팔꿈치 밑에 두꺼운 책을 받쳐 줬다. 시곗바늘이 움직이기 시작했다. 아무도 책을 치우지 않았다.',
    },
    extraChair: {
      home: [
        '의자 하나 더',
        '저녁 준비를 하는데 {아이}한테서 문자가 왔다. ‘한 명 더 먹어도 돼?’ 된다고 답하고 냉장고 옆에서 접이식 의자를 꺼냈다. 예전엔 친구들이 오면 알아서 펴고 앉던 의자다. 현관문이 열리더니 낯익은 목소리가 들렸다. “어, 오늘은 벌써 펴 놓으셨네.”',
        '친구와 놀고 오는 저녁을 오래도록 지켜 준 집이 있었다.',
        'kitchen', 'visit', 'smile',
      ],
      why: '친구들과 보내는 저녁도 시간표에 남겨 뒀다. {아이}이/가 집에 와서 들려주는 얘기 속에 내가 아는 이름도 하나둘 늘었다.',
      again: ['접이식 의자를 버리려고 내놨다. 그날 저녁 {아이} 친구가 의자를 들고 초인종을 눌렀다. “제 자리가 밖에 있던데요.” 국 한 그릇을 더 떴다.', 'door'],
      second: ['{첫째} 친구들이 쓰던 접이식 의자를 꺼내 줬다. {아이}이/가 의자 밑에 적힌 이름을 보고 웃더니 자기도 펜을 가져왔다. 이제 의자를 접어 보면 두 아이 친구들 이름이 한가득이다.'],
      parent: '우리 집에 친구가 오면 {내부모}은/는 의자부터 하나 더 펴 주셨다. 요즘은 {아이} 친구가 초인종을 누르면 내가 의자를 편다. 냉장고 옆에 두는 것까지 똑같다.',
      call: ['{아이}한테서 온 전화', '“오늘 한 명 더 먹어도 돼? …누구냐고? 나. 내 친구들은 벌써 거기 있다며.”'],
      letter: ['친구 한 명 데려가도 되냐고 물으면 누구냐고 안 묻고 밥 먹었냐고 했잖아. 애들이 아직도 그 얘기 해.', '친구들한테 나 휴가 나오면 보자고 했더니 우리 집에서 모이자더라. 이번에는 내가 밥할게.'],
      ten: '내 생일이라고 {아이}이/가 집으로 불렀다. 먼저 와 있던 친구들이 일제히 일어나 냉장고 옆에서 의자를 하나 꺼냈다. “오늘은 여기 앉아서 드시기만 하세요.”',
    },
    bookmark: {
      home: [
        '두 사람의 책갈피',
        '다 읽었다며 {아이}이/가 소설책을 두고 갔다. 중간에 버스표가 한 장 끼워져 있었다. 전화를 걸어 거기까지밖에 안 읽었냐고 물었다. “아니. 거기서 {나} 생각났어.” 그날 밤 나는 그 두 쪽을 세 번 읽었다.',
        '여러 해 동안 저녁 시간표에 책 읽는 날을 남겨 둔 집이 있었다.',
        'desk', 'meOnly', 'call',
      ],
      why: '바쁜 학기에도 {아이}이/가 책을 읽을 저녁은 남겨 뒀다. 다 읽고 나면 얘기를 들어 주는 게 내 몫이었다.',
      again: ['{아이}이/가 빌려준 책에서 버스표가 떨어졌다. 얼른 전화를 걸었다. “잠깐만, 그거 몇 쪽에 끼워 놨었어?” 저쪽에서 웃음이 터졌다. “왜, 거기 뭐라고 썼는지 궁금해?” 궁금해서 책을 처음부터 읽었다.'],
      second: ['집에 같은 소설책이 두 권 있다. 하나는 {첫째} 이름이 적힌 책이고 하나는 {아이} 책이다. {아이}이/가 자기 책을 내 쪽으로 밀어 놓는다. “이걸로 읽어. 나랑 얘기하려면.” 나는 버스표가 끼워진 데부터 폈다.'],
      parent: '나는 {내부모}한테 책을 빌려드릴 때 좋은 대목에 버스표를 끼워 뒀다. 지금은 {아이}이/가 읽던 책에서 급식표가 나온다. 여기도 한번 읽어 본다.',
      call: ['{아이}한테서 온 전화', '“다 읽었어? 그럼 나 하나만 물어보자. 마지막에 그 사람, 돌아온 거야?”'],
      letter: ['책에 끼워 둔 거 버리지 마. 거기 읽고 나면 나한테 전화해. 나는 그 사람이 왜 그랬는지 아직도 모르겠어.', '지난번에 보내 준 책 다 읽었어. {나}도 읽어 봐. 다음에 전화할 때 결말 가지고 좀 싸우자.'],
      ten: '우리가 돌려 본 책만으로 책장 한 칸이 찼다. 한 권을 꺼내니 내가 끼워 둔 영수증이랑 {아이} 버스표가 같은 쪽에 있었다.',
    },
    keys: {
      home: [
        '비상 연락처',
        '{아이}은/는 혼자 집을 구하고 혼자 이사를 했다. 내 손을 빌릴 일이 이젠 없나 보다 했다. 그런데 이사 첫날 관리실에서 전화가 왔다. 비상 연락처로 내 번호를 써 냈는데 맞느냐고. “네, 맞습니다.” 전화를 끊고 괜히 한 번 더 말했다.',
        '스스로 정하게 두고 필요할 때 불러 달라고 한 부모가 있었다.',
        'door', 'meOnly', 'call',
      ],
      why: '작은 일부터 {아이}한테 맡겼다. 큰일도 제 손으로 정하게 될 무렵에는 나도 옆에서 기다릴 줄 알게 됐다.',
      again: ['계약서를 다 쓰고 나서야 {아이}이/가 이사 간다고 알려 왔다. 좀 서운했다. 밤에 다시 전화가 왔다. “비상 연락처에 {나} 적었는데 돼?” 내 번호를 대면서 한 자리도 안 틀리길래 물어봤다. “그걸 외워?” “그럼 이 번호를 안 외워?”'],
      second: ['{첫째} 때처럼 또 혼자 짐을 쌀까 봐 큰 상자를 좀 모아 뒀다. 역시나 {아이}은/는 이사를 다 하고 전화를 걸어 왔다. 비상 연락처에 내 번호를 써도 되느냐고 했다. 된다면서 상자 테이프를 하나씩 뜯었다.'],
      parent: '내 첫 자취방 계약서에는 비상 연락처가 {내부모} 번호였다. 새로 쓰는 서류에는 어느새 {아이} 번호를 적고 있다.',
      call: ['{아이}한테서 온 전화', '“지금 잠깐 돼? 나 혼자 해 보긴 했는데, 도저히 이게 안 풀려.”'],
      letter: ['나 알아서 할게, 그 말 할 때마다 좀 서운했지. 그래도 진짜 큰일 나면 제일 먼저 전화할 사람은 정해 놨어.', '여기 와서 집 전화번호 적으라길래 {나} 번호 적었어. 손이 먼저 쓰더라.'],
      ten: '병원 접수대에서 보호자 연락처를 쓰다가 휴대폰을 꺼냈다. {아이} 번호가 생각이 안 났다. 그날부터 버스에서 내릴 때마다 한 번씩 외웠다.',
    },
    doorbell: {
      home: [
        '초인종을 누르는 사이',
        '예전 같으면 벌써 비밀번호를 물어봤을 텐데, {아이} 집 앞에서 초인종을 눌렀다. “잠깐만.” 기다렸다. 문이 열리자 안에서 탄 냄새가 확 났다. “다시 하려다가 그냥 보여 주려고.” 까맣게 탄 면을 긁어내고 둘이 토스트를 먹었다.',
        '먼저 정해 주던 버릇을 고치고 아이의 대답을 기다린 집이 있었다.',
        'door', 'visit', 'listen',
      ],
      why: '내가 먼저 나서던 때에 {아이}과/와 멀어졌다. 고등학교에 가서는 물어보고 기다리는 날이 늘었다. {아이}도 조금씩 내게 다시 말을 걸었다.',
      again: ['{아이} 집 문 앞에서 기다리는데 안에서 달그락거리는 소리가 났다. 예전 같으면 빨리 열라고 두드렸을 거다. 한참 만에 문이 열렸다. “어질러져 있는데 괜찮아?” 괜찮다고 했더니 그럼 다음에도 오라고 했다.'],
      second: ['{첫째} 때 쓰던 책상을 가져가겠다던 {아이}이/가 문을 안 열었다. 벨을 한 번만 누르고 기다렸다. 땀에 젖어 나온 {아이}이/가 혼자 자리를 만들어 보고 싶었다며 방을 보여 줬다. 나는 이제 어디에 놓을지부터 묻는다.'],
      parent: '나도 한때는 {내부모}이/가 내 방에 들어오는 게 싫었다. 밖에서 기다려 주기 시작한 뒤로 조금씩 괜찮아졌다. 지금도 {아이} 방문 앞에서는 대답을 듣고 손잡이를 잡는다.',
      call: ['{아이}한테서 온 전화', '“{나}, 그때 얘기 지금 해도 돼? 그냥 듣기만 해 줘. …아니, 이번엔 끝에 한마디 해 줘.”'],
      letter: ['나중에야 알았어. 그때 문밖에서 기다리던 거. 금방 열어 주려고 했는데 괜히 눈물이 나서 그랬어.', '문 앞에서 기다려 준 거 고마웠어. 수료식 날엔 내가 먼저 뛰어갈게.'],
      ten: '현관 비밀번호를 알려 주겠다기에 됐다고 했다. 벨을 누르면 저 안에서 “왔어?” 하고 달려 나오는 소리가 좋다.',
    },
    coach: {
      home: [
        '꼴찌 옆에서 뛰는 사람',
        '동네 운동장에서 {아이}이/가 휙 지나갔다. 한 바퀴를 더 돌고 온 {아이}이/가 이번엔 내 보폭에 맞춰 종종걸음으로 뛰었다. “너 먼저 가.” “나 지금 되게 힘들어. 천천히 뛰는 게 얼마나 힘든데.” 결승선도 없는 데서 둘이 손을 들었다.',
        '운동할 저녁을 꼬박꼬박 남겨 준 집이 있었다.',
        'field', 'visit', 'smile',
      ],
      why: '공부할 게 쌓여도 운동하러 가는 저녁까지 빼지는 않았다. 이제는 {아이}이/가 내 운동화를 챙긴다.',
      again: ['{아이}이/가 운동장 한 바퀴만 뛰자고 했다. 반도 못 가서 내가 걷기 시작했다. 저 앞에 가던 {아이}이/가 뒤로 돌아 뛰면서 물었다. “이만하면 오늘은 됐지?” 나는 한 바퀴만 더 돌자고 했다.'],
      second: ['{아이}이/가 운동장 한 바퀴를 도는 내 기록을 재더니 {형} 때보다 빨라졌다고 했다. {첫째} 체육대회 날 내가 뛰던 영상을 찾아낸 모양이다. 그때는 나도 운동화만 제대로 신었으면 이겼을 거라고 해 뒀다.'],
      parent: '{내부모}이랑/랑 같이 뛰던 운동장에 {아이}하고 갔다. 숨이 차서 좀 걷자고 했다. 옛날에 {내부모}이/가 왜 그리 신발 끈을 자주 묶으셨는지 알 것 같다.',
      call: ['{아이}한테서 온 전화', '“오늘도 한 바퀴? 알았어. 먼저 나가 있어. 내가 뒤에서 따라갈게.”'],
      letter: ['나보다 빨리 걸어야 된다고 생각하지 마. 그날 같이 걷는 거 좋았어. 다음에도 나랑 가자.', '여기서 뛰다 보니까 알겠어. 같이 뛰어 주는 사람이 있으면 덜 힘들어. 휴가 때 우리도 같이 뛰자.'],
      ten: '동네 달리기 대회에 나갔다. 나는 끝에서 두 번째였다. 내 뒤에 딱 한 사람, {아이}이/가 양손을 번쩍 들고 들어왔다.',
    },
    screening: {
      home: [
        '엔딩 크레딧에 내 이름',
        '{아이}이/가 만든 짧은 영화를 거실에서 봤다. 화면이 까매져서 불을 켜려는데 내 팔을 붙잡는다. 자막 맨 아래에 내 이름이 있었다. ‘작업 중에 불을 끄지 않은 사람.’ 밤늦게까지 안 잔다고 야단친 날도 많았는데 좋은 쪽으로 써 줬다.',
        '만들고 그리는 데 저녁을 쓰던 아이 곁에 첫 관객이 있었다.',
        'living', 'visit', 'smile',
      ],
      why: '그림을 그리고 영상을 만드는 저녁이 몇 해나 이어졌다. 그럴 때마다 나는 다 만들면 보여 달라고 했다.',
      again: ['{아이}이/가 만든 영상을 다 보고 화면을 껐다가 야단을 맞았다. “끝까지 보라고 했잖아.” 다시 틀었다. 마지막에 내 이름이 올라왔다. 이번엔 {아이}이/가 끄자고 해도 한 번 더 봤다.'],
      second: ['{아이}이/가 어릴 때 찍은 영상으로 영화를 만들었다. {첫째} 운동화가 지나가고 내가 빨래를 널었다. 내 얼굴은 한 번도 안 나왔는데 마지막에 주연이라고 내 이름이 올라왔다. 왜냐고 했더니 목소리가 제일 크단다.'],
      parent: '내가 만든 첫 영화 자막에 {내부모} 이름을 넣었다. 그걸 보시고 동네 사람들한테 영화를 돌리실 줄은 몰랐다. 오늘 {아이} 사진을 자랑하려다 그때 생각이 나서 먼저 허락을 받았다.',
      call: ['{아이}한테서 온 전화', '“봤어? 아니, 맨 끝까지. …어, 아무 소리도 안 나는 데까지 봐야 돼.”'],
      letter: ['내가 만든 거 볼 때 옆에서 {나} 얼굴 보는 게 더 재밌어. 그러니까 다음에도 혼자 먼저 보지 마.', '저번에 보내 준 영상 봤어. 이번엔 내가 화면 밖에 있고 {나}이/가 안에 있더라. 소리 켜니까 좀 울컥했어.'],
      ten: '생일에 {아이}이/가 영상을 하나 보내왔다. 이번에는 내가 찍었던 장면들이었다. 자막에는 ‘촬영’이라고 쓰여 있고 그 옆에 내 이름이 있었다.',
    },
    coinbox: {
      home: [
        '둘이 모은 기차표',
        '돈이 빠듯하던 시절에 쓰던 봉투가 서랍에서 나왔다. 겉에 내 글씨로 ‘여행’이라고만 쓰여 있었다. {아이}이/가 천 원을 넣고 나도 천 원을 넣었다. 다음 주에도 그랬다. 표 두 장 살 돈이 모인 날은 한겨울이었다.',
        '통장이 자주 비어도 조금씩 같이 모으는 법을 배운 집이 있었다.',
        'kitchen', 'visit', 'smile',
      ],
      why: '살림이 빠듯해서 돈 안 들이고 해 볼 일을 자주 찾았다. {아이}은/는 그때부터 뭘 얼마나 모으면 되는지 먼저 셈해 봤다.',
      again: ['이번에도 가까운 데로 가자고 했더니 {아이}이/가 다 구겨진 봉투를 꺼냈다. 둘이 심심할 때마다 천 원씩 넣던 거였다. 돈을 세 번 세어 보고 기차표를 끊었다. 가는 표만 사고 오는 표는 다음 월급날에 사기로 했다.'],
      second: ['{첫째} 때 쓰던 가계부에서 빈 봉투가 나왔다. ‘여행’ 옆에 {아이}이/가 작은 글씨로 ‘기차로’라고 덧써 놓은 걸 이제야 봤다. 그날부터 둘이 거기에 천 원씩 넣었다.'],
      parent: '나하고 {내부모}이/가 천 원씩 모아 떠났던 기차 여행은 사진이 한 장도 없다. 둘 다 창밖을 보느라 그랬다. {아이}하고 그 길을 다시 가 봐야겠다.',
      call: ['{아이}한테서 온 전화', '“창가 자리 두 개 잡았어. 마주 보고 가면 둘 다 창가에 앉을 수 있더라.”'],
      letter: ['나 큰 거 사 주고 싶다는 말은 좀 더 있다가 할게. 일단 기차에서 먹을 도시락은 내가 살게.', '휴가 날짜 나오면 바로 말해 줄게. 우리 같이 기차 타자. 이번에는 내가 표 끊을 수 있어.'],
      ten: '기차 여행에서 돌아오니 봉투가 다시 비었다. 이번에는 {아이}이/가 겉에다 ‘다음엔 두 밤 자고 오기’라고 써 뒀다.',
    },
    dayoff: {
      home: [
        '아무 약속도 없는 날',
        '달력 한 칸에 {아이}이/가 크게 가위표를 쳤다. 내가 그날 뭘 하느냐고 물었더니 안 하는 날이라고 했다. 아침에 일어나 보니 소파에서 자고 있었다. 나도 맞은편에 누웠다. 누가 먼저 일어났는지 모르게 저녁이 됐다.',
        '아이가 지쳐 멈춘 뒤 오래도록 쉴 저녁을 남겨 둔 집이 있었다.',
        'living', 'visit', 'listen',
      ],
      why: '{아이}이/가 한 번 크게 지쳤다. 그 뒤엔 쉴 틈이 있는 시간표를 짜고 아이가 다시 해 보겠다고 할 때까지 기다렸다.',
      again: ['{아이}이/가 종일 비워 두라기에 어디를 가나 했다. 점심을 다 먹고도 안 나가길래 물었다. “오늘 어디 가는 날 아니었어?” “아니. 그냥 같이 쉬려고.” 나는 어제 밤새 찾아본 맛집 지도를 닫았다.'],
      second: ['달력에 쳐 놓은 가위표를 보고 내가 {첫째} 때 쓰던 빨간 펜을 꺼냈다. {아이}이/가 내 손을 잡았다. “거긴 채우는 칸 아니야.” 알았다고 했다. 펜으로는 둘이 먹을 국수에 넣을 것만 적었다.'],
      parent: '내가 힘들어하던 때 {내부모}이/가 내 시간표에서 하루를 비워 주셨다. 요즘은 바쁜 철이 오면 나도 달력에 가위표를 하나 쳐 둔다. {아이}도 그날만은 늦잠을 잔다.',
      call: ['{아이}한테서 온 전화', '“{나}, 내일 집에 있어? 나 갈까? 우리 그냥 아무것도 하지 말자.”'],
      letter: ['쉬라고 해 놓고 진짜로 안 깨웠던 날 있잖아. 사실 중간에 한 번 깼어. 아무 소리도 안 나서 다시 잤어. 그게 참 좋았어.', '여긴 아침에 다 같이 일어나야 돼. 휴가 나가면 하루만 푹 자게 해 줘. 그다음 날은 내가 아침 할게.'],
      ten: '나는 여전히 쉬는 날도 달력에 적어야 마음이 놓인다. {아이}이/가 옆에다 작게 써 놓았다. ‘오늘 할 일, 낮잠 한 번.’',
    },
    wednesday: {
      home: [
        '수요일은 안 돼',
        '“수요일은 안 돼.” 모처럼 저녁을 먹자고 했더니 {아이}이/가 딱 잘랐다. 무슨 약속이 있느냐고 물었다. “나랑.” 웃으려다가 말았다. {아이}이/가 혼자 쓸 저녁을 갖기까지 참 오래 걸렸다. 나는 금요일은 어떠냐고 물었다.',
        '아이가 지친 뒤에도 공부부터 챙기던 집에서, 아이가 제 손으로 쉬는 날을 정했다.',
        'living', 'meOnly', 'call',
      ],
      why: '{아이}이/가 지쳐 주저앉은 뒤에도 나는 공부부터 챙겼다. 그때 못 비운 저녁을 {아이}은/는 이제 제 손으로 비운다.',
      again: ['집에 온 {아이}이/가 수요일마다 저녁에 뭘 하느냐는 내 말에 아무것도 안 한다고 답했다. 그럼 같이 밥을 먹자고 했다가 핀잔을 들었다. “아무것도 안 하는 날이라니까.” 이번에는 알아들었다.', 'dinner'],
      second: ['{첫째} 때 쓰던 달력을 정리하다 보니 저녁마다 작은 글씨가 빼곡했다. {아이} 때도 그랬다. 다 큰 {아이}은/는 이제 수요일 저녁에는 전화를 안 받는다. 나는 목요일 아침에 문자 한 통만 보낸다.'],
      parent: '나는 다 커서 수요일 저녁 하나를 겨우 비웠다. 처음에는 {내부모} 전화도 안 받았다. 무슨 일이 났느냐고 다음 날 아침에 전화가 또 왔다. 그 마음은 {아이}을/를 키우며 알았다.',
      call: ['{아이}한테서 온 전화', '“목요일은 돼. 그날은 내가 갈게. 수요일엔 전화 안 받아도 걱정하지 마.”'],
      letter: ['나 아무것도 안 하는 연습 좀 하려고. 쉬고 있으면 자꾸 뭘 빼먹은 것 같거든. 이젠 내가 정해 볼게.', '불 끄고 누우면 이제 진짜 아무것도 안 해도 되나 싶어. 집에 가서도 그런 저녁이 있으면 좋겠어.'],
      ten: '이번 주 수요일에 {아이}이/가 먼저 전화했다. 내가 놀라서 받았더니 웃었다. “내 마음대로 쓰는 날이라니까. 오늘은 {나}한테 전화하고 싶었어.”',
    },
    nightshift: {
      home: [
        '서로 다른 퇴근 시간',
        '오랜만에 {아이}한테서 전화가 왔다. 받으려는 순간 끊겼다. 조금 뒤 문자가 왔다. ‘아직 일하는 시간이지?’ 그 시간에 퇴근 안 한 지가 몇 년 됐다. 집에 있다고 썼다 지우고 내일은 몇 시에 끝나느냐고 물었다.',
        '늦게까지 일하는 동안 혼자 저녁을 보내는 데 익숙해진 아이가 있었다.',
        'chat', 'meOnly', 'tired',
      ],
      why: '한 해 한 해 일을 더 맡았다. 내가 돌아올 때까지 기다리던 {아이}은/는 혼자서도 제 일을 잘하게 됐다. 내 시간을 묻는 일도 뜸해졌다.',
      again: ['저녁 일곱 시 반. {아이}한테서 부재중 전화가 한 통 와 있었다. 얼른 다시 걸었더니 안 받았다. 한밤에 문자가 왔다. ‘일하다 잘못 눌렀어. 미안.’ 한참 뒤에 답장을 보냈다. ‘내일 이맘때 또 잘못 눌러 줘.’'],
      second: ['저녁에 걸려 온 전화를 놓쳤다. {아이}이/가 곧 문자를 보냈다. ‘아직 일하지?’ {첫째}한테서도 똑같은 문자를 받은 적이 있다. 나는 저녁상이랑 벽시계가 한꺼번에 나오게 사진을 찍어 보냈다.'],
      parent: '나는 {내부모}한테 전화하기 전에 시계부터 봤다. 퇴근 시간이 바뀐 것도 한참 뒤에야 알았다. {아이}한테는 내가 오늘 집에 몇 시에 오는지 먼저 일러 둔다.',
      call: ['{나}', '“나 이제 그 시간엔 집에 있어.” 녹음된 목소리가 어색해서 다시 듣다가 지웠다.'],
      letter: ['나도 집에 들어오면 몇 시인지부터 봤어. 기다릴까, 그냥 잘까. 그 얘길 하려고 썼는데 보내지는 못하겠다.'],
      ten: '아직도 통화보다 문자가 편하다. 요즘은 가끔 {아이}이/가 ‘퇴근’ 두 글자를 보낸다. 그날은 나도 ‘도착’ 두 글자만 보낸다.',
    },
    unlisted: {
      home: [
        '결과는 묻지 말아 줘',
        '친척이 {아이}한테서 뭘 하나 준비한다는 말을 들었냐고 물었다. 나는 처음 듣는 얘기였다. 집에 와서 대화창을 열었다. 작년에 {아이}이/가 마지막으로 길게 보낸 문자가 보였다. ‘뭐 좀 시작했다는 얘기 하면 왜 다들 언제 결과 나오냐고부터 물어봐?’',
        '수업으로 저녁을 가득 채우던 집에서, 결과를 알려 주지 않는 아이가 자랐다.',
        'chat', 'meOnly', 'tired',
      ],
      why: '시간표를 짜면 늘 공부가 먼저였다. {아이}이/가 원하는 대로 저녁을 내준 적은 드물었다. 이제 무슨 준비를 하는지도 남한테 듣는다.',
      again: ['“그래서 됐대?” 친척 모임에서 내가 먼저 물어버렸다. 아무도 대답을 안 했다. 그날 밤 {아이}한테 문자가 왔다. ‘나중에 내가 말할게. 다른 사람한테 묻지 마.’ 휴대폰을 한참 쥐고 있다가 ‘알았어’라고만 썼다.'],
      second: ['{첫째} 때부터 쓰던 달력에는 발표 날짜마다 동그라미가 쳐져 있다. 요즘은 {아이}이/가 뭘 준비하는지조차 모른다. 알아도 나한테는 말하지 말라고 했단다. 나는 달력을 끝까지 넘기지 않고 덮었다.'],
      parent: '나도 결과가 나오기 전엔 {내부모}한테 아무 말도 안 하던 때가 있었다. 오래 기다리게 해 놓고도 먼저 묻지 말아 달라고 했다. 그 말을 하던 내 목소리가 아직 기억난다.',
      call: ['{나}', '“그래서 어떻게 됐니?” 입 밖에 내 보니 또 그 말이다. 전화는 걸지 않았다.'],
      letter: ['아직 해 보는 중이라고 해도 되는 거잖아. 해 봤는데 안 됐다고 해도. 이렇게 쓰니까 쉬운데 이걸 어떻게 말하지.'],
      ten: '명절에 {아이}이/가 새로 배운다는 걸 친척이 얘기하려 했다. 내가 먼저 손을 저었다. 그 애가 얘기해 줄 때까지 기다리기로 했다.',
    },
    groupchat: {
      home: [
        '집은 둘, 대화방은 하나',
        '따로 살면서부터 {아이}은/는 같은 사진을 꼭 두 번씩 보냈다. 내게 한 번, {짝}한테 한 번. 어느 날 {아이}이/가 셋이 있는 대화방을 만들었다. ‘나 이제 한 번만 보낼래.’ 처음 올라온 건 길에서 만난 고양이였다. 우리 둘이 똑같이 이름이 뭐냐고 물었다.',
        '부모는 따로 살고 아이가 셋이 얘기할 자리를 만든 집이 있었다.',
        'chat', 'meOnly', 'smile',
      ],
      why: '우리 둘은 따로 살게 됐다. 그래도 {아이}이/가 제 시간을 어떻게 쓰고 싶은지 말하면 둘 다 귀를 기울였다.',
      again: ['{아이}이/가 만든 대화방 맨 위에는 세 사람 이름이 줄줄이 붙어 있었다. ‘이거 이름 좀 바꿔.’ 내가 쓰고 나니 {짝}이/가 방 이름을 고쳤다. ‘셋 다 읽을 것.’ 그 뒤로도 사는 집은 두 군데다.'],
      second: ['{아이}은/는 사진을 보낼 때마다 내게 한 번, {짝}한테 한 번, 두 번씩 보낸다. 어느 날 우리 둘을 같은 대화방에 불러 놓았다. ‘이제부터는 각자 읽기. {형}한테 전달해 달라고 하기 없기.’'],
      parent: '나는 따로 사시던 우리 부모님한테 한 얘기를 또 하고 또 하다 셋이 쓰는 대화방을 만들었다. 이름을 바꾼 적도 없는데 휴대폰을 몇 번 바꾸는 동안 그 방은 남았다.',
      call: ['{아이}한테서 온 전화', '“그거 나한테 따로 묻지 말고 아까 그 방에다 써. 두 사람이 직접 정해.”'],
      letter: ['나한테 따로따로 물어보면 같은 말을 두 번 해야 되잖아. 둘이 직접 말해 주면 좋겠어. 나는 그냥 사진 같은 것만 보낼래.', '수료식 날 어디서 만날지는 두 사람이 정해 줘. 나 양쪽으로 뛰어다니는 건 이제 안 할래.'],
      ten: '가끔은 {아이}이/가 대화방에 안 들어오는 날도 있다. 그런 날 나는 {짝}한테 병원은 다녀왔느냐고 묻는다. 대답은 다음 날쯤 온다.',
    },
  }
  const column = (key) => Object.fromEntries(Object.entries(homes).map(([tie, row]) => [tie, row[key]]))
  return { spring, echo, firstExam, secondWalk, bags, reunion, branch, apart, distant, homes, column, scenes, counted, subject, storeScene, sceneLimit, replies, extraReplies, keepsake, replyDay }
})()
