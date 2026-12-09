/**
 * Ham stand: a board with a low cradle at one end and a post at the other,
 * a cured leg lying between them, its shank held in a clamp on the post, a
 * flat cutting face sliced into the top of the thick end. The pointer is the
 * carver's side: the leg swivels on its long axis in the clamp to turn the
 * cutting face toward it, further the further to that side. At rest the face
 * looks up and a little toward us, bright. The slider is how far it swivels.
 *
 * The pattern: one continuous value (a spring on the swivel); the hit is on
 * the ground plane, which never moves.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS, clamp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const D = Math.PI / 180, REST = -18, MAX = 70;
const A = [-30, 0, 21], Bp = [34, 0, 37];
const PROF = [[-0.06, 6], [0, 11], [0.12, 14], [0.3, 13], [0.5, 10], [0.7, 6], [0.85, 3.4], [1, 2.8], [1.12, 2.6], [1.18, 3.4]];
const sub = (a, b) => a.map((c, i) => c - b[i]);
const unit = (v) => { const n = Math.hypot(...v); return v.map((c) => c / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const AX = sub(Bp, A), AU = unit(AX), E1 = [0, 1, 0], E2 = unit(cross(AU, E1));

// a point of the leg: s along the axis, t round it, at swivel ph; n is the cut face's normal
function leg(ph) {
  const c = Math.cos(ph * D), s = Math.sin(ph * D);
  const n = E2.map((v, i) => c * v - s * E1[i]), m = cross(AU, n);
  const at = (sa, a, b) => A.map((v, i) => v + sa * AX[i] + a * m[i] + b * n[i]);
  const body = [];
  for (const [sa, r] of PROF) for (let i = 0; i < 20; i++) {
    const t = (i / 20) * Math.PI * 2, b = r * 0.82 * Math.sin(t) - r * 0.18 * (1 - Math.min(1, sa * 1.4));
    body.push(at(sa, r * Math.cos(t), Math.min(b, sa < 0.45 && sa > 0.04 ? r * 0.55 : b)));
  }
  const face = [];
  for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; face.push(at(0.24 + 0.17 * Math.cos(t), 7.4 * Math.sin(t), 13 * 0.55)); }
  return { body, face, n };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = MAX * value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-44, -16, 0], [44, 16, 0], [44, -16, 0], [-44, 16, 0], ...leg(-MAX).body, ...leg(MAX).body, [34, 0, 46]], 200, 166);
  const P = proj(C), front = facing(C), pr = (pts) => pts.map((p) => P(p[0], p[1], p[2]));
  const o = P(0, 0, 0), q = [P(1, 0, 0), P(0, 1, 0), P(0, 0, 1)];
  let V = cross(q.map((p) => p[0] - o[0]), q.map((p) => p[1] - o[1]));
  if (V[2] < 0) V = V.map((c) => -c);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); const sd = solid(g); put(sd, prism(P, front, ri, ii, z0, z1)); return sd; };
  box(-44, -16, 44, 16, 4, 1.6, 0, 4);
  box(-36, -9, -24, 9, 2.5, 1, 4, 11);
  box(30, -5, 38, 5, 2, 1, 4, 31);
  const body = mk("path", { class: "sil" }, g), face = mk("path", { class: "nf" }, g);
  box(29, -5.5, 39, 5.5, 2.5, 1, 31, 41.5);
  box(32, -1.6, 36, 1.6, 1.5, 0.5, 41.5, 46);
  const sp = spring(REST);
  let last = NaN;

  function draw() {
    const ph = sp.x;
    if (Math.abs(ph - last) < 1e-3) return;
    last = ph;
    const L = leg(ph);
    body.setAttribute("d", poly(hull(pr(L.body))));
    const seen = L.n[0] * V[0] + L.n[1] * V[1] + L.n[2] * V[2] > 0;
    face.setAttribute("d", seen ? poly(pr(L.face)) : "");
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(over) {
    const t = over ? -clamp(over[1] / 26, -1, 1) * max : REST;
    sp.t = t;
    face.classList.toggle("hi", !over);
    body.classList.toggle("hi", !!over);
    read.textContent = over ? Math.round(t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); set(Math.abs(x) > 60 || Math.abs(y) > 55 ? null : [x, y]); },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { max = MAX * v; }, destroy: bag.dispose };
}

hairline({
  name: "jamonero",
  means: "A cured leg on a ham stand: it swivels in its clamp to turn the cutting face toward the pointer's side.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.2],
  tour: [[136, 228], [175, 175], [179, 122], null],
  mount,
});
