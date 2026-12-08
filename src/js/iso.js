// Dibujo isométrico en SVG de una cámara frigorífica (líneas, sin librerías).
const K = 0.866;

export function iso(g) {
  const P = (x, y, z) => [g.ox + (x - y) * g.s * K, g.oy + (x + y) * g.s * 0.5 - z * g.s];
  const f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
  const poly = (pts) => 'M' + pts.map((q) => f(P(q[0], q[1], q[2]))).join(' L') + ' Z';
  const line = (a, b) => 'M' + f(P(...a)) + ' L' + f(P(...b));
  const box = (out, x, y, z, L, W, H, pre) => {
    const x1 = x + L, y1 = y + W, z1 = z + H;
    out.push({ d: poly([[x, y1, z], [x1, y1, z], [x1, y1, z1], [x, y1, z1]]), c: pre + 'l' });
    out.push({ d: poly([[x1, y, z], [x1, y1, z], [x1, y1, z1], [x1, y, z1]]), c: pre + 'r' });
    out.push({ d: poly([[x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1]]), c: pre + 't' });
  };
  return { P, poly, line, box };
}

export function camShapes(g, o) {
  const { poly, line, box } = iso(g);
  const { L, W, H } = o; const out = [];
  for (let x = -1; x <= L + 2; x++) out.push({ d: line([x, -1, 0], [x, W + 1.5, 0]), c: 'grid' });
  for (let y = -1; y <= W + 1.5; y++) out.push({ d: line([-1, y, 0], [L + 2, y, 0]), c: 'grid' });
  out.push({ d: line([0, 0, 0], [L, 0, 0]), c: 'hid' });
  out.push({ d: line([0, 0, 0], [0, W, 0]), c: 'hid' });
  out.push({ d: line([0, 0, 0], [0, 0, H]), c: 'hid' });
  box(out, L * 0.35, 0.1, H - 0.75, L * 0.3, 0.5, 0.45, 'e');
  const pal = [];
  [0.3, W - 1.3].forEach((y) => { for (let x = 0.4; x + 1.0 <= L - 0.3; x += 1.25) pal.push([x, y]); });
  pal.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1])).forEach((p) => box(out, p[0], p[1], 0, 1.0, 1.0, Math.min(1.3, H - 0.8), 'p'));
  box(out, 0, 0, 0, L, W, H, 'f');
  for (let x = 1; x < L; x++) { out.push({ d: line([x, W, 0], [x, W, H]), c: 'seam' }); out.push({ d: line([x, 0, H], [x, W, H]), c: 'seam' }); }
  for (let y = 1; y < W; y++) out.push({ d: line([L, y, 0], [L, y, H]), c: 'seam' });
  const dx = 0.8, dw = o.door === 'corrediza' ? 1.8 : 1.1, dh = Math.min(2.2, H - 0.3);
  if (o.door === 'corrediza') out.push({ d: line([dx - 0.2, W + 0.02, dh + 0.15], [dx + dw * 2, W + 0.02, dh + 0.15]), c: 'seam' });
  out.push({ d: poly([[dx, W + 0.02, 0], [dx + dw, W + 0.02, 0], [dx + dw, W + 0.02, dh], [dx, W + 0.02, dh]]), c: 'door' });
  if (o.unit === 'techo') box(out, L - 2.2, 0.6, H, 1.5, 1.1, 0.75, 'u');
  if (o.unit === 'muro') box(out, L, W * 0.3, H * 0.4, 0.6, 1.4, 0.9, 'u');
  if (o.unit === 'remoto') { out.push({ d: line([L, 0.8, H - 0.4], [L + 1.6, 0.8, H - 0.4]), c: 'hid' }); box(out, L + 1.6, 0.2, 0, 1.2, 1.4, 1.0, 'u'); }
  return out;
}

export function renderSvg(svg, shapes) {
  svg.innerHTML = shapes.map((s) => `<path d="${s.d}" class="${s.c}"/>`).join('');
}

export function mapShapes(g) {
  const { line, box } = iso(g); const out = [];
  for (let x = -6; x <= 14; x++) out.push({ d: line([x, -6, 0], [x, 14, 0]), c: 'grid' });
  for (let y = -6; y <= 14; y++) out.push({ d: line([-6, y, 0], [14, y, 0]), c: 'grid' });
  const blk = (b, pin) => {
    const tmp = []; box(tmp, b[0], b[1], 0, b[2], b[3], b[4], 'm');
    tmp[0].c = 'mf'; tmp[1].c = 'mr'; tmp[2].c = pin ? 'mp' : 'mt'; out.push(...tmp);
  };
  [[0, 0, 2, 1.5, 0.6], [3, 0, 1.5, 1.5, 0.9], [8.5, 0, 2, 2, 0.6], [0, 2.5, 1.5, 2, 0.5], [5, 2.5, 2, 1.5, 0.7], [8, 3, 1.5, 1.5, 0.4], [0, 5.5, 2.5, 1.5, 0.8], [6, 5.5, 1.5, 2, 0.5], [3, 8, 2, 1.5, 0.6], [7, 8.5, 2, 1.5, 0.7]].forEach((b) => blk(b, false));
  blk([2.5, 2.5, 2, 2, 1.3], true);
  return out;
}
