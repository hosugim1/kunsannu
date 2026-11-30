// 회원가입: 학번 · 이름 · 비밀번호. Supabase가 설정돼 있으면 실제 가입, 아니면 이 브라우저에 저장하는 시안 가입.
const $ = id => document.getElementById(id);
const form = $('signup-form'), sid = $('signup-id'), nameInput = $('signup-name'), password = $('signup-password'), error = $('login-error'), submit = $('signup-submit');
const say = (text, ok = false) => { error.textContent = text; error.toggleAttribute('data-ok', ok); };
const real = window.auth && window.auth.enabled;

form.addEventListener('submit', async event => {
  event.preventDefault();
  const id = sid.value.trim(), name = nameInput.value.trim().replace(/\s+/g, ' ');
  if (!/^\d{6,12}$/.test(id)) return say('학번은 숫자 6~12자리로 입력하세요.');
  if (name.length < 2 || name.length > 20) return say('이름은 2~20자로 입력하세요.');
  if (password.value.length < 6) return say('비밀번호는 6자 이상으로 입력하세요.');
  submit.disabled = true;
  try {
    if (real) {
      const { error: err } = await auth.client.auth.signUp({
        email: accounts.emailOf(id), password: password.value, options: { data: { display_name: name } }
      });
      if (err) return say('회원가입 실패: ' + err.message);
    } else {
      if (!window.crypto?.subtle) return say('이 브라우저에서는 가입을 지원하지 않습니다. 최신 브라우저로 열어 주세요.');
      if (accounts.has(id)) return say('이미 가입된 학번입니다. 로그인해 주세요.');
      await accounts.add(id, name, password.value);
    }
    try { sessionStorage.setItem('campus-joined-id', id); } catch (e) {}
    password.value = '';
    say('가입이 완료되었습니다. 로그인 화면으로 이동합니다.', true);
    setTimeout(() => { location.href = 'index.html'; }, 900);
  } catch (e) {
    say('가입하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.');
  } finally {
    submit.disabled = false;
  }
});

$('password-toggle').addEventListener('click', function () {
  const visible = password.type === 'password';
  password.type = visible ? 'text' : 'password';
  this.textContent = visible ? '숨기기' : '보기';
  this.setAttribute('aria-pressed', String(visible));
});
