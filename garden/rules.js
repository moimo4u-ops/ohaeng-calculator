// 게임 규칙. 화면과 상관없는 계산만 있어요.
const STEP_DAYS = 3;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const isCold = m => m >= 10 || m <= 2;               // m: 1~12월
const plantDate = p => { const d = new Date(p.y, p.m - 1, p.d); d.setDate(d.getDate() + p.turn * STEP_DAYS); return d; };
const soilState = p => p.dry < .7 - 1e-9 ? 0 : p.dry < 1 - 1e-9 ? 1 : 2;
const isThirsty = (p, P) => p.dry > P.grace;
const stageOf = g => g >= 100 ? 4 : g >= 70 ? 3 : g >= 42 ? 2 : g >= 18 ? 1 : 0;

function newPlant(el, name, now) {
  return { el, name, growth: 4, dry: .5, health: 85, spot: 'inside', leg: 0, turn: 0, deck: [], ev: null,
    waters: 0, good: 0, slips: 0, y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate(), done: 0 };
}
function fixHealth(p) {
  p.health = clamp(p.health, 0, 100);
  if (p.health > 0) return false;
  p.health = 50; p.growth = Math.max(4, p.growth * .75); p.dry = .4; p.slips++;
  return true;                                        // 시들어서 다시 다듬었어요
}
function water(p) {
  const early = soilState(p) === 0;
  p.waters++; p.dry = 0;
  if (early) { p.health -= 15; p.slips++; } else p.health += 4;
  return { early, revived: fixHealth(p) };
}
function step(p, P) {
  const cold = isCold(plantDate(p).getMonth() + 1), before = stageOf(p.growth);
  p.turn++; p.dry += STEP_DAYS / P.interval[cold ? 1 : 0];
  const [speed, mood] = P.light[p.spot], thirsty = isThirsty(p, P);
  p.leg = clamp(p.leg + (speed < .55 && p.spot === 'inside' ? .09 : -.04), 0, 1);
  p.health += thirsty ? -14 + Math.min(0, mood) : mood;
  const revived = fixHealth(p);
  p.growth += 4.4 * speed * (thirsty ? .25 : 1) * (p.health < 40 ? .4 : p.health < 65 ? .75 : 1);
  p.growth = clamp(p.growth, 0, 100);
  return { thirsty, revived, up: stageOf(p.growth) > before };
}
function drawEvent(p, events, rnd = Math.random) {
  if (p.turn < 2 || p.growth >= 100 || rnd() > .36) return null;
  const cold = isCold(plantDate(p).getMonth() + 1), dryNow = soilState(p) === 2;
  const pool = events.filter(e => (!e.el || e.el.includes(p.el)) && (e.cold == null || !!e.cold === cold) && !!(!e.water || dryNow) &&
    !(e.id === 'window' && p.spot === 'inside') && !(e.id === 'spike' && p.growth < 55) && !(e.id === 'coolnight' && p.growth > 55) && !(e.id === 'runner' && p.growth < 70) && !p.deck.includes(e.id));
  if (!pool.length) return null;
  const e = pool[Math.floor(rnd() * pool.length)];
  p.deck.push(e.id); p.ev = e.id;
  return e;
}
function answerEvent(p, e, ok) {
  p.ev = null;
  if (ok) { p.good++; p.health += 6; p.growth = clamp(p.growth + 3, 0, 100); if (e.water) p.dry = 0; }
  else { p.slips++; p.health -= 12; }
  return fixHealth(p);
}
if (typeof module !== 'undefined') module.exports = { newPlant, water, step, drawEvent, answerEvent, soilState, isThirsty, stageOf, plantDate, isCold };
