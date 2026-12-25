/* ──────────────────────────────────────────────────────────
 * the wall · the earth as a pierced brass lantern
 * light shines through the cut-out shapes that make the land. red
 * countries hold the most blocklisted addresses, from the live
 * feed. canvas 2D, no deps. drag to turn.
 * ──────────────────────────────────────────────────────── */
(() => {
  const hero = document.getElementById('top');
  const cv = document.getElementById('wall');
  const now = document.getElementById('wallNow');
  const sub = document.getElementById('wallSub');
  if (!hero || !cv || !cv.getContext || typeof CTRY === 'undefined') return;
  const ctx = cv.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { sin, cos, sqrt, abs, min, max, floor, round, hypot, PI } = Math;
  const TAU = PI * 2, RAD = PI / 180;
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
  const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
  const noise = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
  const vec = (la, lo) => [cos(la * RAD) * sin(lo * RAD), sin(la * RAD), cos(la * RAD) * cos(lo * RAD)];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  const SHORT = { 'United States': 'USA', 'United Kingdom': 'UK', 'United Arab Emirates': 'UAE', 'Russian Federation': 'Russia', 'Republic of Korea': 'South Korea', 'Democratic Republic of the Congo': 'DR Congo' };
  const FONT = 'Inter,"Segoe UI",system-ui,sans-serif';

  /* ── countries ── */
  const seg = (a, b, c, d) => [[a, b].join(), [c, d].join()].sort().join('|');
  const OPEN = new Set(DASH.map((e) => seg(...e))); // a disputed border, drawn dashed
  const DV = DASH.map((e) => [vec(e[1], e[0]), vec(e[3], e[2])]);
  const LAND = CTRY.map(([name, rank, lo, la, rings], id) => {
    let x0 = 180, x1 = -180, y0 = 90, y1 = -90;
    rings.forEach((r) => { for (let i = 0; i < r.length; i += 2) { x0 = min(x0, r[i]); x1 = max(x1, r[i]); y0 = min(y0, r[i + 1]); y1 = max(y1, r[i + 1]); } });
    const line = rings.map((r) => {
      const o = [], open = (i) => i >= 0 && i + 3 < r.length && OPEN.has(seg(r[i], r[i + 1], r[i + 2], r[i + 3]));
      for (let i = 0; i < r.length; i += 2) {
        const v = vec(r[i + 1], r[i]), cut = open(i - 2);
        if (cut) v.cut = true;
        if (!o.length || cut || open(i) || i > r.length - 3 || dot(v, o[o.length - 1]) < .99992) o.push(v);
      }
      return o;
    });
    const code = NAMES[name];
    return { id, name: SHORT[name] || name, rank, code, v: vec(la, lo), rings, line, box: [x0, x1, y0, y1], area: (x1 - x0) * (y1 - y0), heat: 0 };
  });
  const byArea = [...LAND].sort((a, b) => a.area - b.area); // an enclave wins over the country around it
  const inside = (c, lo, la) => c.rings.some((r) => {
    let k = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if ((r[i + 1] > la) !== (r[j + 1] > la) && lo < (r[j] - r[i]) * (la - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) k = !k;
    }
    return k;
  });
  const countryAt = (v) => {
    const la = Math.asin(clamp(v[1], -1, 1)) / RAD, lo = Math.atan2(v[0], v[2]) / RAD;
    if (la < -60) return null;
    return byArea.find((c) => lo >= c.box[0] && lo <= c.box[1] && la >= c.box[2] && la <= c.box[3] && inside(c, lo, la)) || null;
  };
  const byCode = new Map(LAND.filter((c) => c.code).map((c) => [c.code, c]));
  const morocco = byCode.get('MA'), rabat = vec(34, -6.8);

  /* ── the feed ── */
  let feed = null, sources = [];
  const take = (d) => {
    feed = d; LAND.forEach((c) => { c.heat = 0; c.row = null; });
    const top = d.rows[0][1];
    sources = d.rows.map((row) => { const c = byCode.get(row[0]); if (c) { c.row = row; if (row[1] > 2) c.heat = .3 + .7 * sqrt(row[1] / top); } return c && c.heat ? c : null; }).filter(Boolean);
  };

  /* ── letters spread evenly over the land ── */
  let glyphs = [], count = 0;
  const spread = (n) => {
    glyphs = [];
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * i + 1) / n, r = sqrt(1 - y * y), a = i * 2.399963229728653, v = [r * sin(a), y, r * cos(a)], c = countryAt(v);
      if (!c) continue;
      const l = r || 1;
      glyphs.push({ v, c, e: [v[2] / l, 0, -v[0] / l], s: [v[0] * v[1] / l, -l, v[2] * v[1] / l], p: noise(i + 5) });
    }
  };

  /* ── theme and pre-painted parts ── */
  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0, stacked = false, light = false, C = {}, side = 0, cell = 0;
  let pics = [];
  const paint = () => {
    light = document.documentElement.dataset.theme === 'plaster';
    C = light
      ? { sea0: '#fffaf0', sea1: '#e6d8bb', land: '#1f4a80', dim: '#5d7fa8', hot: '#c22d10', gold: '#a35f00', line: '#8a6a2a', halo: 'rgba(255,250,240,.92)', text: '#12305a', glow: '#d9a441' }
      : { sea0: '#0d2036', sea1: '#050d18', land: '#d9b36a', dim: '#8f7440', hot: '#ff6a45', gold: '#ffd27a', line: '#c79a45', halo: 'rgba(4,11,20,.9)', text: '#fff3d6', glow: '#ffb627' };
    side = max(18, Math.ceil(cell * 2.2 * dpr));
    const petal = (g, n, r, w, rot) => { for (let i = 0; i < n; i++) { const a = rot + i * TAU / n, x = cos(a), y = sin(a); g.moveTo(x * r * .12, y * r * .12); g.quadraticCurveTo(x * r * .55 - y * w, y * r * .55 + x * w, x * r, y * r); g.quadraticCurveTo(x * r * .55 + y * w, y * r * .55 - x * w, x * r * .12, y * r * .12); } };
    const CUTS = [ // the shapes a lantern maker punches through brass
      (g) => { for (let i = 0; i < 16; i++) { const r = i % 2 ? .24 : .4; g.lineTo(r * cos(i * PI / 8), r * sin(i * PI / 8)); } g.closePath(); },
      (g) => petal(g, 4, .43, .2, PI / 4),
      (g) => { g.moveTo(0, -.42); g.quadraticCurveTo(.1, -.1, .32, 0); g.quadraticCurveTo(.1, .1, 0, .42); g.quadraticCurveTo(-.1, .1, -.32, 0); g.quadraticCurveTo(-.1, -.1, 0, -.42); },
      (g) => petal(g, 6, .42, .13, 0),
    ];
    const cuts = (col, core, glow) => CUTS.map((shape) => {
      const c = document.createElement('canvas'); c.width = c.height = side;
      const g = c.getContext('2d'); g.translate(side / 2, side / 2); g.scale(side / 1.5, side / 1.5);
      const q = g.createRadialGradient(0, 0, 0, 0, 0, .74); q.addColorStop(0, glow); q.addColorStop(1, glow.slice(0, 7) + '00'); g.fillStyle = q; g.fillRect(-.75, -.75, 1.5, 1.5);
      const f = g.createRadialGradient(0, 0, 0, 0, 0, .44); f.addColorStop(0, core); f.addColorStop(1, col); g.fillStyle = f; g.beginPath(); shape(g); g.fill(); return c;
    });
    pics = light
      ? [cuts('#2f66a8', '#1b4479', '#2f66a820'), cuts('#d6381a', '#a51f06', '#d6381a40'), cuts('#d98a00', '#8a4f00', '#f5a50f60')]
      : [cuts('#d99a3c', '#ffe2a0', '#ff9a2e38'), cuts('#ff4a26', '#ffc2a0', '#ff3a1a66'), cuts('#ffd76a', '#ffffff', '#ffd27a80')];
  };
  /* ── view ── */
  let lon = 14, lat = 20, vlon = 0, aim = null, c1 = 1, s1 = 0, c2 = 1, s2 = 0;
  const see = (v, k = 1) => {
    const x = v[0] * c1 + v[2] * s1, z = -v[0] * s1 + v[2] * c1;
    return [cx + x * R * k, cy - (v[1] * c2 - z * s2) * R * k, v[1] * s2 + z * c2];
  };
  const back = (x, y) => {
    const a = (x - cx) / R, b = -(y - cy) / R, q = a * a + b * b;
    if (q > 1) return null;
    const z = sqrt(1 - q), Y = b * c2 + z * s2, Z = -b * s2 + z * c2;
    return [a * c1 - Z * s1, Y, a * s1 + Z * c1];
  };

  let clock = 0, wait = 1.2, turn = 0, story = null, hover = null, chosen = null, rings = [];
  const flight = (a, b, f, w, col) => { // a line that leaves the ground, flies and lands
    if (f < 0 || f > 1.4) return;
    const om = Math.acos(clamp(dot(a, b), -1, 1)), so = sin(om) || 1e-3;
    const on = (u) => { const p = sin((1 - u) * om) / so, q = sin(u * om) / so; return see([0, 1, 2].map((i) => a[i] * p + b[i] * q), 1.005 + sin(u * PI) * min(.42, om * .2)); };
    const e = min(1, f), s = max(0, f - .55); if (e <= s) return;
    ctx.strokeStyle = col; ctx.lineCap = 'round';
    let p = on(s);
    for (let i = 1; i <= 22; i++) {
      const q = on(s + (e - s) * i / 22), o = i / 22;
      const hid = (q[2] < 0 && hypot(q[0] - cx, q[1] - cy) < R) || (p[2] < 0 && hypot(p[0] - cx, p[1] - cy) < R);
      if (!hid) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.globalAlpha = o * .22; ctx.lineWidth = w * 4; ctx.stroke(); ctx.globalAlpha = o; ctx.lineWidth = w; ctx.stroke(); }
      p = q;
    }
    ctx.globalAlpha = 1;
    if (f < 1 && p[2] > 0) { ctx.fillStyle = light ? '#7a1500' : '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1], w * 1.1, 0, TAU); ctx.fill(); }
  };
  const ripple = (v, age, col, size) => { // a circle lying on the ground
    if (see(v)[2] < .05) return;
    const l = hypot(v[0], v[2]) || 1, e = [v[2] / l, 0, -v[0] / l], n = [-v[0] * v[1] / l, l, -v[2] * v[1] / l];
    ctx.strokeStyle = col;
    for (const d of [0, .35]) {
      const f = age - d; if (f <= 0 || f >= 1) continue;
      const r = size * ease(f); ctx.beginPath();
      for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, k = see([0, 1, 2].map((j) => v[j] * cos(r) + (e[j] * cos(a) + n[j] * sin(a)) * sin(r))); if (i) ctx.lineTo(k[0], k[1]); else ctx.moveTo(k[0], k[1]); }
      ctx.globalAlpha = 1 - f; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  const draw = () => {
    const ro = -lon * RAD, ti = lat * RAD;
    c1 = cos(ro); s1 = sin(ro); c2 = cos(ti); s2 = sin(ti);
    const show = still ? 1 : ease(clock / 1.4);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    let g = ctx.createRadialGradient(cx, cy, R * .9, cx, cy, R * (stacked ? 1.09 : 1.32));
    g.addColorStop(0, C.glow + (light ? '30' : '38')); g.addColorStop(1, C.glow + '00'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // sea
    g = ctx.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R);
    g.addColorStop(0, C.sea0); g.addColorStop(1, C.sea1); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
    // meridians and parallels
    ctx.beginPath();
    for (let a = -180; a < 180; a += 30) { let on = false; for (let b = -80; b <= 80; b += 8) { const q = see(vec(b, a)); if (q[2] < 0) { on = false; continue; } if (on) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); on = true; } }
    for (const b of [-66.6, -23.4, 0, 23.4, 66.6]) { let on = false; for (let a = -180; a <= 180; a += 6) { const q = see(vec(b, a)); if (q[2] < 0) { on = false; continue; } if (on) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); on = true; } }
    ctx.strokeStyle = C.line; ctx.globalAlpha = .17 * show; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
    // letters
    const m = cell * 1.9 / side * dpr; // each cut keeps its place; only its light flickers
    for (const t of glyphs) {
      const v = t.v, depth = v[1] * s2 + (-v[0] * s1 + v[2] * c1) * c2; if (depth < .07) continue;
      const born = still ? 1 : clamp((clock - .4 - t.p * 1.3) * 2.5); if (!born) continue;
      const lit = t.c === hover || t.c === chosen, hot = t.c.heat;
      const flame = still ? 1 : 1 - (hot ? .3 : .16) * (1 + sin(clock * (hot ? 3.2 : 1.1) + t.p * 40)) / 2;
      const X = (q) => q[0] * c1 + q[2] * s1, Y = (q) => -(q[1] * c2 - (-q[0] * s1 + q[2] * c1) * s2);
      ctx.globalAlpha = born * flame * (lit ? 1 : hot ? .65 + hot * .35 : .8) * clamp(.35 + depth);
      ctx.setTransform(X(t.e) * m, Y(t.e) * m, X(t.s) * m, Y(t.s) * m, (cx + X(v) * R) * dpr, (cy + Y(v) * R) * dpr);
      ctx.drawImage(pics[lit ? 2 : hot ? 1 : 0][t.c.id % 4], -side / 2, -side / 2);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1;
    // coasts and borders
    const trace = (p, c) => { for (const r of c.line) { let on = false; for (const v of r) { const q = see(v); if (q[2] < .03) { on = false; continue; } if (on && !v.cut) p.lineTo(q[0], q[1]); else p.moveTo(q[0], q[1]); on = true; } } };
    const calm = new Path2D(), warm = new Path2D(), pick = new Path2D(), dash = new Path2D();
    for (const c of LAND) trace(c === hover || c === chosen ? pick : c.heat ? warm : calm, c);
    for (const e of DV) { const a = see(e[0]), b = see(e[1]); if (a[2] > .03 && b[2] > .03) { dash.moveTo(a[0], a[1]); dash.lineTo(b[0], b[1]); } }
    ctx.lineJoin = 'round'; ctx.lineWidth = 1; ctx.strokeStyle = C.line; ctx.globalAlpha = .75 * show; ctx.stroke(calm);
    ctx.save(); ctx.setLineDash([3, 3]); ctx.stroke(dash); ctx.restore();
    ctx.strokeStyle = C.hot; ctx.globalAlpha = .95 * show; ctx.lineWidth = 1.3; ctx.stroke(warm);
    ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.stroke(pick); ctx.globalAlpha = 1;
    // edge of the globe
    g = ctx.createRadialGradient(cx - R * .3, cy - R * .35, R * .5, cx, cy, R);
    g.addColorStop(0, 'rgba(3,9,17,0)'); g.addColorStop(1, light ? 'rgba(90,60,10,.26)' : 'rgba(3,9,17,.6)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
    // real sources, read in Rabat
    const w = clamp(R / 170, 1.2, 2);
    if (!still && clock > 2) sources.slice(0, 14).forEach((c, i) => {
      if (c === morocco) return;
      const t = clock / (4.6 + noise(i) * 2.4) + noise(i + 3), f = t - floor(t);
      if (!story || story.c !== c) flight(c.v, rabat, f * 1.55, w * (.6 + c.heat * .6), C.hot);
      ripple(c.v, f * 1.8, C.hot, .03 + c.heat * .08);
    });
    if (story) { const f = (clock - story.t) / 1.8; flight(story.c.v, rabat, f, w * 2, C.gold); ripple(story.c.v, f, C.gold, .15); }
    rings = rings.filter((t) => clock - t < 1.6); rings.forEach((t) => ripple(rabat, (clock - t) / 1.2, C.gold, .16));
    // names
    if (show > .6) {
      const size = stacked ? 12.5 : 14, taken = [];
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const put = (text, x, y, col, px, o = 1, force = false) => {
        ctx.font = `700 ${px}px ${FONT}`;
        const l = ctx.measureText(text).width / 2 + 5;
        if (!force && taken.some((q) => abs(q[0] - x) < q[2] + l && abs(q[1] - y) < px + 6)) return false;
        taken.push([x, y, l]); ctx.globalAlpha = o; ctx.strokeStyle = C.halo; ctx.lineWidth = 4; ctx.strokeText(text, x, y); ctx.fillStyle = col; ctx.fillText(text, x, y); ctx.globalAlpha = 1; return true;
      };
      const h = see(rabat);
      if (h[2] > .06) {
        ctx.fillStyle = C.gold; ctx.strokeStyle = C.halo; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i < 16; i++) { const r = (i % 2 ? .765 : 1) * (stacked ? 6 : 8); ctx.lineTo(h[0] + r * cos(i * PI / 8), h[1] + r * sin(i * PI / 8)); }
        ctx.closePath(); ctx.stroke(); ctx.fill(); put('Rabat', h[0] - (stacked ? 28 : 34), h[1] - 10, C.gold, size + 1, 1, true);
      }
      const main = hover || chosen || (story && story.c);
      if (main && main.name && main !== morocco) {
        const q = see(main.v);
        if (q[2] > .05) { put(main.name, q[0], q[1] - 4, C.gold, size + 5, 1, true); if (main.row) put(`${main.row[1]} of ${feed.sample}`, q[0], q[1] + size + 5, C.text, size, 1, true); }
      }
      for (const c of sources) { const q = see(c.v); if (q[2] > .3 && c !== main && c !== morocco) put(c.name, q[0], q[1], C.text, size, clamp((q[2] - .3) * 5)); }
      for (const c of LAND) { if (!c.name || c.rank > 2 || c.heat || c === main || c === morocco) continue; const q = see(c.v); if (q[2] > .5) put(c.name, q[0], q[1], C.text, size - 2, clamp((q[2] - .5) * 5) * .8); }
    }
  };

  /* ── telling what is on screen ── */
  const say = (a, b, state) => { if (now) { now.textContent = a; now.dataset.state = state; } if (sub) sub.textContent = b; };
  const tell = (c) => {
    if (c === morocco && !c.row) say('Morocco', 'I read the feed from Rabat', 'hit');
    else if (c.row) say(c.name, `${c.row[1]} of ${feed.sample} blocklisted addresses are here`, 'run');
    else say(c.name, `None of the ${feed ? feed.sample : 500} sampled addresses are here`, '');
  };
  const launch = () => {
    const list = sources.filter((c) => c !== morocco); if (!list.length) { wait = 1; return; }
    const front = list.filter((c) => see(c.v)[2] > .3), pool = front.length ? front : list;
    const c = pool[turn++ % pool.length]; story = { c, t: clock }; tell(c);
  };

  let last = 0, running = false, visible = true, drag = null, moved = 0;
  const frame = (ms) => {
    if (!running) return;
    const dt = min(.1, (ms - last) / 1000 || 0); last = ms; clock += dt;
    if (aim) {
      const dl = ((aim.lon - lon + 540) % 360 + 360) % 360 - 180; lon += dl * min(1, dt * 4); lat += (aim.lat - lat) * min(1, dt * 4);
      if (abs(dl) < .4) aim = null;
    } else if (!drag) { lon += vlon + dt * (hover || chosen ? .8 : 3.6); vlon *= .94; lat += (20 - lat) * min(1, dt * .25); }
    if (story && clock - story.t > 2.6) { story = null; chosen = null; wait = 1.4; }
    else if (story && !story.hit && clock - story.t > 1.8) { story.hit = true; rings.push(clock); }
    if (!story && (wait -= dt) <= 0) { chosen = null; if (!hover) launch(); }
    draw();
    requestAnimationFrame(frame);
  };
  const wake = () => {
    const go = visible && !still && W > 0;
    if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    if (!go) running = false;
  };

  /* ── drag and click ── */
  const place = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const under = (e) => { const v = back(...place(e)), c = v && countryAt(v); return c && c.name ? c : null; };
  cv.addEventListener('pointerdown', (e) => { const p = place(e); if (hypot(p[0] - cx, p[1] - cy) > R) return; drag = p; moved = 0; aim = null; vlon = 0; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  cv.addEventListener('pointermove', (e) => {
    const p = place(e);
    if (drag) {
      const k = 57 / R, dx = p[0] - drag[0], dy = p[1] - drag[1];
      moved += abs(dx) + abs(dy); vlon = -dx * k; lon += vlon; lat = clamp(lat + dy * k, -65, 75); drag = p;
    } else if (e.pointerType === 'mouse') { const c = under(e); if (c !== hover) { hover = c; if (c) { story = null; tell(c); wait = 1; } } }
    cv.style.cursor = drag ? 'grabbing' : hover ? 'pointer' : hypot(p[0] - cx, p[1] - cy) < R ? 'grab' : '';
    if (still) draw();
  });
  cv.addEventListener('pointerleave', () => { hover = null; if (still) draw(); });
  cv.addEventListener('pointercancel', () => { drag = null; });
  cv.addEventListener('pointerup', (e) => {
    const click = drag && moved < 7; drag = null;
    const c = click && under(e); if (!c) return;
    chosen = c; vlon = 0; story = null; wait = 5; tell(c);
    if (c.row && c !== morocco && !still) {
      story = { c, t: clock };
      const m = [0, 1, 2].map((i) => c.v[i] + rabat[i]); if (hypot(...m) > .4) aim = { lon: Math.atan2(m[0], m[2]) / RAD, lat: clamp(Math.atan2(m[1], hypot(m[0], m[2])) / RAD * .7, -30, 45) };
    }
    if (still) draw();
  });

  /* ── size, theme, visibility ── */
  const layout = () => {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h || (w === W && h === H)) return;
    W = w; H = h; dpr = min(2, window.devicePixelRatio || 1);
    cv.width = round(W * dpr); cv.height = round(H * dpr);
    stacked = getComputedStyle(cv).position !== 'absolute';
    if (stacked) { cx = W / 2; cy = H / 2; R = min(W * .485, H * .485) / 1.05; } else {
      const x0 = hero.querySelector('.hero-text').getBoundingClientRect().right - cv.getBoundingClientRect().left + 14, x1 = min(W, x0 + 800);
      R = min(H * .485, (x1 - x0) * .49) / 1.05; cx = (x0 + x1) / 2; cy = H / 2;
    }
    R = max(60, R); cell = clamp(R / 25, 7, 14);
    const n = round(4 * PI * (R / cell) ** 2);
    if (abs(n - count) > count * .04) { count = n; spread(n); }
    paint(); draw(); wake();
  };
  const fresh = (d) => { take(d); if (still) { const c = sources.find((s) => s !== morocco); if (c) tell(c); if (W) draw(); } };
  document.addEventListener('feed', (e) => fresh(e.detail));
  if (window.FEED) fresh(window.FEED);
  new ResizeObserver(layout).observe(cv);
  document.addEventListener('themechange', () => { if (W) { paint(); draw(); } });
  new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; wake(); }).observe(cv);
  layout();
})();
