// 수채화 느낌의 식물과 방 그림(SVG). 모두 360 x 360 좌표를 써요. 화분 입구 가운데가 (180, 250)이에요.
const f1 = n => Math.round(n * 10) / 10;
const lerp = (a, b, t) => a + (b - a) * t;
const hexMix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(lerp(v, y[i], clamp(t, 0, 1))).toString(16).padStart(2, '0')).join(''); };
const wob = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };   // 늘 같은 난수

// 잎 하나: 밑동(x,y)에서 각도 a(도, 위쪽이 -90)로 자라며 bend만큼 휘어요. peak는 가장 넓은 곳(0~1).
function leaf(x, y, a, len, w, bend, fill, o = {}) {
  const N = o.n || 9, peak = o.peak || .45, L = [], R = [], M = [];
  let cx = x, cy = y;
  for (let i = 0; i <= N; i++) {
    const t = i / N, ang = (a + bend * t) * Math.PI / 180;
    const u = t < peak ? t / peak * .5 : .5 + (t - peak) / (1 - peak) * .5;
    const ww = w / 2 * Math.pow(Math.sin(Math.PI * clamp(u, .02, 1)), o.pow || .8) + (t < .9 ? (o.base || 0) * (1 - t) : 0);
    L.push([cx + Math.sin(ang) * ww, cy - Math.cos(ang) * ww]); R.push([cx - Math.sin(ang) * ww, cy + Math.cos(ang) * ww]); M.push([cx, cy, ang, ww]);
    cx += Math.cos(ang) * len / N; cy += Math.sin(ang) * len / N;
  }
  const P = a => a.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L'), rev = a => a.slice().reverse();
  const dark = o.dark || hexMix(fill, '#1F3A24', .38);
  const lower = Math.cos(a * Math.PI / 180) >= 0 ? R : L;
  let s = `<path d="M${P(L)}L${P(rev(R))}Z" fill="${fill}" stroke="${dark}" stroke-opacity=".45" stroke-width="${o.sw || .8}" stroke-linejoin="round"/>`;
  if (!o.flat) s += `<path d="M${P(M)}L${P(rev(lower))}Z" fill="${dark}" opacity=".28"/>`;
  if (o.rib) s += `<path d="M${P(M.slice(0, -1))}" fill="none" stroke="${o.rib}" stroke-width="${o.ribw || 1}" stroke-linecap="round" opacity="${o.ribo || .8}"/>`;
  return { s, M, tip: M[N] };
}

const sickly = (c, p) => hexMix(c, '#B79A4B', p.health > 60 ? 0 : (60 - p.health) / 75);

function palm(p, g, dr) {
  const n = 3 + Math.floor(g * 8), out = [];
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, rank = Math.floor((i + 1) / 2) / Math.max(1, Math.floor(n / 2));
    const a = -90 + side * (6 + rank * 48) + (wob(i) - .5) * 8, len = (52 + g * 118) * (1 - rank * .22) * (.9 + wob(i + 9) * .16);
    out.push([rank, a, len, side * (18 + rank * 34 + dr * 62), i]);
  }
  return out.sort((a, b) => b[0] - a[0]).map(([rank, a, len, bend, i]) => {
    const N = 16; let x = 180 + (wob(i + 3) - .5) * 16, y = 252, s = '', d = `M${f1(x)} ${y}`;
    const col = sickly(hexMix('#4E9A4A', wob(i + 5) > .5 ? '#7DB35A' : '#2F7A45', .2 + wob(i + 2) * .5), p);
    for (let k = 0; k < N; k++) {
      const t = k / N, an = a + bend * t * t * 1.6, r = an * Math.PI / 180;
      x += Math.cos(r) * len / N; y += Math.sin(r) * len / N; d += `L${f1(x)} ${f1(y)}`;
      if (t > .24) { const l = len * .3 * Math.sin(Math.PI * (.18 + t * .74)) + 5, w = 3.4 + g * 4.2;
        for (const sd of [-1, 1]) s += leaf(x, y, an + sd * (52 - t * 24), l, w, sd * 6 + dr * 24 * Math.sign(Math.cos(r)), col, { n: 5, flat: sd < 0, sw: .5 }).s; }
    }
    s += leaf(x, y, a + bend * 1.6, len * .16, 4 + g * 3, 0, col, { n: 5, flat: 1 }).s;
    return `<g><path d="${d}" fill="none" stroke="${sickly('#5C8B3F', p)}" stroke-width="${f1(2 + g * 1.4)}" stroke-linecap="round"/>${s}</g>`;
  }).join('') + (p.growth >= 100 ? [[-1, 74], [1, 88]].map(([sd, h], j) => {
    let s = `<path d="M180 250Q${180 + sd * 10} ${250 - h * .6} ${180 + sd * 34} ${250 - h}" fill="none" stroke="#C9A93A" stroke-width="2.4"/>`;
    for (let k = 0; k < 6; k++) { const x0 = 180 + sd * (13 + k * 4), y0 = 250 - h * (.55 + k * .085), x1 = x0 + sd * (15 + k), y1 = y0 - 14 + k * 5;
      s += `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="#D8B93C" stroke-width="1.4"/>`; for (let q = 0; q < 5; q++) s += `<circle cx="${f1(lerp(x0, x1, .3 + q * .17))}" cy="${f1(lerp(y0, y1, .3 + q * .17) - 2)}" r="3" fill="${q % 2 ? '#F4CF45' : '#FFE27A'}" stroke="#A98520" stroke-width=".5"/>`; }
    return s; }).join('') : '');
}

function fittonia(p, g, dr) {
  const n = 5 + Math.floor(g * 25), out = [], pale = p.leg * .5;
  for (let i = 0; i < n; i++) {
    const t = n < 2 ? 0 : i / (n - 1), a = (i * 137.5) * Math.PI / 180, rad = Math.sqrt(t);
    const X = Math.cos(a) * rad, Z = Math.sin(a) * rad, H = (30 + g * 70) * (1 - rad * rad * .75) * (1 - dr * .62) * (1 + p.leg * .25);
    out.push({ x: 180 + X * (24 + g * 74), y: 246 - H - Z * -10 * g + rad * dr * 30 * g, z: Z, X, i, rad });
  }
  out.sort((a, b) => a.z - b.z);
  let st = '', lv = '';
  for (const o of out) {
    st += `<path d="M180 252Q${f1(lerp(180, o.x, .3))} ${f1(o.y + 14)} ${f1(o.x)} ${f1(o.y)}" fill="none" stroke="#9C5A4B" stroke-width="2"/>`;
    const L = (25 + g * 22) * (.85 + wob(o.i) * .3), base = -90 + o.X * 82 + (wob(o.i + 4) - .5) * 30, a = lerp(base, o.X < 0 ? -230 : 50, dr * .75);
    const col = sickly(hexMix('#3C8048', o.z > 0 ? '#6BAE5C' : '#2B6039', .35 + wob(o.i + 7) * .5), p), v = sickly(hexMix('#E8455A', '#D9C7A8', pale), p);
    const q = leaf(o.x, o.y, a, L, L * .74, 8, col, { n: 8, rib: v, ribw: 2.4, ribo: 1, peak: .42 });
    let s = q.s;
    for (const k of [1, 2, 3, 4, 5, 6]) { const [mx, my, an, ww] = q.M[k], nx = q.M[Math.min(8, k + 1)];
      for (const sd of [-1, 1]) { const w2 = nx[3] * .84; s += `<path d="M${f1(mx)} ${f1(my)}L${f1(nx[0] + sd * Math.sin(nx[2]) * w2)} ${f1(nx[1] - sd * Math.cos(nx[2]) * w2)}" stroke="${v}" stroke-width="1.4" stroke-linecap="round"/>`; } }
    lv += s;
  }
  return st + lv;
}

function echeveria(p, g, dr) {
  const R = 34 + g * 66, lift = 8 + p.leg * 52, cx = 180, cy = 242 - lift - g * 14; let s = '';
  s += `<path d="M172 254L174 ${cy}h12L188 254Z" fill="#A9B08A" stroke="#6E7A58" stroke-width="1"/>`;
  if (p.leg > .25) for (let k = 0; k < 4; k++) s += leaf(180, 246 - k * lift / 4.5, k % 2 ? -14 : 194, R * .5, 13, k % 2 ? 24 : -24, sickly('#A8C3A0', p), { n: 6, peak: .65 }).s;
  const rings = 3 + Math.round(g * 3);
  for (let r = 0; r < rings; r++) {
    const t = r / rings, n = Math.max(4, 9 - r), len = R * (1.06 - t * .8) * (1 - dr * .1), ord = [];
    for (let k = 0; k < n; k++) { const a = (k + (r % 2) * .5) / n * 360 + r * 11; ord.push(a); }
    ord.sort((a, b) => Math.sin(a * Math.PI / 180) - Math.sin(b * Math.PI / 180));
    for (const a of ord) {
      const c = Math.cos(a * Math.PI / 180), z = Math.sin(a * Math.PI / 180), sq = .62, up = t * 17 * (.4 + g * .6);
      const px = c * len, py = z * len * sq - 7 - t * 10, L = Math.hypot(px, py), A = Math.atan2(py, px) * 180 / Math.PI;
      const w = len * (.66 + .2 * Math.abs(z)) * (1 - dr * .4) * (1 - p.leg * .25);
      const col = sickly(hexMix(hexMix('#7FAF97', '#C4DDBE', t * .9 + .1), '#5E9179', z < 0 ? .3 : 0), p);
      const q = leaf(cx, cy - up, A, L, w, 0, col, { n: 8, peak: .68, pow: .62, sw: 1.4, dark: '#3C6354' });
      s += q.s + `<circle cx="${f1(q.tip[0])}" cy="${f1(q.tip[1])}" r="${f1(1.6 + len * .03)}" fill="#D9738A" opacity=".85"/>`;
    }
  }
  if (p.growth >= 100) for (const sd of [-1, 1]) {
    s += `<path d="M${180 + sd * 10} ${cy - 24}C${180 + sd * 14} ${cy - 90} ${180 + sd * 34} ${cy - 128} ${180 + sd * 78} ${cy - 116}" fill="none" stroke="#C98A7A" stroke-width="3"/>`;
    for (let k = 0; k < 6; k++) { const x = 180 + sd * (20 + k * 11.5), y = cy - 92 - Math.sin(k / 5 * 2.1) * 30;
      s += `<path d="M${x} ${y}q-8 6-6 18l3-3 3 4 3-4 3 3q2-12-6-18Z" fill="${k % 2 ? '#F08A5B' : '#EE6E6A'}" stroke="#A8443F" stroke-width=".7"/><path d="M${x - 3} ${y + 15}h6" stroke="#FFD561" stroke-width="2"/>`; }
  }
  return s;
}

function bloom(x, y, r, tilt) {
  const pt = (a, l, w, c) => leaf(x, y, a + tilt, l, w, 0, c, { n: 8, peak: .6, pow: .55, dark: '#A9A3B5', flat: 1, sw: .8 }).s;
  return pt(-90, r, r * .72, '#F3F1F4') + pt(38, r * .95, r * .68, '#ECE9EF') + pt(142, r * .95, r * .68, '#ECE9EF') +
    pt(-8, r * 1.12, r * 1.25, '#FFFFFF') + pt(188, r * 1.12, r * 1.25, '#FFFFFF') +
    `<path d="M${x - r * .24} ${y + r * .05}q${r * .24} ${r * .7} ${r * .48} 0q-${r * .24}-${r * .3}-${r * .48} 0Z" fill="#E7A93C"/><circle cx="${x}" cy="${y}" r="${f1(r * .15)}" fill="#C9507A"/>`;
}
function orchid(p, g, dr) {
  let s = '', back = '';
  for (let i = 0; i < 4; i++) back += `<path d="M${168 + i * 8} 252q${(i - 1.5) * 16} -14 ${(i - 1.5) * 26} 14" fill="none" stroke="${p.dry >= 1 ? '#CFD3CB' : '#9DB58C'}" stroke-width="4" stroke-linecap="round"/>`;
  const n = 2 + Math.floor(g * 5.2), ls = [];
  for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, r = Math.floor(i / 2); ls.push([r, sd, i]); }
  const olive = p.leg > .4 ? '#2F5F3C' : '#6E9E57';
  ls.reverse().forEach(([r, sd, i]) => { s += leaf(180 + sd * 4, 250 - r * 4, -90 + sd * (66 - r * 15), (58 + g * 52) * (1 - r * .12), 24 + g * 13, sd * (30 + dr * 46), sickly(hexMix(olive, '#86B36C', r * .3), p), { n: 11, peak: .55, pow: .6, rib: '#3E6B3C', ribo: .5 }).s; });
  if (g > .5) {
    const k = clamp((g - .5) / .45, .15, 1), full = p.growth >= 100, pts = [];
    for (let i = 0; i <= 20; i++) { const t = i / 20 * k; pts.push([186 + 18 * Math.sin(t * 2.2) + 88 * t * t * t, 246 - 236 * t + 74 * t * t * t]); }
    s += `<path d="M${pts.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L')}" fill="none" stroke="#7C9A52" stroke-width="3.4" stroke-linecap="round"/>`;
    if (full) [[20, 8, 13], [18, -17, 16], [16, 16, 19], [14, -20, 21], [11, 17, 22], [9, -21, 21]].forEach(([i, ox, r], j) => { const [x, y] = pts[i]; s += bloom(x + ox, y + (j % 2 ? -3 : 8), r, ox * .5); });
    else if (g > .7) for (let i = 12; i <= 20; i += 2) { const [x, y] = pts[i]; s += `<ellipse cx="${f1(x + (i % 4 ? 6 : -6))}" cy="${f1(y + 3)}" rx="${f1(3 + (g - .7) * 12)}" ry="${f1(4 + (g - .7) * 14)}" fill="#EEF0DC" stroke="#8FA66B"/>`; }
  }
  return back + s;
}

function spiderBits(x, y, n, len, w, spread, p, dr, seed) {
  const out = [];
  for (let i = 0; i < n; i++) { const t = n < 2 ? .5 : i / (n - 1), sd = i % 2 ? 1 : -1, r = Math.ceil(i / 2) / Math.ceil(n / 2); out.push([r, sd, i]); }
  return out.sort((a, b) => b[0] - a[0]).map(([r, sd, i]) => leaf(x + sd * r * w, y, -90 + sd * (4 + r * spread), len * (.82 + wob(i + seed) * .36), w, sd * (34 + r * 82 + dr * 40) * (1 - .1 * wob(i)), sickly(hexMix('#4F9350', '#86B85C', wob(i + seed + 3)), p), { n: 11, peak: .3, pow: .55, flat: i % 3 === 0, rib: hexMix('#F7F4DC', '#8DB97A', p.leg * .8), ribw: w * .34, ribo: .95, sw: .6 }).s).join('');
}
function spider(p, g, dr) {
  let s = '', babies = '';
  if (g > .62) { const full = p.growth >= 100;
    [[-1, 118, 236, 1], [1, 124, 268, 1], [1, 84, 176, .8]].slice(0, full ? 3 : 1).forEach(([sd, dx, y, z], j) => {
      const x = 180 + sd * dx; babies += `<path d="M180 246C${180 + sd * 30} ${120 + j * 14} ${x - sd * 6} ${130 + j * 12} ${x} ${y}" fill="none" stroke="#C9B96A" stroke-width="2.4"/>`;
      if (full) babies += `<path d="M${x - 4} ${y}q-4 10-8 12M${x} ${y}v14M${x + 4} ${y}q3 9 8 11" fill="none" stroke="#E9E2C8" stroke-width="2" stroke-linecap="round"/>` + spiderBits(x, y + 2, 9, 34 * z, 5, 62, p, 0, j * 7) +
        [0, 1].map(k => { const fx = 180 + sd * (dx * .55 + k * 12), fy = 158 + k * 8 + j * 12; return [0, 60, 120, 180, 240, 300].map(a => leaf(fx, fy, a, 7, 4, 0, '#FFFFFF', { n: 4, flat: 1, dark: '#9AA38C', sw: .6 }).s).join('') + `<circle cx="${fx}" cy="${fy}" r="1.8" fill="#F0C24B"/>`; }).join('');
    }); }
  s = spiderBits(180, 252, 9 + Math.floor(g * 25), 62 + g * 86, 6 + g * 4.4, 46, p, dr, 1);
  return s + babies;
}

const POT = [['#7FA872', '#4F7548', '#A9CB9B'], ['#C9523F', '#8E3024', '#E68A72'], ['#E2B23A', '#A97A17', '#F6D879'], ['#FBFAF6', '#BEC3C2', '#FFFFFF'], ['#2E4180', '#18244F', '#6C80BC']];
function potArt(el, dry) {
  const [c, d, l] = POT[el], soil = hexMix('#4A3226', '#B08D68', clamp(dry / 1.1, 0, 1));
  return { back: `<ellipse cx="180" cy="250" rx="62" ry="13" fill="${d}"/><ellipse cx="180" cy="252" rx="55" ry="10" fill="${el === 3 ? hexMix(soil, '#8A5F3C', .35) : soil}"/>`,
    front: `<ellipse cx="184" cy="335" rx="74" ry="10" fill="#3B3A33" opacity=".18"/>
<path d="M118 250C119 262 124 300 134 326Q180 344 226 326C236 300 241 262 242 250Q236 263 180 264T118 250Z" fill="${c}"/>
<path d="M206 262Q236 258 242 250C241 262 236 300 226 326Q212 332 196 334Q210 300 206 262Z" fill="${d}" opacity=".55"/>
<path d="M130 268C132 290 137 306 142 320" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".75"/>
<path d="M118 250Q180 278 242 250" fill="none" stroke="${l}" stroke-width="3" opacity=".8"/>
<path d="M118 250C119 262 124 300 134 326Q180 344 226 326C236 300 241 262 242 250" fill="none" stroke="${d}" stroke-opacity=".5" stroke-width="1.2"/>` };
}
const DRAW = [palm, fittonia, echeveria, orchid, spider];
let artId = 0;
function plantSVG(p, P, o = {}) {
  const g = clamp(p.growth / 100, .04, 1), dr = clamp((p.dry - P.grace * .82) / (P.grace * .5), 0, 1), pot = potArt(p.el, p.dry), id = 'w' + (++artId);
  const flt = `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter>`;
  const box = o.box || '0 0 360 360';
  if (o.flat) return `<svg viewBox="${box}" role="img" aria-label="${P.n}"><defs>${flt}</defs><g filter="url(#${id})">${pot.back}${DRAW[p.el](p, g, dr)}${pot.front}</g></svg>`;
  return `<svg viewBox="${box}" aria-hidden="true">${pot.back}</svg><svg class="sway" viewBox="${box}" role="img" aria-label="${P.n}"><defs>${flt}</defs><g filter="url(#${id})">${DRAW[p.el](p, g, dr)}</g></svg><svg viewBox="${box}" aria-hidden="true">${pot.front}</svg>`;
}

function roomSVG(P, spot, month, cat) {
  const u = 'r' + (++artId);
  const sea = month === 12 || month <= 2 ? 0 : month <= 5 ? 1 : month <= 8 ? 2 : 3;
  const sky = [['#A9C3DA', '#E9F0F4'], ['#A9D3EA', '#F6EDE6'], ['#6FB9E4', '#D5EEF6'], ['#8FBBD6', '#F6E3C4']][sea], hill = ['#F4F7F9', '#A9CB86', '#5E9E57', '#D0813F'][sea], hill2 = ['#DCE6EE', '#C5DDA0', '#86B968', '#E5AE57'][sea];
  const inside = spot === 'inside', [wx, wy, ww, wh] = inside ? [-34, 44, 116, 150] : [34, 14, 292, 262];
  let bits = '';
  for (let i = 0; i < 26; i++) { const x = wx + wob(i) * ww, y = wy + wob(i + 40) * wh * (sea === 0 ? 1 : .8);
    if (sea === 0) bits += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(1.5 + wob(i + 80) * 2.4)}" fill="#fff"/>`;
    else if (sea === 1 && i < 14) bits += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="3.6" ry="2.4" fill="#F5B9C4" transform="rotate(${i * 40} ${f1(x)} ${f1(y)})"/>`;
    else if (sea === 3 && i < 12) bits += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="4.6" ry="2.8" fill="${i % 2 ? '#C9502F' : '#E8A12F'}" transform="rotate(${i * 50} ${f1(x)} ${f1(y)})"/>`; }
  const fr = '#FFFDF6', fd = '#CDBF9F';
  let s = `<rect width="360" height="360" fill="${P.wall}"/><rect width="360" height="360" fill="url(#${u}wl)"/>
<g clip-path="url(#${u}wc)"><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="url(#${u}sk)"/>${sea === 2 || sea === 1 ? `<circle cx="${wx + ww * .8}" cy="${wy + wh * .2}" r="${ww * .08}" fill="#FFF3C4"/>` : ''}
<path d="M${wx} ${wy + wh * .7}Q${wx + ww * .3} ${wy + wh * .5} ${wx + ww * .62} ${wy + wh * .7}T${wx + ww} ${wy + wh * .62}V${wy + wh}H${wx}Z" fill="${hill2}"/><path d="M${wx} ${wy + wh * .84}Q${wx + ww * .4} ${wy + wh * .66} ${wx + ww} ${wy + wh * .86}V${wy + wh}H${wx}Z" fill="${hill}"/>${bits}</g>
<g fill="none"><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" stroke="${fd}" stroke-width="13"/><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" stroke="${fr}" stroke-width="10"/><path d="M${wx + ww / 2} ${wy}V${wy + wh}M${wx} ${wy + wh * .42}H${wx + ww}" stroke="${fd}" stroke-width="7"/><path d="M${wx + ww / 2} ${wy}V${wy + wh}M${wx} ${wy + wh * .42}H${wx + ww}" stroke="${fr}" stroke-width="5"/></g>`;
  if (spot === 'sheer') { for (let k = 0; k < 9; k++) s += `<path d="M${18 + k * 36.5} 6q${k % 2 ? 7 : -5} 130 2 280h37q-9-150 0-280Z" fill="#FFFDF5" opacity="${k % 2 ? .62 : .5}"/>`; s += `<path d="M10 6H350" stroke="#9A7B52" stroke-width="6" stroke-linecap="round"/>`; }
  if (spot === 'sun') s += `<path d="M60 14L176 14 330 330H120ZM210 14L300 14 360 150V330Z" fill="#FFF1B0" opacity=".38"/>`;
  if (inside) s += `<path d="M190 96H336" stroke="#8C6A45" stroke-width="8" stroke-linecap="round"/><path d="M204 92V54h11v38zM217 92V46h14v46zM233 92V58h10v34z" fill="${P.deep}" opacity=".75"/><path d="M246 92l10-37 11 3-9 34z" fill="#B9724C"/><rect x="290" y="52" width="34" height="40" fill="#FFFBF0" stroke="#8C6A45" stroke-width="4"/><circle cx="307" cy="72" r="8" fill="${P.color}" stroke="#8C6A45" stroke-width=".6"/><rect width="360" height="360" fill="#2E2A3C" opacity=".15"/>`;
  s += `<path d="M0 296H360V360H0Z" fill="#C79A66"/><path d="M0 296H360V305H0Z" fill="#E4BE8B"/><path d="M0 324Q120 318 220 326T360 322M0 345Q150 338 360 346" fill="none" stroke="#A67A49" stroke-width="1.2" opacity=".6"/>`;
  if (cat) s += `<g transform="translate(286 226)"><path d="M46 96C70 80 62 44 50 50" fill="none" stroke="#6B6259" stroke-width="9" stroke-linecap="round"/><path d="M4 104C-4 62 8 44 26 42S56 66 50 104Z" fill="#8A8078"/><path d="M4 8L10 -10 22 0H34L44 -10 50 8C54 32 42 44 27 44S0 32 4 8Z" fill="#9A9087"/><path d="M12 -4l6 6-8 3zM43 -4l-6 6 8 3z" fill="#E7B7A9"/><ellipse cx="17" cy="18" rx="5" ry="6" fill="#F3E08A"/><ellipse cx="38" cy="18" rx="5" ry="6" fill="#F3E08A"/><ellipse cx="15" cy="18" rx="2" ry="5" fill="#2B2723"/><ellipse cx="36" cy="18" rx="2" ry="5" fill="#2B2723"/><path d="M24 27h7l-3.5 4z" fill="#D98C86"/><path d="M16 104v-18M36 104v-18" stroke="#6B6259" stroke-width="2"/></g>`;
  return `<svg viewBox="0 0 360 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${u}sk" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient><radialGradient id="${u}wl" cx=".4" cy=".3" r=".9"><stop stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="${P.deep}" stop-opacity=".2"/></radialGradient><clipPath id="${u}wc"><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}"/></clipPath></defs>${s}</svg>`;
}
