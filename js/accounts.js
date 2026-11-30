// 시안용 회원 저장소: 서버가 없어 이 브라우저(localStorage)에만 저장합니다.
// 비밀번호는 원문이 아니라 SHA-256 해시로 저장합니다. (Supabase를 연결하면 이 파일 대신 실제 서버 가입을 씁니다)
window.accounts = (() => {
  const KEY = 'campus-demo-accounts';
  const read = () => {
    try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
    catch { return {}; }
  };
  const digest = async (password, salt) => {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + password));
    return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
  };
  return {
    has: id => Object.hasOwn(read(), id),
    async add(id, name, password) {
      const all = read(), salt = [...crypto.getRandomValues(new Uint32Array(2))].join('');
      all[id] = { name, salt, hash: await digest(password, salt) };
      localStorage.setItem(KEY, JSON.stringify(all));
    },
    // 비밀번호가 맞으면 가입한 이름을, 아니면 null을 돌려줍니다.
    async check(id, password) {
      const a = read()[id];
      try { return a && (await digest(password, a.salt)) === a.hash ? a.name : null; } catch { return null; }
    },
    // Supabase는 전자우편으로 가입하므로 학번에 가상의 주소를 붙여 씁니다.
    emailOf: id => (id.includes('@') ? id : id + '@ksnu.student')
  };
})();
