/**
 * Car diagnostics: a car with its bonnet up, three parts in the engine bay
 * (battery, engine block, air box), and a cable from the car to a tablet on
 * a stand beside it. The pointer picks a part by where it is across the bay:
 * that part lifts out to be read, its neighbours a little, staggered. At rest
 * the block sits a touch raised, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row, picked by rest screen x.
 */
const {
  Cam, fit, facing, circ, fillet, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, clamp, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 64, W = 28, BZ = 15, PX = 54, YS = [7, 14, 21], HS = [6, 9, 5], REST = [0, 2, 0], FAV = 1, LIFT = 17;
const CODES = ["P0562", "P0301", "P0101"], SX = 86, SY = -10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, 0], [0, W, 0], [SX + 6, SY + 10, 0], [SX, SY - 11, 40], [PX, 7, BZ + 7 + LIFT], [44, 14, 31]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (cx, y) => {
    const pts = [];
    for (let i = 0; i < 18; i++) { const t = (i / 18) * Math.PI * 2; pts.push(P(cx + 6 * Math.cos(t), y, 6 + 6 * Math.sin(t))); }
    return poly(pts);
  };
  for (const cx of [13, 51]) mk("path", { d: wheel(cx, 1.5), class: "lo" }, g);
  const [bR, bI] = rings(0, 0, L, W, 8, 1.5);
  const body = solid(g);
  put(body, prism(P, front, bR, bI, 5, BZ));
  mk("path", { d: poly(ringAt(P, rrect(46, 3, 61, 25, 3, 4), BZ)), class: "nf lo" }, body.g);
  const foot = rrect(8, 2, 42, W - 2, 6, 6), top = rrect(14, 4.5, 34, W - 4.5, 4, 6), inn = rrect(15.3, 5.8, 32.7, W - 5.8, 3, 6);
  const cab = solid(g);
  put(cab, { sil: poly(hull(ringAt(P, foot, BZ).concat(ringAt(P, top, 26)))), crease: open(ringAt(P, run(inn, front), 26)) });
  mk("path", { d: poly(fillet([[24, W - 1.9, 16.5], [39, W - 1.9, 16.5], [34, W - 4.3, 24.5], [26, W - 4.3, 24.5]].map((q) => P(...q)), [1.5, 1.5, 2, 2])), class: "nf lo" }, cab.g);
  // the bonnet, propped up from its hinge at the windscreen
  const bon = [[44, 3, BZ], [44, 25, BZ], [52.5, 24, 30.5], [52.5, 4, 30.5]].map((q) => P(...q));
  mk("path", { d: poly(fillet(bon, [1, 1, 3, 3])), class: "sil" }, g);
  mk("path", { d: seg(P(46, 5, BZ), P(51, 5, 28)), class: "nf lo" }, g);
  for (const cx of [13, 51]) mk("path", { d: wheel(cx, W - 1.5), class: "sil" }, g);

  const parts = YS.map((y, k) => ({ k, y, s: solid(g), z: tween(REST[k]), last: NaN }));
  // the cable, the stand and the tablet
  const cab2 = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16; cab2.push(P(lerp3(62, 76, SX, t), lerp3(6, 2, SY, t), lerp3(9, -3, 3, t) + 0.5)); }
  mk("path", { d: open(cab2), class: "nf lo" }, g);
  const st = solid(g);
  put(st, prism(P, front, circ(6, 20).map((q) => ({ ...q, u: q.u + SX, v: q.v + SY })), null, 0, 1.5));
  mk("path", { d: seg(P(SX, SY, 1.5), P(SX, SY, 24)), class: "nf sil" }, g);
  const tab = [[SX + 1, SY - 10, 24], [SX + 1, SY + 10, 24], [SX - 2, SY + 10, 39], [SX - 2, SY - 10, 39]].map((q) => P(...q));
  mk("path", { d: poly(fillet(tab, [2, 2, 2, 2])), class: "sil" }, g);
  let scr = poly(fillet([[SX + 0.6, SY - 8, 26], [SX + 0.6, SY + 8, 26], [SX - 1.6, SY + 8, 37], [SX - 1.6, SY - 8, 37]].map((q) => P(...q)), [1, 1, 1, 1]));
  for (let i = 0; i < 3; i++) scr += seg(P(SX + 0.1 - i * 0.5, SY - 5, 29 + i * 2.5), P(SX + 0.1 - i * 0.5, SY + 2 - i * 2, 29 + i * 2.5));
  mk("path", { d: scr, class: "nf lo" }, g);

  function draw(p, lift) {
    if (lift === p.last) return;
    p.last = lift;
    const [r, i] = rings(PX - 6, p.y - 3, PX + 6, p.y + 3, 2, 0.8);
    put(p.s, prism(P, front, r, i, BZ + lift, BZ + lift + HS[p.k]));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    parts.forEach((p) => { draw(p, tval(p.z, now)); if (!tdone(p.z, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  const xs = YS.map((y) => P(PX, y, BZ)[0]);
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, BZ + 4);
    if (x < 40 || x > L + 8 || y < -6 || y > W + 6) return -1;
    let b = 0;
    xs.forEach((v, k) => { if (Math.abs(sx - v) < Math.abs(sx - xs[b])) b = k; });
    return b;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    parts.forEach((p, k) => {
      tset(p.z, a < 0 ? REST[k] : k === a ? LIFT : clamp(5 - 3 * Math.abs(k - a), 0, 5), now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : CODES[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}
function lerp3(a, b, c, t) { return (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c; }

hairline({
  name: "cardiagnostics",
  means: "A car with its bonnet up, cabled to a tablet on a stand: the engine-bay part under the pointer lifts out to be read.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[214, 133], [201, 139], [188, 146], null],
  mount,
});
