// (모)통합정보 메뉴 페이지: 메뉴는 portal.html에 적혀 있고, 여기서는 검색·즐겨찾기·최근 사용만 맡습니다.
const PFAV = userKey('ksnu-portal-favorites'), PRECENT = userKey('ksnu-portal-recent'); // 학번별로 따로 저장
const state = {
  tab: new URLSearchParams(location.search).get('tab') || 'all',
  favs: arr(store.get(PFAV, [])), recent: arr(store.get(PRECENT, []))
};
if (!['all', 'favorites', 'recent'].includes(state.tab)) state.tab = 'all';

// HTML에 적힌 메뉴를 읽어 [{ name, category }] 목록 만들기
const flat = $$('.group').flatMap(g => $$('.name', g).map(b => ({ name: b.textContent, category: g.dataset.category })));
const uniq = list => [...new Map(list.map(x => [x.name, x])).values()];
const modal = $('#modal');

function openMenu(name) {
  state.recent = [name, ...state.recent.filter(x => x !== name)].slice(0, 12);
  store.set(PRECENT, state.recent);
  const cat = flat.find(x => x.name === name)?.category || '';
  $('#modal-title').textContent = name;
  $('#modal-body').textContent = `${cat} · 통합정보시스템\n\n실제 학사 조회·신청은 학교 공식 통합정보시스템에서 진행해 주세요.`;
  modal.showModal();
}
function paintStars() {
  $$('.star').forEach(b => {
    const on = state.favs.includes(b.dataset.name);
    b.textContent = on ? '★' : '☆';
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', `${b.dataset.name} 즐겨찾기`);
  });
}
function toggleFavorite(name) {
  state.favs = state.favs.includes(name) ? state.favs.filter(x => x !== name) : [...state.favs, name];
  store.set(PFAV, state.favs);
  if (state.tab === 'favorites' && !$('#portal-search').value.trim()) return render(); // 목록에서 빠지므로 다시 그림
  paintStars();
  $$('.star').find(b => b.dataset.name === name)?.focus();
}
const row = ({ name, category }) => h('div', { class: 'portal-item' },
  h('button', { type: 'button', class: 'name' }, name, h('small', {}, category)),
  h('button', { type: 'button', class: 'star', 'data-name': name }));

function render() {
  const q = $('#portal-search').value.trim().toLowerCase(), grouped = state.tab === 'all' && !q;
  $$('[data-portal-tab]').forEach(b => {
    const on = b.dataset.portalTab === state.tab && !q;
    b.classList.toggle('active', on);
    if (b.getAttribute('role') === 'tab') b.setAttribute('aria-selected', on);
  });
  $('#portal-all').hidden = $('#portal-index').hidden = $('#portal-toggle').hidden = !grouped;
  $('#portal-result').hidden = grouped;
  if (grouped) {
    $('#portal-summary').textContent = `${$$('.group').length}개 분야 · ${flat.length}개 메뉴`;
    syncToggle();
  } else {
    const rows = q ? uniq(flat.filter(x => `${x.name} ${x.category}`.toLowerCase().includes(q)))
      : state.tab === 'recent' ? state.recent.map(n => flat.find(x => x.name === n)).filter(Boolean)
      : uniq(flat.filter(x => state.favs.includes(x.name)));
    $('#portal-summary').textContent = q ? `"${$('#portal-search').value.trim()}" 검색 결과 ${rows.length}개`
      : `${{ favorites: '즐겨찾기', recent: '최근 사용' }[state.tab]} ${rows.length}개`;
    $('#portal-result').replaceChildren(rows.length ? h('div', { class: 'items' }, ...rows.map(row))
      : h('p', { class: 'portal-empty' }, q ? '검색 결과가 없습니다.' : state.tab === 'recent' ? '아직 사용한 메뉴가 없습니다.' : '표시할 메뉴가 없습니다. 메뉴의 ☆를 눌러 즐겨찾기에 추가하세요.'));
  }
  paintStars();
}
function setTab(tab) { state.tab = tab; $('#portal-search').value = ''; render(); $('#portal').scrollTop = 0; }
const syncToggle = () => { $('#portal-toggle').textContent = $$('.group').some(g => g.open) ? '모두 접기' : '모두 펼치기'; };

// 이벤트: 메뉴 누르기·별 누르기는 한 곳에서 받습니다
$('#portal').addEventListener('click', e => {
  const star = e.target.closest('.star'), name = e.target.closest('.portal-item .name');
  if (star) toggleFavorite(star.dataset.name);
  else if (name) openMenu(name.firstChild.textContent);
});
$$('[data-portal-tab]').forEach(b => { b.onclick = () => setTab(b.dataset.portalTab); });
$('#portal-search').addEventListener('input', render);
$('#portal-all').addEventListener('toggle', syncToggle, true); // 분야를 하나라도 펼치면 "모두 접기"로 바뀜
$('#portal-toggle').onclick = () => {
  const groups = $$('.group'), open = groups.some(g => g.open);
  groups.forEach(g => { g.open = !open; });
};
// 분야 바로가기: 누르면 해당 분야로 이동하고, 스크롤하면 현재 분야가 표시됩니다.
$$('#portal-index button').forEach(b => {
  b.onclick = () => { const g = $('#' + b.dataset.cat); g.open = true; g.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
});
$('#portal').addEventListener('scroll', () => {
  const chips = $$('#portal-index button');
  if ($('#portal-index').hidden) return;
  const line = $('#portal-index').getBoundingClientRect().bottom + 40;
  let now = 0;
  chips.forEach((b, i) => { if ($('#' + b.dataset.cat).getBoundingClientRect().top <= line) now = i; });
  chips.forEach((b, i) => { b.classList.toggle('active', i === now); if (i === now) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  const box = $('#portal-index'), on = chips[now];
  box.scrollTo({ left: on.offsetLeft - (box.clientWidth - on.clientWidth) / 2 });
}, { passive: true });

// 분야 바로가기 줄: 마우스로 끌어서 좌우로 넘기고, 휠도 가로로 움직입니다 (터치는 기본 동작 그대로)
const strip = $('#portal-index');
let stripDrag = null, stripMoved = false;
strip.style.cursor = 'grab';
strip.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { stripDrag = { x: e.clientX, left: strip.scrollLeft }; stripMoved = false; } });
document.addEventListener('pointermove', e => {
  if (!stripDrag) return;
  const dx = e.clientX - stripDrag.x;
  if (!stripMoved && Math.abs(dx) < 6) return;
  stripMoved = true; strip.scrollLeft = stripDrag.left - dx;
});
document.addEventListener('pointerup', () => { stripDrag = null; });
strip.addEventListener('click', e => { if (stripMoved) { e.preventDefault(); e.stopPropagation(); stripMoved = false; } }, true); // 끈 뒤에는 클릭으로 치지 않음
strip.addEventListener('wheel', e => {
  if (strip.scrollWidth <= strip.clientWidth || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  strip.scrollLeft += e.deltaY; e.preventDefault();
}, { passive: false });

render();
