/**
 * Caterpillar ride: a ring of cars running over a hilly circular track round
 * a centre hub, each car with a ribbed canopy hinged at its outer edge. The
 * pointer's angle round the hub is how far the canopy has run: hoods close
 * over the cars up to it, spreading out from the car under the pointer, and
 * the leading hood is bright. At rest three hoods are closed. The slider is
 * the stagger.
 *
 * The pattern: one of many round a ring (cloches), tweens staggered by
 * distance; the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rings, rrect, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 10, RT = 40, RP = 58, HW = 6, HL2 = 9, OPEN = 2.7, REST_K = 3;
const zOf = (k) => 7 + 4 * Math.sin((k / N) * Math.PI * 6);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.2);
  const ext = [];
  for (let k = 0; k < 8; k++) { const t = (k / 8) * Math.PI * 2; ext.push([Math.cos(t) * (RP + 2), Math.sin(t) * (RP + 2), 0]); }
  ext.push([0, 0, 34]);
  fit(C, ext, 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RP, 72), circ(RP - 2, 72), 0, 4));
  mk("path", { d: poly(circ(RT + HW + 2, 60).map((q) => P(q.u, q.v, 4))), class: "nf lo" }, g);
  mk("path", { d: poly(circ(RT - HW - 2, 60).map((q) => P(q.u, q.v, 4))), class: "nf lo" }, g);

  const cars = [];
  for (let k = 0; k < N; k++) {
    const t = ((k + 0.5) / N) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const rd = [c, s, 0], tg = [-s, c, 0], z = zOf(k + 0.5);
    const cx = c * RT, cy = s * RT;
    const W = (a, b, h) => P(cx + rd[0] * a + tg[0] * b, cy + rd[1] * a + tg[1] * b, h);
    const grp = mk("g", {}, g);
    // the car: a rounded box turned to the track
    const box = rrect(-HW, -HL2, HW, HL2, 3, 4), bin = rrect(-HW + 1.5, -HL2 + 1.5, HW - 1.5, HL2 - 1.5, 1.5, 4);
    const ring = (rr, h) => rr.map((q) => W(q.u, q.v, h));
    mk("path", { d: tubeSil(ring(box, z), ring(box, 4)), class: "sil" }, grp);
    mk("path", { d: poly(ring(bin, z)), class: "nf lo" }, grp);
    const hood = mk("path", { class: "sil" }, grp), rib = mk("path", { class: "nf lo" }, grp);
    cars.push({ k, depth: cx + cy, W, z, grp, hood, rib, a: tween(k < REST_K ? 0 : OPEN), last: NaN });
  }
  function tubeSil(a, b) { return poly(hull(a.concat(b))); }
  const hub = mk("g", {}, g);
  put(solid(hub), prism(P, front, circ(14, 40), circ(12, 40), 4, 24));
  put(solid(hub), prism(P, front, circ(8, 32), circ(6.5, 32), 24, 30));
  // paint far to near, the hub at its own depth
  const order = cars.slice().sort((p, q) => p.depth - q.depth);
  for (const c of order) g.appendChild(c.grp);
  const firstNear = order.find((c) => c.depth > 0);
  firstNear ? g.insertBefore(hub, firstNear.grp) : g.appendChild(hub);

  function draw(car, a) {
    if (a === car.last) return;
    car.last = a;
    const arch = (b) => {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const t = (i / 8) * Math.PI, u = HW * Math.cos(t) - HW, v = HW * Math.sin(t);
        const ru = u * Math.cos(a) - v * Math.sin(a), rv = u * Math.sin(a) + v * Math.cos(a);
        pts.push(car.W(HW + ru, b, car.z + rv));
      }
      return pts;
    };
    car.hood.setAttribute("d", poly(hull(arch(-HL2 + 0.5).concat(arch(HL2 - 0.5)))));
    car.rib.setAttribute("d", open(arch(0)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cars) { draw(c, tval(c.a, now)); if (!tdone(c.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : REST_K - 1, lead = a < 0 ? REST_K - 1 : a;
    act = a;
    cars.forEach((c, k) => {
      tset(c.a, k <= lead ? 0 : OPEN, now, Math.abs(k - from) * stag);
      c.hood.classList.toggle("hi", k === lead);
    });
    read.textContent = a < 0 ? "rest" : Math.round(((a + 1) / N) * 100) + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r > RP + 24 || r < 10) return setActive(-1);
      let t = Math.atan2(y, x); if (t < 0) t += Math.PI * 2;
      setActive(Math.min(N - 1, Math.floor((t / (Math.PI * 2)) * N)));
    },
    leave: () => setActive(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "caterpillar",
  means: "A caterpillar ride: hoods close over the cars round the ring up to the pointer, spreading from the car it is over.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[150, 150], [220, 220], [290, 170], null],
  mount,
});
