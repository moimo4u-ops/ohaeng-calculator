{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const KEY = 'ohaeng-garden-v1';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const num = (v, a, b, d) => Number.isFinite(+v) && v !== null ? clamp(+v, a, b) : d;

// 저장된 값이나 이어하기 링크는 하나하나 확인해서 받아요.
function cleanPlant(q, el) {
  if (!q || typeof q !== 'object') return null;
  const p = newPlant(el, String(q.name || '').slice(0, 8) || '초록이', new Date());
  p.growth = num(q.growth, 0, 100, 4); p.dry = num(q.dry, 0, 9, .5); p.health = num(q.health, 1, 100, 85); p.leg = num(q.leg, 0, 1, 0);
  p.turn = Math.floor(num(q.turn, 0, 5000, 0)); p.waters = Math.floor(num(q.waters, 0, 9999, 0)); p.good = Math.floor(num(q.good, 0, 9999, 0)); p.slips = Math.floor(num(q.slips, 0, 9999, 0));
  p.y = Math.floor(num(q.y, 2020, 2100, p.y)); p.m = Math.floor(num(q.m, 1, 12, p.m)); p.d = Math.floor(num(q.d, 1, 31, p.d)); p.done = q.done ? 1 : 0;
  if (SPOTS.some(s => s.k === q.spot)) p.spot = q.spot;
  if (Array.isArray(q.deck)) p.deck = q.deck.filter(i => EVENTS.some(e => e.id === i));
  if (EVENTS.some(e => e.id === q.ev && (!e.el || e.el.includes(el)))) p.ev = q.ev;
  return p;
}
function cleanSave(r) {
  const s = { v: 1, plants: [null, null, null, null, null], cur: null, won: [0, 0, 0, 0, 0], quiz: '' };
  if (!r || typeof r !== 'object') return s;
  for (let i = 0; i < 5; i++) { s.plants[i] = cleanPlant(r.plants && r.plants[i], i); s.won[i] = Math.floor(num(r.won && r.won[i], 0, 999, 0)); }
  if ([0, 1, 2, 3, 4].includes(r.cur) && s.plants[r.cur]) s.cur = r.cur;
  if (typeof r.quiz === 'string') s.quiz = r.quiz.slice(0, 12);
  return s;
}
let S;
try { S = cleanSave(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = cleanSave(null); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장이 막힌 브라우저 */ } };
const packed = () => btoa(unescape(encodeURIComponent(JSON.stringify(S)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = t => cleanSave(JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))))));
const started = s => s.plants.some(Boolean) || s.won.some(Boolean);
const carryURL = () => GAME + (started(S) ? '?s=' + packed() : '');

const cur = () => S.cur == null ? null : S.plants[S.cur];
const blogOf = P => P.post || BLOG;
const out = (href, text, cls = 'b') => `<a class="${cls}" href="${href}" target="_blank" rel="noopener">${text}</a>`;
let say = '';

/* 대화 상자 */
const dlg = $('dlg');
function open(html, wall) {
  dlg.innerHTML = html; dlg.style.setProperty('--w', wall || 'transparent');
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
const closeBtn = (t = '닫기') => `<button type="button" class="b" data-act="close">${t}</button>`;
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

/* 첫 화면 */
function home() {
  $('play').hidden = true; $('home').hidden = false;
  $('shelf').innerHTML = PLANTS.map((P, i) => {
    const p = S.plants[i], show = p || Object.assign(newPlant(i, '', new Date()), { growth: 78, dry: .3 });
    const st = !p ? (S.won[i] ? '다시 키우기' : '키우기') : p.done ? '다 자랐어요' : `이어서 키우기 ${Math.floor(p.growth)}%`;
    return `<button type="button" class="pot" data-act="pick" data-i="${i}" style="--w:${P.wall};--d:${P.deep}">${plantSVG(show, P, { flat: 1, box: '20 20 320 330' })}<div><h2>${P.el}(${P.h}) ${P.n}</h2><p>${p ? esc(p.name) + ', ' : ''}${P.why}</p><strong>${st}</strong></div></button>`;
  }).join('');
  const n = S.won.filter(Boolean).length;
  $('count').textContent = n === 5 ? '목·화·토·금·수 다섯 식물을 모두 키웠어요. 오행 정원이 완성됐어요!' : n ? `다섯 식물 중 ${n}가지를 키웠어요. 모두 키우면 오행 정원이 완성돼요.` : '다섯 식물을 모두 키우면 오행 정원이 완성돼요.';
}
function pick(i) {
  if (S.plants[i]) { S.cur = i; say = ''; save(); go('plant'); return; }
  const P = PLANTS[i];
  open(`<div class="pic">${plantSVG(Object.assign(newPlant(i, '', new Date()), { growth: 100, dry: .3 }), P, { flat: 1 })}</div>
<h2>${P.el}(${P.h}) ${P.n}</h2><p>${P.el} 기운은 ${P.mean}이에요. ${P.why} 난이도는 '${P.level}'이에요.</p>
<form id="nf" data-i="${i}"><label for="nm">이름을 지어 주세요</label><input id="nm" maxlength="8" placeholder="초록이" autocomplete="off"><div class="opts"><button class="b main">키우기 시작</button>${closeBtn('다른 식물 보기')}</div></form>`, P.wall);
}
dlg.addEventListener('submit', e => {
  if (e.target.id !== 'nf') return;
  e.preventDefault();
  const i = +e.target.dataset.i;
  S.plants[i] = newPlant(i, $('nm').value.trim().slice(0, 8) || '초록이', new Date()); S.cur = i;
  say = '우리 집에 온 걸 환영해요! 먼저 어디에 둘지 자리를 골라 주세요. 물은 흙을 만져 보고 말랐을 때 주면 돼요.';
  save(); dlg.close(); go('plant');
});

/* 돌보기 화면 */
let roomKey = '';
function play(pop) {
  const p = cur(); if (!p) { go(''); return; }
  const P = PLANTS[p.el], d = plantDate(p), ev = p.ev && EVENTS.find(e => e.id === p.ev), mon = d.getMonth() + 1;
  $('home').hidden = true; $('play').hidden = false;
  const k = [p.el, p.spot, mon, ev && ev.cat].join();
  if (k !== roomKey) { $('room').innerHTML = roomSVG(P, p.spot, mon, ev && ev.cat); roomKey = k; }
  $('plant').innerHTML = plantSVG(p, P); $('plant').className = pop ? 'pop' : '';
  $('pname').textContent = p.name; $('pday').textContent = `${P.n}, ${mon}월 ${d.getDate()}일 (${p.turn * STEP_DAYS + 1}일째)`;
  $('mg').style.width = p.growth + '%'; $('tg').textContent = Math.floor(p.growth) + '%';
  $('mh').style.width = p.health + '%'; $('mh').style.background = p.health < 40 ? '#C9472F' : p.health < 65 ? '#D39A24' : '';
  $('th').textContent = p.health < 40 ? '힘들어요' : p.health < 65 ? '보통' : '좋아요';
  $('say').textContent = ev ? ev.t : say || (p.done ? P.bloom : '오늘은 어떻게 돌봐 줄까요?');
  const quiz = S.quiz !== today() ? '<button type="button" class="link" data-act="quiz">오늘의 식물 퀴즈</button>' : '';
  const more = `<div class="sub"><button type="button" class="link" data-act="sheet">진짜 키우는 법</button>${p.done ? '' : quiz}</div>`;
  let h;
  if (ev) { const o = [[1, ev.a], [0, ev.b]]; if ((p.turn + ev.id.length) % 2) o.reverse();
    h = `<div class="opts">${o.map(([v, t]) => `<button type="button" class="b" data-act="ans" data-v="${v}">${t}</button>`).join('')}</div>`; }
  else if (p.done) h = `<div class="acts"><button type="button" class="b main wide" data-act="share">친구에게 자랑하기</button><button type="button" class="b" data-act="home">다른 식물 키우기</button><button type="button" class="b" data-act="again">처음부터 다시</button></div>${more}`;
  else h = `<div class="seg" role="group" aria-label="화분 자리">${SPOTS.map(s => `<button type="button" data-act="spot" data-k="${s.k}" aria-pressed="${s.k === p.spot}">${s.n}</button>`).join('')}</div>
<div class="acts"><button type="button" class="b" data-act="touch">흙 만져 보기</button><button type="button" class="b water" data-act="water">물 주기</button><button type="button" class="b main wide" data-act="next">${STEP_DAYS}일 보내기</button></div>${more}`;
  $('care').innerHTML = h;
}
const SPOT_SAY = { sun: '햇빛이 바로 드는 창가에 두었어요.', sheer: '커튼 너머 은은하게 밝은 자리에 두었어요.', inside: '창에서 떨어진 방 안쪽에 두었어요.' };
const FINE = ['잘 지내고 있어요.', '새잎이 조금 자랐어요.', '편안해 보여요.', '별일 없이 며칠이 지났어요.'];
function afterRevive(p) { return `${p.name}${josa(p.name, '이', '가')} 많이 시들어서 상한 잎을 다듬었어요. 자리와 흙 상태를 다시 살펴봐 주세요.`; }
function josa(w, a, b) { const c = w.charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? ((c - 0xAC00) % 28 ? a : b) : b; }
function finishCheck(p) {
  if (p.growth < 100 || p.done) return false;
  p.done = 1; p.ev = null; p.leg = Math.min(p.leg, .2); p.dry = Math.min(p.dry, .5); p.health = Math.max(p.health, 80); S.won[p.el]++; say = ''; save(); play(true);
  const P = PLANTS[p.el], n = S.won.filter(Boolean).length;
  open(`<h2>다 자랐어요!</h2><p>${esc(p.name)}: ${P.bloom} ${p.turn * STEP_DAYS + 1}일 동안 물을 ${p.waters}번 주었어요.${p.slips ? '' : ' 실수가 한 번도 없었어요!'}</p>
<p>${n === 5 ? '다섯 기운이 모두 모여 오행 정원이 완성됐어요.' : `오행 정원에 ${n}가지 기운이 모였어요.`} 게임에서는 빨리 자라지만 실제 식물은 훨씬 천천히 자라요.</p>
<div class="opts">${out(blogOf(P), P.post ? `블로그에서 ${P.n} 키우는 법 보기` : '블로그에서 식물 이야기 보기', 'b main')}<button type="button" class="b" data-act="share">친구에게 자랑하기</button>${closeBtn('화분 보러 가기')}</div>`);
  return true;
}
const later = el => { $('fx').innerHTML = el; setTimeout(() => { $('fx').innerHTML = ''; }, 1100); };

const ACT = {
  close: () => dlg.close(),
  home: () => { if (dlg.open) dlg.close(); go(''); },
  pick: b => pick(+b.dataset.i),
  spot: b => { const p = cur(); if (p.spot === b.dataset.k) return; p.spot = b.dataset.k; say = SPOT_SAY[p.spot]; save(); play(); const n = document.querySelector(`[data-k="${p.spot}"]`); if (n) n.focus({ preventScroll: true }); },
  touch: () => { const p = cur(); say = PLANTS[p.el].touch[soilState(p)]; $('say').textContent = say; },
  water: () => {
    const p = cur(), was = isThirsty(p, PLANTS[p.el]), r = water(p);
    say = r.revived ? afterRevive(p) : r.early ? '흙이 아직 젖어 있었어요. 물이 너무 잦으면 뿌리가 썩어요. 다음에는 흙을 먼저 만져 보세요.' : was ? '벌컥벌컥 마셨어요! 다음에는 처지기 전에 흙을 만져 보세요.' : '화분 아래로 흘러나올 만큼 듬뿍 주고, 받침 물은 버렸어요.';
    save(); play(); later([42, 47, 52, 57, 45, 54].map((x, i) => `<i style="left:${x}%;animation-delay:${i * .06}s"></i>`).join(''));
  },
  next: () => {
    const p = cur(), P = PLANTS[p.el], r = step(p, P);
    if (!r.revived && finishCheck(p)) return;
    say = r.revived ? afterRevive(p) : r.thirsty ? P.dryHint : p.spot === 'sun' && P.sunHint ? P.sunHint : p.spot === 'inside' && p.turn % 2 ? P.darkHint : p.spot === 'sheer' && p.el === 2 && p.turn % 3 === 1 ? '빛이 조금 모자란가 봐요. 다육이는 햇빛을 더 좋아해요.' : r.up ? '눈에 띄게 자랐어요!' : FINE[p.turn % FINE.length];
    if (!r.revived && !r.thirsty) drawEvent(p, EVENTS);
    save(); play(r.up);
    const n = document.querySelector('[data-act=next]'); if (n) n.focus({ preventScroll: true });
  },
  ans: b => { const p = cur(), e = EVENTS.find(q => q.id === p.ev); if (!e) return; const ok = b.dataset.v === '1', rv = answerEvent(p, e, ok); say = rv ? afterRevive(p) : ok ? e.y : e.x; save(); if (!finishCheck(p)) play(); },
  again: () => { const i = S.cur; open(`<h2>처음부터 다시 키울까요?</h2><p>지금 화분은 정리하고 새싹부터 시작해요. 키운 기록은 정원에 남아요.</p><div class="opts"><button type="button" class="b main" data-act="reset" data-i="${i}">새로 키우기</button>${closeBtn('그대로 두기')}</div>`); },
  reset: b => { const i = +b.dataset.i; S.plants[i] = null; S.cur = null; save(); go(''); pick(i); },
  sheet: () => { const P = PLANTS[cur().el], c = P.care; open(`<h2>${P.n} 진짜 키우는 법</h2><dl><dt>햇빛</dt><dd>${c.sun}</dd><dt>물주기</dt><dd>${c.water}</dd><dt>온도</dt><dd>${c.temp}</dd><dt>반려동물</dt><dd>${c.pet}</dd></dl><p class="note">일반적인 실내 환경 기준이에요. 우리 집 빛과 온도에 맞춰 조절해 주세요.</p><div class="opts">${out(blogOf(P), P.post ? '블로그에서 자세히 보기' : '오행정원사 블로그 가기', 'b main')}${closeBtn()}</div>`); },
  quiz: () => {
    const d = new Date(), i = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % QUIZ.length, [q, o] = QUIZ[i];
    const ord = [0, 1, 2].map(k => (k + i) % 3);
    open(`<h2>오늘의 식물 퀴즈</h2><p>${q}</p><div class="opts">${ord.map(k => `<button type="button" class="b" data-act="qa" data-i="${i}" data-v="${k}">${o[k]}</button>`).join('')}</div>`);
  },
  qa: b => {
    if (S.quiz === today()) return;
    const [, o, why] = QUIZ[+b.dataset.i], ok = b.dataset.v === '0', p = cur();
    S.quiz = today(); p.growth = Math.min(99, p.growth + (ok ? 5 : 2)); save(); play();
    open(`<h2>${ok ? '정답이에요!' : '아쉬워요'}</h2><p>${ok ? '' : `정답: <span class="right">${o[0]}</span><br>`}${why}</p><p>선물로 ${esc(p.name)}${josa(p.name, '이', '가')} ${ok ? 5 : 2}% 자랐어요. 내일 새 문제로 만나요.</p>${closeBtn('화분으로 돌아가기')}`);
  },
  share: async () => {
    const n = S.won.filter(Boolean).length, P = cur() && PLANTS[cur().el], text = P ? `오행 정원에서 ${P.el} 기운의 ${P.n}${josa(P.n, '을', '를')} 다 키웠어요.${n > 1 ? ` 지금까지 ${n}가지 모았어요.` : ''}` : '오행 정원에서 식물을 키우고 있어요.';
    try { if (navigator.share) { await navigator.share({ title: '오행 정원', text, url: GAME }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    copy(text + ' ' + GAME, '자랑할 글과 주소를 복사했어요. 원하는 곳에 붙여넣어 주세요.');
  },
  install: () => install(),
  addnow: async () => { const e = deferred; deferred = null; dlg.close(); if (!e) return; e.prompt(); await e.userChoice; },
  copylink: () => copy(carryURL(), '주소를 복사했어요. 크롬이나 사파리 주소창에 붙여넣어 주세요.'),
  import: () => { S = incoming; incoming = null; save(); dlg.close(); go(S.cur == null ? '' : 'plant'); }
};
function copy(t, msg) {
  const done = ok => open(`<h2>${ok ? '복사했어요' : '주소를 길게 눌러 복사해 주세요'}</h2><p>${ok ? msg : ''}</p>${ok ? '' : `<input id="cp" readonly value="${esc(t)}">`}${closeBtn()}`);
  try { navigator.clipboard.writeText(t).then(() => done(true), () => done(false)); } catch (e) { done(false); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b); });

/* 바탕화면에 추가 */
let deferred = null;
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), AND = /Android/.test(UA);
const INAPP = /NAVER\(inapp|KAKAOTALK|Instagram|FBAN|FBAV|Line\/|DaumApps|; wv\)/i.test(UA);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
if (standalone) document.querySelectorAll('[data-act=install]').forEach(b => { b.hidden = true; });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; });
addEventListener('appinstalled', () => { deferred = null; });
function install() {
  const H = '<h2>바탕화면에 추가</h2>', ol = a => `<ol>${a.map(x => `<li>${x}</li>`).join('')}</ol>`, has = started(S);
  const cp = `<button type="button" class="b" data-act="copylink">주소 복사하기</button>`;
  if (deferred) return open(`${H}<p>누르면 바로 추가돼요. 다음부터는 아이콘으로 열 수 있어요.</p><div class="opts"><button type="button" class="b main" data-act="addnow">바탕화면에 추가</button>${closeBtn('나중에')}</div>`);
  if (INAPP && AND) { const u = carryURL().replace('https://', '');
    return open(`${H}<p>지금은 네이버나 카카오톡 같은 앱 안에서 열려 있어서 바로 추가할 수 없어요. 크롬에서 열면 돼요.${has ? ' 키우던 화분도 함께 옮겨져요.' : ''}</p><div class="opts"><a class="b main" href="intent://${u}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(carryURL())};end">크롬에서 열기</a>${cp}${closeBtn()}</div>`); }
  if (INAPP && IOS) return open(`${H}<p>지금은 네이버나 카카오톡 같은 앱 안에서 열려 있어요. 사파리에서 열어 주세요.</p>${ol(['아래에서 주소를 복사해요.', '사파리를 열고 주소창에 붙여넣어요.', "공유 버튼을 누르고 '홈 화면에 추가'를 골라요."])}<div class="opts"><button type="button" class="b main" data-act="copylink">주소 복사하기</button>${closeBtn()}</div>`);
  if (IOS) return open(`${H}${ol(["화면의 공유 버튼(네모에서 화살표가 올라가는 모양)을 눌러요. 안 보이면 점 세 개(…)를 먼저 눌러 주세요.", "목록을 내려 '홈 화면에 추가'를 골라요.", "오른쪽 위 '추가'를 눌러요."])}<p class="note">아이폰은 홈 화면 아이콘으로 열면 기록이 따로 저장돼요. 아이콘을 먼저 만들고 거기서 키우는 게 좋아요.</p>${closeBtn('확인했어요')}`);
  if (AND) return open(`${H}${ol(["크롬은 오른쪽 위 점 세 개(⋮), 삼성 인터넷은 아래쪽 줄 세 개(≡) 메뉴를 눌러요.", "'홈 화면에 추가'를 골라요. 삼성 인터넷은 '현재 페이지 추가'에서 '홈 화면'을 골라요.", "'추가' 또는 '설치'를 눌러요."])}<div class="opts">${cp}${closeBtn('확인했어요')}</div>`);
  open(`${H}<p>쓰는 브라우저에 맞춰 따라 해 주세요.</p><dl><dt>크롬</dt><dd>오른쪽 위 점 세 개(⋮), '전송, 저장, 공유', '페이지를 앱으로 설치'</dd><dt>엣지</dt><dd>오른쪽 위 점 세 개(…), '앱', '이 사이트를 앱으로 설치'</dd><dt>웨일, 그 밖의 브라우저</dt><dd>창을 조금 줄이고 주소창 왼쪽 아이콘을 바탕화면으로 끌어다 놓아요.</dd><dt>맥 사파리</dt><dd>메뉴 막대의 '파일', 'Dock에 추가'</dd></dl><div class="opts">${cp}${closeBtn('확인했어요')}</div>`);
}

/* 화면 이동과 시작 */
function route() { if (location.hash === '#plant' && cur()) play(); else home(); scrollTo(0, 0); }
function go(h) { if (dlg.open) dlg.close(); if (location.hash.slice(1) === h) route(); else location.hash = h; }
addEventListener('hashchange', route);
let incoming = null;
const s = new URLSearchParams(location.search).get('s');
if (s) {
  try { incoming = unpack(s); } catch (e) { incoming = null; }
  try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* 무시 */ }
  if (incoming && started(incoming)) {
    if (!started(S)) { S = incoming; incoming = null; save(); }
    else if (JSON.stringify(incoming) !== JSON.stringify(S)) setTimeout(() => open(`<h2>옮겨 온 화분이 있어요</h2><p>이 브라우저에도 키우던 화분이 있어요. 옮겨 온 화분으로 바꾸면 여기 있던 화분은 사라져요.</p><div class="opts"><button type="button" class="b main" data-act="import">옮겨 온 화분으로 바꾸기</button>${closeBtn('여기 있던 화분 그대로')}</div>`), 0);
  }
}
route();
if ('serviceWorker' in navigator && /github\.io$|^localhost$/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
