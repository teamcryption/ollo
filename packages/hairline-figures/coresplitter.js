/**
 * Core splitter: a press for drill cores, a bed with a back column and a
 * crossbeam, a ram carrying a wedge blade over a round core laid on the bed,
 * and a long hand lever on a boss at the crossbeam's front. The pointer is the
 * pull: as it nears, the lever swings down and drives the blade into the
 * core, the nearer the deeper, and a crack opens on the core's end; the
 * read-out gives the force. At rest the lever stands raised, its grip bright.
 * The slider is how quickly the press follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value on a spring, from the pointer's distance
 * on the core top's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, fillet, hull, lerp, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const sub = (a, b) => a.map((v, i) => v - b[i]);
const norm = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function tube(P, a, b, r, n = 20) {
  const d = norm(sub(b, a));
  let u = cross(d, [0, 0, 1]); if (Math.hypot(...u) < 1e-3) u = [1, 0, 0]; u = norm(u);
  const v = cross(u, d);
  const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...c.map((x, j) => x + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  return poly(hull(ring(a).concat(ring(b))));
}

const CZ = 16, CR = 8, CL = 26, BZ0 = 34, BZ1 = 19, PV = [0, 24, 63], LEN = 50, A0 = 42, A1 = -14, R = 90;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-30, -28, 0], [30, 28, 0], [30, -28, 0], [-30, 28, 0], [0, 0, 66], [0, 61, 97], [0, 73, 49]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blob = (pts, r = 1.6) => { const h = hull(pts.map((q) => P(...q))); return poly(fillet(h, h.map(() => r))); };
  const [br, bi] = rings(-30, -28, 30, 28, 4, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 8));
  const [fr, fi] = rings(-10, -28, 10, -17, 3, 1);
  put(solid(g), prism(P, front, fr, fi, 8, 58));
  // ram and blade behind the core, so the core hides the cut
  const ram = solid(g);
  const blade = mk("path", { class: "sil" }, g);
  const corePts = [];
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; for (const x of [-CL, CL]) corePts.push([x, CR * Math.cos(a), CZ + CR * Math.sin(a)]); }
  mk("path", { class: "sil", d: blob(corePts, 0.5) }, g);
  const endRing = [];
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; endRing.push(P(CL, CR * Math.cos(a), CZ + CR * Math.sin(a))); }
  mk("path", { class: "nf", d: poly(endRing) }, g);
  const crack = mk("path", { class: "nf lo" }, g);
  const [cr, ci] = rings(-9, -28, 9, 22, 3, 1);
  put(solid(g), prism(P, front, cr, ci, 58, 66));
  mk("path", { class: "sil", d: tube(P, [-5, PV[1], PV[2]], [5, PV[1], PV[2]], 4.2) }, g);
  const lever = mk("path", { class: "sil" }, g), grip = mk("path", { class: "sil" }, g);

  const sp = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const zb = lerp(BZ0, BZ1, t), a = rad(lerp(A0, A1, t));
    put(ram, prism(P, front, circ(3.5, 24), circ(2.5, 24), zb + 14, 58));
    const bp = [];
    for (const x of [-20, 20]) for (const [y, z] of [[-2.6, 14], [2.6, 14], [2.6, 5], [0, 0], [-2.6, 5]]) bp.push([x, y, zb + z]);
    blade.setAttribute("d", blob(bp));
    const at = (l) => [PV[0], PV[1] + l * Math.cos(a), PV[2] + l * Math.sin(a)];
    lever.setAttribute("d", tube(P, PV, at(LEN), 1.9));
    grip.setAttribute("d", tube(P, at(LEN * 0.72), at(LEN), 3.2));
    const depth = Math.max(0, CZ + CR - zb) * 2.4;
    crack.setAttribute("d", depth > 0.2 ? seg(P(CL, 0, CZ + CR), P(CL, 0, CZ + CR - Math.min(2 * CR, depth))) : "");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    grip.classList.toggle("hi", !over);
    blade.classList.toggle("hi", over);
    read.textContent = over ? Math.round(sp.t * 60) + " kN" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], CZ + CR), d = Math.hypot(x, y);
      over = d < R;
      sp.t = over ? clamp((R - d) / (R * 0.6), 0, 1) : 0;
      retarget();
    },
    leave: () => { over = false; sp.t = 0; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "coresplitter",
  means: "A core splitter: the long lever pulls down and drives the wedge blade into the drill core as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[170, 150], [212, 166], [250, 186], null],
  mount,
});
