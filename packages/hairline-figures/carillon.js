/**
 * Carillon: six graduated bells hung in a row from a beam on two posts, with
 * a baton clavier in front, one wooden handle under each bell. The pointer
 * picks a bell by where it stands: its baton is pressed and the bell swings
 * out toward the reader, and the bells beside it swing a little, staggered
 * from it. At rest one bell is swung part way, bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the bell
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rad, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SZ = [1.3, 1.14, 1.0, 0.88, 0.77, 0.67], H = 74, FAV = 2, SW = 26, GAP = 3;
const PROF = [[0.45, 0], [0.56, 0.14], [0.6, 0.45], [0.74, 0.78], [1, 1]];
const xs = []; let X1 = 6; for (const s of SZ) { xs.push(X1 + 8 * s); X1 += 16 * s + GAP; } X1 += 3;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-4, -4, 0], [X1 + 4, 44, 0], [X1 + 4, -4, 0], [-4, 44, 0], [-4, 0, H + 6], [X1 + 4, 0, H + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const post = (x0) => { const [r, i] = rings(x0, -3, x0 + 5, 3, 1.5, 0.7); put(solid(g), prism(P, front, r, i, 0, H + 6)); };
  post(-4);
  const bells = SZ.map((s, k) => {
    const grp = mk("g", {}, g), stem = mk("path", { class: "nf" }, grp), body = mk("path", { class: "sil" }, grp), lip = mk("path", { class: "nf lo" }, grp);
    return { k, s, x: xs[k], grp, stem, body, lip, a: tween(k === FAV ? 15 : 0), last: NaN };
  });
  { const [r, i] = rings(-4, -3.5, X1 + 4, 3.5, 2, 0.8); put(solid(g), prism(P, front, r, i, H, H + 6)); }
  post(X1 - 1);
  // the clavier: a bench in front, one baton per bell
  { const [r, i] = rings(0, 24, X1, 36, 2, 1); put(solid(g), prism(P, front, r, i, 0, 14)); }
  const batons = bells.map((b) => ({ b, el: solid(g), last: NaN }));

  function drawBell(b, deg) {
    if (deg === b.last) return false;
    b.last = deg;
    const a = rad(deg), R = 8 * b.s, L = 17 * b.s, pz = H - 4, pts = [];
    let mouth = null;
    for (const [f, t] of PROF) {
      const d = t * L + 3, ring = ringAt(P, disc(b.x, d * Math.sin(a), R * f), pz - d * Math.cos(a));
      pts.push(...ring); mouth = ring;
    }
    b.body.setAttribute("d", poly(hull(pts)));
    b.lip.setAttribute("d", poly(mouth));
    b.stem.setAttribute("d", seg(P(b.x, 0, H), P(b.x, 3 * Math.sin(a), pz - 3 * Math.cos(a))));
    return true;
  }
  function drawBaton(bt, deg) {
    const p = (deg / SW) * 3.5;
    if (p === bt.last) return;
    bt.last = p;
    const [r, i] = rings(bt.b.x - 2, 22, bt.b.x + 2, 42, 1.4, 0.6);
    put(bt.el, prism(P, front, r, i, 15 - p, 18.5 - p));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    bells.forEach((b, k) => {
      const v = tval(b.a, now);
      drawBell(b, v); drawBaton(batons[k], v);
      if (!tdone(b.a, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);

  const mids = bells.map((b) => P(b.x, 0, H - 4 - 10 * b.s));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 18 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bells.forEach((b, k) => {
      const d = Math.abs(k - a), to = a < 0 ? (k === FAV ? 15 : 0) : d === 0 ? SW : d === 1 ? 9 : d === 2 ? 3 : 0;
      tset(b.a, to, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.body.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "bell " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "carillon",
  means: "Six graduated bells over a baton clavier: the bell under the pointer swings as its baton is pressed, and its neighbours follow.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[165, 112], [215, 116], [262, 140], null],
  mount,
});
