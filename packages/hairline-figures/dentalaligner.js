/**
 * Clear aligners: an upper teeth model on its trimmed stone base, twelve
 * teeth round the arch from molar to molar, each wearing the clear tray's
 * thin shell, and the tray's open case standing behind. The pointer picks a
 * tooth: the tray peels off from there, that shell lifting highest and the
 * rest less and less round the arch, staggered from it. At rest the tray is
 * seated, just lifting at the last molar, bright. The slider is the stagger.
 *
 * The pattern: one of many round an arch (riffle); the pick is the tooth
 * whose resting top is nearest the pointer on screen.
 */
const {
  Cam, facing, fit, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Q = Math.SQRT1_2, ZB = 9, FAV = 11;
const HW = [2.8, 2.4, 2.6, 2.6, 2.7, 3.6], HB = [1.6, 1.4, 2.1, 2.5, 2.7, 3.4], TH = [7, 6.4, 8, 6.6, 6.2, 5.6];
const W = (u, v) => [v * Q + u * Q, v * Q - u * Q];

function ringOf(pts) {
  const n = pts.length;
  let cx = 0, cy = 0;
  pts.forEach((p) => { cx += p[0] / n; cy += p[1] / n; });
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    let nu = b[1] - a[1], nv = a[0] - b[0];
    if (nu * (p[0] - cx) + nv * (p[1] - cy) < 0) { nu = -nu; nv = -nv; }
    const m = Math.hypot(nu, nv) || 1;
    return { u: p[0], v: p[1], nu: nu / m, nv: nv / m };
  });
}
function ell(c, a, b, ang, n = 16) {
  const pts = [];
  for (let k = 0; k < n; k++) {
    const t = (k / n) * Math.PI * 2, x = a * Math.cos(t), y = b * Math.sin(t);
    pts.push([c[0] + x * Math.cos(ang) - y * Math.sin(ang), c[1] + x * Math.sin(ang) + y * Math.cos(ang)]);
  }
  return ringOf(pts);
}
function arch() {
  const ph = [0.12];
  for (let k = 1; k < 6; k++) ph.push(ph[k - 1] + (HW[k - 1] + HW[k]) / 22);
  const out = [];
  for (let i = 0; i < 12; i++) {
    const s = i < 6 ? -1 : 1, k = i < 6 ? 5 - i : i - 6, f = s * ph[k];
    const c = W(24 * Math.sin(f), 21 * Math.cos(f));
    const t = W(24 * Math.cos(f), -21 * Math.sin(f)), ang = Math.atan2(t[1], t[0]);
    out.push({ i, s, k, c, ang, v: 21 * Math.cos(f) });
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 4.6);
  fit(C, [W(-32, -14).concat(0), W(32, 28).concat(0), W(-32, -14).concat(34), W(32, 28).concat(ZB + 24)], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const add = (ring, inner, z0, z1) => { const s = solid(g); put(s, prism(P, front, ring, inner, z0, z1)); return s; };

  // the case, open, behind the model: a shallow tray and its lid stood up behind it
  const cc = W(0, -12);
  add(ringOf(ell(cc, 15, 5, Math.PI / 4 - Math.PI / 2, 20).map((p) => [p.u, p.v])), ell(cc, 13.8, 3.8, Math.PI / 4 - Math.PI / 2, 20), 0, 4);
  // the stone base: an oval trimmed flat at the back
  const base = [];
  for (let k = 0; k < 28; k++) { const t = (k / 28) * Math.PI * 2; base.push(W(31 * Math.sin(t), Math.max(-2, 8 + 21 * Math.cos(t)))); }
  const bin = base.map(([x, y]) => { const c = W(0, 9); return [c[0] + (x - c[0]) * 0.95, c[1] + (y - c[1]) * 0.95]; });
  add(ringOf(base), ringOf(bin), 0, ZB);

  const teeth = arch().sort((a, b) => a.v - b.v);
  teeth.forEach((t) => {
    t.tooth = add(ell(t.c, HW[t.k], HB[t.k], t.ang), ell(t.c, HW[t.k] - 0.7, HB[t.k] - 0.6, t.ang), ZB, ZB + TH[t.k]);
    t.shell = solid(g);
    t.ring = ell(t.c, HW[t.k] + 0.6, HB[t.k] + 0.6, t.ang);
    t.inner = ell(t.c, HW[t.k] - 0.2, HB[t.k] - 0.2, t.ang);
    t.z = tween(0);
    t.last = NaN;
  });
  const byI = [];
  teeth.forEach((t) => { byI[t.i] = t; });

  function draw(t, lift) {
    if (lift === t.last) return;
    t.last = lift;
    put(t.shell, prism(P, front, t.ring, t.inner, ZB + TH[t.k] * 0.45 + lift, ZB + TH[t.k] + 0.7 + lift));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    teeth.forEach((t) => { draw(t, tval(t.z, now)); if (!tdone(t.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const tops = byI.map((t) => P(t.c[0], t.c[1], ZB + TH[t.k]));
  function hit([sx, sy]) {
    let best = -1, bd = 20;
    tops.forEach(([x, y], i) => { const d = Math.hypot(x - sx, y - sy); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    byI.forEach((t, i) => {
      const z = a < 0 ? (i === FAV ? 2.4 : 0) : Math.max(3, 14 - Math.abs(i - a) * 1.4);
      tset(t.z, z, now, from < 0 ? 0 : Math.abs(i - from) * stag);
      t.shell.sil.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    const t = byI[a];
    read.textContent = a < 0 ? "rest" : (t.s < 0 ? "UR" : "UL") + (t.k + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "dentalaligner",
  means: "A clear aligner on a teeth model: the tray peels off from the tooth under the pointer, the shells round the arch following.",
  rules: [1, 2, 5, 6],
  range: [0, 30, 60],
  tour: [[94, 173], [214, 206], [306, 173], null],
  mount,
});
