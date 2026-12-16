/**
 * Airport terminal: a long hall under one curved roof, a control tower at its
 * end, and two gates with a plane at each. The pointer picks a gate by where
 * it stands: its jet bridge runs out while its plane rolls in to meet it, and
 * the other gate lets go. At rest the first plane is nearly docked, bright.
 * The slider is how long the other gate waits.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 116, D = 102, GX = [28, 79], FAR = 22, STUB = 4, ROLL = 13, NOSE = 45, R = 5.6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wait = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, -4], [W, 0, -4], [0, D, -4], [W, D, -4], [0, 0, 24], [106, 12, 56]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const path = (p, d, cls) => mk("path", { d, class: cls }, p);
  const W3 = (pts) => pts.map((q) => P(...q));
  box(g, 0, 0, W, D, -4, 0, 5, 1.6);
  // lead-in lines on the apron
  path(g, GX.map((x) => seg(P(x, 40, 0), P(x, D - 5, 0))).join(""), "nf dash");

  // the hall: one arched section run along x
  const sect = (x, k = 0) => { const a = [[x, 35 - k, 0], [x, 35 - k, 13]]; for (let i = 1; i < 14; i++) { const t = (i / 14) * Math.PI; a.push([x, 20 + (15 - k) * Math.cos(t), 13 + (14 - k) * Math.sin(t)]); } a.push([x, 5 + k, 13], [x, 5 + k, 0]); return a; };
  path(g, poly(hull(W3(sect(5).concat(sect(93))))), "sil");
  path(g, open(W3(sect(93).slice(1, 12))) + seg(P(5, 35, 13), P(93, 35, 13)), "nf");
  let ribs = "", glass = "";
  for (const x of [22, 40, 58, 76]) ribs += open(W3(sect(x).slice(1, 11)));
  for (let x = 11; x < 92; x += 6) glass += seg(P(x, 35, 2), P(x, 35, 11.5));
  for (const y of [13, 20, 27]) glass += seg(P(93, y, 2), P(93, y, 19));
  path(g, ribs + glass + seg(P(93, 7, 13), P(93, 33, 13)), "nf lo");

  // the tower: a shaft, a flared cab, a cap
  const sq = (h) => rrect(105 - h, 12 - h, 105 + h, 12 + h, 1.6, 4);
  box(g, 100.5, 7.5, 109.5, 16.5, 0, 40, 2, 1);
  const cab = solid(g);
  put(cab, { sil: poly(hull(ringAt(P, sq(5), 39).concat(ringAt(P, sq(8), 48)))), crease: seg(P(109, 20, 47), P(107.5, 17, 40)) + seg(P(101, 20, 47), P(102.5, 17, 40)) + seg(P(113, 16, 47), P(110, 14, 40)) + seg(P(113, 8, 47), P(110, 10, 40)) });
  box(g, 97, 4, 113, 20, 48, 51, 2, 1.2);
  path(g, seg(P(105, 12, 51), P(105, 12, 60)), "nf");

  const gates = GX.map((cx, k) => {
    const gg = mk("g", {}, g), parts = [];
    const dyn = (cls, f) => { const el = mk("path", { class: cls }, gg); parts.push([el, f]); return el; };
    const at = (pts, y) => pts.map(([x, v, z]) => P(cx + x, y + v, z));
    const flat = (pts) => (y) => poly(fillet(at(pts, y), pts.map(() => 2), 3));
    const tube = (secs, x, n = 18) => (y) => poly(hull(secs.flatMap(([v, r, z]) => circ(r, n).map((q) => P(cx + x + q.u, y + v, z + q.v)))));
    dyn("", flat([[-3, 13, 7], [-23, 20, 7], [-23, 25, 7], [-3, 25, 7]]));
    dyn("", flat([[-1, 35, 11], [-9, 40, 11], [-9, 43, 11], [-1, 41, 11]]));
    const hull1 = dyn("sil", tube([[0, 1.4, 7], [2.5, 3.6, 7.6], [8, R, 8.6], [29, R, 8.6], [43, 1.5, 11]], 0));
    dyn("", tube([[13, 2.4, 4.4], [19, 2.2, 4.4]], 13, 14));
    dyn("", flat([[4, 14, 7], [23, 21, 7], [23, 26, 7], [4, 26, 7]]));
    dyn("", flat([[1, 35, 11], [9, 40, 11], [9, 43, 11], [1, 41, 11]]));
    dyn("", flat([[0, 29, 14], [0, 38, 28], [0, 43, 28], [0, 42, 11.5]]));
    dyn("nf lo", (y) => { let d = ""; for (let v = 8; v < 34; v += 2.6) d += seg(P(cx + 5, y + v, 11), P(cx + 5, y + v + 1.1, 11)); return d + open(at([[-3, 4.5, 11.5], [0, 3.6, 12], [3.4, 4.5, 11]], y)); });
    // the jet bridge: a tunnel in two sleeves, a hood at its end, a wheeled leg
    const pr = (x0, y0, x1, y1, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, 1, 0.8); return prism(P, front, a, i, z0, z1); };
    const bar = (f) => { dyn("", (_y, e) => pr(...f(e)).sil); dyn("nf lo", (_y, e) => pr(...f(e)).crease); };
    bar((e) => [cx + 10.5, 33 + e, cx + 13.5, 36 + e, 0, 8]);
    bar((e) => [cx + 8.6, 34, cx + 15.4, 34 + e, 8, 15]);
    bar((e) => [cx + 7.8, 34, cx + 16.2, 38 + e * 0.35, 7.4, 15.8]);
    bar((e) => [cx + 5.4, 33 + e, cx + 16.4, 39 + e, 7.4, 16]);
    return { k, parts, hull1, e: tween(k === 0 ? 0.8 : 0.05), last: NaN };
  });
  function draw(q, e) {
    if (e === q.last) return;
    q.last = e;
    const y = NOSE + (1 - e) * ROLL, len = STUB + (FAR - STUB - 4) * e;
    for (const [el, f] of q.parts) el.setAttribute("d", f(y, len));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const q of gates) { draw(q, tval(q.e, now)); if (!tdone(q.e, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = GX.map((x) => P(x, 62, 6));
  const hit = ([sx, sy]) => { const k = Math.abs(mids[0][0] - sx) < Math.abs(mids[1][0] - sx) ? 0 : 1; return Math.hypot(mids[k][0] - sx, mids[k][1] - sy) < 95 ? k : -1; };
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), first = act === -2;
    act = a;
    gates.forEach((q, k) => {
      tset(q.e, a < 0 ? (k === 0 ? 0.8 : 0.05) : k === a ? 1 : 0, now, first || k === a ? 0 : wait);
      q.hull1.classList.toggle("hi", k === (a < 0 ? 0 : a));
    });
    read.textContent = a < 0 ? "rest" : a === 0 ? "18 m" : "22 m";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wait = v; }, destroy: bag.dispose };
}

hairline({
  name: "airportterminal",
  means: "A terminal with two gates: the jet bridge under the pointer runs out as its plane rolls in, and the other gate lets go.",
  rules: [1, 2, 5, 6],
  range: [0, 80, 200],
  tour: [[150, 190], [250, 230], [140, 200], null],
  mount,
});
