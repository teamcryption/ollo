/**
 * Servant bell board: a board with a row of four indicator windows, each with
 * its flag, and a row of bells on coiled stalks along its top. The pointer
 * picks a room by where it stands: that window's flag drops and its bell
 * swings, the bells beside it nodding less, staggered from it. At rest one
 * flag is down, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (bookshelf); the pick is the bell
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, BW = 104, BH = 46, XS = [17, 40, 64, 87], FAV = 2, PZ = 70;
const deg = Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = 45 * value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[0, -6, 0], [BW, -6, 0], [0, 0, PZ + 2], [BW, 8, PZ + 2], [BW, 0, 0], [0, 8, 50]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(0, -6, BW, 0, 2, 1); put(solid(g), prism(P, front, r, i, 0, BH)); }
  const face = (pts) => pts.map(([x, z]) => P(x, 0.05, z));
  const rr = (x0, z0, x1, z1, r) => fillet(face([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]), [r, r, r, r], 3);
  const items = XS.map((x, k) => {
    mk("path", { class: "nf lo", d: poly(rr(x - 8, 8, x + 8, 26, 2)) }, g);
    const flag = mk("path", {}, g);
    const [br, bi] = rings(x - 1.6, -4, x + 1.6, -1, 0.7, 0.3);
    put(solid(g), prism(P, front, br, bi, BH, BH + 4));
    return { k, x, flag, f: tween(k === FAV ? 1 : 0), t: tween(k === FAV ? 10 : 0), last: "" };
  });
  items.forEach((it) => { const stalk = mk("path", { class: "nf sil" }, g), b = solid(g); return Object.assign(it, { stalk, b }); });

  function draw(it, f, t) {
    const key = f.toFixed(3) + "," + t.toFixed(2);
    if (key === it.last) return;
    it.last = key;
    it.flag.setAttribute("d", poly(rr(it.x - 6, 18 - 8 * f, it.x + 6, 24 - 8 * f, 1.2)));
    const c = Math.cos(t * deg), s = Math.sin(t * deg);
    const at = (q, d, r) => { const u = q.u * r, z = -d; return P(it.x + u * c - z * s, -2.5 + q.v * r, PZ + u * s + z * c); };
    const top = circ(1, 24).map((q) => at(q, 3, 2.6)), foot = circ(1, 24).map((q) => at(q, 15, 7.5));
    it.b.sil.setAttribute("d", poly(hull(top.concat(foot))));
    const lip = circ(1, 24).filter(front).map((q) => at(q, 13, 7.1));
    it.b.cr.setAttribute("d", open(lip));
    // the coiled stalk: a zigzag from the bracket up to the bell's crown
    let d = "", prev = P(it.x, -2.5, BH + 4);
    for (let i = 1; i <= 8; i++) { const q = at({ u: i % 2 ? 0.9 : -0.9, v: 0 }, 3 + (1 - i / 8) * (PZ - 3 - BH - 4), 1); d += seg(prev, q); prev = q; }
    it.stalk.setAttribute("d", d);
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const it of items) { draw(it, tval(it.f, now), tval(it.t, now)); if (!tdone(it.f, now) || !tdone(it.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let over = -1;
  function retarget() {
    const now = performance.now(), a = over < 0 ? FAV : over;
    for (const it of items) {
      const d = Math.abs(it.k - a);
      tset(it.f, it.k === a ? 1 : 0, now, d * stag);
      tset(it.t, over < 0 ? (d ? 0 : 10) : [26, 10, 4, 0][d], now, d * stag);
      it.flag.setAttribute("class", it.k === a ? "hi" : "");
    }
    read.textContent = over < 0 ? "rest" : "room " + (over + 1);
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      let best = -1, bd = Infinity;
      for (const it of items) { const sx = P(it.x, 0, BH / 2)[0], d = Math.abs(p[0] - sx); if (d < bd) { bd = d; best = it.k; } }
      const inY = p[1] > P(0, 0, PZ + 6)[1] - 10 && p[1] < P(BW, 0, 0)[1] + 10;
      over = bd < 16 && inY ? best : -1;
      retarget();
    },
    leave: () => { over = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { stag = 45 * v; }, destroy: bag.dispose };
}

hairline({
  name: "bellboard",
  means: "A servant bell board: the pointer picks a room, its indicator flag drops and its bell swings, neighbours nodding less.",
  rules: [1, 2, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[141, 127], [223, 168], [262, 188], null],
  mount,
});
