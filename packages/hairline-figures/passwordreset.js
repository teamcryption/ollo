/**
 * Password reset: a big padlock on a turntable with its key in, and the four
 * round pegs of a password set in the slab before it. The pointer moves
 * across: the key turns, the table brings the lock round, the pegs sink one
 * after another, and the shackle lifts and swings clear. At rest the lock is
 * shut, the key a little turned and bright. The slider is how high the
 * shackle lifts.
 *
 * The pattern: one spring drives the turn, the pegs follow by distance from
 * the key; the hit is the pointer's place across the frame.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid, tset, tval, tdone, tween,
} = HL;

const W = 52, H = 42, D = 22, ZB = 7, ZT = ZB + H, REST = 0.12, PEG = [-39, -13, 13, 39];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rise = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-54, -46, -5], [54, 74, -5], [54, -46, -5], [-54, 74, -5], [0, 0, ZT + 44]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const path = (cls, d, par = g) => mk("path", { class: cls, d: d || "" }, par);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 0.9, par = g) => {
    const s = solid(par);
    put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1));
    return s;
  };
  /** A rounded plate w × h × t in any frame M(a, b, c); its face is at c = t. */
  const slab = (M, w, h, t, r = 2, b = 1.2) => ({
    sil: poly(hull([0, t].flatMap((c) => rrect(0, 0, w, h, r, 4).map((q) => M(q.u, q.v, c))))),
    crease: poly(rrect(b, b, w - b, h - b, Math.max(r - b, 0.4), 4).map((q) => M(q.u, q.v, t))),
  });
  /** A round bar of radius r along a line of world points. */
  const K1 = Math.hypot(P(1, -1, 0)[0] - P(0, 0, 0)[0], 0) / Math.SQRT2;
  const tube = (w, r) => {
    const p = w.map((q) => P(...q)), L = [], R = [];
    p.forEach((c, i) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / n) * r * K1, ny = ((b[0] - a[0]) / n) * r * K1;
      L.push([c[0] + nx, c[1] + ny]);
      R.push([c[0] - nx, c[1] - ny]);
    });
    return poly(L.concat(R.reverse()));
  };
  box(-54, -46, 54, 74, -5, 0, 14, 1.6);
  put(solid(g), prism(P, front, circ(43, 64), circ(41, 64), 0, ZB));
  const ticks = path("nf lo"), body = solid(g), plate = path("nf"), shackle = path("sil"), shine = path("nf lo");
  const shaft = path(""), bow = path("sil"), eye = path("");
  // the password: four round pegs in their wells
  const pegs = PEG.map((x, k) => {
    const at = (r) => circ(r, 32).map((q) => ({ ...q, u: q.u + x, v: q.v + 59 }));
    path("nf lo", poly(at(10.5).map((q) => P(q.u, q.v, 0))));
    return { k, s: solid(g), out: at(7.5), inn: at(6), z: tween(12), last: NaN };
  });

  const turn = spring(REST);
  let last = "";
  function draw(t) {
    const key = t.toFixed(4) + "," + rise;
    if (key === last) return;
    last = key;
    const yaw = rad(lerp(-18, 16, t)), c = Math.cos(yaw), s = Math.sin(yaw);
    const w = (x, y, z) => [x * c - y * s, x * s + y * c, z], M = (x, y, z) => P(...w(x, y, z));
    ticks.setAttribute("d", Array.from({ length: 24 }, (_, i) => {
      const a = yaw + (i / 24) * Math.PI * 2;
      return seg(P(35 * Math.cos(a), 35 * Math.sin(a), ZB), P(39 * Math.cos(a), 39 * Math.sin(a), ZB));
    }).join(""));
    put(body, slab((a, b, e) => M(a - W / 2, e - D / 2, ZB + b), W, H, D, 8, 2));
    plate.setAttribute("d", poly(circ(10, 32).map((q) => M(q.u, D / 2, ZB + 21 + q.v))));
    // the shackle: lifts on its left leg, then swings clear about it
    const up = rise * clamp((t - 0.2) / 0.5, 0, 1), sw = rad(-62 * clamp((t - 0.55) / 0.45, 0, 1)), R = 16, pts = [];
    const add = (x, z) => { const u = x + R; pts.push(w(-R + u * Math.cos(sw), u * Math.sin(sw), z)); };
    add(-R, ZT);
    for (let i = 0; i <= 18; i++) { const a = Math.PI * (1 - i / 18); add(R * Math.cos(a), ZT + 9 + up + R * Math.sin(a)); }
    add(R, ZT + Math.max(0, up - 7));
    shackle.setAttribute("d", tube(pts, 4));
    shine.setAttribute("d", pts.slice(2, -1).map((p, i) => seg(P(...pts[i + 1]), P(...p))).join(""));
    // the key: a shaft out of the lock's face, and a flat bow that turns about it
    const th = rad(140 * t), kz = ZB + 21, K = (y, r, n) => M(r * Math.sin(th) + n * Math.cos(th), y, kz + r * Math.cos(th) - n * Math.sin(th));
    shaft.setAttribute("d", tube([w(0, D / 2, kz), w(0, 24, kz)], 2));
    bow.setAttribute("d", poly(hull([-1.6, 1.6].flatMap((n) => circ(11.5, 40).map((q) => K(33 + q.u, q.v, n))))));
    const n = K(33, 0, 1.6)[1] >= K(33, 0, -1.6)[1] ? 1.6 : -1.6;
    eye.setAttribute("d", poly(circ(5, 28).map((q) => K(35 + q.u, q.v, n))));
  }
  const B = register(stage, (dt, now) => {
    let m = stepS(turn, dt);
    draw(turn.x);
    for (const p of pegs) {
      const z = tval(p.z, now);
      if (z !== p.last) { p.last = z; put(p.s, prism(P, front, p.out, p.inn, 0, z)); }
      if (!tdone(p.z, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);
  bow.classList.add("hi");

  let over = null;
  function aim(t) {
    const now = performance.now(), down = t === null ? 0 : Math.round(t * 4);
    over = t;
    turn.t = t ?? REST;
    pegs.forEach((p) => tset(p.z, p.k < down ? 1.5 : 12, now, Math.abs(p.k - down) * 45));
    read.textContent = t === null ? "rest" : Math.round(140 * t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => aim(clamp((p[0] - 80) / 230, 0, 1)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { rise = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "passwordreset",
  means: "A padlock on a turntable: move across and the key turns, the password's pegs sink and the shackle swings clear.",
  rules: [2, 3, 5, 8],
  range: [10, 15, 20],
  tour: [[90, 183], [255, 143], [340, 200], null],
  mount,
});
