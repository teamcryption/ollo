/**
 * Blood test lab: a benchtop analyser with a sample carousel on top, a
 * status window and a wide intake bay on its front, and a loading deck where
 * six tube racks stand in a row, each holding a few capped tubes. The
 * pointer picks a rack by where it stands: it slides into the analyser's
 * bay, the part inside hidden by the body, and its neighbours edge forward,
 * staggered from it. At rest one rack is half in, bright, the others stand
 * unevenly on the deck. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the rack
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fit, poly, prism, proj, rings, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, RW = 10, PITCH = 15.5, RL = 27, FY = 30, IN = 17, FAV = 3;
const COUNT = [5, 3, 4, 5, 2, 4], REST = [36, 38, 35, FY - 9, 37, 35];
const X0 = 5.5, W = X0 * 2 + (N - 1) * PITCH + RW;
const tube = circ(1.7, 14), cap = circ(2.2, 14);
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[0, 0, 0], [W, 0, 0], [W, FY + 36, 0], [0, FY + 36, 0], [0, 0, 52], [W, 0, 52], [0, FY + 36, 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6, par = g) => {
    const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(par);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const onFace = (u0, v0, u1, v1, r) => poly(rrect(u0, v0, u1, v1, r, 3).map((q) => P(q.u, FY, q.v)));

  blk(0, 0, W, FY, 0, 48, 5, 1.6);
  mk("path", { d: onFace(2.5, 3, W - 2.5, 33, 2), class: "nf" }, g);
  mk("path", { d: onFace(8, 38, 34, 44, 1.2), class: "nf lo" }, g);
  put(solid(g), prism(P, front, at(circ(13, 40), W - 22, 15), at(circ(11.6, 40), W - 22, 15), 48, 51));
  put(solid(g), prism(P, front, at(circ(3, 20), W - 22, 15), null, 51, 54));
  blk(-1, FY, W + 1, FY + 36, 0, 3, 2, 1);
  const rg = mk("g", {}, g);

  const racks = COUNT.map((n, k) => {
    const grp = mk("g", {}, rg), body = solid(grp), tubes = [];
    for (let t = 0; t < n; t++) tubes.push({ t: solid(grp), c: solid(grp) });
    return { k, n, x0: X0 + k * PITCH, grp, body, tubes, y: tween(REST[k]), last: NaN };
  });

  function draw(r, y0) {
    if (Math.abs(y0 - r.last) < 1e-3) return;
    r.last = y0;
    const a = Math.max(y0, FY + 0.3), [ring, inner] = rings(r.x0, a, r.x0 + RW, y0 + RL, a > y0 ? 0.4 : 1.6, 0.6);
    put(r.body, prism(P, front, ring, inner, 3, 10));
    const xc = r.x0 + RW / 2;
    r.tubes.forEach((tb, t) => {
      const ty = y0 + 4 + t * 4.8, show = ty - 2.2 > FY;
      put(tb.t, show ? prism(P, front, at(tube, xc, ty), null, 10, 27) : { sil: "", crease: "" });
      put(tb.c, show ? prism(P, front, at(cap, xc, ty), null, 27, 30) : { sil: "", crease: "" });
    });
  }

  let painted = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const r of racks) { draw(r, tval(r.y, now)); if (!tdone(r.y, now)) moving = true; }
    const order = racks.slice().sort((p, q) => p.x0 + p.y.to - (q.x0 + q.y.to));
    const key = order.map((r) => r.k).join();
    if (key !== painted) { painted = key; for (const r of order) rg.appendChild(r.grp); }
    return moving;
  });
  bag.add(B.unregister);

  /** The rack whose resting middle is nearest the pointer's x on screen; -1 off the deck. */
  const mids = racks.map((r) => P(r.x0 + RW / 2, REST[r.k] + RL / 2, 12));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 14 && Math.abs(mids[best][1] - sy) < 45 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    racks.forEach((r, k) => {
      const d = Math.abs(k - a);
      const y = a < 0 ? REST[k] : d === 0 ? FY - IN : d === 1 ? FY + 1 : d === 2 ? FY + 3 : REST[k] + 2;
      tset(r.y, y, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      r.body.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `${racks[a].n} tubes`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "labbloodtest",
  means: "A blood analyser: the tube rack under the pointer slides into its intake bay, and the racks beside it edge forward in turn.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[130, 195], [185, 220], [240, 250], null],
  mount,
});
