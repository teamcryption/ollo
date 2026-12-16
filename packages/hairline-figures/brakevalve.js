/**
 * Brake valve: a locomotive driver's brake valve, a round body on a flange,
 * a notched quadrant plate on top and a flat handle with an upright grip. The
 * pointer is where the driver pulls: the handle swings round the quadrant to
 * face it, on a spring, and the notch it lands nearest lights. At rest the
 * handle sits in the running notch, which is bright.
 * The slider is how quickly the handle follows.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const MID = 45, SPAN = 66, RQ = 32, NOTCH = [-60, -30, -6, 22, 54], REST = 1, HL_ = 46, ZT = 30;
const rad = (d) => (d * Math.PI) / 180;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
/** the quadrant: an arc of radius R across the sector, closed round the back by the hub */
function quad(R, r) {
  const out = [];
  for (let k = 0; k <= 24; k++) { const a = rad(MID - SPAN - 6 + ((2 * SPAN + 12) * k) / 24); out.push({ u: R * Math.cos(a), v: R * Math.sin(a), nu: Math.cos(a), nv: Math.sin(a) }); }
  for (let k = 1; k < 24; k++) { const a = rad(MID + SPAN + 6 + ((360 - 2 * SPAN - 12) * k) / 24); out.push({ u: r * Math.cos(a), v: r * Math.sin(a), nu: Math.cos(a), nv: Math.sin(a) }); }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.6);
  const ext = [[-17, -17, 0], [17, 17, 0], [-14, -14, ZT + 14]];
  for (let d = -SPAN; d <= SPAN; d += 22) ext.push([HL_ * Math.cos(rad(MID + d)), HL_ * Math.sin(rad(MID + d)), ZT + 14], [RQ * Math.cos(rad(MID + d)), RQ * Math.sin(rad(MID + d)), 20]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-17, -17, 17, 17, 6, 1.2), 0, 4));
  put(solid(g), prism(P, front, circ(12.5, 48), circ(11.3, 48), 4, 22));
  put(solid(g), prism(P, front, quad(RQ, 13), quad(RQ - 1.4, 11.6), 22, 25));
  const dots = NOTCH.map((d) => { const el = flatDot(g, C, 1.3, "dot off"); place(el, P((RQ - 5) * Math.cos(rad(MID + d)), (RQ - 5) * Math.sin(rad(MID + d)), 25)); return el; });
  put(solid(g), prism(P, front, circ(7.5, 32), circ(6.3, 32), 25, ZT));
  const handle = solid(g), grip = solid(g), boss = solid(g);
  const sp = spring(NOTCH[REST], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw() {
    if (Math.abs(sp.x - last) < 0.01) return;
    last = sp.x;
    const a = rad(MID + sp.x);
    put(handle, prism(P, front, turn(rrect(-4, -2.4, HL_, 2.4, 2.2), a), turn(rrect(-3, -1.4, HL_ - 1, 1.4, 1.2), a), ZT, ZT + 3));
    put(boss, prism(P, front, circ(4.5, 24), circ(3.4, 24), ZT + 3, ZT + 5));
    const gx = (HL_ - 3) * Math.cos(a), gy = (HL_ - 3) * Math.sin(a);
    const gr = circ(2.8, 20).map((q) => ({ ...q, u: q.u + gx, v: q.v + gy })), gi = circ(1.8, 20).map((q) => ({ ...q, u: q.u + gx, v: q.v + gy }));
    put(grip, prism(P, front, gr, gi, ZT + 3, ZT + 14));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const d = over == null ? NOTCH[REST] : over;
    sp.t = d;
    let near = 0;
    NOTCH.forEach((n, i) => { if (Math.abs(n - d) < Math.abs(NOTCH[near] - d)) near = i; });
    dots.forEach((el, i) => el.setAttribute("class", over == null ? (i === REST ? "dot" : "dot off") : i === near ? "dot m" : "dot off"));
    handle.sil.classList.toggle("hi", over != null);
    grip.sil.classList.toggle("hi", over != null);
    read.textContent = over == null ? "rest" : `${Math.round(d + SPAN)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT), r = Math.hypot(x, y);
      let d = (Math.atan2(y, x) * 180) / Math.PI - MID;
      d -= 360 * Math.round(d / 360);
      over = r > 75 || r < 4 ? null : clamp(d, -SPAN, SPAN);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "brakevalve",
  means: "A driver's brake valve: the handle swings round its notched quadrant to face the pointer, and the nearest notch lights.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 175], [200, 207], [100, 172], null],
  mount,
});
