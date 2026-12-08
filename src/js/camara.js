import { reducedMotion } from './common.js';
import '../css/cfg.css';
import '../css/cam.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const PARTS = [
  { t: 'Panel de poliuretano inyectado', d: 'Muros y techo de panel modular con núcleo de poliuretano inyectado de alta densidad. Aísla, se arma a la medida y se amplía sin rehacer la cámara.', spec: 'ESPESOR SEGÚN RANGO DE TEMPERATURA · POR CONFIRMAR' },
  { t: 'Puerta sanitaria hermética', d: 'Sello hermético y acabado sanitario. Abatible o corrediza según el flujo de su operación.', spec: 'ABATIBLE · CORREDIZA' },
  { t: 'Cortina hawaiana', d: 'Tiras de PVC detrás de la puerta que frenan la entrada de aire caliente cada vez que se abre.', spec: 'OPCIONAL' },
  { t: 'Evaporador', d: 'Va dentro de la cámara: toma el calor del aire y lo recircula frío alrededor del producto.', spec: 'DENTRO DE LA CÁMARA' },
  { t: 'Unidad condensadora', d: 'Fuera de la cámara, en techo, muro o remota: expulsa el calor que el evaporador retiró.', spec: 'TECHO · MURO · REMOTA' },
  { t: 'Piso aislado', d: 'Evita que el frío se escape por el suelo, sobre todo en cámaras de congelación.', spec: 'SEGÚN USO Y CARGA' }
];
const $ = (s) => document.querySelector(s);
let act = 0;
const n2 = (i) => '0' + (i + 1);

$('#cam-list').innerHTML = PARTS.map((p, i) => `<button type="button" data-i="${i}" aria-pressed="false"><span>${n2(i)}</span>${p.t}</button><div class="desc" data-d="${i}" hidden><p>${p.d}</p><p class="mono">${p.spec}</p></div>`).join('');
$('#cam-chips').innerHTML = PARTS.map((p, i) => `<button type="button" data-i="${i}" aria-pressed="false" aria-label="${p.t}">${n2(i)}</button>`).join('');
$('#hotspots').innerHTML = PARTS.map((p, i) => `<button type="button" class="hot" data-i="${i}" aria-pressed="false" aria-label="${p.t}">${n2(i)}</button>`).join('');
document.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b && b.closest('.cam')) select(+b.dataset.i); });
$('#p-prev').addEventListener('click', () => select((act + 5) % 6));
$('#p-next').addEventListener('click', () => select((act + 1) % 6));

function select(i) {
  act = i;
  document.querySelectorAll('.cam [data-i]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === i)));
  document.querySelectorAll('#cam-list .desc').forEach((d) => d.hidden = +d.dataset.d !== i);
  $('#cam-card').innerHTML = `<h2>${PARTS[i].t}</h2><p>${PARTS[i].d}</p><p class="mono">${PARTS[i].spec}</p>`;
  $('#cam-n').textContent = n2(i);
  $('#p-next').textContent = i < 5 ? 'Siguiente: ' + n2(i + 1) : 'Volver a 01';
  scene3d?.highlight(i);
}

// ---------- 3D ----------
const scene3d = (() => {
  const host = $('#cam-canvas');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0xffffff);
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Cámara frigorífica desarmada en seis piezas numeradas');
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  cam.position.set(13, 10, 16);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.enablePan = false; controls.target.set(0, 2.5, 0.6);
  controls.minDistance = 9; controls.maxDistance = 30; controls.maxPolarAngle = 1.4;
  controls.autoRotate = !reducedMotion; controls.autoRotateSpeed = 0.5;
  controls.addEventListener('start', () => controls.autoRotate = false);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9e6f0, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(6, 12, 8); scene.add(sun);
  const grid = new THREE.GridHelper(30, 30, 0xcfe3ef, 0xe4eef5); scene.add(grid);

  const L = 5, W = 3.6, H = 2.5, T = 0.12;
  const mk = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, transparent: true, ...extra });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x1B365D, transparent: true });
  const parts = PARTS.map(() => ({ group: new THREE.Group(), mats: [], explode: new THREE.Vector3(), anchor: new THREE.Vector3() }));
  const box = (pi, w, h, d, color, x, y, z, edges = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mk(color)); m.position.set(x, y, z); m.userData.part = pi;
    parts[pi].group.add(m); parts[pi].mats.push(m.material);
    if (edges) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edgeMat.clone()); e.position.copy(m.position); parts[pi].group.add(e); parts[pi].mats.push(e.material); }
    return m;
  };
  // 0 · paneles (muros + techo) en módulos de 1 m
  for (let x = 0; x < L; x += 1) { box(0, 0.98, H, T, 0xf7fafc, x + 0.5, H / 2, 0); box(0, 0.98, T, W, 0xf7fafc, x + 0.5, H, W / 2); }
  for (let z = 0; z < W; z += 1.2) { const w = Math.min(1.18, W - z); box(0, T, H, w, 0xeef5fa, 0, H / 2, z + w / 2); box(0, T, H, w, 0xeef5fa, L, H / 2, z + w / 2); }
  for (let x = 0; x < L; x += 1) { if (x === 1 || x === 2) continue; box(0, 0.98, H, T, 0xf7fafc, x + 0.5, H / 2, W); }
  box(0, 0.38, H, T, 0xf7fafc, 1.2, H / 2, W); box(0, 0.38, H, T, 0xf7fafc, 2.8, H / 2, W); box(0, 1.18, H - 2.1, T, 0xf7fafc, 2.0, 2.1 + (H - 2.1) / 2, W);
  parts[0].explode.set(0, 0.7, 0); parts[0].anchor.set(L, H * 0.7, W / 2);
  // 1 · puerta
  box(1, 1.2, 2.1, 0.1, 0xffffff, 2.0, 1.05, W + 0.05);
  box(1, 0.06, 0.45, 0.06, 0xb8c4cf, 2.45, 1.05, W + 0.14, false);
  parts[1].explode.set(0, 0.7, 2.2); parts[1].anchor.set(2.0, 2.3, W + 0.1);
  // 2 · cortina
  for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 2.0), mk(0xA0E0EF, { opacity: 0.7, side: THREE.DoubleSide })); s.position.set(1.47 + i * 0.152, 1.0, W - 0.08); s.userData.part = 2; parts[2].group.add(s); parts[2].mats.push(s.material); }
  parts[2].explode.set(0, 0.7, 1.1); parts[2].anchor.set(2.0, 2.15, W - 0.08);
  // 3 · evaporador
  box(3, 1.8, 0.45, 0.6, 0xf2f6f9, 2.5, H - 0.4, 0.45);
  for (let i = 0; i < 2; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 24), mk(0x0e1f36)); f.rotation.x = Math.PI / 2; f.position.set(2.05 + i * 0.9, H - 0.4, 0.77); f.userData.part = 3; parts[3].group.add(f); parts[3].mats.push(f.material); }
  parts[3].explode.set(0, 1.9, 0); parts[3].anchor.set(2.5, H, 0.45);
  // 4 · unidad condensadora (techo)
  box(4, 1.4, 0.8, 1.1, 0x1B365D, 3.7, H + 0.5, 1.4);
  { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 28), mk(0x0e1f36)); f.position.set(3.7, H + 0.92, 1.4); f.userData.part = 4; parts[4].group.add(f); parts[4].mats.push(f.material); }
  parts[4].explode.set(0.4, 2.5, -0.3); parts[4].anchor.set(3.7, H + 1.0, 1.4);
  // 5 · piso aislado
  box(5, L + T, 0.25, W + T, 0xdadde1, L / 2, -0.125, W / 2);
  parts[5].explode.set(0, -0.45, 0); parts[5].anchor.set(L, 0, W);

  const root = new THREE.Group(); root.position.set(-L / 2, 0.7, -W / 2);
  parts.forEach((p) => root.add(p.group)); scene.add(root);

  let explode = 1, explodeTarget = 1, hi = 0;
  const range = $('#explode');
  range.addEventListener('input', () => { explodeTarget = +range.value; controls.autoRotate = false; });
  if (!reducedMotion) { explode = 0; range.value = 0; setTimeout(() => { explodeTarget = 1; range.value = 1; }, 600); }

  function highlight(i) {
    hi = i;
    parts.forEach((p, j) => p.mats.forEach((m) => {
      m.opacity = j === i ? 1 : 0.16;
      if (m.emissive) m.emissive.setHex(j === i ? 0x0a2a4a : 0x000000);
      if (m.isLineBasicMaterial) m.color.setHex(j === i ? 0x005A9C : 0x1B365D);
    }));
  }
  // tocar una pieza en 3D
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => down = [e.clientX, e.clientY]);
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, cam);
    const hit = ray.intersectObjects(root.children, true).find((h) => h.object.userData.part !== undefined);
    if (hit) select(hit.object.userData.part);
  });

  const hots = [...document.querySelectorAll('.hot')];
  function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const fitD = w < 600 ? 24 : 21; if (cam.position.length() < fitD) cam.position.setLength(fitD); }
  new ResizeObserver(resize).observe(host);
  const v = new THREE.Vector3();
  function tick() {
    explode += (explodeTarget - explode) * 0.08;
    parts.forEach((p) => p.group.position.copy(p.explode).multiplyScalar(explode));
    controls.update(); renderer.render(scene, cam);
    const w = host.clientWidth, h = host.clientHeight;
    parts.forEach((p, i) => {
      v.copy(p.anchor).add(p.group.position).add(root.position).project(cam);
      const hx = (v.x + 1) / 2 * w, hy = (1 - v.y) / 2 * h; hots[i].style.left = hx + 'px'; hots[i].style.top = hy + 'px'; hots[i].style.visibility = hx < 16 || hx > w - 16 || hy < 16 || hy > h - 16 ? 'hidden' : 'visible';
    });
    requestAnimationFrame(tick);
  }
  resize(); requestAnimationFrame(tick);
  return { highlight };
})();

select(0);
