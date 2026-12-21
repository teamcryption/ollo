/**
 * Sewing pattern: a cutting table with a length of fabric on it, a tissue
 * pattern of five panels folded along it, and a pin cushion at the far
 * corner. The pointer picks a panel along the table: the tissue unfolds up
 * to it, panel after panel laid flat and pinned, the rest still standing in
 * folds, staggered from the one chosen. At rest two panels are pinned and
 * the first fold stands up, bright. The slider is the stagger.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, W = 16, X0 = 8, Y0 = 10, Y1 = 50, TX = 112, TY = 62, FAV = 2;
const restA = (k) => (k < 2 ? 0 : Math.min(78, 28 + (k - 2) * 24));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[0, 0, -6], [TX, TY, -6], [TX, 0, -6], [0, TY, -6], [X0 + 4 * W, Y0, W], [TX - 8, 6, 12]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (sol, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(sol, prism(P, front, o, i, z0, z1)); };

  box(solid(g), 0, 0, TX, TY, 3, 1.2, -6, 0);
  const cloth = solid(g);
  box(cloth, 4, 5, X0 + N * W + 6, TY - 5, 2, 1, 0, 0.8);
  const pins = [];
  const panels = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    const sil = mk("path", { class: "sil" }, grp), cr = mk("path", { class: "nf lo" }, grp);
    const pin = mk("path", { class: "nf lo" }, grp), head = mk("circle", { class: "dot m", r: 0 }, grp);
    panels.push({ k, x: X0 + k * W, sil, cr, pin, head, a: tween(restA(k)), last: NaN });
    pins.push(head);
  }
  // pin cushion: a round pad on a short base, pins standing in it
  const cushion = solid(g);
  box(cushion, TX - 15, 3, TX - 3, 15, 6, 1.4, 0.8, 7);
  mk("path", { class: "nf lo", d: seg(P(TX - 11, 7, 7), P(TX - 12, 6, 12)) + seg(P(TX - 7, 9, 7), P(TX - 6, 8, 12.5)) }, cushion.g);
  mk("circle", { class: "dot off", r: 1.6, cx: P(TX - 12, 6, 12)[0], cy: P(TX - 12, 6, 12)[1] }, cushion.g);
  mk("circle", { class: "dot off", r: 1.6, cx: P(TX - 6, 8, 12.5)[0], cy: P(TX - 6, 8, 12.5)[1] }, cushion.g);

  const Z = 0.8;
  function draw(p, a) {
    if (a === p.last) return;
    p.last = a;
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
    const at = (u, y, t) => P(p.x + u * c - t * s, y, Z + u * s + t * c);
    const pts = [];
    for (const u of [0.4, W - 0.4]) for (const y of [Y0, Y1]) for (const t of [0, 0.6]) pts.push(at(u, y, t));
    p.sil.setAttribute("d", poly(hull(pts)));
    // the cutting line and a notch, printed on the tissue
    p.cr.setAttribute("d", seg(at(3, Y0 + 4, 0.6), at(3, Y1 - 4, 0.6)) + seg(at(W - 3, Y0 + 4, 0.6), at(W - 3, Y1 - 4, 0.6)) + seg(at(3, 30, 0.6), at(6, 30, 0.6)));
    const flat = a < 1.5;
    const ph = P(p.x + W / 2, 18, Z + 3.2);
    p.pin.setAttribute("d", flat ? seg(P(p.x + W / 2 - 2, 15, Z + 0.6), ph) : "");
    p.head.setAttribute("r", flat ? 2 : 0);
    p.head.setAttribute("cx", ph[0]); p.head.setAttribute("cy", ph[1]);
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    panels.forEach((p) => { draw(p, tval(p.a, now)); if (!tdone(p.a, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, Z);
    if (x < X0 - 4 || x > X0 + N * W + 2 || y < Y0 - 6 || y > Y1 + 6) return -1;
    return clamp(Math.floor((x - X0) / W), 0, N - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    panels.forEach((p, k) => {
      const ang = a < 0 ? restA(k) : k <= a ? 0 : Math.min(78, 30 + (k - a - 1) * 24);
      tset(p.a, ang, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + " pins";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "sewingpattern",
  means: "A tissue sewing pattern on a cutting table: it unfolds up to the panel under the pointer, each flat panel pinned down.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[158, 130], [187, 145], [245, 173], null],
  mount,
});
