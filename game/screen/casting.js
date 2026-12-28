'use strict'
// 글을 읽고 어느 그림을 쓸지 고른다. 화면(DOM)을 건드리지 않아서 시험에서도 그대로 부른다.
// has(시트 이름)은 그 그림이 artlist.js 에 적혀 있는지 묻는 함수이고, 없는 그림은 고르지 않는다.
//   casting.placeOf(장면, 형편, has)   글에 나온 음식, 물건, 자리에 맞는 칸. 없으면 원래 장소 그대로
//   casting.viewOf(열쇠말, 장면, 형편, has)  우리 집을 다른 쪽에서 본 칸(house2). 없으면 빈 글
//   casting.palOf(s, 글)            그 글의 친구가 단짝이 아니면 그 아이의 칸(0~3), 아니면 -1
//   casting.firstLook(장면)          첫째의 얼굴 칸(0 웃음, 1 서운함, 2 지침, 3 통화)
//   casting.troubleOf(큰일 id)       troubles 의 칸(1~8), 없으면 0
//   casting.parentLook(집, 엄마인지, 학년)  그해 부모의 얼굴. young 젊은, old 흰머리와 안경, grown 앞 회차의 다 큰 아이
//   casting.bodyOf(학년, 딸인지)       그 학년의 온몸 그림 { sheet, cell, tall }. tall 은 칸 높이에 견준 키
{
  const words = (text) => new Set(text.trim().split(/\s+/)),
    kitchens = words('kitchen kitchenNight'),
    // 장면마다 늘 같은 값. 같은 달의 같은 자리는 몇 번을 다시 그려도 같은 쪽에서 본다.
    dice = (text) => {
      let n = 7
      for (const c of text) n = (n * 31 + c.codePointAt(0)) >>> 0
      n ^= n >>> 15
      n = Math.imul(n, 2246822507) >>> 0
      return ((n ^ (n >>> 13)) >>> 0) / 4294967296
    }

  // ── 밥상 ── 앞에 있을수록 먼저 본다. 둘째 칸이 있으면 그때는 아니다.
  const meals = [
    [6, /(미역국|생일).*(케이크|미역국|초[를가])|케이크.*생일/, /케이크 대신|생일이라 .*굽|미역국만|케이크 굽는|케이크를 굽던/],
    // 집에서 튀긴 닭은 배달 상자에 담겨 있지 않다.
    [2, /치킨|통닭|닭다리|튀겨 줬/, /돈가스|닭을 (사다가|튀)|치킨(집|값|이 넘어)|치킨 (먹고 싶|시켜도|생각|앞|한 마리 값)|치킨을 시키려다|다음 치킨|사진이 왔다|안 드실|기숙사에서 먹은|다리 하나를 남겨/],
    [3, /피자/, /가지 피자|가지인|가지는|냉동 피자|피자 전단지/],
    [4, /라면.{0,70}(같이 먹|둘이|셋이|셋이서|한 젓가락|나눠|말아서)|(둘이|셋이|같이).{0,40}라면/, /컵라면|라면 뚜껑|점심|안 된다|끓이면 안|모자라|급하게|PC방|이틀째/],
    [1, /갈비|불고기|잡채/, /닭갈비|떡갈비|얼려|싸 줬|세 통|먹고 싶다|죽을 (먹|쑤)|순식간|회식/],
    [7, /볶음밥|계란밥|오므라이스/, /제육|어제 계란밥|아침|급식|내일은|한 달을|전화했다|만든다|계란은/],
    [8, /셋이 따로 먹|(저녁|밥)을 혼자|혼자 (늦게 )?(저녁|밥)을? ?(먹|차)|식은 (밥|국)을? ?(먹|데워|마저|두 )|덮어 (둔|놨|뒀)|(밥|국|곰국)을 데워|국은 다 식어/, /급식|점심|자습|댓글|같이 먹/],
    [9, /반찬 ?통|반찬을 (담|싸|꺼)|사과[를]? 깎|과일/, /반찬 ?통이 안|빈 반찬 ?통|과일도|과일 맞|수박|귤|포도|딸기|참외/],
  ]
  function mealOf(text) {
    const hit = meals.find(([, yes, no]) => yes.test(text) && !no?.test(text))
    return hit ? hit[0] : 0
  }

  // ── 이야기의 물건과 장면 ── [칸, 그 장면이 벌어지는 곳, 글]
  const props = [
    [1, words('desk room roomDay living kitchenNight drawer moments2:8'), /반쪽.*지우개|지우개.*반쪽/, /콩알|손톱/],
    [2, words('desk room door living'), /리본.*과자|과자 상자.*리본|리본을 (풀|묶)/],
    [3, words('desk room roomDay living kitchenNight'), /편지지|편지를? .{0,14}(쓰고 버리|쓰기 시작|고쳐 쓴|썼다 지웠)|몇 번을 고쳐 쓴 편지|줄 편지를 썼/],
    [4, kitchens, /케이크.*(태웠|굽|기울|찌그러|밀가루)|밀가루.*케이크/],
    [5, words('living room roomDay desk'), /앨범.*(꺼내|넘겨|넘겼|넘기|펴|만들었|꽂|끼)|사진을 (끼|오려)/, /아이돌|CD|표지|사진 카드/],
    [6, words('kitchenNight living desk paper'), /해마다 쓴 공책|공책 (여덟|아홉) 권/],
    [9, words('door living'), /(며칠|주말) (와 있|자고 가)|현관에 .{0,12}(운동화|신발).{0,20}(낯선|처음 보는|큰)|(낯선|처음 보는) (운동화|신발|구두)/],
  ]
  const bench = words('playground river shadows street regions:5 regions2:2 regions2:6'),
    pairs = words('crush friend')

  // ── 집 안의 다른 자리 ── 흐르는 줄은 거실과 부엌에 몰려 있다. 글에 나온 자리가 따로 있으면 거기를 보여 준다.
  // [갈 자리, 지금 자리, 나오는 사람, 글에 있어야 할 말, 있으면 안 되는 말, 빛, 열에 몇 번]
  const grown = /^(couple|partnerOnly|meOnly)$/,
    nooks = [
      ['house:8', words('living kitchen kitchenNight desk'), null, /양치|이를 닦|칫솔|세수하|거울|샴푸|머리를 감|욕실에/, /문 앞|안 나[오와]|노래|독서실|책상|숙제|식탁|부엌|소파|거실|할머니|가방|상자|뛰어|콧수염|화장실까지|침대|잠망경|10월|무대|도로 들어갔|친해|통화|하고 간다|안고 갔|주문|한 소리|한 시간째/, null, 1],
      ['house:7', words('living kitchen door'), null, /베란다에|빨래를 (널|걷|돌)|빨래가 다|세탁기를|방울토마토가|상추/, /숨겨|거실|식탁|버스|밤|신발|전화를 받|개[다고는던]|뒤져/, /^(day|)$/, 1],
      ['elevator', words('living door'), null, /엘리베이터에서|엘리베이터를 (탔|타)/, /고장|계단|문을 닫/, null, 1],
      ['fridge', words('living kitchen kitchenNight'), null, /냉장고에 붙|달력에/, /밥|먹|보니까/, null, 1],
      ['moments4:3', words('living kitchen kitchenNight desk'), grown, /영수증|가계부|명세서|카드값|이자가|통장을|대출|생활비|등록금|관리비|월세|보험료/, /밥|국을|전화|냉장고|텔레비전|소파|먹|커피|마시|화장실|방문|거실|누웠|엊그제|크게 싸웠|식탁|말을 안/, null, 0.8],
      ['chat', words('living kitchen kitchenNight'), /^(meOnly|couple)$/, /단톡방|카톡|문자[를가에로]|프로필/, /전화|밥|내밀|텔레비전|소파|거실|식탁|국|먹|누웠|옆에서|별명|사진을 보내/, null, 0.8],
      ['paper', words('living kitchen kitchenNight desk'), null, /채점|시험지/, /성적표|서랍|답지|파일|버[렸리]|눈치|말을 못|학원비|찢|전화|내놓|숨기|엎어|밥|먹|도로|상자|뽑|볼펜|우편|봉투|사진|다 맞|안 보여|접[어었]/, null, 0.8],
      ['peek', words('living desk room'), /^(child)?$/, /인강|노트북/, /같이|옆에|나란히|설명|졸|자고|누워|엎드|잠들|화장실|나온|나[와왔]|보여|소리가 나면|피자|깎|식탁|텔레비전|거실|소파|전화|창문|달이|껐/, /night/, 0.6],
      // 자리가 안 적힌 아이와의 얘기는 데리러 갔다 오는 차 안에서도 한다.
      ['wayHome', words('living kitchen'), /^me$/, /물었|묻는다|물어봤|말했|한다|얘기/, /배치표|액자|거실|식탁|부엌|소파|현관|밥|먹|방[에으문을은이 ]|폰|자다|누[워웠]|눕|책|공책|문제집|숙제|텔레비전|드라마|옷|바지|빨래|집에|들어[왔와오갔]|꺼내|내밀|보여|적[어었]|종이|사진|전화|문자|통화|컵|화분|고양이|강아지|아침|밤|저녁|일어|청소|냉장고|커피|용돈|가방|신발|양말|쓰레기|불을|베개|이불|시험지|성적표|영수증|달력|주말|옆에|서 있|안[아겼]|상자|봉투|통장|거울|머리|요리|국|반찬|라면|과자|약을|게임|컴퓨터|들고|펴|앉|냄새|서랍|창|벽|의자|수첩|냉동|화장실|영화|영상|뉴스|설거지|구[워웠]|찾[아느]|양파|그렸|시장|발라|옮|쉬|방학/, /^(dusk|)$/, 0.5],
      ['house:9', words('living kitchenNight'), grown, /./, /거실|식탁|부엌|소파|텔레비전|드라마|영화|영상|뉴스|홈쇼핑|현관|냉장고|밥|국[을이물]|라면|설거지|그릇|커피|술|맥주|마시|책상|베란다|방문|각방|방에|방 불|방까지|이혼|원룸|짐[을은]|나가|나갔|들어[와왔오갔]|청소|빨래|반찬|과일|깎|간식|야식|빵|먹|약속|나란히|퇴근|밖에|마주|피아노|달력|대야|발[이을]|걸었|꿰매|피자|저녁을|배달|인터폰|바구니|게임|옆에 있|불을 끄고 다|창|종이|공책|쓰고|틀어|입원|통장|앞 동|시끄럽|옆에 앉|발표 날/, /night/, 0.8],
      // 아이 방에도 책상이 있다.
      ['room', words('desk'), /^(child)?$/, /./, /거실|옆에|나란히|식탁|소파|발등|고양이|강아지|같이|과외|선생님이|부엌|마주|텔레비전|나와|나온/, /^(night|dusk|)$/, 0.4],
      ['room', words('living'), /^(child)?$/, /방에 가 보니|제 방에서|침대에|방에서 안 나/, /거실|소파|텔레비전|바닥/, null, 1],
    ]
  function nookOf({ place, light = '', who = '', tag }, text, o) {
    if (tag) return ''
    // 뒤에 잠깐 나온 말로 자리를 옮기지 않게 앞머리만 본다.
    const head = text.trim().slice(0, 46)
    const yard = typeof countryside === 'function' && countryside(o)
    const hit = nooks.find(([to, from, cast, yes, no, sky]) => !(yard && /^(house:7|elevator)$/.test(to)) && from.has(place) && (!cast || cast.test(who)) && yes.test(head) && !no.test(text) && (!sky || sky.test(light)))
    return hit && dice('nook/' + o.turn + text.length) < hit[6] ? hit[0] : ''
  }

  // 'paper'의 원래 그림은 빨간 펜으로 채점한 시험지다. 가정통신문과 영수증에는 맞지 않는다.
  // 첫 장면과 답을 고른 뒤에 남는 물건이 다를 수 있어 그때 읽는 글만 본다.
  function paperOf(text, has) {
    if (/학생증/.test(text)) return 'moments13:4'
    if (/급식(에 나온 | )가지/.test(text)) return 'moments13:5'
    if (/체험학습.{0,16}버스|버스는 둘씩/.test(text)) return 'moments13:7'
    if (/안경값|안경.{0,8}영수증|때린 지 두 주.{0,30}영수증/.test(text)) return 'moments13:3'
    if (/붓만 여덟|물감과 붓|붓과 물감/.test(text)) return 'moments13:9'
    if (/달력|방학 계획표|공부 계획표/.test(text)) return 'moments13:8'
    if (/고등학교 다섯 군데|학교를 하나씩 알아|대학 안내|안내문 (세|네) 장|책자를 덮|쓸 수 있는 과가|제주에 있는 대학/.test(text)) return 'moments13:2'
    if (/심의 결과|학폭위|가해 관련 학생|칸이 꽉 찼|칸을 꽉 채웠|처음 받은 캡처|한 칸이 채워져|여섯 군데 가운데|확인서|신청서|희망 대학|사과문|서류|원서 칸|여섯 칸|조사서|동의서|접수증|지원서|가정통신문|보고서|생활기록부|담임 선생님이 상담|상담을 앞두고/.test(text)) return 'moments13:1'
    if (has('moments4') && /등록금|연수비|영수증|병원비|명세서|할부금|가계부|카드값|생활비|대비반값|회비를|용돈을 반으로/.test(text)) return 'moments4:3'
    if (/채점|시험(지|에서|에는|에 |을| 결과| 점수)|모의고사|중간고사|기말고사|단원 평가|틀린 (것|문제)|깎였|서술형|문제집|학습지|쪽지 시험|해마다 쓴 공책|공책 (여덟|아홉) 권/.test(text)) return ''
    return 'moments13:6'
  }

  function placeOf(scene, o, has) {
    const { place, light = '', who, run } = scene,
      text = (scene.title || '') + ' ' + (scene.text || ''),
      main = !!scene.title && !run,
      day = light === 'day'
    if (typeof place !== 'string') return place
    // 등교 시간의 교문 앞은 비 오는 밤 학원 앞이 아니다.
    if (place === 'carFront' && o.year > 3 && /교문 앞/.test(text) && !/night|dusk/.test(light)) return 'campus:1'
    if (place === 'living' && /도서관 지하 돈가스/.test(text)) return 'places:4'
    if (place === 'elevator' && /놀이터 의자에 앉아/.test(text)) return 'playground'
    if (place === 'hall' && /체고에 들어가서 나간 첫 대회|진짜 1등이 시상대로/.test(text)) return 'field'
    if (scene.tag === '거실 책장 앞') return 'living'
    // 낮의 길은 동네 풍경이다. 가게에 간 날에는 바다나 강 대신 상가와 서점을 보여 준다.
    if (/^area:/.test(place)) {
      if (has('outside') && /서점에 갔/.test(text)) return 'outside:2'
      if (has('places') && /안경점|안경을 맞추|테를 고르|안경을 새로|미용실|신발 사러|옷을 사는 데|문구점까지/.test(text)) return 'places:2'
    }
    if (place === 'paper' && has('moments13')) {
      const paper = paperOf(text, has)
      if (paper) return paper
    }
    if (has('moments12')) {
      if (place === 'door' && /리코더 시험은 모레/.test(text)) return 'moments12:4'
      if (place === 'desk' && /칠해 봤는데.{1,18}밀렸다/.test(text)) return 'moments12:5'
      if (place === 'bank' && /통장(을 두 손으로 받| 첫 줄에|에 이름을 붙|하고 헷갈리|을 열어 보니)|첫 달 치 30만 원/.test(text)) return 'moments12:6'
      // 같은 수박을 골라도 하얗게 덜 익은 쪽에는 빨간 조각을 내지 않는다.
      if (place === 'kitchen' && /속이 새빨갛고 달았다|수박은 하루에 한 통씩/.test(text)) return 'moments12:3'
    }
    // 생긴 일이 물건에 남은 줄만 가까이 본다. 여름에 눈이 온 창문을 보여 주지 않는다.
    if (!main && has('moments11')) {
      if ((kitchens.has(place) || place === 'dinner' || place === 'living') &&
        (o.month <= 2 || o.month === 12) && /귤(을|만|도)? (까|먹|한 조각)|귤껍질/.test(text) &&
        !/베란다|마트|시장|버스|길거리|과일가게|귤을 안/.test(text)) return 'moments11:7'
      if (place === 'shutDoor' && (o.month <= 2 || o.month === 12) && /방에 귤을 넣어/.test(text)) return 'moments11:7'
      if (place === 'moms' && !/밤|테이크아웃|들고|회사/.test(text) && /커피 두 잔|커피가 식|커피를 마시며/.test(text)) return 'moments11:5'
      if (place === 'desk' && /지갑(을|에|에서| 속).{0,18}(편지|쪽지|종이)/.test(text)) return 'moments11:3'
    }
    // 중국집에 가서 먹은 날. 집에서 시켜 먹은 날은 아니다.
    if (has('noodles') && ['snack', 'dinner'].includes(place) && /중국집(에서|에 갔|에 가면|으로 갔)/.test(text)) return 'noodles:1'
    if (has('moments5')) {
      const hit = props.find(([, at, yes, no]) => at.has(place) && yes.test(text) && !no?.test(text))
      if (hit) return 'moments5:' + hit[0]
      // 그림 속 둘은 겨울 겉옷을 입고 있다.
      if ((o.area < 4 || o.area === 7) && pairs.has(who) && !day && (o.month > 9 || o.month < 4) && bench.has(place) && /벤치|나란히 앉|놀이터에서 .{0,8}얘기/.test(text)) return 'moments5:7'
      // 처음 보는 장면에서는 얼굴이 먼저다. 고른 뒤나 흐르는 줄에서만 책상을 보여 준다.
      if (place === 'library' && !main && pairs.has(who) && /문제집|문제|시험|나란히|마주|공부/.test(text)) return 'moments5:8'
    }
    if (has('meals')) {
      const n = mealOf(text)
      if (place === 'dinner') {
        if (n) return 'meals:' + n
        if (/아침(밥|상)/.test(text) && !/night|dusk/.test(light)) return 'meals:5'
        // 무얼 먹었는지 안 적힌 저녁은 두 밥상을 번갈아 차린다.
        if (!/찌개|국[을이물]|탕|구이|구웠|구워|생선|고기|갈비|두부|가지[는를]|게장|샐러드|달걀찜|카레|만두|고등어|덮밥|제육/.test(text) && dice('dinner/' + o.turn + text.length) < 0.4) return 'meals:9'
      }
      // 부엌에서는 사람이 먼저다. 먹는 것이 그 장면의 전부인 글만 밥상으로 바꾼다.
      if (kitchens.has(place) && !main && n && !(day && (n === 4 || n === 8))) return 'meals:' + n
      if (place === 'kitchen' && !main && day && /아침(밥|상|을 (먹|차))|계란말이/.test(text)) return 'meals:5'
    }
    // 저녁을 차리거나 치우는 글에는 해가 드는 낮 부엌을 보여 주지 않는다.
    if (place === 'kitchen' && !light && /저녁을 (차리(는데|다가|면서)|먹고 나서|먹으러 갔)|저녁에 설거지를 하|저녁때 /.test(scene.text || '')) return 'kitchenNight'
    if (has('outside')) {
      if (place === 'classroom' && light === 'night' && /야자|야간 자율|자습/.test(text)) return 'outside:4'
      if (place === 'street' && day && /서점/.test(text)) return 'outside:2'
      if (place === 'street' && /시장 (끝|안|골목|입구)/.test(text)) return 'outside:3'
      if (place === 'store' && (/마트/.test(text) || (/장을 (봤|보다가|보는데|보러)/.test(text) && !/편의점/.test(text))) && !/편의점/.test(scene.tag || '')) return 'outside:1'
    }
    // 밤에 분리수거장에 나간 줄은 놀이터가 아니라 그 자리를 보여 준다. 시골 글에는 이 말이 없다.
    if (run && place === 'playground' && light === 'night' && has('places') && /분리수거장에/.test(text)) return 'places:8'
    return (run && nookOf(scene, text, o)) || place
  }

  // ── 우리 집을 다른 쪽에서 ── settled 는 거실에 놓아둔 물건이 있는 집이다. 그 집은 물건이 보이는 쪽을 더 자주 보여 준다.
  function viewOf(key, scene, o, has) {
    if (!has('house2')) return ''
    const light = scene.light || '',
      text = (scene.title || '') + ' ' + (scene.text || ''),
      late = light === 'night',
      day = light === 'day',
      half = dice(key + '/' + (o.seed || 0) + '/' + o.turn)
    if (key === 'living') {
      if ((day || light === 'rain') && /비가 (오|와|내|쏟)|장마|빨래 건조대|빨래가 안 마/.test(text)) return 'house2:6'
      if (light === 'rain') return 'house2:6'
      // 여름의 거실은 빛을 안 적으면 낮이다.
      const evening = light === 'dusk' || late || (!light && (o.month < 6 || o.month > 8))
      // 텔레비전을 보는 저녁에는 화면이 켜진 쪽을 보여 준다. '/tv' 는 art.js 가 화면을 켜라는 표시다.
      if (/식탁보|텔레비전을 팔/.test(text)) return ''
      if (evening && /텔레비전|드라마|연속극|배우가|뉴스에|영화|축구를 소리 없이|추가 시간이|후반만/.test(text))
        return /텔레비전[^.]{0,8}(끄|끈|꺼|껐|못 켜|못 켠|안 켠)|그냥 껐|폰으로|고장|앞에 섰|극장/.test(text) ? 'house2:5' : 'house2:5/tv'
      return evening && half < (o.settled ? 0.2 : 0.5) ? 'house2:5' : ''
    }
    // 아침이나 한낮이라고 적힌 글에는 밤하늘이 보이는 현관을 쓰지 않는다.
    if (key === 'door' && !light && /^(토요일 (아침마다|점심때)|주말 아침에|아침 (일곱|여덟) 시|아침에 |열두 시 반에 현관|점심시간에 )|^\S+ (아침에 (정장|신발)|일요일 아침)|학교에 간 줄 알았던|교복을 입고 현관까지/.test(scene.text || '')) return 'house2:1'
    if (key === 'door') return half < 0.5 ? (day || (!light && /아침|등교/.test(text) && !/재우고 아침|술 냄새|김치통|열한 시에 들어와|밤 열 시|비가 많이/.test(text)) ? 'house2:1' : 'house2:2') : ''
    if (key === 'kitchen') return !late && light !== 'dusk' && half < 0.5 ? 'house2:4' : ''
    if (key === 'kitchenNight') return light !== 'dusk' && !day && half < 0.5 ? 'house2:3' : ''
    if (key === 'desk') {
      // 기본 책상의 창밖은 해 질 무렵이다. 밤이라고 명시한 장면에는 불 켜진 책상을 쓴다.
      if (late) return 'house2:8'
      if (o.now === 0) return !/밤 (아홉|열)|전 밤|밤에|밤이 늦|열(한|두)? 시|저녁 내내|저녁까지/.test(text) && half < 0.7 ? 'house2:7' : ''
      if (o.now === 1) return half < 0.5 && day ? 'house2:7' : ''
      return o.now === 2 && !day && half < 0.7 ? 'house2:8' : ''
    }
    // 방문이 조금 열린 저녁 복도. 문을 닫았다는 글에는 안 맞는다.
    if (key === 'shutDoor') return !day && /문틈|불빛|소리가|말소리|웃음소리|열리더니|새어/.test(text) && !/닫|잠갔|잠겼|잠그|쾅|밑으로|두드렸는데/.test(text) ? 'house2:9' : ''
    return ''
  }

  // ── 단짝 말고 다른 친구 ── 글에 먼저 나오는 이름이 그 자리에 선 아이다.
  function palOf(s, text) {
    if (!s?.family || !text || typeof tell !== 'function') return -1
    const at = (tag) => {
        const i = text.indexOf(tell(s, tag))
        return i < 0 ? Infinity : i
      },
      buddy = at('{친구}')
    let best = [-1, buddy]
    if (typeof paths !== 'undefined')
      paths.four(s).forEach((kind, i) => {
        const n = at(`{${paths.tags[kind]}}`)
        if (n < best[1]) best = [i, n]
      })
    // 큰일이 끝난 뒤에 그 일을 돌아보는 글에서도 같은 얼굴이다. 이름을 고르는 affairNow 와 같은 일을 본다.
    const affair = typeof affairNow === 'function' ? affairNow(s) : s.affair?.id
    if (best[0] < 0 && affair)
      for (const [k, tag] of ['{상대}', '{셋째}'].entries()) {
        const n = at(tag)
        if (n < best[1]) best = [(Math.floor(dice(s.seed + '/' + affair) * 4) + k) % 4, n]
      }
    return best[0]
  }

  // ── 첫째 ──
  function firstLook({ text = '', tone = '', face = '' }) {
    // 전화 카드에는 얼굴만 나온다. 속 얘기를 꺼내는 전화는 웃는 얼굴로 받지 않는다.
    if (tone === 'call') return /모자란다|나 때도|먼저 전화한 건|빼 줘|실망할까/.test(text) ? 1 : 3
    if (/잠만 잤|그만뒀|지쳤|지친|녹초|야근|못 잤|한숨도/.test(text)) return 2
    if (/얼굴이 굳|서운|비교|싸늘|대답을 못|따졌|목소리를 높|화를 냈|해 줬잖아/.test(text) || (tone === 'upset' && face !== 'giggle')) return 1
    return tone === 'tired' && !/giggle|cheer|home/.test(face) ? 2 : 0
  }

  // ── 큰일이 터진 날의 세로 장면 ── 여기 없는 큰일은 사람을 세운다.
  const troubles = Object.fromEntries(
    ['lend scam bet account', 'lost scold ai', 'left meme talk leak insult night susi', 'cut three newkid party breakup rival', 'voice', 'sick cast granny', 'skip parttime team', 'debt hakwon moms fee'].flatMap((row, i) =>
      row.split(' ').map((id) => [id, i + 1]),
    ),
  )
  const troubleOf = (id) => troubles[id] || 0

  // ── 학년마다의 온몸 그림 ── [시트, 칸, 키]. 발은 모두 칸 바닥에서 20px 위다.
  const bodies = {
    2: ['mini', 0, 0.7],
    // 초6은 아직 교복을 안 입는다. grow 의 첫 칸은 교복처럼 보여서 초5와 같은 옷을 쓴다.
    3: ['mini', 0, 0.7],
    4: ['grow', 1, 0.62],
    5: ['mini', 0, 0.7],
    6: ['grow', 2, 0.69],
    7: ['mini', 0, 0.7],
    8: ['grow', 3, 0.74],
    9: ['examcrowd', 4, 0.7],
  }
  // 가방을 멘 mini 는 시트가 학교마다 다르고, 나머지는 한 시트에 딸과 아들이 함께 있다.
  function bodyOf(year, girl) {
    const y = Math.min(9, Math.max(2, year)),
      [sheet, cell, tall] = bodies[y],
      mini = sheet === 'mini'
    return { sheet: mini ? `mini-${girl ? 'girl' : 'boy'}${y < 4 ? 1 : y < 7 ? 2 : 3}` : sheet, cell: cell + (mini || girl ? 0 : sheet === 'grow' ? 4 : 1), tall, still: !mini }
  }

  // 대화창에는 방금 끝난 통화나 방문 너머로 들은 통화도 나온다.
  // 지금 이 자리에서 받는 전화에만 발신자 얼굴을 띄운다.
  function liveCall({ form, caller, text = '', place }) {
    if (!caller || form !== 'call') return caller
    if (place === 'shutDoor' && /방에서 [^.]*통화하면서/.test(text)) return ''
    return /^(전화를 끊고|전화를 받고 바로 뛰어|그러고는 전화가 뚝 끊겼)/.test(text) ? '' : caller
  }

  // 폰을 귀에 대는 사람과 화면을 들여다보는 사람을 구분한다.
  // 실제 통화 도중에 다른 문자가 올 수도 있다. 화면을 크게 찍은 장면은 그대로 둔다.
  function messageReader({ form, text = '', caller, who, key, act, tone }) {
    if (caller || form === 'call' || key === 'chat') return ''
    const solo = who === 'meOnly' ? 'me' : who === 'partnerOnly' ? 'partner' : ''
    if (form === 'chat') {
      if (who === 'me' && key === 'clinic' && /접수대 앞에서 카톡/.test(text)) return 'me'
      return /회사 메신저|노트북|태블릿을 켰|옛날 폰/.test(text) ? '' : solo
    }
    if (who === 'couple' && tone === 'video') return 'me'
    if (tone === 'text' || tone === 'video' || (act === 'phone' && /영상 통화를 (건다|걸)/.test(text))) return solo
    if (/전화로|전화[가를]? ?(걸|받|끊|했|왔|와서|드리|하[셨셔니])|통화|수화기|여보세요|목소리가|끊기 전에/.test(text)) return ''
    if (who === 'couple' && /문자를 보여 줬/.test(text)) return 'partner'
    if (who === 'couple' && /마지막 톡은 녹음이었다/.test(text)) return 'me'
    if (!solo) return ''
    if (/메시지를 보냈다|문자가 왔다|은행 앱을 열/.test(text)) return solo
    if (act !== 'phone' && tone !== 'call') return ''
    return /문자[가를에로도 ]|메시지|단톡|카톡|톡이|톡을|톡으로|답장|휴대폰이 .+사진|휴대폰에 번호/.test(text) ? solo : ''
  }

  // 주간 장면의 기본 표정은 'giggle'이라 급한 문자까지 웃는 얼굴이 된다.
  // 반가운 소식이거나 아이의 농담을 읽는 순간에만 웃는다.
  const happyMessage = (text, tone) =>
    tone === 'smile' || tone === 'video' ||
    /오늘 탕수육 나옴|하나는 바로 답이 왔다|7년 전 오늘 사진|같이 좋아했는데 다시 보니|영상 통화를 (건다|걸)/.test(text)

  // 잠이 오는 것과 이미 잠든 모습, 마스크를 쓰는 것과 벗는 것을 가른다.
  function childPose({ key, face, text = '', act }) {
    if (key === 'clinic' && /마스크를 쓰고 내 어깨에/.test(text)) return 'masked'
    if (key === 'door' && /마스크를 쓰고 학교에 간다|마스크를 두 장 겹쳐 쓰고/.test(text)) return 'masked'
    if (key === 'examRoom' && /마스크 쓴 여섯 명/.test(text)) return 'masked'
    if (!/^(room|roomDay|desk|kitchenNight|kitchen|dinner|living)$/.test(key)) return ''
    if (act === 'sleep' && /자는 척/.test(text)) return 'asleep'
    if (face === 'sleepy' && /엎드려 (잠들|자고 있|잤)|식탁에서 잠들/.test(text)) return 'asleep'
    return ''
  }

  // ── 부모의 나이 ── 아빠는 고1에, 엄마는 고3에 흰머리와 안경이 생긴다. 무대와 얼굴 사진, 첫날이 다 여기에 물어본다.
  // 둘째를 키우는 집은 첫째가 졸업한 뒤라 초5부터 나이 든 얼굴이다. 여덟 해를 거꾸로 젊어지면 안 된다.
  // 다음 세대의 나는 앞 회차의 그 아이다. 흰머리가 날 때까지는 별 머리핀이나 안경이 있는 그 얼굴로 산다.
  const parentLook = ({ elder, family }, mum, year) =>
    elder?.kind === 'second' || year >= (mum ? 9 : 7) ? 'old' : elder?.kind === 'next' && mum === !!family.mom ? 'grown' : 'young'

  globalThis.casting = { parentLook, liveCall, messageReader, happyMessage, childPose, placeOf, viewOf, palOf, firstLook, troubleOf, troubles, bodyOf, mealOf, dice }
}
