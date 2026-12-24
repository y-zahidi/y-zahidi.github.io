/* ──────────────────────────────────────────────────────────
 * the wall · a live zellige mosaic behind the banner
 * eight-pointed stars and crosses. attacks travel through the
 * gaps between tiles; five tiles stand for the five published
 * Wazuh rules. move the pointer to finish the loose edge,
 * click to set a tile of your own.
 * canvas 2D, no deps. colours come from the CSS theme.
 * ──────────────────────────────────────────────────────── */
(() => {
  const hero = document.getElementById('top');
  const cv = document.getElementById('wall');
  const now = document.getElementById('wallNow');
  const sub = document.getElementById('wallSub');
  if (!hero || !cv || !cv.getContext) return;
  const ctx = cv.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const RULES = [
    ['100100', 'SSH brute force', 'T1110.001'],
    ['100101', 'Suspicious PowerShell', 'T1059.001'],
    ['100102', 'Port scan', 'T1046'],
    ['100103', 'Protected file changed', 'T1565.001'],
    ['100104', 'Web shell upload', 'T1505.003'],
  ];
  const IN = Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8); // inner radius of the 8-pointed star
  const TAU = Math.PI * 2;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
  const lerp = (a, b, t) => a + (b - a) * t;

  let seed = 1789;
  const rnd = () => { // mulberry32: the same wall on every visit
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ── geometry ── */
  const star = (r, rot = 0) => Array.from({ length: 16 }, (_, k) => {
    const q = k % 2 ? r * IN : r;
    const a = (k * 22.5 + rot) * Math.PI / 180;
    return [q * Math.cos(a), q * Math.sin(a)];
  });
  const cross = (p) => {
    const o = [];
    for (const [sx, sy, a] of [[-1, -1, 0], [-1, 1, 270], [1, 1, 180], [1, -1, 90]]) {
      for (let k = 0; k < 4; k++) {
        const r = k % 2 ? p / 2 * IN : p / 2;
        const t = (a + k * 22.5) * Math.PI / 180;
        o.push([(sx * p / 2 + r * Math.cos(t)) * .94, (sy * p / 2 + r * Math.sin(t)) * .94]);
      }
    }
    return o;
  };

  /* ── glazed tile sprites ── */
  let P = 96, dpr = 1, W = 0, H = 0, x0 = 0, stacked = false;
  let sprites = {}, C = {};
  const poly = (g, pts, fill) => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath(); g.fillStyle = fill; g.fill();
  };
  const bevel = (g, pts, col, k = .87) => { // flat face, rim lit from the top left
    poly(g, pts, col);
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      let nx = b[1] - a[1], ny = a[0] - b[0];
      if (nx * (a[0] + b[0]) + ny * (a[1] + b[1]) < 0) { nx = -nx; ny = -ny; }
      const l = (nx * -.6 + ny * -.8) / Math.hypot(nx, ny);
      poly(g, [a, b, [b[0] * k, b[1] * k], [a[0] * k, a[1] * k]],
        l > 0 ? `rgba(255,255,255,${l * .42})` : `rgba(0,0,0,${-l * .42})`);
    });
  };
  const sprite = (draw) => {
    const c = document.createElement('canvas');
    const s = Math.ceil(P * 1.12 * dpr);
    c.width = c.height = s;
    const g = c.getContext('2d');
    g.translate(s / 2, s / 2); g.scale(dpr, dpr);
    draw(g);
    return c;
  };
  const makeSprites = () => {
    const css = getComputedStyle(document.documentElement);
    const v = (n) => css.getPropertyValue(n).trim();
    C = {
      B: ['--b0', '--b1', '--b2', '--b3'].map(v), G: ['--g0', '--g1', '--g2'].map(v),
      hole: v('--bg'), ivory: v('--glaze'), gold: v('--gold'), red: v('--signal'),
    };
    const tile = (col, core, k = 1) => (g) => {
      bevel(g, star(P * .47 * k), col);
      poly(g, star(P * .285 * k, 22.5), C.hole);
      bevel(g, star(P * .222 * k), core, .8);
    };
    sprites = {};
    C.B.forEach((b, i) => [C.ivory, C.G[1], C.B[3]].forEach((core, j) => { sprites['s' + i + j] = sprite(tile(b, core)); }));
    C.G.concat(C.ivory).forEach((c, i) => { sprites['c' + i] = sprite((g) => bevel(g, cross(P), c, .86)); });
    sprites.gold = sprite(tile(C.gold, C.gold, 1.03));
    sprites.fs = sprite((g) => poly(g, star(P * .47), '#ffefc2'));
    sprites.fc = sprite((g) => poly(g, cross(P), '#ffefc2'));
  };

  /* ── wall layout ── */
  let tiles = [], stars = [], graph = new Map(), targets = [], entries = [];
  const key = (x, y) => Math.round(x + .137) + ',' + Math.round(y + .137);
  const density = (x, y) => (stacked
    ? ease((H - y + P * .1) / (P * 1.2))
    : ease((x - x0 + (y - H / 2) * .14) / Math.min(270, (W - x0) * .5)));

  const build = () => {
    seed = 1789;
    tiles = []; stars = []; graph = new Map(); targets = []; entries = [];
    const nx = Math.ceil(W / P) + 1, ny = Math.ceil(H / P) + 1;
    const ox = (W % P) / 2, oy = (H % P) / 2;
    const link = (a, b) => {
      const ka = key(a[0], a[1]), kb = key(b[0], b[1]);
      const w = Math.hypot(a[0] - b[0], a[1] - b[1]) * (.5 + rnd() * 1.4) * (density(a[0], a[1]) > .7 ? 1 : 14);
      if (!graph.has(ka)) graph.set(ka, { x: a[0], y: a[1], e: [] });
      if (!graph.has(kb)) graph.set(kb, { x: b[0], y: b[1], e: [] });
      graph.get(ka).e.push([kb, w]); graph.get(kb).e.push([ka, w]);
    };
    for (let i = -1; i <= nx; i++) for (let j = -1; j <= ny; j++) {
      const cx = ox + i * P, cy = oy + j * P;
      const S = star(P / 2).map(([x, y]) => [x + cx, y + cy]);
      S.forEach((a, k) => link(a, S[(k + 1) % 16]));
      [['s', cx, cy], ['c', cx + P / 2, cy + P / 2]].forEach(([kind, x, y]) => {
        const d = density(x, y), r = [rnd(), rnd(), rnd(), rnd()];
        if (d <= .015 || x < -P || y < -P || x > W + P || y > H + P) return;
        const shown = d >= 1 || r[0] < d * 1.3;
        const t = {
          kind, x, y, solid: d > .93,
          img: kind === 's' ? 's' + Math.floor(r[2] * 4) + (r[1] < .36 ? 0 : r[1] < .75 ? 1 : 2) : 'c' + (r[2] < .12 ? 3 : Math.floor(r[1] * 3)),
          scale: shown ? .42 + .58 * d : 0, rot: (1 - d) * (r[1] - .5) * 1.4, tilt: (r[3] - .5) * .03,
          phase: r[3] * TAU, delay: r[0] * .5 + (stacked ? 1 - y / H : 1 - x / W) * .9, k: 0, gold: 0, mine: false,
        };
        tiles.push(t);
        if (kind === 's') stars.push(t);
      });
    }
    // five rule tiles, spread out over the solid part of the wall
    const pool = stars.filter((t) => t.solid && t.x > P * .6 && t.x < W - P * .6 && t.y > P * .6 && t.y < H - P * .6);
    while (targets.length < 5 && pool.length) {
      let best = pool[0], score = -1;
      pool.forEach((t) => {
        const s = targets.length ? Math.min(...targets.map((u) => Math.hypot(u.x - t.x, u.y - t.y))) : t.x + t.y;
        if (s > score) { score = s; best = t; }
      });
      targets.push(best); pool.splice(pool.indexOf(best), 1);
    }
    graph.forEach((n, k) => {
      const edge = n.x > W - 6 || n.y < 6 || n.y > H - 6 || (stacked && n.x < 6);
      if (edge && n.x > -P / 2 && n.x < W + P / 2 && density(n.x, n.y) > .9) entries.push(k);
    });
  };

  /* ── shortest way in, through the gaps ── */
  const route = (from, t) => {
    const goal = new Set(star(P / 2).map(([x, y]) => key(x + t.x, y + t.y)));
    const D = new Map([[from, 0]]), prev = new Map(), heap = [[0, from]];
    const push = (n) => {
      let i = heap.push(n) - 1;
      while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ;) {
          let m = i; const l = 2 * i + 1;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
        }
      }
      return top;
    };
    while (heap.length) {
      const [d, u] = pop();
      if (goal.has(u)) {
        const path = [];
        for (let k = u; k; k = prev.get(k)) path.unshift(graph.get(k));
        return path;
      }
      if (d > D.get(u)) continue;
      for (const [v, w] of graph.get(u).e) {
        if (d + w < (D.has(v) ? D.get(v) : Infinity)) { D.set(v, d + w); prev.set(v, u); push([d + w, v]); }
      }
    }
    return null;
  };

  /* ── story: a signal goes in, a tile catches it ── */
  let sig = null, wave = null, turn = 0, wait = 1.6, clock = 0, mine = [], caught = 0;
  const say = (a, b, state) => {
    if (now) { now.textContent = a; now.dataset.state = state; }
    if (sub) sub.textContent = b;
  };
  const light = (id) => document.querySelectorAll('.rule-tile').forEach((el) => el.classList.toggle('lit', el.dataset.rule === id));
  const launch = () => {
    if (!targets.length || !entries.length) { wait = 5; return; }
    const n = turn++ % targets.length;
    const far = entries.filter((k) => { const q = graph.get(k); return Math.hypot(q.x - targets[n].x, q.y - targets[n].y) > P * 1.8; });
    const from = (far.length ? far : entries);
    const path = route(from[Math.floor(Math.random() * from.length)], targets[n]);
    if (!path || path.length < 2) { wait = 1; return; }
    const len = [0];
    for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
    sig = { n, path, len, at: 0, total: len[len.length - 1] };
    light('');
    say('A signal is moving through the gaps', 'Waiting for a rule to catch it', 'run');
  };
  const at = (s, d) => {
    let i = 1;
    while (i < s.len.length - 1 && s.len[i] < d) i++;
    const f = clamp((d - s.len[i - 1]) / (s.len[i] - s.len[i - 1] || 1));
    return [lerp(s.path[i - 1].x, s.path[i].x, f), lerp(s.path[i - 1].y, s.path[i].y, f)];
  };
  const caughtBy = (t, own) => {
    const [id, name, att] = RULES[sig.n];
    t.gold = clock + 3.4;
    wave = { x: t.x, y: t.y, t: clock };
    if (own) {
      caught++;
      say('Caught by the tile you set', caught === 1 ? 'Your first catch' : caught + ' catches so far', 'hit');
    } else {
      say('Caught: ' + name, 'Wazuh rule ' + id + ' · ATT&CK ' + att, 'hit');
      light(id);
    }
    sig = null; wait = 3.4;
  };

  /* ── drawing ── */
  let pointer = null, last = 0, running = false, visible = true;
  const blit = (img, x, y, s, r, a) => {
    if (s <= .01 || a <= .01) return;
    ctx.globalAlpha = a;
    const c = Math.cos(r) * s, d = Math.sin(r) * s, z = img.width / dpr;
    ctx.setTransform(c * dpr, d * dpr, -d * dpr, c * dpr, x * dpr, y * dpr);
    ctx.drawImage(img, -z / 2, -z / 2, z, z);
  };
  const draw = (dt) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const t of tiles) {
      const q = pointer ? Math.hypot(pointer.x - t.x, pointer.y - t.y) : 1e9;
      const goal = t.solid || t.mine ? 1 : ease((1 - q / (P * 2.1)) * 1.6);
      t.k += (goal - t.k) * (still ? 1 : Math.min(1, dt * 7));
      const born = still ? 1 : ease((clock - t.delay) / .7);
      const loose = 1 - t.k;
      const x = t.x + Math.sin(clock * .7 + t.phase) * 5 * loose;
      const y = t.y + Math.cos(clock * .55 + t.phase) * 7 * loose - (1 - born) * 26;
      const s = lerp(t.scale, 1, t.k), r = t.rot * loose + t.tilt;
      blit(sprites[t.img], x, y, s, r, born);
      if (t.k > .9 && q < P * 1.7) blit(sprites['f' + t.kind], x, y, s, r, (1 - q / (P * 1.7)) * .22);
      if (wave) {
        const far = Math.hypot(wave.x - t.x, wave.y - t.y) / P;
        const e = clock - wave.t - far * .17;
        if (far > .1 && far < 2.4 && e > 0 && e < 1.3 && t.k > .9) blit(sprites['f' + t.kind], x, y, s, r, Math.max(.1, .62 - far * .24) * (e < .2 ? e / .2 : 1 - (e - .2) / 1.1));
      }
      const g = t.mine ? 1 : clamp(t.gold - clock);
      if (g) blit(sprites.gold, x, y, s, r, g);
    }
    if (sig) {
      const a = Math.max(0, sig.at - P * 1.5), b = Math.min(sig.at, sig.total);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.beginPath(); ctx.moveTo(...at(sig, a));
      sig.path.forEach((n, i) => { if (sig.len[i] > a && sig.len[i] < b) ctx.lineTo(n.x, n.y); });
      ctx.lineTo(...at(sig, b));
      ctx.strokeStyle = C.red; ctx.lineCap = ctx.lineJoin = 'round';
      [[.2, .2], [.2, .12], [1, .06]].forEach(([o, w]) => { ctx.globalAlpha = o; ctx.lineWidth = P * w; ctx.stroke(); });
    }
    ctx.globalAlpha = 1;
  };
  const frame = (ms) => {
    if (!running) return;
    const dt = Math.min(.05, (ms - last) / 1000 || 0);
    last = ms; clock += dt;
    if (sig) {
      sig.at += dt * P * 3.6;
      const [hx, hy] = at(sig, Math.min(sig.at, sig.total));
      const own = sig.at > P && mine.find((t) => t !== targets[sig.n] && Math.hypot(t.x - hx, t.y - hy) < P * .54);
      if (own) caughtBy(own, true);
      else if (sig.at >= sig.total) caughtBy(targets[sig.n], mine.includes(targets[sig.n]));
    } else if ((wait -= dt) <= 0) launch();
    draw(dt);
    requestAnimationFrame(frame);
  };
  const wake = () => {
    const go = visible && !still && W > 0;
    if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    if (!go) running = false;
  };

  /* ── set your own tile ── */
  const place = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  hero.addEventListener('pointermove', (e) => { pointer = e.pointerType === 'mouse' ? place(e) : null; if (still) draw(0); });
  hero.addEventListener('pointerleave', () => { pointer = null; if (still) draw(0); });
  hero.addEventListener('click', (e) => {
    if (e.target.closest('.hero-text')) return;
    const p = place(e);
    let best = null, d = P * .75;
    stars.forEach((t) => { const q = Math.hypot(t.x - p.x, t.y - p.y); if (q < d) { d = q; best = t; } });
    if (!best) return;
    if (best.mine) { best.mine = false; mine.splice(mine.indexOf(best), 1); }
    else {
      best.mine = true; mine.push(best);
      if (mine.length > 5) mine.shift().mine = false;
      wave = { x: best.x, y: best.y, t: clock };
    }
    if (still) draw(0);
  });

  /* ── size, theme, visibility ── */
  const layout = () => {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h || (w === W && h === H)) return;
    W = w; H = h;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    stacked = getComputedStyle(cv).position !== 'absolute';
    P = stacked ? 84 : 98;
    const text = hero.querySelector('.hero-text').getBoundingClientRect();
    x0 = text.right - cv.getBoundingClientRect().left - 8;
    sig = null; wave = null; mine = []; wait = Math.max(wait, .8);
    makeSprites(); build();
    if (still && targets.length) {
      targets[0].gold = 1e9;
      say('Caught: ' + RULES[0][1], 'Wazuh rule 100100 · ATT&CK T1110.001', 'hit');
    }
    draw(1);
    wake();
  };
  new ResizeObserver(layout).observe(cv);
  document.addEventListener('themechange', () => { if (W) { makeSprites(); draw(0); } });
  new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; wake(); }).observe(cv);
  layout();
})();
