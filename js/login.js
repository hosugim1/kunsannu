// auth.enabled(Supabase 설정됨)면 실제 로그인, 아니면 시안 로그인으로 동작합니다.
// 시안 로그인: 회원가입한 학번은 비밀번호를 확인하고 가입한 이름을 쓰고, 가입 안 한 학번은 예전처럼 학번이 이름으로 표시됩니다.
const $ = id => document.getElementById(id);
const form = $('login-form'), idInput = $('login-id'), password = $('login-password'), error = $('login-error');
const say = (text, ok = false) => { error.textContent = text; error.toggleAttribute('data-ok', ok); };
const enter = (name, sid) => {
    try { sessionStorage.setItem('campus-user-id', name); sessionStorage.setItem('campus-user-sid', sid); } catch (e) {}
    location.href = 'main.html';
};
const real = window.auth && window.auth.enabled;

form.addEventListener('submit', async event => {
    event.preventDefault();
    const id = idInput.value.trim();
    if (!id || !password.value.trim()) return say('학번과 비밀번호를 입력하세요.');
    if (real) {
        const { data, error: err } = await auth.client.auth.signInWithPassword({ email: accounts.emailOf(id), password: password.value });
        if (err) return say('학번 또는 비밀번호가 맞지 않습니다. (메일 확인 상태도 점검하세요)');
        saveId();
        try { enter(await auth.profileName(data.user), id.split('@')[0]); } catch (e) { say('프로필 읽기 실패: ' + e.message); }
    } else if (accounts.has(id)) {
        const name = await accounts.check(id, password.value);
        if (!name) return say('학번 또는 비밀번호가 맞지 않습니다.');
        password.value = '';
        saveId();
        enter(name, id);
    } else {
        // 가입하지 않은 학번: 표시 이름 = 학번. students.js 표에 이름을 적어 둔 학번만 그 이름으로 바꿔 보여줍니다.
        const listed = window.STUDENT_NAMES && Object.hasOwn(window.STUDENT_NAMES, id) ? window.STUDENT_NAMES[id] : '';
        password.value = '';
        saveId();
        enter(listed || id, id);
    }
});

$('password-toggle').addEventListener('click', function () {
    const visible = password.type === 'password';
    password.type = visible ? 'text' : 'password';
    this.textContent = visible ? '숨기기' : '보기';
    this.setAttribute('aria-pressed', String(visible));
});

// 학번 저장: 체크하면 다음 접속 때 학번을 미리 채웁니다. 비밀번호는 저장하지 않습니다.
const remember = $('remember-id');
function saveId() {
    try {
        if (remember.checked && idInput.value.trim()) localStorage.setItem('campus-saved-id', idInput.value.trim());
        else localStorage.removeItem('campus-saved-id');
    } catch (e) {}
}
try {
    const saved = localStorage.getItem('campus-saved-id');
    if (saved) { idInput.value = saved; remember.checked = true; }
    // 회원가입을 마치고 돌아온 경우: 학번을 채우고 안내합니다.
    const joined = sessionStorage.getItem('campus-joined-id');
    if (joined) {
        sessionStorage.removeItem('campus-joined-id');
        idInput.value = joined;
        say('가입이 완료되었습니다. 비밀번호를 입력해 로그인하세요.', true);
    }
} catch (e) {}
