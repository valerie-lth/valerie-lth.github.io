const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function fit(cv) {                                   // canvas sized to its CSS box; returns a context in CSS pixels
  const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, w, h];
}

/* ---------- navigation ---------- */
{
  const links = [...document.querySelectorAll('nav a')], secs = links.map(a => document.querySelector(a.hash));
  const mark = () => {
    let k = 0; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .35) k = i; });
    if (innerHeight + scrollY > document.body.scrollHeight - 4) k = secs.length - 1;
    links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    document.body.classList.toggle('scrolled', scrollY > 160);
  };
  addEventListener('scroll', mark, { passive: true }); mark();
}

/* ---------- theorem demo ---------- */
{
  const S = window.TheoremSim, R = 3.05, RAD = 0.59, SECONDS = 7;
  const n = 560, tile = document.createElement('canvas'); tile.width = tile.height = n;
  {                                                  // the fixed loss f0, drawn once; a task change only rotates it
    const g = tile.getContext('2d'), im = g.createImageData(n, n), stops = [[238, 240, 249], [142, 153, 216], [48, 45, 112]];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const v = -S.f0((i / n * 2 - 1) * R, -(j / n * 2 - 1) * R) * 12, k = Math.floor(v), e = v - k;
      const t = Math.min(1, (k + Math.max(0, (e - .93) / .07)) / 12), a = t < .5 ? 0 : 1, u = t * 2 - a, o = (j * n + i) * 4;
      for (let c = 0; c < 3; c++) im.data[o + c] = stops[a][c] + (stops[a + 1][c] - stops[a][c]) * u;
      im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }
  const start = S.minimizer0(), slider = $('steps');
  const one = S.run(1); let many = S.run(+slider.value), at = 1, raf = 0;
  function draw(cv, sim, p) {
    const [g, w] = fit(cv), c = w / 2, k = (c - 2) / R, X = x => c + x * k, Y = y => c - y * k;
    const i = Math.round(p * (sim.path.length - 1)), q = sim.path[i];
    g.clearRect(0, 0, w, w); g.save(); g.beginPath(); g.arc(c, c, c - 2, 0, 7); g.clip();
    g.translate(c, c); g.rotate(-q.a); g.drawImage(tile, -(c - 2), -(c - 2), 2 * (c - 2), 2 * (c - 2)); g.restore();
    const mx = start[0] * Math.cos(q.a) - start[1] * Math.sin(q.a), my = start[0] * Math.sin(q.a) + start[1] * Math.cos(q.a);
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.setLineDash([5, 4]); g.beginPath(); g.arc(X(mx), Y(my), RAD * k, 0, 7); g.stroke(); g.setLineDash([]);
    for (const [col, lw] of [['#fff', 6], ['#e8502f', 3]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (let j = 0; j <= i; j++) g.lineTo(X(sim.path[j].x), Y(sim.path[j].y)); g.stroke(); }
    g.fillStyle = '#fff'; g.strokeStyle = '#e8502f'; g.lineWidth = 2; g.beginPath(); g.arc(X(start[0]), Y(start[1]), 4, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#e8502f'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(X(q.x), Y(q.y), 8, 0, 7); g.fill(); g.stroke();
    for (const [col, lw] of [['#fff', 5], ['#17181d', 2.2]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(X(mx) - 7, Y(my)); g.lineTo(X(mx) + 7, Y(my)); g.moveTo(X(mx), Y(my) - 7); g.lineTo(X(mx), Y(my) + 7); g.stroke(); }
  }
  const verdict = s => s.dist < .05 ? `Ends at the new minimizer, loss ${s.loss.toFixed(2)}`.replace('-', '−')
    : `Stuck in another basin, loss ${s.loss.toFixed(2)} against ${s.best.toFixed(2)} at the minimizer`.replaceAll('-', '−');
  const both = () => { draw($('abrupt'), one, at); draw($('gradual'), many, at); };
  const text = () => {
    const N = +slider.value; $('steps-out').textContent = N;
    $('grad-title').textContent = N === 1 ? 'Also one abrupt change' : `${N} small changes`;
    $('cap-abrupt').textContent = verdict(one); $('cap-gradual').textContent = verdict(many);
  };
  const play = () => {
    cancelAnimationFrame(raf); let t0;
    const f = t => { t0 ??= t; at = Math.min(1, (t - t0) / 1000 / SECONDS); both(); if (at < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
  };
  slider.addEventListener('input', () => { cancelAnimationFrame(raf); many = S.run(+slider.value); at = 1; text(); both(); });
  $('play-thm').addEventListener('click', play);
  text(); both(); const ro = new ResizeObserver(both); ro.observe($('abrupt'));
  if (!still) { const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: .7 }); io.observe($('gradual')); }
}

/* ---------- music player ---------- */
{
  const D = window.MUSIC_DEMOS, au = $('audio'), cv = $('roll'), COL = ['#ff8a5c', '#7fb3ff', '#ffd45e', '#7ddcae', '#e39bff', '#f7f4ee'];
  let d, raf = 0, seekTo = 0;
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function draw() {
    const [g, w, h] = fit(cv), now = au.currentTime || seekTo, all = d.tracks.flatMap(t => t.notes.map(x => x[2]));
    const lo = Math.min(...all) - 2, hi = Math.max(...all) + 2, x = t => t / d.seconds * w, nh = h / (hi - lo);
    g.clearRect(0, 0, w, h);
    d.tracks.forEach((t, i) => { for (const [s, len, p] of t.notes) {
      const a = Math.max(0, s), b = Math.min(d.seconds, s + len), on = now >= a && now < b;
      g.globalAlpha = on ? 1 : .55; g.fillStyle = on ? '#fff' : COL[i % COL.length];
      g.beginPath(); g.roundRect(x(a) + .5, h - (p - lo + 1) * nh, Math.max(2, x(b) - x(a) - 1.5), Math.max(3, nh - 1), 2); g.fill();
    } });
    g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(x(now) - 1, 0, 2, h);
    $('time').textContent = `${clock(now)} / ${clock(d.seconds)}`;
  }
  const loop = () => { draw(); if (!au.paused) raf = requestAnimationFrame(loop); };
  const label = () => { $('play-music').textContent = au.paused ? 'Play' : 'Pause'; };
  function pick(k, go) {
    d = D[k]; seekTo = 0; au.pause(); au.src = `assets/audio/${d.id}.mp3`;
    [...$('clips').children].forEach((b, i) => b.setAttribute('aria-pressed', i === k));
    $('req').textContent = d.request; $('det').textContent = d.detail;
    $('src-note').textContent = d.source === 'Score-first composer'
      ? 'Generated by the score-first composer in the repository: rules write the notes, then the SoundFont renderer plays them. It was an earlier version of the compose step and is now kept as a baseline. The current system uses MIDI-LLM.'
      : `Generated by: ${d.source}. Built with Llama. Rendered with GeneralUser GS.`;
    $('track-key').replaceChildren(...d.tracks.map((t, i) => { const li = document.createElement('li'), s = document.createElement('i'), n = document.createElement('span'); s.style.background = COL[i % COL.length]; n.append(s, t.name); li.append(n); return li; }));
    draw(); if (go) start();
  }
  const start = () => au.play().catch(() => { $('time').textContent = 'The browser could not play this clip.'; });
  $('clips').replaceChildren(...D.map((x, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.title; b.onclick = () => pick(i, true); return b; }));
  $('play-music').onclick = () => au.paused ? start() : au.pause();
  au.onplay = () => { label(); cancelAnimationFrame(raf); loop(); }; au.onpause = () => { label(); draw(); };
  au.onloadedmetadata = () => { if (seekTo) au.currentTime = seekTo; };
  cv.onclick = e => { seekTo = e.offsetX / cv.clientWidth * d.seconds; if (au.readyState) au.currentTime = seekTo; else start(); draw(); };
  pick(0); const ro = new ResizeObserver(draw); ro.observe(cv);
}

/* ---------- report splitter: port of clean_txt, findings_sect and impressions_sect in BM-NLP/data_utils.py ---------- */
{
  const clean = t => { t = t.replace(/\s+/g, ' ').replace(/[*_]/g, ''); for (const w of ['Edited', 'Dictat', 'Electronically']) { const i = t.indexOf(w); if (i > -1) t = t.slice(0, i); } return t; };
  const impAt = r => { const f = ['impression', 'opinion', 'summary', 'conclusion', 'interpretation'].map(w => r.toLowerCase().indexOf(w)).filter(i => i > -1); return f.length ? Math.min(...f) : -1; };
  const after = (r, i) => { const s = r.indexOf(' ', i); return s > -1 ? s : i; };
  const run = () => {
    const r = clean($('report').value), f = r.toLowerCase().indexOf('finding'), m = impAt(r), none = 'Section not found';
    $('r-find').textContent = (f < 0 ? '' : r.slice(after(r, f), m > -1 ? m : r.length).trim()) || none;
    $('r-imp').textContent = (m < 0 ? '' : r.slice(after(r, m)).trim()) || none;
  };
  $('report').addEventListener('input', run); run();
}

/* ---------- jumping task: 64x64 frame, agent 5x10, obstacle 9x10, success only when jumping at a gap of 9 ---------- */
{
  const TRAIN = [20, 30, 40].flatMap(x => [10, 20].map(y => [x, y])), PEAK = 16, game = $('game'), map = $('map'), btn = $('jump'), msg = $('jmsg');
  let ox = 30, fl = 10, ax = 0, jumpAt = null, on = false, timer = 0;
  const height = () => { if (jumpAt === null) return 0; const k = ax - jumpAt; return Math.max(0, k <= PEAK ? k : 2 * PEAK - k); };
  const paint = () => {
    const g = game.getContext('2d'), s = 4, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * s, (64 - y - h) * s, w * s, h * s); };
    g.fillStyle = '#111'; g.fillRect(0, 0, 256, 256);
    box(0, fl - 1, 64, 1, '#fff'); box(ox, fl, 9, 10, '#8b8b8b'); box(ax, fl + height(), 5, 10, '#fff');
    if (jumpAt === null) { const gap = ox - ax - 5; if (gap >= 0) { g.fillStyle = '#ffb39f'; g.font = '600 15px Inter, sans-serif'; g.fillText(`gap ${gap}`, 10, 24); } }
  };
  const chart = () => {
    const [g, w, h] = fit(map), a = w / 34, b = h / 41;
    for (let x = 0; x < 34; x++) for (let y = 0; y <= 40; y++) {
      const t = TRAIN.some(q => q[0] === x + 14 && q[1] === y), cur = ox === x + 14 && fl === y;
      g.fillStyle = cur ? '#17181d' : t ? '#c2452d' : '#e4e2dc'; g.fillRect(x * a + .5, h - (y + 1) * b + .5, a - 1, b - 1);
    }
  };
  const stop = t => { on = false; clearInterval(timer); btn.textContent = 'Start'; msg.textContent = t; };
  const set = (x, y) => { stop('Press Start, then jump when the gap is 9 pixels.'); ox = x; fl = y; ax = 0; jumpAt = null; paint(); chart(); };
  const tick = () => {
    ax++; paint();
    const hit = ax + 5 > ox && ax < ox + 9 && height() < 10;
    if (hit) stop(jumpAt === null ? 'You ran into the obstacle.' : `Hit. You jumped at a gap of ${ox - jumpAt - 5}, and only 9 clears it.`);
    else if (ax >= ox + 9 && height() === 0) stop('Cleared. The same gap of 9 works on every layout, which is the relation the agent has to learn.');
  };
  btn.onclick = () => {
    if (!on) { ax = 0; jumpAt = null; on = true; btn.textContent = 'Jump'; msg.textContent = 'Jump when the gap is 9.'; paint(); timer = setInterval(tick, 75); }
    else if (jumpAt === null) jumpAt = ax;
  };
  $('newlay').onclick = () => set(14 + Math.floor(Math.random() * 34), Math.floor(Math.random() * 41));
  map.onclick = e => set(14 + Math.min(33, Math.floor(e.offsetX / map.clientWidth * 34)), 40 - Math.min(40, Math.floor(e.offsetY / map.clientHeight * 41)));
  paint(); chart(); const ro = new ResizeObserver(chart); ro.observe(map);
}
