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
