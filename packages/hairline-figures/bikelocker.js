/**
 * Bike locker: a wedge-shaped locker, narrow at the back and wide at the
 * front, its door hinged along the top of the wide end. The pointer over the
 * locker swings the door up toward it, higher the nearer the front it comes.
 * At rest the door sits a little ajar, bright. The slider is the widest swing.
 *
 * The pattern: one lid turning on a hinge (open).
 */
const {
  Cam, clamp, fit, fillet, hull, open, poly, proj, rad, seg, spring, stepS, unproj,
  disposer, mk, pointer, register, solid,
} = HL;

const L = 74, YW = 36, H = 46, HZ = H - 3, DY0 = 4, DY1 = 32, DH = HZ - 3, TH = 2.4, REST = 10;
const PLAN = [[0, 9], [0, 27], [L, YW], [L, 0]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[0, 0, 0], [L, 0, 0], [L, YW, 0], [0, YW, 0], [0, 9, H], [0, 27, H], [L + DH, DY0, HZ + DH * 0.35], [L + DH, DY1, HZ + DH * 0.35]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  // the body: the wedge plan, rounded, stood up; the crease on the front run of its top
  const ring = fillet(PLAN, [3, 3, 3, 3]);
  const inner = fillet([[1.6, 10.6], [1.6, 25.4], [L - 1.6, YW - 1.6], [L - 1.6, 1.6]], [1.8, 1.8, 1.8, 1.8]);
  const body = solid(g);
  body.sil.setAttribute("d", poly(hull(ring.map(([x, y]) => P(x, y, 0)).concat(ring.map(([x, y]) => P(x, y, H))))));
  // the near side: two pressed ribs and a vent
  const side = (t, z) => P(t * L, 27 + t * 9, z);
  let d = open(inner.slice(5, 20).map(([x, y]) => P(x, y, H)));
  for (const t of [0.33, 0.66]) d += seg(side(t, 5), side(t, H - 5));
  for (let k = 0; k < 4; k++) d += seg(side(0.1, 30 + k * 3), side(0.24, 30 + k * 3));
  body.cr.setAttribute("d", d);

  // the door: hinged along the top of the wide end
  const door = mk("g", {}, g);
  const sil = mk("path", { class: "sil hi" }, door), cr = mk("path", { class: "nf lo" }, door);
  const ang = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const s = Math.sin(rad(a)), c = Math.cos(rad(a));
    const at = (h, y, t) => P(L + h * s + t * c, y, HZ - h * c + t * s);
    const pts = [];
    for (const h of [0, DH]) for (const y of [DY0, DY1]) for (const t of [0, TH]) pts.push(at(h, y, t));
    sil.setAttribute("d", poly(hull(pts)));
    cr.setAttribute("d",
      poly(fillet([[2, DY0 + 2], [2, DY1 - 2], [DH - 2, DY1 - 2], [DH - 2, DY0 + 2]], [1.5, 1.5, 1.5, 1.5]).map(([h, y]) => at(h, y, TH))) +
      seg(at(DH * 0.55, DY1 - 5, TH), at(DH * 0.75, DY1 - 5, TH)) + seg(at(6, DY0 + 7, TH), at(6, DY1 - 7, TH)));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  let tgt = null, lastP = null;
  function swing(p) {
    lastP = p;
    let a = REST;
    if (p) {
      const [wx, wy] = unproj(C, p[0], p[1], H / 2);
      if (wy > -25 && wy < YW + 25 && wx > -20 && wx < L + 45) a = maxA * clamp((wx + 10) / (L + 30), 0.3, 1);
    }
    a = Math.round(a);
    if (a === tgt) return;
    tgt = a;
    ang.t = a;
    read.textContent = !p || a === REST ? "rest" : a + "°";
    B.wake();
  }
  swing(null);
  bag.add(pointer(stage, { move: swing, leave: () => swing(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; tgt = null; swing(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "bikelocker",
  means: "A wedge-shaped bike locker: the door on its wide end swings up toward the pointer, higher the nearer the front.",
  rules: [1, 3, 5, 8],
  range: [60, 90, 110],
  tour: [[241, 152], [276, 190], [214, 140], null],
  mount,
});
