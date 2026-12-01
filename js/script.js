// 화면 동작: 서비스 목록 · 빠른 정보 · 식단 · 서비스 설정 (통합정보 메뉴는 portal.html / portal.js)
const portalFavs = () => arr(store.get(userKey('ksnu-portal-favorites'), [])); // portal.html에서 즐겨찾기한 메뉴 이름
let toastTimer;
const toast = text => {
  $('#status').textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#status').textContent = ''; }, 2200);
};
// 한국시간의 날짜·시각
const kstNow = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, label: `${+p.month}월 ${+p.day}일`, minutes: +p.hour * 60 + +p.minute };
};

/* ---------- 팝업 ---------- */
const modal = $('#modal');
let selected = null, returnFocus = null;
function show(title, body = '', quick = false) {
  returnFocus = document.activeElement;
  $('#modal-title').textContent = title;
  $('#modal-body').textContent = body;
  $('#modal-body').hidden = !body;
  $('#quick-rich').replaceChildren();
  $('#favorite').hidden = !quick;
  $('#go-service').hidden = !quick;
  if (!modal.open) modal.showModal();
}
modal.addEventListener('close', () => {
  const target = selected ? $(`[data-service="${selected.id}"]`) : returnFocus;
  selected = null;
  if (target?.isConnected) target.focus({ preventScroll: true });
});

/* ---------- 서비스 목록 ---------- */
const PREF = 'ksnu-service-preferences-v1', ORDER = 'ksnu-service-order-v2', FAV = userKey('ksnu-demo-favorites-v1'); // 학번별로 따로 저장
const byId = id => services.find(s => s.id === id);
let prefs = store.get(PREF, {}), order = arr(store.get(ORDER, []));
if (!prefs || typeof prefs !== 'object' || Array.isArray(prefs)) prefs = {};
let favs = [...new Set(arr(store.get(FAV, [])).filter(byId))];
const ordered = () => [...new Set([...order, ...services.map(s => s.id)])].map(byId).filter(Boolean);
const pager = $('#services');

function renderServices() {
  const left = pager.scrollLeft;
  const list = ordered().filter(s => prefs[s.id] !== false);
  const pages = Math.max(1, Math.ceil(list.length / 8));
  pager.replaceChildren(...Array.from({ length: pages }, (_, p) => h('div', { class: 'service-page', role: 'group', 'aria-label': `서비스 ${p + 1}페이지` },
    ...list.slice(p * 8, p * 8 + 8).map(s => {
      const fav = favs.includes(s.id);
      return h('div', { class: 'service' + (fav ? ' is-favorite' : '') },
        h('button', { class: 'open', type: 'button', 'data-service': s.id, 'aria-label': `${s.name}${fav ? ', 즐겨찾기' : ''}. 길게 누르면 빠른 정보` },
          h('span', { class: 'icon', 'aria-hidden': 'true' }, s.icon), s.name));
    }))));
  $('#dots').replaceChildren(...Array.from({ length: pages }, (_, p) => h('button', {
    type: 'button', 'aria-label': `서비스 ${p + 1}페이지`, onclick: () => pager.scrollTo({ left: p * pager.clientWidth, behavior: 'smooth' })
  })));
  pager.scrollLeft = left;
  syncDots();
}
function syncDots() {
  const page = Math.round(pager.scrollLeft / pager.clientWidth), last = pager.children.length - 1, more = $('#services-next');
  $$('#dots button').forEach((b, i) => { b.classList.toggle('current', i === page); b.setAttribute('aria-current', i === page); });
  // 화살표는 CSS ::before(←) / ::after(→)가 그립니다. 오른쪽에 더 있으면 →, 마지막 페이지면 처음(왼쪽)으로 돌아가므로 ←
  const back = page >= last;
  more.hidden = last < 1;
  more.classList.toggle('is-back', back);
  more.textContent = back ? '처음으로 돌아가기' : '옆으로 넘겨 더 보기';
}
pager.addEventListener('scroll', syncDots, { passive: true });
$('#services-next').onclick = () => {
  const last = pager.children.length - 1, page = Math.round(pager.scrollLeft / pager.clientWidth);
  pager.scrollTo({ left: (page >= last ? 0 : page + 1) * pager.clientWidth, behavior: 'smooth' });
};

/* ---------- 빠른 정보(길게 누르기) ---------- */
const QUICK = ['portal', 'eclass', 'news', 'ai']; // 이 서비스만 빠른 정보를 보여줍니다. 나머지는 즐겨찾기 버튼만 나옵니다.
function quick(id) {
  selected = byId(id);
  $('#favorite').textContent = favs.includes(id) ? '★ 즐겨찾기 해제' : '☆ 즐겨찾기 추가';
  const info = QUICK.includes(id), build = window.quickInfo?.[id];
  show(info ? `${selected.name} · 빠른 정보` : selected.name, info && !build ? selected.summary : '', true);
  $('#go-service').hidden = !info;
  if (build) build($('#quick-rich'));
}
$('#favorite').onclick = () => {
  const id = selected.id;
  favs = favs.includes(id) ? favs.filter(x => x !== id) : [...favs, id];
  const saved = store.set(FAV, favs);
  renderServices();
  $('#favorite').textContent = favs.includes(id) ? '★ 즐겨찾기 해제' : '☆ 즐겨찾기 추가';
  toast(saved ? '즐겨찾기를 변경했어요. 별표 아이콘으로 바로 이용하세요.' : '변경했어요. 이 브라우저에서는 저장이 제한돼요.');
};
$('#go-service').onclick = () => {
  if (selected.link) { open(selected.link, '_blank', 'noopener,noreferrer'); toast(`${selected.name} 공식 페이지를 새 탭에서 열었습니다.`); }
  else show(selected.name, selected.body);
};

let press = null, suppress = 0; // suppress: 길게 누르기·드래그 직후 클릭 무시
const cancelPress = () => { if (press) { clearTimeout(press.timer); press.button.classList.remove('pressing'); press = null; } };
pager.addEventListener('pointerdown', e => {
  const button = e.target.closest('[data-service]');
  if (!button || e.button !== 0) return;
  cancelPress();
  const state = press = { button, x: e.clientX, y: e.clientY, id: e.pointerId };
  button.classList.add('pressing');
  state.timer = setTimeout(() => {
    if (press !== state) return;
    suppress = Date.now() + 1200; cancelPress(); quick(button.dataset.service);
  }, 550);
});
pager.addEventListener('contextmenu', e => {
  const button = e.target.closest('[data-service]');
  if (!button) return;
  e.preventDefault(); cancelPress(); suppress = Date.now() + 1200;
  if (!modal.open) quick(button.dataset.service);
});
pager.addEventListener('keydown', e => {
  const button = e.target.closest('[data-service]');
  if (button && (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) { e.preventDefault(); quick(button.dataset.service); }
});
pager.addEventListener('dragstart', e => e.preventDefault());
pager.addEventListener('click', e => {
  const button = e.target.closest('[data-service]');
  if (!button) return;
  if (Date.now() < suppress) return e.preventDefault();
  const s = byId(button.dataset.service);
  if (s.id === 'portal') { location.href = 'portal.html'; return; }
  if (s.link) { open(s.link, '_blank', 'noopener,noreferrer'); toast(`${s.name} 공식 페이지를 새 탭에서 열었습니다.`); }
  else show(s.name, s.summary + '\n\n해당 서비스의 공식 접속 주소는 별도 확인이 필요합니다. 국립군산대학교 공식 홈페이지에서 이용해 주세요.');
});

// 마우스 드래그로 좌우 넘기기 (터치는 브라우저 스크롤이 처리)
let drag = null;
pager.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button === 0) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: pager.scrollLeft, page: Math.round(pager.scrollLeft / pager.clientWidth), on: false };
});
document.addEventListener('pointermove', e => {
  if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) cancelPress();
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.on) {
    if ((Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) || modal.open) { drag = null; return; }
    if (Math.abs(dx) < 8) return;
    drag.on = true; cancelPress(); pager.classList.add('dragging'); pager.setPointerCapture(e.pointerId);
  }
  e.preventDefault(); suppress = Date.now() + 500; pager.scrollLeft = drag.left - dx;
}, { passive: false });
const endPointer = e => {
  cancelPress();
  if (!drag || e.pointerId !== drag.id) return;
  const state = drag; drag = null;
  if (!state.on) return;
  const dx = e.clientX - state.x;
  let page = state.page;
  if (e.type === 'pointerup' && Math.abs(dx) > Math.min(55, pager.clientWidth * .18)) page += dx < 0 ? 1 : -1;
  page = Math.max(0, Math.min(pager.children.length - 1, page));
  pager.classList.remove('dragging');
  if (pager.hasPointerCapture(e.pointerId)) pager.releasePointerCapture(e.pointerId);
  suppress = Date.now() + 500;
  pager.scrollTo({ left: page * pager.clientWidth, behavior: 'smooth' });
};
document.addEventListener('pointerup', endPointer);
document.addEventListener('pointercancel', endPointer);

/* ---------- 오늘의 식단 (기본: 학생회관) ---------- */
const SLOT = { breakfast: '아침', lunch: '점심', dinner: '저녁' };
let manual = null, lastSlot, lastDate;
$('#meal-tabs').replaceChildren(...Object.entries(meals).map(([id, v]) => h('button', {
  type: 'button', 'data-dining': id, onclick: () => { manual = id; renderMeal(); }
}, v.name)));
const NONE = ['현재 등록된 식단이 없습니다', '전체 식단 보기에서 확인하세요.'];
function renderMeal() {
  const now = kstNow(), slot = now.minutes < 580 ? 'breakfast' : now.minutes < 810 ? 'lunch' : 'dinner';
  if (lastSlot !== slot || lastDate !== now.date) { manual = null; lastSlot = slot; lastDate = now.date; } // 시간대가 바뀌면 다시 기본 식당
  const id = manual || 'hall', venue = meals[id];
  // 한 탭에 식단이 둘이면(학생회관: 교직원 + 천원의 아침밥/학생 일품) 위아래로 함께 보여 줍니다.
  const blocks = [];
  const main = venue.days[now.date]?.[slot], ex = venue.extra?.days[now.date]?.[slot];
  if (main) blocks.push([venue.sub, main]);
  if (ex) blocks.push([venue.extra.names[slot], ex]);
  const [tag, menu] = blocks[0] || [venue.sub, NONE], exBox = $('#meal-extra');
  $('#meal-label').textContent = `${now.date.slice(5).replace('-', '/')} · ${tag || venue.name} · ${SLOT[slot]}`;
  $('#meal-main').textContent = menu[0];
  $('#meal-side').textContent = menu[1];
  exBox.hidden = blocks.length < 2;
  if (blocks[1]) exBox.replaceChildren(h('span', { class: 'food-tag' }, blocks[1][0]), h('strong', {}, blocks[1][1][0]), h('p', {}, blocks[1][1][1]));
  $$('[data-dining]').forEach(b => { const on = b.dataset.dining === id; b.classList.toggle('selected', on); b.setAttribute('aria-pressed', on); });
}
// 선택한 식당의 학교 공식 주간 식단표를 새 탭으로 엽니다.
$('#food-detail').onclick = () => {
  const venue = meals[manual || 'hall'];
  open(venue.link, '_blank', 'noopener,noreferrer');
  toast(`${venue.name} 주간 식단표를 학교 홈페이지에서 열었습니다.`);
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) renderMeal(); });

/* ---------- 서비스 설정 (표시 · 순서) ---------- */
const dlg = $('#settings'), sList = $('#settings-list'), sError = $('#settings-error');
function fillSettings() {
  sError.textContent = '';
  sList.replaceChildren(...ordered().map(s => h('div', { class: 'setting-row', 'data-id': s.id },
    h('label', {}, h('input', { type: 'checkbox', checked: prefs[s.id] !== false, 'data-setting': s.id }), s.name),
    h('button', { type: 'button', class: 'drag-handle', 'aria-label': `${s.name} 순서 이동. 방향키로도 이동할 수 있어요` }, '☰'))));
}
const saveOrder = () => { order = $$('.setting-row', sList).map(r => r.dataset.id); store.set(ORDER, order); renderServices(); };
$('#settings-open').onclick = () => { fillSettings(); dlg.showModal(); };
$('#settings-reset').onclick = () => { order = []; prefs = {}; store.set(ORDER, order); store.set(PREF, prefs); renderServices(); fillSettings(); };
sList.addEventListener('change', e => {
  if (!e.target.matches('[data-setting]')) return;
  const boxes = $$('[data-setting]', sList);
  if (!boxes.some(b => b.checked)) { e.target.checked = true; sError.textContent = '서비스를 하나 이상 선택해 주세요.'; return; }
  sError.textContent = '';
  prefs = Object.fromEntries(boxes.map(b => [b.dataset.setting, b.checked]));
  store.set(PREF, prefs); renderServices(); pager.scrollLeft = 0;
});
// ☰ 손잡이를 잡아 끌거나 방향키(↑↓)로 순서를 바꿉니다.
let dragRow = null, dragHandle = null;
sList.addEventListener('pointerdown', e => {
  const handle = e.target.closest('.drag-handle');
  if (!handle || e.button !== 0) return;
  e.preventDefault();
  dragHandle = handle; dragRow = handle.closest('.setting-row');
  dragRow.classList.add('is-dragging'); handle.setPointerCapture(e.pointerId);
});
sList.addEventListener('pointermove', e => {
  if (!dragRow) return;
  e.preventDefault();
  const next = $$('.setting-row', sList).filter(r => r !== dragRow).find(r => { const b = r.getBoundingClientRect(); return e.clientY < b.top + b.height / 2; });
  sList.insertBefore(dragRow, next || null);
  const box = sList.getBoundingClientRect();
  if (e.clientY < box.top + 35) sList.scrollTop -= 15;
  if (e.clientY > box.bottom - 35) sList.scrollTop += 15;
}, { passive: false });
const endReorder = e => {
  if (!dragRow) return;
  dragRow.classList.remove('is-dragging');
  if (dragHandle.hasPointerCapture(e.pointerId)) dragHandle.releasePointerCapture(e.pointerId);
  dragRow = dragHandle = null; saveOrder();
};
sList.addEventListener('pointerup', endReorder);
sList.addEventListener('pointercancel', endReorder);
sList.addEventListener('keydown', e => {
  if (!e.target.matches('.drag-handle') || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  const row = e.target.closest('.setting-row');
  if (e.key === 'ArrowUp' && row.previousElementSibling) sList.insertBefore(row, row.previousElementSibling);
  if (e.key === 'ArrowDown' && row.nextElementSibling) sList.insertBefore(row.nextElementSibling, row);
  saveOrder(); e.target.focus();
});

/* ---------- 그 밖의 버튼 ---------- */
$('#message').onclick = () => show('알림', '장학금 신청 안내\n수강신청 변경 안내\n실제 수신 메시지가 아닙니다.');
document.addEventListener('click', e => {
  if (e.target.closest('[data-detail]')) show('학생정보', byId('student').body);
});

/* ---------- 하단 메뉴: MY · 즐겨찾기 ---------- */
const screens = $('#screens');
const goScreen = n => screens.scrollTo({ left: n * screens.clientWidth, behavior: 'smooth' });
$('#nav-home').onclick = () => { goScreen(0); pager.scrollTo({ left: 0, behavior: 'smooth' }); }; // 홈: 서비스도 첫 페이지로
$('#nav-my').onclick = () => goScreen(1); // MY: 옆 화면으로
screens.addEventListener('scroll', () => {
  const my = screens.scrollLeft > screens.clientWidth / 2;
  $('#nav-home').classList.toggle('active', !my); $('#nav-my').classList.toggle('active', my);
  $('#nav-home').toggleAttribute('aria-current', !my); $('#nav-my').toggleAttribute('aria-current', my);
}, { passive: true });
$('#my-settings').onclick = () => $('#settings-open').click();
$('#my-message').onclick = () => $('#message').click();
$('#my-fav').onclick = () => $('#nav-fav').click();
$('#nav-fav').onclick = () => {
  show('즐겨찾기');
  $('#favorite').hidden = $('#go-service').hidden = true;
  const box = $('#quick-rich'), services = favs.map(byId).filter(Boolean);
  if (!services.length && !portalFavs().length) return box.append(h('p', { class: 'quick-empty' }, '아직 즐겨찾기가 없어요. 서비스를 길게 눌러 추가하거나, 통합정보 메뉴의 ☆를 눌러 보세요.'));
  if (services.length) box.append(h('p', { class: 'quick-note' }, '서비스'), h('div', { class: 'quick-list' }, ...services.map(s => h('button', {
    type: 'button', class: 'quick-item', onclick: () => { modal.close(); const b = $(`[data-service="${s.id}"]`); if (b) b.click(); else show(s.name, s.summary); }
  }, h('strong', {}, s.name), h('small', {}, s.summary.split('\n')[0])))));
  if (portalFavs().length) box.append(h('p', { class: 'quick-note' }, '통합정보 메뉴'), h('div', { class: 'quick-list' }, ...portalFavs().map(name => h('button', {
    type: 'button', class: 'quick-item', onclick: () => { location.href = 'portal.html?tab=favorites'; }
  }, h('strong', {}, name), h('small', {}, '(모)통합정보')))));
};

$('#lessons').replaceChildren(...lessons.map(([time, name, room]) => h('div', { class: 'lesson' },
  h('span', { class: 'time' }, time), h('div', {}, h('strong', {}, name), h('small', {}, room)))));
renderServices();
renderMeal();
setInterval(renderMeal, 30000);
