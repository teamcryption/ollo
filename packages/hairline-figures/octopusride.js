/**
 * Octopus ride: a fairground ride on a round deck, a column with a hub and a
 * pointed cap, six arms reaching out from the hub, each with a round car
 * hanging from its tip. The pointer sets the ride going: the hub turns until
 * the bright car faces the pointer, and the arms rise, higher the nearer the
 * pointer is to the hub, as a faster ride swings them out. At rest the arms
 * droop unevenly and one car is bright. The slider is how high the arms rise.
 *
 * The pattern: a continuous aim (officechairs, on one angle) plus a lift per
 * arm, staggered from the bright one; the hit is on the ground plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, AL = 32, HZ = 36, REST = 0.4, DR = [-0.34, -0.2, -0.3, -0.12, -0.28, -0.22];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let hi = value;
  const C = Cam(45, 0.5, 2.6);
  const ext = [];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([43 * Math.cos(a), 43 * Math.sin(a), 8], [43 * Math.cos(a), 43 * Math.sin(a), 52], [32 * Math.cos(a), 32 * Math.sin(a), 0]); }
  ext.push([0, 0, HZ + 12]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(30, 64), circ(28.4, 64), 0, 3));
  const core = mk("g", {}, g);
  put(solid(core), prism(P, front, circ(3.5, 24), null, 3, HZ - 2));
  put(solid(core), prism(P, front, circ(7.5, 36), circ(6.5, 36), HZ - 2, HZ + 3));
  mk("path", { d: poly(hull(ringAt(P, circ(6.5, 36), HZ + 3).concat(ringAt(P, circ(1, 12), HZ + 12)))) }, core);

  const spin = spring(REST);
  const arms = DR.map((d, k) => {
    const grp = mk("g", {}, g), rod = mk("path", { class: "nf sil" }, grp), car = solid(grp);
    if (k === 0) car.sil.classList.add("hi");
    return { k, grp, rod, car, lift: spring(d), drawn: "" };
  });
  const set = (v) => { hi = v; };
  let order = "";
  function draw() {
    const items = [];
    for (const a of arms) {
      const az = spin.x + (a.k * Math.PI * 2) / N, l = a.lift.x, c = Math.cos(az), s = Math.sin(az);
      const h = 6 + AL * Math.cos(l), z = HZ + AL * Math.sin(l), x = h * c, y = h * s;
      items.push([x + y, a.grp]);
      const key = az.toFixed(4) + l.toFixed(4);
      if (key === a.drawn) continue;
      a.drawn = key;
      a.rod.setAttribute("d", seg(P(6 * c, 6 * s, HZ + 1), P(x, y, z)) + seg(P(6 * c, 6 * s, HZ - 1.5), P(x - 1.2 * c, y - 1.2 * s, z - 2)) + seg(P(x, y, z), P(x, y, z - 4)));
      put(a.car, prism(P, front, disc(x, y, 5), disc(x, y, 4), z - 10, z - 4));
    }
    items.push([0, core]);
    items.sort((p, q) => p[0] - q[0]);
    const key = items.map((it) => (it[1] === core ? "c" : arms.find((a) => a.grp === it[1]).k)).join();
    if (key !== order) { order = key; for (const it of items) g.appendChild(it[1]); }
  }
  const B = register(stage, (dt) => {
    let m = stepS(spin, dt);
    for (const a of arms) if (stepS(a.lift, dt)) m = true;
    draw();
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) {
      spin.t += wrap(REST - spin.t);
      arms.forEach((a) => { a.lift.t = DR[a.k]; });
      read.textContent = "rest";
    } else {
      const r = Math.hypot(p[0], p[1]), near = clamp(1 - (r - 8) / 50, 0, 1);
      if (r > 6) spin.t += wrap(Math.atan2(p[1], p[0]) - spin.t);
      // arms rise with speed, a little less the further round from the bright car
      arms.forEach((a) => { const d = Math.min(a.k, N - a.k); a.lift.t = lerp(0.02, 0.42 * hi, near) - d * 0.03; });
      read.textContent = Math.round(lerp(4, 12, near)) + " rpm";
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); aim(Math.hypot(x, y) > 62 ? null : [x, y]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set, destroy: bag.dispose };
}

hairline({
  name: "octopusride",
  means: "An octopus fairground ride: the hub turns its bright car to the pointer and the arms rise, higher near the hub.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.4],
  tour: [[235, 227], [320, 245], [80, 245], null],
  mount,
});
