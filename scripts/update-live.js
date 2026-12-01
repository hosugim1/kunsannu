// 공지는 학교 홈페이지 '일반공지' 게시판(BBS_0000008)을 읽는다.
// GitHub Actions가 주기적으로 실행: 학교 공지·군산대 신문을 가져와 data/*.json 으로 저장 (Node.js 18 이상)
// 브라우저에서 학교 사이트를 직접 부르면 보안 규칙(CORS)으로 막히므로, 서버 역할을 Actions가 대신한다.
const fs = require('fs');
const BASE = 'https://www.kunsan.ac.kr';
const NOTICE_URL = BASE + '/board/list.kunsan?boardId=BBS_0000008&menuCd=DOM_000000105001001000&startPage=1';
const NEWS_URL = 'https://press.kunsan.ac.kr/rss/';
// 학부 학사일정: 3~12월은 해당 학년도, 1~2월은 전년도 학년도 표에 들어 있다
const KST = new Date(Date.now() + 9 * 36e5);
const SCHOOL_YEAR = KST.getUTCMonth() < 2 ? KST.getUTCFullYear() - 1 : KST.getUTCFullYear();
const CALENDAR_URL = BASE + '/index.kunsan?menuCd=DOM_000000103001001000&sYear=' + SCHOOL_YEAR;

const strip = s => (s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
  .replace(/\s+/g, ' ').trim();

function parseNotices(html) {
  const items = [];
  for (const row of html.split(/<tr[\s>]/i)) {
    const tag = row.match(/<a\b[^>]*board\/view\.kunsan[^>]*>/i);
    if (!tag) continue;
    const href = (tag[0].match(/href="([^"]*)"/) || [])[1];
    const title = strip((tag[0].match(/title="([^"]*)"/) || [])[1] ||
      (row.match(/<a\b[^>]*board\/view\.kunsan[^>]*>([\s\S]*?)<\/a>/i) || [])[1]);
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(m => strip(m[1]));
    const date = (row.match(/\d{4}-\d{2}-\d{2}/) || [])[0];
    if (href && title && date) items.push({ title, dept: cells[2] || '', date,
      link: new URL(href.replace(/&amp;/g, '&'), BASE).href });
  }
  return items;
}

function parseNews(xml) {
  const pick = (s, t) => ((s.match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>')) || [])[1] || '');
  return xml.split('<item>').slice(1).map(s => {
    const d = new Date(strip(pick(s, 'pubDate')));
    return {
      title: strip(pick(s, 'title')), link: strip(pick(s, 'link')),
      date: isNaN(d) ? '' : d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }),
      image: ((s.match(/<media:content[^>]*url="([^"]+)"/) || [])[1] || '')
    };
  }).filter(x => x.title && x.link);
}

// 학사일정 표(월 | 일정 | 내용 | 비고)를 {start, end, title, dept}로 바꾼다. 월 칸이 합쳐져 비어 있는 행도 처리한다.
function parseCalendar(html) {
  const items = [];
  let month = 0;
  const year = m => (m >= 3 ? SCHOOL_YEAR : SCHOOL_YEAR + 1);
  const iso = (m, d) => `${year(m)}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  for (const row of html.split(/<tr[\s>]/i)) {
    const cells = [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(m => strip(m[1]));
    if (cells.length < 3) continue;
    const monthCell = cells.length >= 4 ? cells[0] : '';
    const [when, title, dept = ''] = cells.length >= 4 ? cells.slice(1) : cells;
    if (/^\d{1,2}\s*월/.test(monthCell)) month = parseInt(monthCell, 10);
    const parts = when.match(/(?:(\d{1,2})\/)?(\d{1,2})\s*\(.\)/g);
    if (!parts || !title || !month) continue;
    const read = (t, fallbackMonth) => { const m = t.match(/(?:(\d{1,2})\/)?(\d{1,2})/); return [m[1] ? +m[1] : fallbackMonth, +m[2]]; };
    const [sm, sd] = read(parts[0], month);
    let [em, ed] = parts[1] ? read(parts[1], sm) : [sm, sd];
    if (!parts[1] || (!/\//.test(parts[1]) && ed < sd)) { if (parts[1]) em = sm === 12 ? 1 : sm + 1; }
    items.push({ start: iso(sm, sd), end: iso(em, ed), title, dept });
  }
  return items.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
}

async function save(file, url, parse, limit) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 campus-app' }, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const items = parse(await res.text()).slice(0, limit);
    if (!items.length) throw new Error('파싱 결과 없음');
    const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
    const same = old && JSON.stringify(old.items) === JSON.stringify(items);
    // 내용이 같아도 '확인한 시각(fetchedAt)'은 매번 갱신한다. 화면의 '기준' 시각이 마지막 확인 시각을 보여 준다.
    fs.writeFileSync(file, JSON.stringify({ items, fetchedAt: new Date().toISOString() }, null, 1) + '\n');
    console.log(file, same ? '내용 같음, 확인 시각만 갱신' : '갱신', items.length + '건');
  } catch (error) {
    console.error(file, '실패:', error.message);   // 실패하면 직전 파일을 그대로 둔다
  }
}

(async () => {
  fs.mkdirSync('data', { recursive: true });
  await save('data/notices.json', NOTICE_URL, parseNotices, 8);
  await save('data/news.json', NEWS_URL, parseNews, 5);
  await save('data/calendar.json', CALENDAR_URL, parseCalendar, 80);
})();
