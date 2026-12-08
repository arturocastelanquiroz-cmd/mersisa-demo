import { reducedMotion } from './common.js';
import { camShapes, renderSvg } from './iso.js';

// Hero y miniaturas
const hero = document.getElementById('hero-svg');
if (hero) renderSvg(hero, camShapes({ s: 44, ox: 290, oy: 250 }, { L: 6, W: 4.5, H: 3, door: 'abatible', unit: 'techo' }));
const minis = { refri: { L: 5, W: 3.5, H: 2.6, door: 'abatible', unit: 'techo' }, cong: { L: 5, W: 3.5, H: 2.6, door: 'corrediza', unit: 'muro' }, farma: { L: 4.5, W: 3.5, H: 2.6, door: 'abatible', unit: 'remoto' } };
document.querySelectorAll('[data-mini]').forEach((svg) => renderSvg(svg, camShapes({ s: 18, ox: 130, oy: 108 }, minis[svg.dataset.mini])));

// Logos: ver todos (móvil)
const more = document.querySelector('.logos-more');
const grid = document.getElementById('logo-grid');
more?.addEventListener('click', () => {
  const all = grid.classList.toggle('all');
  more.setAttribute('aria-expanded', String(all));
  more.textContent = all ? 'Ver menos' : 'Ver los 34 clientes';
});

// Cadena de frío por industria
const IND = [
  { label: 'Cárnica y pesquera', intro: 'El producto llega, se ultracongela en el túnel y se conserva en congelación hasta salir a distribución.', on: [1, 1, 1, 1, 1] },
  { label: 'Farmacéutica', intro: 'Rangos estrechos y producto de alto valor: la antecámara protege la cámara de cada apertura de puerta.', on: [1, 1, 1, 0, 1] },
  { label: 'Logística y última milla', intro: 'Alta rotación: el flujo entre andén, antecámara y cámara define cuánta temperatura se pierde en cada carga.', on: [1, 1, 1, 1, 1] },
  { label: 'Retail y conveniencia', intro: 'Cámaras compactas para tienda: recepción directa y conservación junto al punto de venta.', on: [1, 0, 1, 0, 1] }
];
const ST = [
  { t: 'Recepción', temp: 'ANDÉN', p: 'El producto se revisa y entra sin esperar a la intemperie.', h: 0.6, L: 2.4 },
  { t: 'Antecámara', temp: 'TRANSICIÓN', p: 'Amortigua el aire caliente antes de abrir la cámara.', h: 1.8, L: 1.8 },
  { t: 'Refrigeración', temp: '0 a 10 °C', p: 'Conservación de producto fresco a temperatura controlada.', h: 2.4, L: 2.6 },
  { t: 'Túnel de ultracongelación', temp: 'CONGELACIÓN RÁPIDA', p: 'Baja la temperatura del producto en poco tiempo antes de almacenarlo.', h: 1.6, L: 3.0 },
  { t: 'Embarque', temp: 'SALIDA', p: 'Carga a transporte sin romper la cadena de frío.', h: 0.6, L: 2.4 }
];
const tabsEl = document.getElementById('ind-tabs');
const stagesEl = document.getElementById('stages');
const canvas = document.getElementById('cadena-canvas');
if (tabsEl && canvas) {
  let ind = 0, playing = !reducedMotion, t0 = performance.now(), elapsed = 0, frame = -1;
  tabsEl.innerHTML = IND.map((d, i) => `<button class="tab" type="button" aria-pressed="${i === 0}" data-i="${i}">${d.label}</button>`).join('');
  stagesEl.innerHTML = ST.map((s, i) => `<li data-i="${i}"><div class="top"><span>0${i + 1}</span><span>${s.temp}</span></div><strong>${s.t}</strong><p>${s.p}</p></li>`).join('');
  const intro = document.getElementById('ind-intro');
  const capStep = document.getElementById('cad-step');
  const capTemp = document.getElementById('cad-temp');
  const playBtn = document.getElementById('cad-play');
  const setInd = (i) => {
    ind = i; t0 = performance.now(); elapsed = 0; frame = -1;
    tabsEl.querySelectorAll('.tab').forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    stagesEl.querySelectorAll('li').forEach((li, j) => li.dataset.on = String(!!IND[i].on[j]));
    intro.textContent = IND[i].intro;
    draw(performance.now());
  };
  tabsEl.addEventListener('click', (e) => { const b = e.target.closest('.tab'); if (b) setInd(+b.dataset.i); });
  playBtn.textContent = playing ? 'Pausar' : 'Reproducir';
  playBtn.addEventListener('click', () => { playing = !playing; playBtn.textContent = playing ? 'Pausar' : 'Reproducir'; if (playing) { t0 = performance.now() - elapsed; loop(); } });

  // Geometría: etapas en fila sobre el eje x, pasillo al frente.
  const GAP = 1.4, W = 2.2;
  let x = 0; const geo = ST.map((s) => { const g = { x, L: s.L, W, H: s.h }; x += s.L + GAP; return g; });
  const total = x - GAP;
  const ctx = canvas.getContext('2d');
  const K = 0.866;

  function draw(now) {
    const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(cw * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cw, ch);
    // proyección
    const rx = [], ry = [];
    const raw = (X, Y, Z) => [(X - Y * 1.8) * K, (X * 0.18 + Y) * 0.5 - Z];
    [[0, -1, 0], [total, -1, 0], [0, W + 2.6, 0], [total, W + 2.6, 0], [0, 0, 3], [total, 0, 3]].forEach((p) => { const r = raw(...p); rx.push(r[0]); ry.push(r[1]); });
    const s = Math.min((cw - 40) / (Math.max(...rx) - Math.min(...rx)), (ch - 90) / (Math.max(...ry) - Math.min(...ry)));
    const ox = cw / 2 - s * (Math.max(...rx) + Math.min(...rx)) / 2, oy = (ch + 40) / 2 - s * (Math.max(...ry) + Math.min(...ry)) / 2;
    const P = (X, Y, Z) => { const r = raw(X, Y, Z); return [ox + r[0] * s, oy + r[1] * s]; };
    const path = (pts, fill, stroke, lw = 1, dash) => { ctx.beginPath(); pts.forEach((p, i) => { const q = P(...p); i ? ctx.lineTo(...q) : ctx.moveTo(...q); }); if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); } ctx.setLineDash(dash || []); ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); ctx.setLineDash([]); };
    // piso
    for (let gx = -1; gx <= total + 1; gx += 1) path([[gx, -1, 0], [gx, W + 2, 0]], null, 'rgba(0,90,156,.12)');
    for (let gy = -1; gy <= W + 2; gy += 1) path([[-1, gy, 0], [total + 1, gy, 0]], null, 'rgba(0,90,156,.12)');
    const on = IND[ind].on;
    const act = geo.map((g, i) => i).filter((i) => on[i]);
    // tiempo: 2.2 s por etapa activa (1.4 recorrido + 0.8 pausa)
    if (playing) elapsed = now - t0;
    const SEG = 2200, tt = elapsed % (SEG * act.length);
    const k = Math.floor(tt / SEG), f = (tt % SEG) / SEG;
    const cur = act[k], nxt = act[(k + 1) % act.length];
    const cx = (i) => geo[i].x + geo[i].L / 2;
    // pasillo
    path([[cx(act[0]), W + 0.9, 0], [cx(act[act.length - 1]), W + 0.9, 0]], null, '#A0E0EF', 3);
    // etapas
    geo.forEach((g, i) => {
      const active = !!on[i], now_ = i === cur;
      const top = now_ ? '#A0E0EF' : '#FFFFFF', side1 = now_ ? '#7DCDEA' : '#F4FAFD', side2 = now_ ? '#60C1E5' : '#E4F2F9';
      const st = active ? '#1B365D' : 'rgba(27,54,93,.3)';
      const x0 = g.x, x1 = g.x + g.L, y0 = 0, y1 = g.W, h = g.H;
      if (!active) { path([[x0, y1, 0], [x1, y1, 0], [x1, y1, h], [x0, y1, h]], null, st, 1, [4, 4]); path([[x1, y0, 0], [x1, y1, 0], [x1, y1, h], [x1, y0, h]], null, st, 1, [4, 4]); path([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]], null, st, 1, [4, 4]); }
      else { path([[x0, y1, 0], [x1, y1, 0], [x1, y1, h], [x0, y1, h]], side1, st, 1.2); path([[x1, y0, 0], [x1, y1, 0], [x1, y1, h], [x1, y0, h]], side2, st, 1.2); path([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]], top, st, 1.2); }
      if (active && h > 1) { const d0 = x0 + g.L * 0.3, d1 = x0 + g.L * 0.62; path([[d0, y1, 0], [d1, y1, 0], [d1, y1, Math.min(1.5, h - 0.3)], [d0, y1, Math.min(1.5, h - 0.3)]], '#fff', '#005A9C', 1.4); }
      const lab = P(x0 + g.L / 2, W + 2.1, 0);
      ctx.font = `600 ${cw < 600 ? 11 : 13}px "Inter Tight", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = active ? '#1B365D' : 'rgba(27,54,93,.35)';
      ctx.fillText(cw < 900 ? '0' + (i + 1) : (ST[i].t.length > 14 ? 'Túnel' : ST[i].t), lab[0], lab[1]);
    });
    // tarima en movimiento
    const ease = (u) => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    let px, py;
    const move = f < 0.64 ? ease(f / 0.64) : 1;
    if (k === act.length - 1) { px = cx(cur); py = W + 0.9 + move * 0.9; } else { px = cx(cur) + (cx(nxt) - cx(cur)) * move; py = W + 0.9; }
    if (f >= 0.64 && k !== act.length - 1) { px = cx(nxt); }
    const pw = 0.55, pd = 0.45, ph = 0.6;
    path([[px - pw, py + pd, 0], [px + pw, py + pd, 0], [px + pw, py + pd, ph], [px - pw, py + pd, ph]], '#60C1E5', '#005A9C', 1);
    path([[px + pw, py - pd, 0], [px + pw, py + pd, 0], [px + pw, py + pd, ph], [px + pw, py - pd, ph]], '#3FA9D6', '#005A9C', 1);
    path([[px - pw, py - pd, ph], [px + pw, py - pd, ph], [px + pw, py + pd, ph], [px - pw, py + pd, ph]], '#A0E0EF', '#005A9C', 1);
    const showing = f >= 0.64 && k !== act.length - 1 ? nxt : cur;
    if (frame !== showing + ind * 10) {
      frame = showing + ind * 10;
      stagesEl.querySelectorAll('li').forEach((li, j) => li.classList.toggle('now', j === showing));
      capStep.textContent = '0' + (showing + 1) + ' · ' + ST[showing].t.toUpperCase();
      capTemp.textContent = ST[showing].temp;
    }
  }
  function loop() { draw(performance.now()); if (playing) requestAnimationFrame(loop); }
  new ResizeObserver(() => draw(performance.now())).observe(canvas);
  setInd(0);
  if (playing) loop();
}
