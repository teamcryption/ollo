/**
 * Diver stage: an open cage, a floor with two side frames and a bridle to a
 * lifting eye, hung on a wire from a davit arm on the quay. The pointer's
 * height is where the stage should be: it lowers or rises on its wire to
 * meet it, on a spring. At rest it hangs part way down; the sheave is bright.
 * The slider is how stiffly the wire follows.
 *
 * The pattern: a continuous value on a spring; the hit is the pointer's
 * screen height in a fixed band, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZMIN = -34, ZMAX = 50, REST = 42, X0 = 58, X1 = 82, SX = 70, Y = 12, H = 34, EYE = 52;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function disc(P, c, d, r, n = 20) {
  let u = crs(d, [0, 0, 1]); if (Math.hypot(...u) < 1e-6) u = [1, 0, 0];
  u = nrm(u); const v = crs(u, d);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, a = Math.cos(t), b = Math.sin(t);
    return P(c[0] + r * (a * u[0] + b * v[0]), c[1] + r * (a * u[1] + b * v[1]), c[2] + r * (a * u[2] + b * v[2]));
  });
}
const rod = (P, a, b, r = 1.5) => { const d = nrm(sub(b, a)); return poly(hull(disc(P, a, d, r).concat(disc(P, b, d, r)))); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.74);
  fit(C, [[-22, -22, 0], [22, 22, 0], [0, 0, 124], [SX + 6, 0, 120], [X1 + 2, 14, ZMIN], [X0 - 2, -14, ZMIN], [X1 + 2, -14, ZMIN]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [dr, di] = rings(-22, -22, 22, 22, 5, 1.6);
  put(solid(g), prism(P, front, dr, di, 0, 6));
  mk("path", { class: "sil", d: rod(P, [0, 0, 6], [0, 0, 122], 4) }, g);
  mk("path", { class: "sil", d: rod(P, [0, 0, 80], [44, 0, 115], 1.6) }, g);
  mk("path", { class: "sil", d: rod(P, [0, 0, 117], [SX, 0, 117], 3) }, g);
  const sheave = mk("path", { class: "sil", d: rod(P, [SX, -2.5, 111], [SX, 2.5, 111], 6) }, g);
  mk("path", { class: "nf", d: poly(disc(P, [SX, 2.6, 111], [0, 1, 0], 1.6, 12)) }, g);

  const wire = mk("path", { class: "nf" }, g);
  const floor = solid(g);
  const back = mk("path", { class: "sil" }, g);
  const bridle = mk("path", { class: "nf lo" }, g);
  const eye = mk("path", { class: "nf sil" }, g);
  const near = mk("path", { class: "sil" }, g);
  const [fr, fi] = rings(X0 - 3, -15, X1 + 3, 15, 3, 1.4);
  const side = (y, z) => rod(P, [X0, y, z + 3], [X0, y, z + H]) + rod(P, [X1, y, z + 3], [X1, y, z + H]) + rod(P, [X0 - 1, y, z + H], [X1 + 1, y, z + H]) + rod(P, [X0, y, z + 18], [X1, y, z + 18]);
  const zs = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw() {
    const z = Math.round(zs.x * 20) / 20;
    if (z === last) return;
    last = z;
    const e = [SX, 0, z + EYE];
    wire.setAttribute("d", seg(P(SX, 0, 105), P(SX, 0, z + EYE + 3)));
    put(floor, prism(P, front, fr, fi, z, z + 3));
    back.setAttribute("d", side(-Y, z));
    bridle.setAttribute("d", [[X0, -Y], [X1, -Y], [X0, Y], [X1, Y]].map(([x, y]) => seg(P(x, y, z + H), P(...e))).join(""));
    eye.setAttribute("d", rod(P, [SX, -1, z + EYE], [SX, 1, z + EYE], 3));
    near.setAttribute("d", side(Y, z));
  }

  const B = register(stage, (dt) => { const m = stepS(zs, dt); draw(); return m; });
  bag.add(B.unregister);

  const o = P(SX, 0, 0), per = P(SX, 0, 1)[1] - o[1];
  function retarget(p) {
    over = !!p && Math.abs(p[0] - o[0]) < 70;
    if (over) zs.t = clamp((p[1] - o[1]) / per - H / 2, ZMIN, ZMAX);
    else zs.t = REST;
    sheave.classList.toggle("hi", !over);
    floor.sil.classList.toggle("hi", over);
    read.textContent = over ? ((ZMAX - zs.t) / 10).toFixed(1) + " m" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { zs.k = 100 * v; zs.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "diverstage",
  means: "A diver's stage hung from a davit: the cage lowers or rises on its wire to the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[226, 202], [226, 270], [226, 130], null],
  mount,
});
