// 여러 페이지가 함께 쓰는 도우미 (main.html, portal.html)
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
// 요소 만들기: h('button', {class:'x', onclick: fn}, '글자')
const h = (tag, attrs, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) k in e ? e[k] = v : e.setAttribute(k, v);
  e.append(...kids);
  return e;
};
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};
const arr = v => (Array.isArray(v) ? v : []);
// 학번별 저장: 즐겨찾기처럼 사람마다 달라야 하는 값은 키 뒤에 학번을 붙여 따로 저장합니다.
// 로그인할 때 sessionStorage에 학번(campus-user-sid)을 넣어 두므로, 페이지가 열리자마자 바로 읽을 수 있습니다.
const userKey = base => {
  let sid = '';
  try { sid = (sessionStorage.getItem('campus-user-sid') || '').trim().toLowerCase(); } catch (e) {}
  return sid ? `${base}:${sid}` : base;
};
