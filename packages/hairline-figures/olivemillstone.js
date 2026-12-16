/**
 * Olive mill: a round stone basin with olives on its floor, a post in the
 * middle and two upright millstones on one axle through it. The pointer is
 * where the stones should be: the axle turns on a spring until the lead stone
 * stands nearest the pointer, and the read-out gives the speed for that
 * reach. At rest the stones sit across the basin, the lead one bright. The
 * slider is how quickly the stones follow.
 *
 * The pattern: a continuous aim (a spring on an angle); the hit is on the
 * basin floor's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid, flatDot, place,
} = HL;

const RB = 46, RIN = 38, ZB = 12, ZF = 6, RS = 15, TH = 7, ROFF = 19, ZP = 50;
const REST = -0.3, OLIVES = [[-30, 8], [-26, -14], [-8, -31], [12, -30], [28, 16], [6, 32], [-20, 26], [31, -6]];

function ringAround(P, c, d, r, n) {
  const ref = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
    return P(c[0] + r * (cs * u[0] + sn * v[0]), c[1] + r * (cs * u[1] + sn * v[1]), c[2] + r * (cs * u[2] + sn * v[2]));
  });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [0, 0, ZP + 4]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const basin = solid(g);
  put(basin, prism(P, front, circ(RB, 64), circ(RIN, 64), 0, ZB));
  mk("path", { class: "nf lo", d: poly(circ(RIN - 2, 56).map((q) => P(q.u, q.v, ZF))) }, basin.g);
  OLIVES.forEach(([x, y]) => place(flatDot(g, C, 2.2, "dot off"), P(x, y, ZF)));
  const layer = mk("g", {}, g);
  const stones = [0, 1].map((k) => {
    const grp = mk("g", {}, layer);
    return { k, grp, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), hub: mk("path", { class: "nf" }, grp) };
  });
  const post = mk("g", {}, layer);
  const postS = solid(post);
  put(postS, prism(P, front, circ(4, 24), circ(3, 24), ZF, ZP));
  const axle = mk("path", { class: "nf" }, layer);
  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, rpm = 0, over = false;

  function draw() {
    if (th.x === last) return;
    last = th.x;
    const dx = Math.cos(th.x), dy = Math.sin(th.x), d = [dx, dy, 0], zc = ZF + RS;
    const depth = [];
    stones.forEach((s) => {
      const sg = s.k === 0 ? 1 : -1, c = [sg * ROFF * dx, sg * ROFF * dy, zc];
      const a = [c[0] - d[0] * TH / 2, c[1] - d[1] * TH / 2, zc], b = [c[0] + d[0] * TH / 2, c[1] + d[1] * TH / 2, zc];
      const ra = ringAround(P, a, d, RS, 40), rb = ringAround(P, b, d, RS, 40);
      const fc = dx + dy > 0 ? b : a;
      s.sil.setAttribute("d", poly(hull(ra.concat(rb))));
      s.cr.setAttribute("d", poly(ringAround(P, fc, d, RS - 1.6, 40)));
      s.hub.setAttribute("d", poly(ringAround(P, fc, d, 3.5, 16)));
      depth.push([c[0] + c[1], s.grp]);
    });
    const tip = [ROFF - TH / 2, 0];
    axle.setAttribute("d", seg(P(-tip[0] * dx, -tip[0] * dy, zc), P(tip[0] * dx, tip[0] * dy, zc)));
    depth.sort((p, q) => p[0] - q[0]);
    layer.appendChild(depth[0][1]); layer.appendChild(axle); layer.appendChild(post); layer.appendChild(depth[1][1]);
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(target) {
    let dd = target - th.t;
    dd = Math.atan2(Math.sin(dd), Math.cos(dd));
    th.t += dd;
  }
  function update() {
    stones[0].sil.classList.add("hi");
    read.textContent = over ? rpm + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZF), r = Math.hypot(x, y);
      if (r > RB + 24 || r < 4) { over = false; aim(REST); }
      else { over = true; aim(Math.atan2(y, x)); rpm = Math.round(4 + 10 * Math.min(1, r / RB)); }
      update();
    },
    leave: () => { over = false; aim(REST); update(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  update();
  return { set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "olivemillstone",
  means: "An olive edge mill: two upright millstones roll round the stone basin until the lead stone stands nearest the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[310, 178], [163, 222], [163, 112], null],
  mount,
});
