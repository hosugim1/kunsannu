// 화면에 쓰는 데이터: 서비스 · 식단 · 시간표 (통합정보 메뉴는 portal.html에 직접 적음)
// [id, 이름, 아이콘, 요약, 공식 주소]
const services = [
  ['portal', '(모)통합정보', '▦', '학적·성적·등록 정보 확인'],
  ['course', '수강신청(학부)', '▤', '신청 학점 18학점 · 6과목', 'https://kis.kunsan.ac.kr/module/extIndex.do?menuSeq=4675'],
  ['student', '신분증', '▣', '김군산 · 컴퓨터소프트웨어특성화대학\n모바일 신분증 보기'],
  ['eclass', 'eclass', 'E', '진행 강좌 6개\n미제출 과제 2개', 'https://www.kunsan.ac.kr/'],
  ['ai', 'ai허브', 'AI', '군산대 AI 서비스(팩트챗)\n군산대 크레딧: 매월 5,000 크레딧', 'https://kunsan.factchat.bot/auth'],
  ['qr', 'qr스캔', '▧', 'QR 코드를 스캔하는 서비스입니다.\n과제 시안에서는 카메라를 실행하지 않습니다.'],
  ['homepage', '홈페이지', '⌂', '학교 홈페이지 바로가기', 'https://www.kunsan.ac.kr/'],
  ['map', '캠퍼스맵', '⌖', '캠퍼스 건물·시설 위치 찾기'],
  ['sponsor', '후원의집', '♡', '학교 후원의집 정보 확인'],
  ['news', '군산대 신문', '▥', '교내 소식·대학 신문 확인', 'https://press.kunsan.ac.kr/']
].map(([id, name, icon, summary, link]) => ({
  id, name, icon, summary, link,
  body: name + ' 서비스 화면입니다. 실제 서비스와 연동되지 않습니다.'
}));

// 식당별 식단 (아침·점심·저녁). 없는 시간대는 "미운영"으로 표시합니다.
const RESTAURANT = 'https://www.kunsan.ac.kr/index.kunsan?menuCd=DOM_000000105006000000'; // KSNU 광장 > 식당 (주간 식단표)
const DORM_MEAL = 'https://www.kunsan.ac.kr/index.kunsan?menuCd=DOM_000000704006000000'; // 학생생활관 > 주간식단표
const meals = {
  hall: { name: '학생회관', sub: '교직원', link: RESTAURANT, menu: {
    breakfast: ['쌀밥 · 북엇국', '달걀말이 · 배추김치'],
    lunch: ['잡곡밥 · 소고기뭇국', '생선구이 · 나물무침'],
    dinner: ['쌀밥 · 된장찌개', '닭볶음 · 깍두기'] },
    // 학생회관 탭 하나에 교직원 식단과 천원 밥상 · 학생 일품을 함께 보여 줍니다.
    extra: { names: { breakfast: '천원의 아침밥', lunch: '학생 일품' }, menu: { // 시간대별로 이름이 바뀝니다
      breakfast: ['쌀밥 · 콩나물국', '달걀찜 · 배추김치'],
      lunch: ['돈가스 · 쌀밥', '양배추샐러드 · 장국'] } } },
  dorm: { name: '학생생활관', link: DORM_MEAL, menu: {
    breakfast: ['쌀밥 · 미역국', '햄구이 · 배추김치'],
    lunch: ['쌀밥 · 육개장', '두부전 · 배추김치'],
    dinner: ['쌀밥 · 순두부찌개', '제육볶음 · 깍두기'] } }
};

// [시작 시각, 과목, 강의실]
const lessons = [['09:00', '웹 프로그래밍', '공학관 301호'], ['13:00', '데이터베이스', '공학관 205호']];
