import { WA, reducedMotion } from './common.js';
import '../css/cfg.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { camShapes, renderSvg } from './iso.js';

// ---------- Estado ----------
const S = { uso: 'refri', temp: '4 °C', prod: 'Cárnicos', mode: 'medidas', L: 6, W: 4.5, H: 3, tar: 12, door: 'abatible', curt: false, unit: 'techo', step: 1 };
const TEMPS = { refri: ['0 °C', '2 °C', '4 °C', '8 °C'], cong: ['−18 °C', '−25 °C', '−30 °C', '−40 °C'] };
const UNIT_TXT = { techo: 'En techo', muro: 'En muro', remoto: 'Remota' };
const STEP_NEXT = ['Producto', 'Tamaño', 'Puerta', 'Equipo', 'Cotizar'];

function dims() {
  if (S.mode === 'tarimas') {
    const rows = S.tar <= 16 ? 2 : 4;
    return { L: Math.ceil(S.tar / rows) * 1.25 + 0.5, W: rows === 2 ? 3.8 : 7.2, H: S.H, rows };
  }
  return { L: S.L, W: S.W, H: S.H, rows: S.W >= 7 ? 4 : S.W >= 3.4 ? 2 : 1 };
}
const rowZ = (W, rows) => rows === 4 ? [0.3, 1.4, W - 2.4, W - 1.3] : rows === 2 ? [0.3, W - 1.3] : [0.3];
const pallets = (L, rows) => rows * Math.max(0, Math.floor((L - 0.45) / 1.25));

// ---------- UI ----------
const $ = (s) => document.querySelector(s);
const form = $('#cfg-form');
const fmt = (n) => n.toFixed(1);

function syncUI() {
  const d = dims();
  if (!TEMPS[S.uso].includes(S.temp)) S.temp = TEMPS[S.uso][S.uso === 'refri' ? 2 : 0];
  $('#temps').innerHTML = TEMPS[S.uso].map((t) => `<button type="button" class="opt" data-k="temp" data-v="${t}" aria-pressed="${t === S.temp}">${t}</button>`).join('');
  form.querySelectorAll('.opt[data-k]').forEach((b) => {
    const k = b.dataset.k, v = b.dataset.v;
    if (k === 'curt') b.setAttribute('aria-pressed', String(S.curt));
    else if (k !== 'temp') b.setAttribute('aria-pressed', String(S[k] === v));
  });
  $('#curt-txt').textContent = S.curt ? 'INCLUIDA' : 'OPCIONAL';
  form.querySelectorAll('[data-show]').forEach((el) => el.hidden = el.dataset.show !== S.mode);
  [['L', S.L], ['W', S.W], ['H', S.H], ['tar', S.tar]].forEach(([k, v]) => { $('#r-' + k).value = v; $('#o-' + k).textContent = k === 'tar' ? v : fmt(v) + ' m'; });
  const usoTxt = S.uso === 'refri' ? 'Refrigeración' : 'Congelación';
  $('#b-temp').textContent = usoTxt.toUpperCase() + ' · ' + S.temp;
  $('#b-prod').textContent = S.prod.toUpperCase();
  const vol = d.L * d.W * d.H, pal = pallets(d.L, d.rows);
  $('#stats').innerHTML = [['MEDIDAS', fmt(d.L) + ' × ' + fmt(d.W) + ' m'], ['VOLUMEN', vol.toFixed(1) + ' m³'], ['TARIMAS A PISO', '≈ ' + pal], ['PANEL', 'Por definir']]
    .map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join('');
  const rows = [['Uso', usoTxt + ' · ' + S.temp], ['Producto', S.prod], ['Medidas interiores', `${fmt(d.L)} × ${fmt(d.W)} × ${fmt(d.H)} m`], ['Tarimas a piso (aprox.)', String(pal)],
    ['Puerta', (S.door === 'abatible' ? 'Abatible' : 'Corrediza') + (S.curt ? ' + cortina hawaiana' : '')], ['Unidad condensadora', UNIT_TXT[S.unit]], ['Volumen', vol.toFixed(1) + ' m³']];
  $('#summary').innerHTML = rows.map(([k, v]) => `<li><span>${k}</span><strong>${v}</strong></li>`).join('');
  const txt = 'Hola Mersisa, quiero cotizar esta cámara:\n' + rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  $('#wa').href = `https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;
  form.dataset.summary = txt;
  // asistente móvil
  form.querySelectorAll('.step').forEach((el) => el.classList.toggle('active', +el.dataset.step === S.step));
  form.querySelectorAll('.cfg-progress span').forEach((el, i) => el.classList.toggle('done', i < S.step));
  $('#w-back').style.visibility = S.step > 1 ? 'visible' : 'hidden';
  $('#w-next').textContent = S.step < 6 ? 'Siguiente: ' + STEP_NEXT[S.step - 1] + ' →' : 'Solicitar visita sin costo';
  document.querySelector('.cfg').classList.toggle('compact', S.step === 6);
  view.update(d);
}

form.addEventListener('click', (e) => {
  const b = e.target.closest('.opt[data-k]'); if (!b) return;
  const k = b.dataset.k;
  if (k === 'curt') S.curt = !S.curt; else S[k] = b.dataset.v;
  syncUI();
});
['L', 'W', 'H', 'tar'].forEach((k) => $('#r-' + k).addEventListener('input', (e) => { S[k] = parseFloat(e.target.value); syncUI(); }));
const goStep = (n) => { S.step = Math.min(6, Math.max(1, n)); syncUI(); form.scrollIntoView({ block: 'start', behavior: reducedMotion ? 'auto' : 'smooth' }); };
$('#w-back').addEventListener('click', () => goStep(S.step - 1));
$('#w-next').addEventListener('click', () => { if (S.step < 6) goStep(S.step + 1); else form.requestSubmit(); });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(form);
  const need = ['nombre', 'tel'].filter((n) => !String(f.get(n) || '').trim());
  form.querySelectorAll('.fields input').forEach((i) => i.setAttribute('aria-invalid', String(need.includes(i.name))));
  $('#form-error').hidden = need.length === 0;
  if (need.length) { form.querySelector(`[name="${need[0]}"]`).focus(); return; }
  const who = ['nombre', 'empresa', 'tel', 'email', 'cp'].map((n) => f.get(n) ? `${({ nombre: 'Nombre', empresa: 'Empresa', tel: 'Teléfono', email: 'Correo', cp: 'Ciudad / CP' })[n]}: ${f.get(n)}` : '').filter(Boolean).join('\n');
  const body = form.dataset.summary + '\n\n' + who;
  location.href = `mailto:ventas@mersisa.com?subject=${encodeURIComponent('Solicitud de visita · Configurador web')}&body=${encodeURIComponent(body)}`;
  $('#fields').hidden = true; $('#send-btns').hidden = true; $('#sent').hidden = false; $('#sent').focus();
});

// ---------- Vista 3D ----------
const view = (() => {
  const host = $('#cfg-canvas');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); } catch (e) { renderer = null; }
  if (!renderer || !renderer.getContext()) {
    // Respaldo: dibujo isométrico en SVG
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 760 580'); host.appendChild(svg); $('#cfg-hint').hidden = true;
    return { update: (d) => renderSvg(svg, camShapes({ s: 27, ox: 360, oy: 230 }, { ...d, door: S.door, unit: S.unit })) };
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0xffffff);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('role', 'img');

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.enablePan = false;
  controls.minPolarAngle = 0.25; controls.maxPolarAngle = 1.35;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9e6f0, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(8, 14, 10); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 });
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.12 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const gridHelper = new THREE.GridHelper(40, 40, 0xcfe3ef, 0xe4eef5); gridHelper.position.y = 0.002; scene.add(gridHelper);

  const C = { ink: 0x1B365D, blue: 0x005A9C, sky: 0x60C1E5, ice: 0xA0E0EF };
  const M = {
    wall: new THREE.MeshStandardMaterial({ color: 0xf7fafc, roughness: 0.55, metalness: 0.05 }),
    wallCold: new THREE.MeshStandardMaterial({ color: 0xe6f3fa, roughness: 0.5, metalness: 0.05 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, roughness: 0.2, depthWrite: false }),
    edge: new THREE.LineBasicMaterial({ color: C.ink, transparent: true, opacity: 0.55 }),
    seam: new THREE.LineBasicMaterial({ color: C.ink, transparent: true, opacity: 0.18 }),
    door: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xb8c4cf, roughness: 0.35, metalness: 0.6 }),
    unit: new THREE.MeshStandardMaterial({ color: C.ink, roughness: 0.6 }),
    fan: new THREE.MeshStandardMaterial({ color: 0x0e1f36, roughness: 0.8 }),
    evap: new THREE.MeshStandardMaterial({ color: 0xf2f6f9, roughness: 0.5 }),
    pallet: new THREE.MeshStandardMaterial({ color: C.sky, roughness: 0.7 }),
    palletTop: new THREE.MeshStandardMaterial({ color: C.ice, roughness: 0.7 }),
    base: new THREE.MeshStandardMaterial({ color: 0x8aa2b8, roughness: 0.9 }),
    curt: new THREE.MeshStandardMaterial({ color: C.ice, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
    pipe: new THREE.MeshStandardMaterial({ color: 0x0e1f36, roughness: 0.6 }),
    floor: new THREE.MeshStandardMaterial({ color: 0xdfe6ec, roughness: 0.9 })
  };
  let group = null;
  const T = 0.1; // espesor de panel (visual)

  const addBox = (g, w, h, d, mat, x, y, z, edges = true, shadow = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; g.add(m);
    if (edges) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), M.edge); e.position.copy(m.position); g.add(e); }
    return m;
  };
  const seamLine = (g, a, b) => { const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]); g.add(new THREE.Line(geo, M.seam)); };

  function build(d) {
    const { L, W, H, rows } = d;
    const g = new THREE.Group();
    const wallMat = S.uso === 'cong' ? M.wallCold : M.wall;
    // piso aislado
    addBox(g, L, 0.12, W, M.floor, L / 2, 0.06, W / 2, true, false);
    // muros: trasero (z=0), izquierdo (x=0), derecho (x=L); frente transparente (z=W); techo transparente
    addBox(g, L, H, T, wallMat, L / 2, H / 2, -T / 2);
    addBox(g, T, H, W, wallMat, -T / 2, H / 2, W / 2);
    addBox(g, T, H, W, wallMat, L + T / 2, H / 2, W / 2);
    const front = addBox(g, L + 2 * T, H, T, M.glass, L / 2, H / 2, W + T / 2, true, false);
    const roof = addBox(g, L + 2 * T, T, W + 2 * T, M.glass, L / 2, H + T / 2, W / 2, true, false);
    front.renderOrder = 2; roof.renderOrder = 2;
    // juntas de panel cada 1 m
    for (let x = 1; x < L; x++) { seamLine(g, [x, 0.12, 0.001], [x, H, 0.001]); seamLine(g, [x, H + T + 0.002, 0], [x, H + T + 0.002, W]); seamLine(g, [x, 0.12, W + T + 0.002], [x, H, W + T + 0.002]); }
    for (let z = 1; z < W; z++) { seamLine(g, [0.001, 0.12, z], [0.001, H, z]); seamLine(g, [L - 0.001, 0.12, z], [L - 0.001, H, z]); }
    // evaporador al fondo, cerca del techo
    const ew = Math.min(L * 0.4, 2.6), ex = L / 2;
    addBox(g, ew, 0.45, 0.55, M.evap, ex, H - 0.4, 0.3);
    const nf = Math.max(1, Math.round(ew / 0.75));
    for (let i = 0; i < nf; i++) {
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 24), M.fan);
      fan.rotation.x = Math.PI / 2; fan.position.set(ex - ew / 2 + (i + 0.5) * (ew / nf), H - 0.4, 0.58); g.add(fan);
    }
    // tarimas
    rowZ(W, rows).forEach((z) => {
      for (let x = 0.4; x + 1.0 <= L - 0.3; x += 1.25) {
        const ph = Math.min(1.4, H - 0.9);
        addBox(g, 1.0, 0.14, 1.2 * 0.83, M.base, x + 0.5, 0.12 + 0.07, z + 0.5, false);
        addBox(g, 0.96, ph, 0.96, M.pallet, x + 0.5, 0.26 + ph / 2, z + 0.5);
        addBox(g, 0.97, 0.02, 0.97, M.palletTop, x + 0.5, 0.26 + ph + 0.01, z + 0.5, false);
      }
    });
    // puerta en el frente
    const dw = S.door === 'corrediza' ? 1.8 : 1.1, dh = Math.min(2.2, H - 0.3), dx = 0.8;
    if (S.door === 'corrediza') {
      addBox(g, dw, dh, 0.08, M.door, dx + dw / 2, 0.12 + dh / 2, W + T + 0.06);
      addBox(g, dw * 2.1, 0.08, 0.1, M.steel, dx + dw, 0.12 + dh + 0.12, W + T + 0.08, false);
    } else {
      addBox(g, dw, dh, 0.08, M.door, dx + dw / 2, 0.12 + dh / 2, W + T + 0.05);
      addBox(g, 0.05, 0.4, 0.06, M.steel, dx + dw - 0.15, 0.12 + dh * 0.5, W + T + 0.12, false);
    }
    // cortina hawaiana: tiras detrás de la puerta
    if (S.curt) {
      const strips = Math.round(dw / 0.18);
      for (let i = 0; i < strips; i++) {
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.16, dh - 0.05), M.curt);
        sm.position.set(dx + 0.09 + i * (dw / strips), 0.12 + dh / 2, W - 0.06); g.add(sm);
      }
    }
    // unidad condensadora
    const unit = (x, y, z, w, h, dd, fanAxis) => {
      addBox(g, w, h, dd, M.unit, x, y, z);
      const f = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, dd) * 0.32, Math.min(w, dd) * 0.32, 0.03, 28), M.fan);
      if (fanAxis === 'y') f.position.set(x, y + h / 2 + 0.02, z);
      else { f.rotation.z = Math.PI / 2; f.position.set(x + w / 2 + 0.02, y, z); }
      g.add(f);
    };
    if (S.unit === 'techo') unit(L - 1.2, H + T + 0.4, 1.2, 1.5, 0.75, 1.1, 'y');
    if (S.unit === 'muro') unit(L + T + 0.32, H * 0.55, W * 0.45, 0.6, 0.9, 1.4, 'x');
    if (S.unit === 'remoto') {
      unit(L + 2.4, 0.5, 0.9, 1.2, 1.0, 1.4, 'y');
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 10), M.pipe);
      pipe.rotation.z = Math.PI / 2; pipe.position.set(L + 1.2, H - 0.35, 0.8); g.add(pipe);
      const down = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, H - 1.35, 10), M.pipe);
      down.position.set(L + 2.3, (H - 0.35 + 1.0) / 2, 0.8); g.add(down);
    }
    g.position.set(-L / 2, 0, -W / 2);
    return g;
  }

  let target = new THREE.Vector3(), radius = 12, firstFit = true;
  const labelEls = { L: $('#d-L'), W: $('#d-W'), H: $('#d-H') };
  let labelPts = {};
  function update(d) {
    if (group) { scene.remove(group); group.traverse((o) => o.geometry && o.geometry.dispose()); }
    group = build(d); scene.add(group);
    const ext = Math.max(d.L + (S.unit === 'remoto' ? 3.2 : 0.8), d.W, d.H * 1.4);
    radius = ext * 1.55 + 3;
    target.set(S.unit === 'remoto' ? 1.2 : 0, d.H * 0.45, 0);
    if (firstFit) { cam.position.set(radius * 0.72, radius * 0.6, radius * 0.95); controls.target.copy(target); firstFit = false; }
    controls.minDistance = radius * 0.45; controls.maxDistance = radius * 2;
    labelPts = { L: new THREE.Vector3(0, 0.05, d.W / 2 + 0.7), W: new THREE.Vector3(d.L / 2 + 0.7, 0.05, 0), H: new THREE.Vector3(d.L / 2 + 0.45, d.H / 2, d.W / 2 + 0.45) };
    labelEls.L.textContent = 'L ' + fmt(d.L) + ' m'; labelEls.W.textContent = 'A ' + fmt(d.W) + ' m'; labelEls.H.textContent = 'H ' + fmt(d.H) + ' m';
    renderer.domElement.setAttribute('aria-label', `Cámara de ${S.uso === 'refri' ? 'refrigeración' : 'congelación'} de ${fmt(d.L)} por ${fmt(d.W)} por ${fmt(d.H)} metros, puerta ${S.door}, unidad condensadora ${UNIT_TXT[S.unit].toLowerCase()}`);
  }
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  const v = new THREE.Vector3();
  function tick() {
    // acercar suavemente el objetivo y la distancia cuando cambian las medidas
    controls.target.lerp(target, 0.08);
    const dist = cam.position.distanceTo(controls.target);
    const want = THREE.MathUtils.clamp(dist, controls.minDistance, controls.maxDistance);
    const desired = radius * (host.clientWidth < 600 ? 1.25 : 1.18);
    if (!controls.userZoomed) { const k = THREE.MathUtils.lerp(dist, desired, 0.06) / dist; cam.position.sub(controls.target).multiplyScalar(k).add(controls.target); }
    else if (want !== dist) cam.position.sub(controls.target).setLength(want).add(controls.target);
    controls.update();
    renderer.render(scene, cam);
    const w = host.clientWidth, h = host.clientHeight, off = host.offsetTop;
    for (const k in labelPts) {
      v.copy(labelPts[k]).project(cam);
      labelEls[k].style.left = ((v.x + 1) / 2 * w) + 'px';
      labelEls[k].style.top = (off + (1 - v.y) / 2 * h) + 'px';
    }
    requestAnimationFrame(tick);
  }
  renderer.domElement.addEventListener('wheel', () => controls.userZoomed = true, { passive: true });
  renderer.domElement.addEventListener('touchstart', (e) => { if (e.touches.length > 1) controls.userZoomed = true; }, { passive: true });
  resize(); requestAnimationFrame(tick);
  return { update };
})();

syncUI();
