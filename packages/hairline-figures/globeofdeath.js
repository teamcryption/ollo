/**
 * Globe of death: the circus's steel mesh sphere on its stand, a motorcycle
 * riding the inside of the mesh. The pointer is where the rider goes: the
 * bike loops round the globe's upright circle on a spring until it sits
 * under the pointer. At rest it holds the right-hand wall, bright. The
 * slider is how hard the rider throttles (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is the pointer's angle round the globe's fixed centre, never the bike.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 54, CZ = R + 10, REST = -0.3;
const U = [Math.SQRT1_2, -Math.SQRT1_2, 0], V = [0.61, 0.61, 0.5];
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  const ext = [[0, 0, 0], [0, 0, CZ + R]];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([R * Math.cos(a), R * Math.sin(a), CZ]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const S3 = (la, lo) => [R * Math.cos(la) * Math.cos(lo), R * Math.cos(la) * Math.sin(lo), R * Math.sin(la)];
  const lines = [];
  for (const d of [-60, -30, 0, 30, 60]) lines.push((t) => S3((d * Math.PI) / 180, t));
  for (let k = 0; k < 6; k++) { const lo = (k * Math.PI) / 6; lines.push((t) => S3(t, lo)); }
  let back = "", fore = "", sil = [];
  for (const f of lines) {
    for (let i = 0; i < 48; i++) {
      const a = f((i / 48) * Math.PI * 2), b = f(((i + 1) / 48) * Math.PI * 2);
      const m = (a[0] + b[0]) * V[0] + (a[1] + b[1]) * V[1] + (a[2] + b[2]) * V[2];
      const s = seg(P(a[0], a[1], a[2] + CZ), P(b[0], b[1], b[2] + CZ));
      if (m >= 0) fore += s; else back += s;
    }
  }
  for (let i = 0; i <= 12; i++) { const t = -Math.PI / 2 + (i * Math.PI) / 12; sil = sil.concat(ringAt(P, circ(Math.max(0.05, R * Math.cos(t)), 48), CZ + R * Math.sin(t))); }
  const g = mk("g", {}, svg);
  mk("path", { class: "nf lo", d: back }, g);
  put(solid(g), prism(P, front, circ(26, 56), circ(24.4, 56), 0, 4));
  put(solid(g), prism(P, front, circ(7, 28), circ(5.8, 28), 4, 11));
  const bike = mk("path", { class: "nf hi" }, g);
  mk("path", { class: "nf lo", d: fore }, g);
  mk("path", { class: "nf sil", d: poly(hull(sil)) }, g);

  const W = (th, r) => { const c = Math.cos(th) * r, s = Math.sin(th) * r; return [U[0] * c, U[1] * c, s + CZ]; };
  const Q = (p) => P(p[0], p[1], p[2]);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const th = sp.x;
    if (Math.abs(th - drawn) < 1e-4) return;
    drawn = th;
    let d = "";
    const wheels = [th - 0.17, th + 0.17].map((a) => W(a, R - 5.4));
    for (const w of wheels) {
      const ring = [];
      for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2, c = Math.cos(t) * 5; ring.push(Q([w[0] + U[0] * c, w[1] + U[1] * c, w[2] + Math.sin(t) * 5])); }
      d += poly(ring);
    }
    const seat = W(th - 0.05, R - 12), tank = W(th + 0.06, R - 12), bar = W(th + 0.13, R - 17), head = W(th + 0.01, R - 24);
    d += seg(Q(wheels[0]), Q(seat)) + seg(Q(seat), Q(tank)) + seg(Q(tank), Q(wheels[1])) + seg(Q(wheels[1]), Q(bar));
    d += seg(Q(seat), Q(head)) + seg(Q(head), Q(bar)) + poly(Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * Math.PI * 2; return Q([head[0] + U[0] * Math.cos(t) * 2.4, head[1] + U[1] * Math.cos(t) * 2.4, head[2] + Math.sin(t) * 2.4]); }));
    bike.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const c0 = P(0, 0, CZ), eu = P(U[0], U[1], CZ), ez = P(0, 0, CZ + 1);
  const ax = [eu[0] - c0[0], eu[1] - c0[1]], az = [ez[0] - c0[0], ez[1] - c0[1]], det = ax[0] * az[1] - ax[1] * az[0];
  function aim(p) {
    let on = false;
    if (p) {
      const dx = p[0] - c0[0], dy = p[1] - c0[1];
      const a = (dx * az[1] - dy * az[0]) / det, b = (ax[0] * dy - ax[1] * dx) / det, r = Math.hypot(a, b);
      on = r > 6 && r < R + 24;
      if (on) sp.t = sp.t + wrap(Math.atan2(b, a) - sp.t);
    }
    if (!on) sp.t = sp.t + wrap(REST - sp.t);
    const h = (Math.sin(sp.t) + 1) / 2;
    read.textContent = on ? `${(3 + 4 * h).toFixed(1)}k rpm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "globeofdeath",
  means: "A circus globe of death: the motorcycle loops round the inside of the steel mesh sphere to sit under the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 66], [95, 158], [305, 158], null],
  mount,
});
