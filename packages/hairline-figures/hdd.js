/**
 * Directional drill rig: a tracked carrier with a long inclined mast, a rod
 * carriage riding on it, and the drill rod entering the ground at the mast's
 * foot. Under the ground the bore runs down from the entry and bends toward
 * the pointer, its head following on a spring, and the carriage slides down
 * the mast as more rod goes in. At rest the bore curves off to one side, the
 * head bright. The slider is how deep the bore runs.
 *
 * The pattern: a continuous aim (spotlights' spring, on a point); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const EL = 25, A = [4, 18, 30], X0 = 86, X1 = 122, YA = -12, YB = 46, REST = [100, 38];
const D = [Math.cos(rad(EL)), 0, -Math.sin(rad(EL))], LEN = A[2] / Math.sin(rad(EL)), E = [A[0] + D[0] * LEN, A[1], 0];
const norm = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function beam(P, a, d, len, w, h, r, b) {
  const e1 = norm(cross([0, 0, 1], d)), e2 = cross(d, e1);
  const at = (ring, s) => ring.map((q) => { const p = [0, 1, 2].map((j) => a[j] + d[j] * s + e1[j] * q.u + e2[j] * q.v); return P(p[0], p[1], p[2]); });
  const R = rrect(-w / 2, -h / 2, w / 2, h / 2, r, 4), I = rrect(-w / 2 + b, -h / 2 + b, w / 2 - b, h / 2 - b, Math.max(0.3, r - b), 4);
  return { sil: poly(hull(at(R, 0).concat(at(R, len)))), crease: poly(at(I, 0)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let deep = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[0, 0, 0], [56, 36, 0], [0, 36, 0], [A[0], A[1], A[2] + 6], [X1, YA, -22], [X1, YB, -22], [X0, YB, -22], [X1, YA, 0]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  const bore = mk("path", { class: "nf" }, g);
  const ent = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; ent.push(P(E[0] + 5 * Math.cos(a), E[1] + 5 * Math.sin(a), 0)); }
  mk("path", { class: "nf lo", d: poly(ent) }, g);                            // the entry pit
  block(0, 0, 56, 9, 6, 1.5, 0, 11);                                          // far track
  block(4, 8, 52, 28, 3, 1.5, 11, 20);                                        // deck
  block(30, 0, 46, 10, 3, 1.4, 11, 30);                                       // cab, on the far side
  const mast = solid(g);
  put(mast, beam(P, A, D, LEN - 6, 8, 5, 2, 1.1));
  const rod = mk("path", { class: "nf" }, g), carriage = solid(g);
  block(0, 27, 56, 36, 6, 1.5, 0, 11);                                        // near track
  const tread = [];
  for (let x = 10; x <= 46; x += 9) tread.push(seg(P(x, 36, 2), P(x, 36, 9)));
  mk("path", { class: "lo nf", d: tread.join("") }, g);
  const head = mk("circle", { class: "dot", r: 3 }, g);

  const tx = spring(REST[0]), ty = spring(REST[1]), tz = spring(-deep * 0.6);
  let lastKey = "";
  function path(T = [tx.x, ty.x, tz.x]) {
    const c1 = E.map((v, j) => v + D[j] * 26), c2 = [T[0] - 14, T[1], T[2]];
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, u = 1 - t;
      pts.push([0, 1, 2].map((j) => u * u * u * E[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * T[j]));
    }
    return pts;
  }
  function draw() {
    const key = [tx.x, ty.x, tz.x].map((v) => v.toFixed(2)).join();
    if (key === lastKey) return;
    lastKey = key;
    const pts = path();
    bore.setAttribute("d", open(pts.map((p) => P(...p))));
    const [hx, hy] = P(...pts[24]);
    head.setAttribute("cx", hx); head.setAttribute("cy", hy);
    const f = clamp((tx.x - X0) / (X1 - X0), 0, 1), s = 6 + f * (LEN - 34);
    const up = [Math.sin(rad(EL)) * 4.5, 0, Math.cos(rad(EL)) * 4.5];
    const c = A.map((v, j) => v + D[j] * s + up[j]);
    rod.setAttribute("d", seg(P(...c.map((v, j) => v + D[j] * 10)), P(...E)));
    put(carriage, beam(P, c, D, 10, 10, 6, 2, 1.2));
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt), z = stepS(tz, dt); draw(); return a || b || z; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y; tz.t = over ? -deep : -deep * 0.6;
    const len = path([tx.t, ty.t, tz.t]).reduce((sum, p, i, a) => (i ? sum + Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1], p[2] - a[i - 1][2]) : 0), 0);
    read.textContent = over ? Math.round(len / 2) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < E[0] - 10 || x > X1 + 30 || y < YA - 30 || y > YB + 30 ? null : [clamp(x, X0, X1), clamp(y, YA, YB)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { deep = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "hdd",
  means: "A directional drill rig: its rod goes in at the mast's foot and the bore under the ground bends toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [12, 18, 22],
  tour: [[290, 197], [340, 190], [200, 215], null],
  mount,
});
