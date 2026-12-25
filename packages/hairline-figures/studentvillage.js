/**
 * Student village: three gabled halls round a courtyard, a long one at the
 * back, one down the left and a low one on the right, with a tree and a bike
 * rack in the yard. Every room has a window, its blind down when dark. The pointer
 * picks a window: the rooms round it light up, nearest first, the light
 * spreading out from it. At rest a scatter of rooms is lit and one window is
 * bright. The slider is the stagger.
 *
 * The pattern: a field of small parts, picked on their fixed rest positions.
 */
const {
  Cam, circ, facing, fillet, fit, hull, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

// x0, y0, x1, y1, storeys, ridge along x?
const BL = [[0, 0, 92, 20, 4, true], [0, 26, 20, 92, 3, false], [66, 30, 90, 60, 2, false]];
const SH = 9, ZB = 2, R = 30, FAV = 13;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-6, -6, 0], [98, -6, 0], [98, 98, 0], [-6, 98, 0], [46, 10, ZB + 4 * SH + 10]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.9) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const flat = (pts, r = 0.5) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  box(g, -6, -6, 98, 98, 0, ZB, 8, 2);
  mk("path", { class: "nf lo", d: seg(P(24, 64, ZB), P(62, 64, ZB)) + seg(P(42, 24, ZB), P(42, 92, ZB)) }, g);
  const wins = [];
  function hall(par, [x0, y0, x1, y1, n, alongX]) {
    const h = ZB + n * SH;
    box(par, x0, y0, x1, y1, ZB, h, 1, 1);
    // a gabled roof: the eaves ring, hulled with the ridge
    const m = alongX ? (y0 + y1) / 2 : (x0 + x1) / 2, rise = 9;
    const foot = [[x0 - 1.5, y0 - 1.5], [x1 + 1.5, y0 - 1.5], [x1 + 1.5, y1 + 1.5], [x0 - 1.5, y1 + 1.5]].map(([x, y]) => P(x, y, h));
    const ridge = alongX ? [P(x0 - 1.5, m, h + rise), P(x1 + 1.5, m, h + rise)] : [P(m, y0 - 1.5, h + rise), P(m, y1 + 1.5, h + rise)];
    const roof = solid(par);
    roof.sil.setAttribute("d", poly(fillet(hull(foot.concat(ridge)), [1, 1, 1, 1, 1, 1].slice(0, hull(foot.concat(ridge)).length))));
    roof.cr.setAttribute("d", seg(...(alongX ? [P(x0 + 1, m, h + rise - 0.6), P(x1 + 0.6, m, h + rise - 0.6)] : [P(m, y0 + 1, h + rise - 0.6), P(m, y1 + 0.6, h + rise - 0.6)])));
    // windows on the two faces you see: one per room
    const faces = [["y", y1, x0, x1], ["x", x1, y0, y1]];
    for (const [ax, at, a0, a1] of faces) {
      const cols = Math.max(1, Math.floor((a1 - a0 - 4) / 10));
      const step = (a1 - a0) / cols;
      for (let s = 0; s < n; s++) for (let c = 0; c < cols; c++) {
        const u = a0 + step * (c + 0.5), z = ZB + s * SH + 2.2;
        const q = (uu, zz) => (ax === "y" ? [uu, at, zz] : [at, uu, zz]);
        const pane = mk("path", { class: "nf lo", d: flat([q(u - 2.6, z), q(u + 2.6, z), q(u + 2.6, z + 5), q(u - 2.6, z + 5)]) }, par);
        const dot = mk("circle", { class: "dot off", r: 1.1 }, par), sp = P(...q(u, z + 2.5));
        dot.setAttribute("cx", sp[0]); dot.setAttribute("cy", sp[1]);
        const bd = seg(P(...q(u - 2, z + 1.7)), P(...q(u + 2, z + 1.7))) + seg(P(...q(u - 2, z + 3.4)), P(...q(u + 2, z + 3.4)));
        wins.push({ w: q(u, z + 2.5), sp, pane, dot, bd, blind: mk("path", { class: "nf lo" }, par), s: tween(0), lit: null });
      }
    }
  }
  hall(mk("g", {}, g), BL[0]);
  hall(mk("g", {}, g), BL[1]);
  // the tree, then the low hall, then the bike rack nearest
  put(solid(g), prism(P, front, disc(44, 44, 1.6), disc(44, 44, 0.8), ZB, ZB + 12));
  const crown = [];
  for (const [r, z] of [[5, 10], [8, 15], [8.5, 19], [6, 24], [2, 27]]) crown.push(...ringAt(P, disc(44, 44, r), ZB + z));
  mk("path", { class: "sil", d: poly(hull(crown)) }, g);
  hall(mk("g", {}, g), BL[2]);
  box(g, 28, 74, 60, 76, ZB, ZB + 1, 1, 0.4);
  let hoops = "";
  for (let x = 31; x <= 58; x += 4.5) hoops += seg(P(x, 75, ZB + 1), P(x, 75, ZB + 5)) + seg(P(x, 75, ZB + 5), P(x + 2.5, 75, ZB + 5)) + seg(P(x + 2.5, 75, ZB + 5), P(x + 2.5, 75, ZB + 1));
  mk("path", { class: "nf", d: hoops }, g);

  const restLit = (i) => (i * 7 + 3) % 11 < 3;
  wins.forEach((w, i) => { w.s = tween(restLit(i) ? 1 : 0); });
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const w of wins) {
      const on = tval(w.s, now) > 0.5;
      if (on !== w.lit) { w.lit = on; w.dot.setAttribute("class", on ? "dot m" : "dot off"); w.pane.classList.toggle("lo", !on); w.blind.setAttribute("d", on ? "" : w.bd); }
      if (!tdone(w.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = 9;
    wins.forEach((w, i) => { const d = Math.hypot(w.sp[0] - sx, w.sp[1] - sy); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    let n = 0;
    const o = wins[a < 0 ? FAV : a].w;
    wins.forEach((w, i) => {
      const d = Math.hypot(w.w[0] - o[0], w.w[1] - o[1], w.w[2] - o[2]), on = a < 0 ? restLit(i) : d < R;
      if (on && a >= 0) n++;
      tset(w.s, on ? 1 : 0, now, a < 0 ? 0 : (d / 8) * stag);
      w.pane.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : n + " rooms";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "studentvillage",
  means: "Student halls round a courtyard with a tree and bike rack: rooms light up around the window under the pointer, nearest first.",
  rules: [1, 2, 3, 4],
  range: [0, 40, 80],
  tour: [[211, 105], [232, 129], [253, 153], null],
  mount,
});
