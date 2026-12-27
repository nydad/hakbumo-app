// 처음 보는 부모 입장에서는 다른 장면에서도 비슷한 결정을 내릴 수 있다.
// replay.mjs에서 후속 장면을 한 소재로 먼저 합친다. 여기서는 그 소재를 부모가 할 고민으로 더 크게 묶는다.
// 예를 들어 학원 문이 잠긴 날은 폐업에 따른 할부금 문제라서, 버스비가 없어 데리러 가는 날과 따로 센다.
// 이 분류는 편집상 판단이다. 새로운 동네, 새 사건이 나와도 전부 ‘그 밖의 일’ 하나로 합치지 않는다.
const rows = `
친구 사이에 어른이 어디까지 나설까|w-cut w-copy w-lost w-meme w-party w-punch w-lend w-three a-left-out
아이와 친구가 친해지려면 내가 뭘 해 줄까|h-buddy ho-r-treat r-class f-fridge a-ramen
학교에서 속상했다는데 어떻게 위로할까|s-seat s-relay w-vote w-scold i-blink
자랑스러운 일을 누구랑 기뻐할까|a-teacher-call o-swim h-desk h-elevator
부모가 집을 비운 날 밥과 돌봄은 누가 맡을까|ho-w-reasons ho-w-rice a-lunch f-knee m-sitter
밖에서 발이 묶인 아이를 데리러 갈까|s-fare h-info-1 z-eun-loop s-doorcode
늦게 안 준비물이나 가족 과제를 어떻게 도울까|a-motto a-intro a-materials a-chin s-picnic
진로나 대학에 내 기대를 어디까지 담을까|a-dream a-chart f-cards ho-r-desk u-open
수업을 더 넣을까|a-choi a-swim a-gifted a-level-test
학원과 일정을 줄이거나 그만둘까|a-quit-call a-taekwondo a-skip h-full
숙제나 연습을 얼마나 거들까|h-answer z-eun-jam a-worksheet h-nosebleed a-rehearsal
아이 앞에서 실수한 어른이 사과할까|h-teach h-yell h-yell-call a-open
폰을 사 줄까, 다른 방법을 찾을까|a-phone a-red
게임과 화면을 어디까지 허용할까|a-console i-wifi a-tv a-fridge
교육비 부담을 어떻게 해결할까|a-tablet h-gone z-far-talk
동물과 살고 싶다는 아이를 받아줄까|a-cat t-turtle t-dog
기특하지만 서툰 일을 고쳐 줄까|s-spelling h-cook a-miyeok a-review s-pinkwash
혼자서 처음 하는 일을 도와줄까|s-order s-pill s-overdue
용돈과 돈벌이에 규칙을 정할까|s-gacha s-umbrellas u-errand u-tteokguk
돈 걱정을 하는 아이에게 사실대로 말할까|a-cheapest a-envelope
엄마 아빠한테 안 한 말을 물어볼까|z2-desk z2-shoes z2-meal z2-work z2-petition z2-late20 z2-saturday
비밀을 나만 알고 있을까|h-secret a-diary
어색해진 학부모들 사이에서 어떻게 할까|a-wrong-chat a-dad-chat w-moms
일과 학교 당번을 누가 맡을까|a-chonghoe a-green
뜻밖의 틈에 아이랑 뭘 할까|s-napday h-hand d-umbrella s-onehour a-mom-dayoff
아이와 나갈 때 계획을 바꿀까|z-eun-hiker z-eun-walk w-trip
아이나 내 체면을 어떻게 살릴까|i-smell i-sample s-bangs gm-mic
어른이 지쳐서 못 하는 일을 누가 맡을까|h-flu h-shoes h-doze
다치거나 아플 때 치료와 일상을 어떻게 챙길까|w-cast a-braces
잘못 배달된 물건을 어떻게 돌려줄까|i-chicken i-parcel z2-book
아랫집에 어떻게 양해를 구할까|w-floor a-recorder
큰돈이 나갔는데 누가 책임질까|a-game-pay w-voice a-lent a-used-sale
큰 지출을 어떻게 마련할까|h-big-car h-big-leak h-big-bonus
갑자기 집안일이 꼬였을 때 어떻게 할까|h-onion i-socks s-soap i-shower ho-p-wash
같이 먹을 때 누구 뜻대로 할까|s-pizza s-eggplant i-watermelon gm-kimjang
아이랑 당장 생긴 난관을 어떻게 넘길까|s-bug s-birdie gm-hen i-rest s-parking gm-lastbus
할머니 할아버지와 어떻게 같이 놀까|gm-song gm-arm gm-janggi gm-egg
옷이 작아졌는데 어떻게 할까|s-leftover
영수증 없이 환불받을 수 있을까|s-refund
커피 쿠폰을 누구에게 쓸까|s-coupon
할머니께 누가 말뜻을 알려 드릴까|gm-slang
차에서 노래한 아이에게 뭐라고 할까|s-carsong
짝의 영어 숙제에 어떻게 답할까|h-us-1`
const questions = new Map()
for (const row of rows.trim().split('\n')) {
  const [question, events] = row.split('|')
  for (const id of events.split(' ')) {
    if (questions.has(id)) throw new Error('고민이 두 번 적혔다 ' + id)
    questions.set(id, question)
  }
}
export const questionOf = (id) => questions.get(id) || id

// 같은 고민이 한쪽에만 두 번이면 겹친 것은 한 번이다. 양쪽 모두 두 번이면 두 번 센다.
export function sameQuestions(one, two) {
  const rest = two.map(questionOf)
  let n = 0
  for (const q of one.map(questionOf)) {
    const at = rest.indexOf(q)
    if (at < 0) continue
    rest.splice(at, 1)
    n++
  }
  return n
}

// 두 집의 첫 열 소재 중, 시작 위치가 서로 달라도 중간에 다른 고민이 끼면 거기서 끊는다.
export function consecutiveQuestions(one, two) {
  const right = two.map(questionOf)
  let longest = 0
  let last = Array(right.length + 1).fill(0)
  for (const q of one.map(questionOf)) {
    const row = [0]
    for (const [j, other] of right.entries()) {
      const n = q === other ? last[j] + 1 : 0
      row.push(n)
      if (n > longest) longest = n
    }
    last = row
  }
  return longest
}
