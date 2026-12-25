/**
 * Home security: a gabled house on its plot, windows, a front door up two
 * steps and a security hub by the door, with a camera on a bracket at each
 * of its three near corners. The pointer is what the cameras watch: each
 * turns on its own spring to face it, within its reach, and the nearest is
 * bright. At rest the cameras look out along the corners, a little askew,
 * and the hub is bright. The slider is how quickly the cameras follow.
 *
 * The pattern: a continuous aim (officechairs); the hit is on the ground,
 * which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const BZ = 3, X1 = 70, Y1 = 44, WZ = 34, RZ = 56, CZ = BZ + 26, REACH = 1.25;
const CAMS = [[-3, Y1 + 3, 135, 10], [X1 + 3, Y1 + 3, 45, -12], [X1 + 3, -3, -45, 14]];
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-14, -12, 0], [86, -12, 0], [86, 66, 0], [-14, 66, 0], [-3, Y1 / 2, BZ + RZ], [X1 + 3, Y1 / 2, BZ + RZ]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const rect = (pts) => poly(pts.map((p) => P(...p)));

  box(-14, -12, 86, 66, 0, BZ, 5, 2);
  box(0, 0, X1, Y1, BZ, BZ + WZ, 1, 0.8);
  // windows, door and the gable's round vent, on the two faces we see
  const L = [];
  for (const [x0, x1] of [[7, 20], [48, 62]]) {
    L.push(rect([[x0, Y1, BZ + 14], [x1, Y1, BZ + 14], [x1, Y1, BZ + 26], [x0, Y1, BZ + 26]]));
    L.push(seg(P((x0 + x1) / 2, Y1, BZ + 14), P((x0 + x1) / 2, Y1, BZ + 26)) + seg(P(x0, Y1, BZ + 20), P(x1, Y1, BZ + 20)));
  }
  L.push(rect([[X1, 12, BZ + 14], [X1, 32, BZ + 14], [X1, 32, BZ + 26], [X1, 12, BZ + 26]]), seg(P(X1, 22, BZ + 14), P(X1, 22, BZ + 26)));
  L.push(rect([[28, Y1, BZ + 4], [39, Y1, BZ + 4], [39, Y1, BZ + 24], [28, Y1, BZ + 24]]));
  mk("path", { class: "nf lo", d: L.join("") }, g);
  mk("path", { class: "nf", d: seg(P(37, Y1, BZ + 13), P(37, Y1, BZ + 15)) }, g);
  const hub = box(42, Y1, 45.5, Y1 + 1.5, BZ + 12, BZ + 18, 0.6, 0.3);
  box(25, Y1, 42, Y1 + 8, BZ, BZ + 2, 1, 0.5);
  box(25, Y1, 42, Y1 + 4, BZ + 2, BZ + 4, 1, 0.5);

  // the roof: a gable, ridge along x, overhanging the walls
  const E = [[-3, -3], [X1 + 3, -3], [X1 + 3, Y1 + 3], [-3, Y1 + 3]];
  const rp = E.map(([x, y]) => P(x, y, BZ + WZ)).concat(E.map(([x, y]) => P(x, y, BZ + WZ - 1.5)), [P(-3, Y1 / 2, BZ + RZ), P(X1 + 3, Y1 / 2, BZ + RZ)]);
  const roof = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(rp)) }, roof);
  mk("path", { class: "nf lo", d: seg(P(-3, Y1 / 2, BZ + RZ - 0.6), P(X1 + 3, Y1 / 2, BZ + RZ - 0.6)) + seg(P(X1 + 3, Y1 + 3, BZ + WZ), P(X1 + 3, Y1 / 2, BZ + RZ)) }, roof);

  const cams = CAMS.map(([cx, cy, dir, skew], k) => {
    const base = (dir * Math.PI) / 180, rest = base + (skew * Math.PI) / 180;
    const grp = mk("g", {}, g);
    mk("path", { class: "nf sil", d: seg(P(cx - 3 * Math.cos(base), cy - 3 * Math.sin(base), CZ + 1), P(cx, cy, CZ + 1)) }, grp);
    put(solid(grp), prism(P, front, turn(rings(-1.6, -1.6, 1.6, 1.6, 1.2, 0.4)[0], 0, cx, cy), null, CZ - 0.5, CZ + 2.5));
    return { k, cx, cy, base, rest, sp: spring(rest, { k: 100 * value, c: 18 * Math.sqrt(value) }), body: solid(grp), lens: flatDot(grp, C, 0.9, "dot off"), drawn: NaN };
  });
  const BODY = rings(-1, -3, 13, 3, 2, 0.8);

  function draw(c) {
    const a = c.sp.x;
    if (Math.abs(a - c.drawn) < 1e-4) return;
    c.drawn = a;
    put(c.body, prism(P, front, turn(BODY[0], a, c.cx, c.cy), turn(BODY[1], a, c.cx, c.cy), CZ - 4, CZ));
    place(c.lens, P(c.cx + 13 * Math.cos(a), c.cy + 13 * Math.sin(a), CZ - 2));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const c of cams) { if (stepS(c.sp, dt)) m = true; draw(c); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = null, bd = Infinity;
    for (const c of cams) {
      if (over) {
        const d = Math.hypot(over[0] - c.cx, over[1] - c.cy);
        if (d < bd) { bd = d; near = c; }
        const aim = c.base + clamp(wrap(Math.atan2(over[1] - c.cy, over[0] - c.cx) - c.base), -REACH, REACH);
        c.sp.t = c.sp.t + wrap(aim - c.sp.t);
      } else c.sp.t = c.sp.t + wrap(c.rest - c.sp.t);
    }
    for (const c of cams) {
      const on = c === near;
      c.body.sil.classList.toggle("hi", on);
      c.lens.setAttribute("class", on ? "dot" : "dot off");
    }
    hub.sil.classList.toggle("hi", !near);
    read.textContent = near ? Math.round(((wrap(near.sp.t) * 180) / Math.PI + 360) % 360) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < -30 || x > 110 || y < -30 || y > 90 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const c of cams) { c.sp.k = 100 * v; c.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "homesecuritycam",
  means: "A house with a camera at each near corner and a hub by the door: the cameras turn to watch the pointer, the nearest bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[71, 187], [230, 267], [346, 216], null],
  mount,
});
