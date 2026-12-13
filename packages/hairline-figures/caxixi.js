/**
 * Caxixi: a Brazilian basket rattle, a woven bell of cane on a flat gourd
 * base, with a loop handle on top. The pointer is where the shaker tips: the
 * rattle rocks on its base rim toward it, further the further away it is, up
 * to a limit. At rest it leans a little, the handle bright. The slider is how
 * quickly it follows.
 *
 * The pattern: a continuous lean (two springs on a tilt vector); the hit is on
 * the ground plane, which never moves.
 */
const { Cam, clamp, fit, hull, poly, open, proj, rad, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const RB = 21, PROF = [[20, 3], [19.5, 12], [17, 24], [13, 34], [8.5, 42], [6.5, 46]];
const REST = [-0.1, 0.14], TMAX = rad(28), V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-34, -34, 0], [34, 34, 0], [-34, 34, 0], [34, -34, 0], [0, 0, 66], [-37, -37, 62], [37, 37, 62], [-37, 37, 62], [37, -37, 62]], 200, 170);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const handle = { out: mk("path", { class: "sil" }, g), inn: mk("path", { class: "nf" }, g) };
  const base = solid(g), body = solid(g);
  const weave = mk("path", { class: "nf lo" }, g);
  const opts = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const tx = spring(REST[0], opts), ty = spring(REST[1], opts);
  let last = "";

  function draw() {
    const key = tx.x.toFixed(4) + "," + ty.x.toFixed(4);
    if (key === last) return;
    last = key;
    const a = Math.hypot(tx.x, ty.x), dx = a ? tx.x / a : 1, dy = a ? ty.x / a : 0;
    const k = [-dy, dx, 0], c = Math.cos(a), s = Math.sin(a), e = [RB * dx, RB * dy, 0];
    // rock about the rim point toward the lean (Rodrigues, axis in the ground plane)
    const R = (p) => {
      const q = [p[0] - e[0], p[1] - e[1], p[2]], kq = k[0] * q[0] + k[1] * q[1];
      const kx = [k[1] * q[2], -k[0] * q[2], k[0] * q[1] - k[1] * q[0]];
      return [0, 1, 2].map((j) => q[j] * c + kx[j] * s + k[j] * kq * (1 - c) + e[j]);
    };
    const W = (p) => { const r = R(p); return P(r[0], r[1], r[2]); };
    const circle = (r, z, n = 36) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [r * Math.cos(t), r * Math.sin(t), z]; });
    const up = R([0, 0, 1]).map((x, j) => x - R([0, 0, 0])[j]);
    const front = (p, z) => { const d = R(p).map((x, j) => x - R([0, 0, z])[j]); const vv = V.map((x, j) => x - (V[0] * up[0] + V[1] * up[1] + V[2] * up[2]) * up[j]); return d[0] * vv[0] + d[1] * vv[1] + d[2] * vv[2] > 0; };
    const halfRun = (pts, z) => { const f = pts.map((p) => front(p, z)), st = f.findIndex((x, i) => x && !f[(i + f.length - 1) % f.length]), out = []; for (let i = 0; i < pts.length && f[(st + i) % pts.length]; i++) out.push(pts[(st + i) % pts.length]); return out; };
    put(base, { sil: poly(hull(circle(RB, 0).concat(circle(RB, 3)).map(W))), crease: "" });
    put(body, { sil: poly(hull(PROF.flatMap(([r, z]) => circle(r, z)).map(W))), crease: poly(circle(5.2, 46, 24).map(W)) });
    let d = "";
    for (const [r, z] of [[19.6, 9], [18.6, 17], [16.2, 26], [12.4, 35]]) d += open(halfRun(circle(r, z), z).map(W));
    for (let i = 0; i < 18; i++) {
      const t = (i / 18) * Math.PI * 2, line = PROF.map(([r, z]) => [r * Math.cos(t), r * Math.sin(t), z]);
      if (front(line[1], 12) && front(line[3], 34)) d += open(line.map(W));
    }
    weave.setAttribute("d", d);
    // the loop handle stands in the plane across the lean
    const loop = (r) => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return [r * Math.cos(t) * 0.7071, -r * Math.cos(t) * 0.7071, 46 + 9 + r * Math.sin(t)]; });
    handle.out.setAttribute("d", poly(loop(10).map(W)));
    handle.inn.setAttribute("d", poly(loop(6.8).map(W)));
  }

  const B = register(stage, (dt) => { const m1 = stepS(tx, dt), m2 = stepS(ty, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const t = over ?? REST;
    tx.t = t[0]; ty.t = t[1];
    handle.out.classList.toggle("hi", !over);
    handle.inn.classList.toggle("hi", !over);
    body.sil.classList.toggle("hi", !!over);
    read.textContent = over ? Math.round((Math.hypot(...over) * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r > 80) over = null;
      else { const a = clamp((r - 4) / 50, 0, 1) * TMAX; over = r < 1e-6 ? [0, 0] : [(x / r) * a, (y / r) * a]; }
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { tx.k = ty.k = 100 * v; tx.c = ty.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "caxixi",
  means: "A caxixi basket rattle: the woven bell rocks on its gourd base and tips toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 212], [150, 190], [250, 240], null],
  mount,
});
