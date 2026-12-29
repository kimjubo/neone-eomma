// 게임 데이터: 엄마, 하루 일과, 행동, 선물, 여행, 사건

// 엄마가 하는 일. 시간당 [체력, 정신력, 모성애] 변화. place/anim은 3D 장면이 쓴다.
export const JOBS = {
  lunch:   { n: '도시락 싸기',     r: [-1.5, -0.6, 0.1],  place: 'kitchen', anim: 'cook' },
  dinner:  { n: '저녁밥 짓기',     r: [-1.7, -0.8, 0],    place: 'kitchen', anim: 'cook' },
  dishes:  { n: '설거지',          r: [-1.3, -0.9, -0.4], place: 'sink',    anim: 'wash' },
  laundry: { n: '빨래 널기',       r: [-1.8, -0.6, -0.3], place: 'balcony', anim: 'hang' },
  vacuum:  { n: '청소기 돌리기',   r: [-2.0, -0.7, -0.4], place: 'living',  anim: 'vacuum' },
  iron:    { n: '교복 다리기',     r: [-1.2, -0.9, -0.2], place: 'iron',    anim: 'iron' },
  shop:    { n: '장보기',          r: [-1.7, -0.7, -0.3], place: 'door',    anim: 'carry' },
  trash:   { n: '분리수거',        r: [-1.4, -0.8, -0.3], place: 'door',    anim: 'carry' },
  ledger:  { n: '가계부 쓰기',     r: [-0.4, -2.4, -0.5], place: 'table',   anim: 'write' },
  work:    { n: '일',              r: [-1.5, -1.3, -0.5], place: 'work',    anim: 'work' },
  rest:    { n: '소파에서 쉬기',   r: [1.7, 1.6, 0.2],    place: 'sofa',    anim: 'sit' },
  sleep:   { n: '잠',              r: [2.1, 1.3, 0.05],    place: 'bed',     anim: 'sleep' },
  massage: { n: '안마 받기',       r: [0, 0, 0],          place: 'sofa',    anim: 'massaged' },
  talk:    { n: '이야기하기',      r: [0, 0, 0],          place: 'sofa',    anim: 'talk' },
  sick:    { n: '앓아눕기',        r: [0.8, 0.3, -0.2],   place: 'bed',     anim: 'sleep' },
  ward:    { n: '입원',            r: [2.0, 1.0, 0],      place: 'ward',    anim: 'sleep' },
};

// day: [시작 시각, 일]. 06시에 시작해 다음 날 06시에 끝난다 (24 이상은 다음 날 새벽)
export const MOMS = [
  {
    id: 'sunjeong', name: '오순정', age: 47, job: '시장 반찬가게 사장', set: 'market',
    line: '밥은 먹었어? 안 먹었으면 앉아. 먹었어도 앉아.',
    trait: '모성애가 깊지만 자기 몸은 늘 뒷전', fav: 'cream', like: '핸드크림',
    start: [72, 70, 88], k: [1.0, 1.0, 0.85], workName: '반찬가게 장사', pay: 30,
    day: [[6, 'lunch'], [7, 'dishes'], [8, 'work'], [18, 'dinner'], [19.5, 'dishes'], [20, 'laundry'], [21, 'vacuum'], [22, 'ledger'], [23, 'sleep']],
    past: '스무 살의 엄마는 제과 학교 합격증을 들고 웃고 있었다. 입학식 날짜 옆에 작은 글씨. “동생들 먼저.”',
    look: { hair: 'perm', hairC: '#7a3b22', skin: '#f2c9a5', top: '#e08a2e', inner: '#f6ecd8', bottom: '#5a4a6b', apron: '#3f7d4d', body: 1.08 },
  },
  {
    id: 'yujin', name: '차유진', age: 44, job: '무역회사 영업팀장', set: 'office',
    line: '엄마 회의 하나만 끝내고. 진짜 하나만.',
    trait: '벌이는 좋지만 정신력이 빨리 닳는다', fav: 'coffee', like: '원두커피',
    start: [74, 66, 70], k: [0.92, 1.12, 1.0], workName: '회사 근무', pay: 48,
    day: [[6, 'lunch'], [7, 'dishes'], [8, 'work'], [19, 'dinner'], [20, 'dishes'], [20.5, 'vacuum'], [21.5, 'laundry'], [22.5, 'ledger'], [23.5, 'sleep']],
    past: '사진 속 엄마는 배낭을 메고 이스탄불 다리 위에 서 있었다. 뒷면에는 “다음은 리스본”. 다음은 너였다.',
    look: { hair: 'bob', hairC: '#23202c', skin: '#f4d2b4', top: '#3c4258', inner: '#f7f5f0', bottom: '#3c4258', suit: 1, pearl: 1, body: 0.96 },
  },
  {
    id: 'hanbyeol', name: '한별', age: 41, job: '종합병원 야간 간호사', set: 'hospital',
    line: '엄마 지금 자는 거 아니야. 눈만 감은 거야.',
    trait: '밤에 일하고 낮에 살림. 늘 잠이 모자란다', fav: 'footbath', like: '족욕기',
    start: [68, 74, 78], k: [0.9, 1.0, 0.95], workName: '야간 병동 근무', pay: 40,
    day: [[6, 'work'], [7, 'lunch'], [8, 'sleep'], [14, 'dishes'], [14.5, 'shop'], [15.5, 'rest'], [16.5, 'vacuum'], [17.5, 'laundry'], [18.5, 'dinner'], [19.5, 'dishes'], [20, 'iron'], [21, 'work']],
    past: '간호대 졸업식. 엄마는 촛불을 들고 있었다. 그날 밤 첫 근무에서 환자 손을 잡고 울었다고 한다.',
    look: { hair: 'pony', hairC: '#b07a3c', skin: '#f5d3b3', top: '#6fc3ae', inner: '#eafaf4', bottom: '#6fc3ae', cardigan: '#2f3f6b', body: 0.98 },
  },
  {
    id: 'jangmi', name: '백장미', age: 49, job: '노래방 사장, 전직 록 보컬', set: 'karaoke',
    line: '공부? 해. 근데 인생은 후렴이 중요한 거다.',
    trait: '화끈하고 정신력이 세지만 밤낮이 거꾸로', fav: 'ticket', like: '콘서트 티켓',
    start: [70, 84, 66], k: [1.0, 0.92, 1.1], workName: '노래방 영업', pay: 38,
    day: [[6, 'sleep'], [11, 'lunch'], [12, 'dishes'], [13, 'shop'], [14, 'ledger'], [15, 'rest'], [16.5, 'vacuum'], [17.5, 'dinner'], [18.5, 'dishes'], [19, 'work'], [27, 'laundry'], [28, 'sleep']],
    past: '홍대 지하 클럽 전단지. 밴드 이름은 “가시”. 마지막 공연 날짜는 네가 태어나기 일곱 달 전이었다.',
    look: { hair: 'wavy', hairC: '#c4302b', skin: '#f3cbaa', top: '#2a2530', inner: '#7b3f9a', bottom: '#2a2530', hoop: 1, body: 1.0 },
  },
  {
    id: 'jeongsuk', name: '문정숙', age: 52, job: '시내버스 기사', set: 'bus',
    line: '…다녀왔다. 밥 있다. 차 조심하고.',
    trait: '체력은 무쇠. 마음은 말로 잘 안 나온다', fav: 'insole', like: '메모리폼 방석',
    start: [88, 74, 62], k: [0.88, 1.0, 1.1], workName: '새벽 첫차 운행', pay: 36,
    day: [[6, 'work'], [15, 'dishes'], [15.5, 'shop'], [16.5, 'laundry'], [17.5, 'rest'], [18, 'dinner'], [19.5, 'dishes'], [20, 'vacuum'], [21, 'iron'], [21.5, 'sleep'], [27.5, 'lunch'], [28.5, 'work']],
    past: '제주 바닷가에 세운 낡은 오토바이. 헬멧을 옆구리에 낀 엄마는 지금보다 훨씬 많이 웃고 있었다.',
    look: { hair: 'short', hairC: '#262b45', skin: '#e9bd98', top: '#9cc4e4', inner: '#9cc4e4', bottom: '#2c3554', vest: '#2c3554', body: 1.06 },
  },
  {
    id: 'harin', name: '윤하린', age: 43, job: '웹소설 작가', set: 'writer',
    line: '악당을 살릴까 죽일까. 아, 너 말고. 소설.',
    trait: '집에서 일해 늘 곁에 있지만 마감에 무너진다', fav: 'flower', like: '꽃다발',
    start: [62, 64, 82], k: [0.95, 1.08, 0.9], workName: '웹소설 연재', pay: 32,
    day: [[6, 'sleep'], [7, 'lunch'], [8, 'dishes'], [9, 'work'], [13, 'laundry'], [14, 'work'], [17.5, 'shop'], [18.5, 'dinner'], [19.5, 'dishes'], [20, 'vacuum'], [21, 'work'], [26, 'sleep']],
    past: '신춘문예 낙선 통지서 열한 장이 리본으로 묶여 있었다. 맨 위 메모. “열두 번째는 아이가 자면 쓰자.”',
    look: { hair: 'bun', hairC: '#6a4a94', skin: '#f6d6bb', top: '#b79ad6', inner: '#f7f1fb', bottom: '#584a78', glasses: 1, body: 0.95 },
  },
];

// 네가 하는 일. h: 걸리는 시간
export const PARTTIME = [
  { id: 'flyer', n: '전단지 돌리기', h: 2, money: 5, grade: 0, d: '짧고 고되다' },
  { id: 'store', n: '편의점 알바', h: 4, money: 12, grade: -1, d: '폐기 도시락은 덤' },
  { id: 'grill', n: '고깃집 알바', h: 5, money: 18, grade: -2.5, d: '벌이는 최고, 다음 날 수업은 꿈나라' },
];
export const HELP = [
  { id: 'shop', n: '장보기', h: 1, takes: ['shop', 'dinner'], v: [2, 1, 1.5], kid: 'out', d: '저녁 준비가 가벼워진다' },
  { id: 'vacuum', n: '집안 청소', h: 1, takes: ['vacuum'], v: [1.5, 1.5, 2], kid: 'vacuum', d: '청소기 몫을 가져온다' },
  { id: 'dishes', n: '설거지', h: 0.5, takes: ['dishes'], v: [1, 1, 1.5], kid: 'wash', d: '설거지 몫을 가져온다' },
  { id: 'laundry', n: '빨래 널기', h: 1, takes: ['laundry'], v: [1.5, 1, 1.5], kid: 'hang', d: '빨래 몫을 가져온다' },
  { id: 'dinner', n: '저녁 차리기', h: 1.5, takes: ['dinner'], v: [1.5, 1.5, 2], kid: 'cook', d: '맛은 장담 못 함' },
  { id: 'massage', n: '안마해드리기', h: 0.5, takes: [], v: [4, 1.5, 2], kid: 'massage', d: '“거기, 거기. 아이고 시원해.”' },
  { id: 'talk', n: '이야기 나누기', h: 0.5, takes: [], v: [0, 3.5, 2.5], kid: 'talk', d: '돈도 힘도 안 든다' },
];
export const STUDY = { id: 'study', n: '공부하기', h: 2, grade: 3.9 };

export const GIFTS = [
  { id: 'letter', n: '손편지', p: 0, v: [0, 5, 9], d: '넉 달에 한 번쯤이 적당하다', cool: 6 },
  { id: 'cream', n: '핸드크림', p: 2, v: [1, 3, 4], d: '갈라진 손끝에' },
  { id: 'flower', n: '꽃다발', p: 3, v: [0, 6, 5], d: '“이런 걸 왜 사 와.” 하고 꽃병을 찾는다' },
  { id: 'coffee', n: '원두커피', p: 3, v: [2, 5, 2], d: '하루에 오 분, 엄마의 시간' },
  { id: 'insole', n: '메모리폼 방석', p: 5, v: [6, 1, 3], d: '허리가 고마워한다' },
  { id: 'ginseng', n: '홍삼 세트', p: 8, v: [11, 2, 3], d: '정직한 체력' },
  { id: 'footbath', n: '족욕기', p: 12, v: [5, 5, 3], once: 1, perm: 'footbath', d: '잘 때 체력을 더 회복한다 (계속)' },
  { id: 'ticket', n: '콘서트 티켓', p: 15, v: [-2, 17, 6], d: '두 시간 동안은 누구의 엄마도 아니다' },
  { id: 'robot', n: '로봇청소기', p: 35, v: [2, 4, 3], once: 1, perm: 'vacuum', d: '청소기 돌리기가 사라진다 (계속)' },
  { id: 'washer', n: '식기세척기', p: 45, v: [2, 4, 3], once: 1, perm: 'dishes', d: '설거지가 사라진다 (계속)' },
  { id: 'dryer', n: '빨래건조기', p: 60, v: [3, 4, 3], once: 1, perm: 'laundry', d: '빨래 널기가 사라진다 (계속)' },
];
export const CARE = [
  { id: 'pill', n: '약과 죽', p: 2, cures: ['cold'], d: '감기몸살을 낫게 한다' },
  { id: 'physio', n: '정형외과 치료', p: 14, cures: ['back'], d: '허리디스크를 치료한다' },
  { id: 'counsel', n: '심리상담', p: 16, cures: ['burnout', 'gloom'], d: '번아웃과 우울을 돌본다' },
  { id: 'anger', n: '한의원', p: 9, cures: ['rage'], d: '화병을 다스린다' },
];
export const TRIPS = [
  { id: 'cinema', n: '심야 영화', p: 4, h: 3, v: [1, 8, 5], cg: 'rain', t: '영화는 그저 그랬다. 돌아오는 길, 우산 하나를 나눠 쓴 십 분이 더 좋았다.' },
  { id: 'sea', n: '바다 기차 여행', p: 22, h: 6, v: [8, 18, 12], cg: 'sea', t: '엄마가 신발을 벗고 뛰었다. 엄마가 뛸 줄 아는 사람인 걸 처음 알았다.' },
  { id: 'spa', n: '눈 내리는 온천', p: 40, h: 7, v: [26, 22, 14], cg: 'spa', t: '“아이고, 좋다.” 엄마는 그 말을 열일곱 번 했다. 너는 세다가 웃었다.' },
];

// 병. on: 매 턴 끝에 깎이는 양, mul: 일할 때 체력 소모 배율
export const ILLS = {
  cold:    { n: '감기몸살', d: '체력이 계속 깎인다', on: [-4, -1, 0], mul: 1.1, heal: 0.4 },
  back:    { n: '허리디스크', d: '모든 일이 1.25배 힘들다', on: [-3, -2, 0], mul: 1.25, heal: 0 },
  burnout: { n: '번아웃', d: '쉬어도 정신력이 잘 안 찬다', on: [0, -3, -2], mul: 1, heal: 0.12 },
  gloom:   { n: '우울', d: '정신력과 모성애가 함께 가라앉는다', on: [-1, -4, -4], mul: 1.05, heal: 0 },
  rage:    { n: '화병', d: '가슴이 답답하고 모성애가 타들어 간다', on: [-1, -2, -4], mul: 1.05, heal: 0.15 },
};

// 24턴 = 고3 3월 상순 ~ 이듬해 2월 하순
export const TURNS = 24;
export const dateOf = t => `${((t >> 1) + 2) % 12 + 1}월 ${t % 2 ? '하순' : '상순'}`;
export const EXAM = 17;

// 사건: when(state) 가 참이면 후보. at 이면 그 턴에 반드시 일어난다
// eff: hp mp love money grade hours
export const EVENTS = [
  { id: 'open', at: 0, cg: 'alley', t: '고등학교 3학년, 3월',
    b: '새 학기 첫날. 엄마는 네 가방을 한 번 들어 보고 “무겁다” 하더니 말없이 다시 메어 줬다. 올해는 네가 고3이고, 엄마도 고3 엄마다.',
    c: [{ n: '“엄마, 나 잘할게.”', love: 3, mp: 2, r: '엄마가 웃었다. “잘 안 해도 돼. 밥만 잘 먹어.”' }, { n: '“엄마나 잘해.”', love: 1, mp: 3, r: '엄마가 네 등짝을 때렸다. 소리만 컸다.' }] },
  { id: 'parents', at: 4, cg: 'lunch', t: '어버이날',
    b: '5월 8일 아침. 식탁에는 언제나처럼 네 도시락이 먼저 놓여 있다.',
    c: [{ n: '카네이션과 용돈 (5만 원)', money: -5, love: 10, mp: 8, r: '엄마는 봉투를 돌려주려다, 꽃만 오래 봤다. 봉투는 네 책상 서랍에 다시 들어 있었다. 3만 원쯤은.', back: 3 }, { n: '직접 아침 차리기', love: 8, hp: 4, mp: 4, r: '계란말이가 스크램블이 됐다. 엄마는 두 그릇을 비웠다.' }, { n: '깜빡했다고 말하기', love: -7, mp: -5, r: '“괜찮아. 뭘 그런 걸.” 괜찮지 않은 목소리였다.' }] },
  { id: 'mock1', at: 6, cg: 'exam', t: '6월 모의평가', b: '성적표가 나왔다. 엄마는 묻지 않고, 대신 과일을 깎는다.',
    c: [{ n: '성적표를 보여준다', dyn: 'report' }, { n: '숨긴다', love: -4, mp: -3, r: '엄마는 이미 문자로 받아 봤다. 요즘 학교는 그렇다.' }] },
  { id: 'birthday', at: 9, cg: 'cake', t: '엄마의 생일', b: '달력에 아무 표시도 없다. 엄마는 가족 생일에 전부 동그라미를 쳐 뒀는데, 자기 것만 빼놓았다.',
    c: [{ n: '케이크와 선물 (6만 원)', money: -6, love: 13, mp: 11, r: '촛불을 끄기 전, 엄마가 소원을 빌었다. 네 이름이 들렸다.' }, { n: '미역국 끓이기', love: 11, hp: 3, mp: 6, r: '미역을 한 봉지 다 불려서 사흘 내내 먹었다. 엄마는 사흘 내내 생일이었다.' }, { n: '말없이 넘어가기', love: -11, mp: -8, r: '밤늦게 엄마가 혼자 남은 밥에 물을 말아 먹었다.' }] },
  { id: 'mock2', at: 13, cg: 'exam', t: '9월 모의평가', b: '수능 전 마지막 성적표다.',
    c: [{ n: '성적표를 보여준다', dyn: 'report' }, { n: '“엄마 요즘 괜찮아?”라고 되묻는다', love: 6, mp: 6, r: '엄마는 대답 대신 네 쪽으로 귤을 밀었다. 하나, 둘, 셋.' }] },
  { id: 'kimjang', at: 16, cg: 'lunch', t: '김장하는 날', b: '배추 서른 포기가 욕조에 누워 있다. 엄마는 이미 고무장갑을 꼈다.',
    c: [{ n: '하루를 통째로 돕는다', hours: 3, love: 9, hp: 5, mp: 3, r: '갓 버무린 김치에 수육 한 점. 엄마 손이 먼저 네 입으로 왔다.' }, { n: '공부한다고 방에 들어간다', hp: -10, mp: -3, grade: 2, r: '자정까지 물소리가 났다. 아침에 엄마는 허리를 못 폈다.' }] },
  { id: 'exam', at: EXAM, cg: 'lunch', t: '수능 날 아침', b: '보온 도시락이 따뜻하다. 뚜껑 안쪽에 포스트잇이 한 장 붙어 있다.',
    c: [{ n: '포스트잇을 읽는다', dyn: 'exam' }] },

  { id: 'umbrella', cg: 'rain', t: '비 오는 밤', b: '갑자기 비가 쏟아진다. 현관에 엄마 우산이 그대로 있다.',
    c: [{ n: '우산 들고 마중 나간다', hours: 1.5, love: 7, mp: 6, r: '우산은 하나만 들고 갔다. 네 어깨가 젖었고, 엄마 어깨도 젖어 있었다. 서로 반대쪽으로 기울였기 때문이다.' }, { n: '전화만 해본다', mp: 1, hp: -5, ill: ['cold', 0.4], r: '“다 왔어, 다 왔어.” 엄마는 흠뻑 젖어서 들어왔다.' }] },
  { id: 'doze', when: s => s.mp < 60 || s.hp < 60, cg: 'lunch', t: '새벽 네 시의 부엌', b: '물 마시러 나왔더니 엄마가 식탁에 엎드려 졸고 있다. 도마 위에는 썰다 만 단무지.',
    c: [{ n: '담요를 덮고 김밥을 마저 싼다', grade: -1.5, hp: 7, love: 6, r: '네가 싼 김밥은 전부 옆구리가 터졌다. 엄마는 그날 그걸 자기 점심으로 가져갔다.' }, { n: '깨워서 방으로 보낸다', hp: 3, love: 2, r: '“조금만, 이것만.” 엄마는 결국 다 하고 들어갔다.' }, { n: '못 본 척한다', love: -4, mp: -3, r: '도시락은 평소와 똑같이 맛있었다. 그래서 잘 넘어가지 않았다.' }] },
  { id: 'photo', cg: 'alley', t: '서랍 속 사진 한 장', dynBody: 'past',
    c: [{ n: '“엄마, 이때 얘기 해줘.”', hours: 1, mp: 12, love: 6, r: '엄마는 한 시간 동안 이름으로 불리던 사람이었다.' }, { n: '제자리에 넣어 둔다', love: 1, r: '아는 척하지 않는 것도 마음이라고 생각했다.' }] },
  { id: 'fight', when: s => s.love < 65, cg: 'dark', t: '말다툼', b: '“누가 해달래?” 말이 먼저 나갔다. 거실이 조용해졌다.',
    c: [{ n: '바로 사과한다', love: 4, mp: 2, r: '“됐어.” 하고 엄마가 돌아섰다. 십 분 뒤 네 방 문 앞에 깎은 배가 있었다.' }, { n: '방문을 닫는다', love: -8, mp: -8, ill: ['rage', 0.45], r: '문은 생각보다 크게 닫혔다.' }] },
  { id: 'note', when: s => s.love > 62, cg: 'lunch', t: '도시락 속 쪽지', b: '밥 위에 김으로 붙인 글자. “힘” 자인데 받침이 떨어져 “히”가 됐다.',
    c: [{ n: '사진 찍어 보낸다', love: 4, mp: 6, grade: 3, r: '답장이 왔다. “ㅎㅎㅎ 히~” 5교시 수학이 조금 덜 미웠다.' }] },
  { id: 'overtime', cg: 'store', t: '사장님의 전화', b: '“학생, 오늘 한 명이 빠져서. 두 배로 줄게.”',
    c: [{ n: '나간다 (4시간, 24만 원)', hours: 4, money: 24, grade: -3, love: -1, r: '두 배로 힘들고 두 배로 벌었다. 엄마는 현관 불을 켜 두고 있었다.' }, { n: '거절하고 집에 있는다', mp: 3, love: 2, r: '“오늘은 집에 있네?” 엄마 목소리가 반 톤 올라갔다.' }] },
  { id: 'bigbill', cg: 'dark', t: '보일러 고장', b: '하필 오늘 보일러가 멈췄다. 엄마는 가계부를 한참 들여다본다.',
    c: [{ n: '모은 돈을 보탠다 (10만 원)', money: -10, love: 7, mp: 7, r: '엄마는 받지 않겠다고 세 번 말했다. 네 번째에 고개를 숙였다.' }, { n: '전기장판으로 버틴다', hp: -6, ill: ['cold', 0.35], r: '둘이 한 장판에 누워 천장을 봤다. 춥고, 조금 웃겼다.' }] },
  { id: 'friend', cg: 'sea', t: '엄마의 동창회', b: '엄마가 단체 채팅방을 보다가 휴대폰을 엎어 놓는다. “가긴 뭘 가. 입을 것도 없는데.”',
    c: [{ n: '옷을 사드린다 (9만 원)', money: -9, mp: 14, love: 7, r: '새 옷을 입은 엄마는 밤 열한 시에 노래를 흥얼거리며 들어왔다.' }, { n: '집안일을 맡고 등을 떠민다', hours: 2, mp: 11, love: 6, r: '“나 진짜 간다?” 세 번 물어보고 나갔다. 돌아온 엄마는 스무 살 같았다.' }, { n: '“가지 마, 그럼.”', mp: -7, love: -3, r: '엄마는 텔레비전을 켰다. 보고 있지는 않았다.' }] },
  { id: 'checkup', when: s => s.hp < 55, cg: 'ward', t: '건강검진 문자', b: '엄마가 문자를 지우려다 너와 눈이 마주쳤다. “바빠서. 다음에.”',
    c: [{ n: '같이 간다 (2시간)', hours: 2, hp: 8, love: 5, cure: 1, r: '대기실에서 엄마는 네 문제집을 대신 들고 있었다. 의사가 말했다. “일찍 오셨네요.”' }, { n: '다음에 가자고 한다', hp: -4, ill: ['back', 0.4], r: '다음은 늘 다음이었다.' }] },
];

export const TALK = {
  good: ['“오늘 학교에서 뭐 먹었어? 맛있었어? 엄마 거보다?”', '“너 어릴 때 양말만 신으면 울었어. 이유는 아직도 몰라.”', '“엄마 꿈? 음… 낮잠.”', '“네가 웃으면 집이 넓어 보여.”', '“손 줘 봐. 언제 이렇게 컸대.”'],
  mid: ['“응? 뭐라고? 미안, 잠깐 딴생각.”', '“괜찮아. 다들 이러고 살아.”', '“이번 달만 지나면 좀 나아.” 지난달에도 들은 말이다.', '“너는 네 공부만 해. 엄마가 알아서 해.”'],
  bad: ['엄마는 대답하는 데 삼 초가 걸렸다. “…응.”', '“미안해. 엄마가 오늘은 좀, 말을 못 하겠어.”', '“아무것도 아니야.” 눈이 부어 있었다.'],
};
