/**
 * Brewer's dray: a low flat wagon on four spoked wheels, a high driver's box
 * at the front, two hooped barrels lying on the deck, and a skid ramp of two
 * rails hooked to the tail with a third barrel waiting at its top. The
 * pointer along the ramp rolls that barrel down to it on a spring; its bung
 * turns as it rolls. At rest the barrel sits on the top of the skid, bright.
 * The slider is how quickly the barrel follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one distance); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DZ = 22, RX = 36, FX = 76, WY = 19, RB = 7, REST = 0.1, SMAX = 0.92;
const LEN = Math.hypot(FX - RX, DZ), SA = DZ / LEN, CA = (FX - RX) / LEN, A0 = Math.atan2(0.5, 0.612);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-40, -15, DZ], [-40, -WY, 0], [84, 8, 0], [84, -8, 0], [36, WY, 0], [-38, 15, 34], [-12, -8, DZ + 2 * RB], [RX, -8, DZ + 2 * RB]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);

  function wheel(cx, cy, R) {
    const ring = (y, r, n = 32) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(cx + r * Math.cos(a), y, R + r * Math.sin(a)); });
    const yN = cy + 1.6, s = solid(g), ri = R - 2.2;
    let d = poly(ring(yN, ri));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; d += seg(P(cx + 2.4 * Math.cos(a), yN, R + 2.4 * Math.sin(a)), P(cx + ri * Math.cos(a), yN, R + ri * Math.sin(a))); }
    put(s, { sil: poly(hull(ring(cy - 1.6, R).concat(ring(yN, R)))), crease: d });
    mk("path", { class: "nf", d: poly(ring(yN + 0.3, 2.4, 16)) }, s.g);
  }
  function rbox(x0, y0, x1, y1, z0, z1, r, b) {
    const [ring, inner] = rings(x0, y0, x1, y1, r, b);
    const pts = (rg, z) => rg.map((q) => P(q.u, q.v, z));
    return { sil: poly(hull(pts(ring, z0).concat(pts(ring, z1)))), crease: poly(pts(inner, z1)) };
  }
  // a barrel lying along y: bulged staves, a head ring, two hoops and a bung that turns with roll
  function barrel(s, cx, cz, roll) {
    const at = (y, r, a) => P(cx + r * Math.cos(a), y, cz + r * Math.sin(a));
    const ring = (y, r, n = 28) => Array.from({ length: n }, (_, i) => at(y, r, (i / n) * Math.PI * 2));
    const arc = (y, r) => Array.from({ length: 13 }, (_, i) => at(y, r, A0 - Math.PI / 2 + (i / 12) * Math.PI));
    const pts = [[-8, RB * 0.86], [-4, RB * 0.97], [0, RB], [4, RB * 0.97], [8, RB * 0.86]].flatMap(([y, r]) => ring(y, r));
    let d = poly(ring(8, RB * 0.86 - 1)) + open(arc(-4.5, RB * 0.97)) + open(arc(4.5, RB * 0.97));
    const b = roll + 1.2;
    if (Math.cos(b - A0) > 0.25) d += seg(at(-1.4, RB, b), at(1.4, RB, b));
    put(s, { sil: poly(hull(pts)), crease: d });
  }

  wheel(-26, -WY, 11);
  wheel(22, -WY, 13);
  put(solid(g), rbox(-40, -15, RX, 15, DZ - 3, DZ, 3, 1.2));
  put(solid(g), rbox(-40, -13, -33, 13, DZ, 34, 2, 0.8));
  barrel(solid(g), -24, DZ + RB, 0.6);
  barrel(solid(g), -8, DZ + RB, 2.1);
  wheel(-26, WY, 11);
  wheel(22, WY, 13);
  // the skid: two rails from the tail down to the ground
  for (const y of [-5, 5]) {
    const a = P(RX, y - 1.3, DZ), b = P(RX, y + 1.3, DZ), c = P(FX, y + 1.3, 0), e = P(FX, y - 1.3, 0);
    const t = (p) => [p[0], p[1] + 1.6];
    put(solid(g), { sil: poly(hull([a, b, c, e, t(a), t(b), t(c), t(e)])), crease: open([a, e]) });
  }
  const keg = solid(g);
  keg.sil.classList.add("hi");

  let last = NaN;
  function draw(s) {
    if (s === last) return;
    last = s;
    const d = s * LEN;
    barrel(keg, RX + d * CA + RB * SA, DZ - d * SA + RB * CA, -d / RB);
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    read.textContent = over === null ? "rest" : Math.round(over * LEN * 4) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(y) > 30 || x < 24 || x > 95 ? null : clamp((x - RX + 4) / (FX - RX), 0, SMAX);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "dray",
  means: "A brewer's dray with a skid ramp at its tail: the pointer along the ramp rolls a barrel down it, its bung turning.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[225, 200], [250, 212], [274, 226], null],
  mount,
});
