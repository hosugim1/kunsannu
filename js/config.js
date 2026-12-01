// Supabase 프로젝트 값 (Settings → API Keys). publishable key는 공개되어도 되는 키입니다.
// secret / service_role key는 절대 여기에 넣지 마세요. 비워 두면 이 브라우저에만 저장되는 시안 가입·로그인으로 동작합니다.
window.SUPABASE_CONFIG = {
    url: 'https://dtjspzrwnwtzukgrkodr.supabase.co',
    key: 'sb_publishable_GDeE90IlwTaKFHXlkLHLzA_cDVnlS0O'
};

// 공지·신문·학사일정을 실시간으로 가져오는 Cloudflare 중계 서버 주소 (worker/live-api.js). 비워 두면 data/*.json 을 씁니다.
window.LIVE_API = 'https://bitter-tooth-120c.hosugim1.workers.dev';
