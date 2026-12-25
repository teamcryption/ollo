/**
 * Car insurance: a car parked under a big ribbed umbrella, with a shield on a
 * plinth beside it. The pointer's nearness to the car opens the umbrella:
 * close, the canopy spreads wide and flat over the whole car, bright; far,
 * it folds half shut. At rest it is two-thirds open and the shield is
 * bright. The read-out is the cover. The slider is how far the pull reaches.
 *
 * The pattern: one part answering where the pointer stands (spring); the hit
 * is the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const K = 1.08, CX = 40, CY = 44, PX = 40, PY = 26, PZ = 64, RMAX = 46, REST = 0.68, RIBS = 8;
function car(p, P, front) {
  const far = mk("path", { class: "sil" }, p), body = solid(p), near = mk("path", { class: "sil" }, p), hubs = mk("path", { class: "nf lo" }, p), cabin = solid(p), glass = mk("path", { class: "nf lo" }, p);
  const T = (r) => r.map((q) => ({ ...q, u: CX + q.u * K, v: CY + q.v * K })), Lp = (u, v, h) => P(CX + u * K, CY + v * K, h * K);
  const taper = (sol, foot, top, inner, z0, z1) => put(sol, { sil: poly(hull([...ringAt(P, T(foot), z0 * K), ...ringAt(P, T(top), z1 * K)])), crease: open(ringAt(P, run(T(inner), front), z1 * K)) });
  const wheel = (u, v, r) => poly(circ(r, 24).map((q) => Lp(u + q.u, v, 4.8 + q.v)));
  far.setAttribute("d", [-15, 15].map((u) => wheel(u, 8, 4.8)).join(""));
  taper(body, rrect(-25, -11, 25, 11, 5), rrect(-24.4, -10.4, 23, 10.4, 5), rrect(-23.2, -9.2, 21.8, 9.2, 4), 3.4, 12);
  near.setAttribute("d", [-15, 15].map((u) => wheel(u, -11, 4.8)).join(""));
  hubs.setAttribute("d", [-15, 15].map((u) => wheel(u, -11, 2.4)).join(""));
  taper(cabin, rrect(-19, -9.4, 12, 9.4, 3), rrect(-13, -7.4, 3, 7.4, 3), rrect(-12, -6.4, 2, 6.4, 2.2), 12, 20);
  const onSide = (u, t) => Lp(lerp(u, u * 0.62 - 2.8, t), lerp(9.4, 7.4, t), 12 + 8 * t);
  glass.setAttribute("d", poly([onSide(-14, 0.14), onSide(-4.6, 0.14), onSide(-4.6, 0.84), onSide(-12, 0.84)]) + poly([onSide(-2.6, 0.14), onSide(8.4, 0.14), onSide(6, 0.84), onSide(-2.6, 0.84)]));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-10, -10, -3], [112, -10, -3], [-10, 76, -3], [112, 76, -3], [PX - RMAX, PY, PZ - 10], [PX + RMAX, PY, PZ - 10], [PX, PY - RMAX, PZ - 10], [PX, PY, PZ + 6]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };

  box(-10, -10, 112, 76, -3, 0, 5, 1.4);
  mk("path", { class: "nf lo", d: poly(circ(5, 16).map((q) => P(PX + q.u, PY + q.v, 0))) }, g);
  box(PX - 1, PY - 1, PX + 1, PY + 1, 0, PZ, 0.8, 0.3);
  car(mk("g", {}, g), P, front);
  // the canopy: an apex and a scalloped rim, ribs on the side facing us
  const canopy = solid(g), ribs = mk("path", { class: "nf lo" }, g);
  // the plinth and the shield standing on it
  box(80, 44, 104, 66, 0, 12, 2.5, 1);
  box(82, 46, 102, 64, 12, 14, 2, 0.8);
  const shp = (y, s) => fillet([[-9, 37], [9, 37], [9, 26], [0, 15], [-9, 26]].map(([u, z]) => [u * s, 26 + (z - 26) * s]), [2, 2, 3, 2, 3], 4).map(([u, z]) => [92 + u, y, z]);
  const shield = mk("path", { class: "sil", d: poly(hull(shp(54, 1).concat(shp(56, 1)).map((q) => P(...q)))) }, g);
  mk("path", { class: "nf lo", d: poly(shp(56, 0.72).map((q) => P(...q))) }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const o = sp.x;
    if (o === last) return;
    last = o;
    const R = RMAX * lerp(0.35, 1, o), drop = lerp(30, 12, o), zr = PZ - drop, rim = [], tips = [];
    for (let i = 0; i < RIBS * 6; i++) {
      const a = (i / (RIBS * 6)) * Math.PI * 2, f = i % 6 === 0 ? 1 : 1 - 0.07 * Math.sin(((i % 6) / 6) * Math.PI);
      const q = [PX + Math.cos(a) * R * f, PY + Math.sin(a) * R * f, zr + (1 - f) * 10];
      rim.push(P(...q));
      if (i % 6 === 0 && Math.cos(a) + Math.sin(a) > -0.4) tips.push(P(...q));
    }
    const apex = P(PX, PY, PZ);
    put(canopy, { sil: poly(hull(rim.concat([apex]))), crease: "" });
    ribs.setAttribute("d", tips.map((t) => seg(apex, t)).join("") + seg(apex, P(PX, PY, PZ + 6)));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -14 || x > 116 || y < -14 || y > 80) return leave();
    const near = clamp(1 - Math.hypot(x - CX, y - CY) / (110 * reach), 0, 1);
    sp.t = lerp(0.3, 1, near);
    canopy.sil.classList.add("hi");
    shield.classList.remove("hi");
    read.textContent = Math.round(sp.t * 100) + "%";
    B.wake();
  }
  function leave() {
    sp.t = REST;
    canopy.sil.classList.remove("hi");
    shield.classList.add("hi");
    read.textContent = "rest";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "carinsurance",
  means: "Car insurance: a car under a big umbrella beside a shield; the nearer the pointer to the car, the wider the canopy opens.",
  rules: [1, 3, 4, 5, 8],
  range: [0.4, 1, 1.6],
  tour: [[172, 164], [250, 190], [110, 175], null],
  mount,
});
