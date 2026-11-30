// GitHub Actions가 주기적으로 실행: 학교 공지·군산대 신문을 가져와 data/*.json 으로 저장 (Node.js 18 이상)
// 브라우저에서 학교 사이트를 직접 부르면 보안 규칙(CORS)으로 막히므로, 서버 역할을 Actions가 대신한다.
const fs = require('fs');
const BASE = 'https://www.kunsan.ac.kr';
const NOTICE_URL = BASE + '/board/list.kunsan?boardId=BBS_0000009&menuCd=DOM_000000105001002000&startPage=1';
const NEWS_URL = 'https://press.kunsan.ac.kr/rss/';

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

async function save(file, url, parse, limit) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 campus-app' }, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const items = parse(await res.text()).slice(0, limit);
    if (!items.length) throw new Error('파싱 결과 없음');
    const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
    // 내용이 같으면 파일을 건드리지 않아 불필요한 커밋을 막는다
    if (old && JSON.stringify(old.items) === JSON.stringify(items)) return console.log(file, '변경 없음');
    fs.writeFileSync(file, JSON.stringify({ items, fetchedAt: new Date().toISOString() }, null, 1) + '\n');
    console.log(file, '갱신', items.length + '건');
  } catch (error) {
    console.error(file, '실패:', error.message);   // 실패하면 직전 파일을 그대로 둔다
  }
}

(async () => {
  fs.mkdirSync('data', { recursive: true });
  await save('data/notices.json', NOTICE_URL, parseNotices, 8);
  await save('data/news.json', NEWS_URL, parseNews, 5);
})();
