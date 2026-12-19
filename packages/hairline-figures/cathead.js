/**
 * Cathead: a timber beam jutting from a ship's planked bow, a sheave in its
 * end, and an anchor hanging from it on its cable: ring, stock, shank and two
 * curved arms with flukes. The pointer's height is how far the anchor is
 * catted: as it rises the anchor is hoisted toward the sheave on a spring, the
 * cable shortening. At rest it hangs part way, bright. The slider is how
 * quickly it follows.
 *
 * The pattern: one continuous value (a spring on the hoist); the hit is the
 * pointer's screen height, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HT = 130, BX = 54, AX = 47, ZMIN = 74, ZMAX = 114, REST = 92, SH = 50, AR = 18;
const A = [0.7071, -0.7071, 0], F = [0.866, 0.5, 0], Z = [0, 0, 1];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-26, -32, 0], [0, 32, 0], [BX, 6, HT + 2], [AX + 26, 20, ZMIN - SH - AR], [AX - 26, 0, ZMIN - SH - AR], [-26, -32, HT + 4]], 200, 162);
  const P = proj(C), front = facing(C);
  function oring(c, d, r, n = 20) {
    const u = norm(cross(d, Math.abs(d[2]) < 0.9 ? Z : [1, 0, 0])), v = cross(d, u);
    return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...c.map((x, j) => x + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  }
  const rod = (a, b, r) => poly(hull(oring(a, norm(b.map((x, j) => x - a[j])), r).concat(oring(b, norm(b.map((x, j) => x - a[j])), r))));
  const g = mk("g", {}, svg);
  const [hr, hi] = rings(-24, -30, 0, 30, 6, 2);
  put(solid(g), prism(P, front, hr, hi, 0, HT - 4));
  let d = "";
  for (let z = 18; z < HT - 8; z += 18) d += seg(P(0.3, -26, z), P(0.3, 26, z)) + seg(P(-20, 30.3, z), P(-4, 30.3, z));
  mk("path", { d, class: "nf lo" }, g);
  const [rr, ri] = rings(-26, -32, 2, 32, 7, 2);
  put(solid(g), prism(P, front, rr, ri, HT - 4, HT));
  const [br, bi] = rings(-4, -5, BX, 5, 2, 1.2);
  put(solid(g), prism(P, front, br, bi, HT - 12, HT - 2));
  mk("path", { d: poly(oring([AX, 5.2, HT - 7], [0, 1, 0], 4.2)), class: "nf lo" }, g);
  mk("path", { d: poly(oring([AX, 5.4, HT - 7], [0, 1, 0], 1.2, 10)), class: "nf lo" }, g);
  const cable = mk("path", { class: "nf" }, g), ring = mk("path", { class: "nf" }, g);
  const shank = mk("path", { class: "sil" }, g), arms = mk("path", { class: "sil" }, g), stock = mk("path", { class: "sil" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw(zt) {
    if (zt === last) return;
    last = zt;
    const pt = (u, z) => [AX + A[0] * u, A[1] * u, z];
    cable.setAttribute("d", seg(P(AX + 3, 3, HT - 11), P(...pt(0, zt + 5))));
    ring.setAttribute("d", poly(oring(pt(0, zt + 2), F, 3.2, 16)));
    const zb = zt - SH;
    shank.setAttribute("d", rod(pt(0, zt - 1), pt(0, zb), 1.9));
    const cz = zb + AR, band = [], inner = [];
    for (let i = 0; i <= 12; i++) {
      const t = Math.PI * (1.18 + (0.64 * i) / 12);
      band.push(P(...pt(Math.cos(t) * (AR + 2), cz + Math.sin(t) * (AR + 2))));
      inner.unshift(P(...pt(Math.cos(t) * (AR - 1.5), cz + Math.sin(t) * (AR - 1.5))));
    }
    let a = poly(band.concat(inner));
    for (const s of [-1, 1]) {
      const t = Math.PI * (1.5 + s * 0.32), q = [Math.cos(t) * AR, cz + Math.sin(t) * AR], tn = [-Math.sin(t) * s, Math.cos(t) * s], rn = [Math.cos(t), Math.sin(t)];
      const at = (k, w) => P(...pt(q[0] + tn[0] * k + rn[0] * w, q[1] + tn[1] * k + rn[1] * w));
      a += poly([at(-3, 0), at(4, 4.5), at(10, 0.5), at(4, -4.5)]);
    }
    arms.setAttribute("d", a);
    stock.setAttribute("d", rod(pt(0, zt - 4).map((x, j) => x - F[j] * 16), pt(0, zt - 4).map((x, j) => x + F[j] * 16), 1.6));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  const y0 = P(AX, 0, 0)[1], perZ = (y0 - P(AX, 0, 100)[1]) / 100;

  function retarget() {
    sp.t = over ?? REST;
    for (const el of [shank, arms, stock]) el.classList.add("hi");
    read.textContent = over === null ? "rest" : `${((HT - 7 - sp.t) / 10).toFixed(1)} m`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([, sy]) => { over = clamp((y0 - sy) / perZ - 10, ZMIN, ZMAX); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cathead",
  means: "An anchor hung from a cathead beam on a ship's bow: it is hoisted up toward the sheave as the pointer rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[244, 60], [244, 250], [244, 130], null],
  mount,
});
