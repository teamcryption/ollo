/**
 * Chestnut roaster: a perforated drum on an axle over a brazier of coals,
 * with a hatch along its side and a crank on the near end. The pointer turns
 * the crank: over the roaster the drum spins, faster the further along the
 * drum the pointer is, the hatch and holes rolling round; when it leaves the
 * drum slows and settles with the hatch on top again. At rest the hatch faces
 * up, bright. The slider is how quickly the drum takes up speed.
 *
 * The pattern: a continuous speed (terrain's spring) integrated into an angle;
 * the hit is on the axle's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, flatDot, hull, lerp, poly, prism, proj, rings, seg, unproj, place, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XA = -28, XB = 28, R = 13, ZA = 42, HB = 20, REST = 0.9, TAU = Math.PI * 2, HW = 0.8;
const vis = (t) => 0.612 * Math.cos(t) + 0.5 * Math.sin(t) > 0.12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-36, -20, 0], [36, 20, 0], [36, -20, 0], [-36, 20, 0], [0, 0, ZA + R], [44, 14, ZA + 20], [44, -14, ZA + 20], [44, 14, ZA - 20]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the brazier and its coals
  const [bo, bi] = rings(-36, -20, 36, 20, 6, 1.8);
  put(solid(g), prism(P, front, bo, bi, 0, HB));
  [[-22, -6], [-10, 5], [0, -8], [9, 7], [20, -3], [-2, 2], [26, 8]].forEach(([x, y]) => place(flatDot(g, C, 2, "dot off"), P(x, y, HB)));
  // the stand: the far post, the drum, the near post and the crank
  mk("path", { class: "nf sil", d: seg(P(XA - 5, 0, HB), P(XA - 5, 0, ZA)) + seg(P(XA - 5, 0, ZA), P(XA, 0, ZA)) }, g);
  const drum = solid(g);
  const ring = (x) => Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * TAU; return P(x, R * Math.cos(t), ZA + R * Math.sin(t)); });
  drum.sil.setAttribute("d", poly(hull(ring(XA).concat(ring(XB)))));
  drum.cr.setAttribute("d", poly(ring(XB - 0.8)));
  const holes = [];
  for (let k = 0; k < 14; k++) for (const x of [-21, -7, 7, 21]) holes.push({ a: (k / 14) * TAU, x, el: mk("circle", { class: "dot off", r: 0 }, g) });
  const hatch = mk("path", { class: "nf sil hi" }, g);
  mk("path", { class: "nf sil", d: seg(P(XB + 5, 0, HB), P(XB + 5, 0, ZA)) + seg(P(XB, 0, ZA), P(XB + 6, 0, ZA)) }, g);
  const crank = mk("path", { class: "nf sil" }, g);

  const sp = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const settle = spring(REST);
  let th = REST, over = false, homing = false, last = NaN, rpm = 0;
  const S = (x, t, r = R) => P(x, r * Math.cos(t), ZA + r * Math.sin(t));
  function draw() {
    const a = Math.round(th * 500) / 500;
    if (a === last) return;
    last = a;
    holes.forEach((h) => {
      const t = h.a + a, rel = ((t - a) % TAU + TAU) % TAU, inHatch = Math.abs(h.x) < 14 && rel < HW + 0.2;
      if (!vis(t) || inHatch) { h.el.setAttribute("r", 0); return; }
      const [x, y] = S(h.x, t); h.el.setAttribute("cx", x.toFixed(2)); h.el.setAttribute("cy", y.toFixed(2)); h.el.setAttribute("r", 1.1);
    });
    const edge = (t) => Array.from({ length: 6 }, (_, i) => S(-12 + (i * 24) / 5, t, R + 0.2));
    const arc = (x) => Array.from({ length: 5 }, (_, i) => S(x, a + (i * HW) / 4, R + 0.2));
    hatch.setAttribute("d", vis(a + HW / 2) ? poly(edge(a).concat(arc(12), edge(a + HW).reverse(), arc(-12).reverse())) : "");
    const hub = [XB + 6, 0, ZA], end = [XB + 6, 19 * Math.cos(a), ZA + 19 * Math.sin(a)];
    crank.setAttribute("d", seg(P(...hub), P(...end)) + seg(P(...end), P(end[0] + 9, end[1], end[2])));
  }
  const B = register(stage, (dt) => {
    let m = stepS(sp, dt);
    if (homing) { m = stepS(settle, dt) || m; th = settle.x; if (!m) homing = false; }
    else if (Math.abs(sp.x) > 0.01 || over) {
      th += (sp.x / 60) * TAU * dt; m = true;
      if (!over && sp.x < 6) { homing = true; settle.x = th; settle.v = (sp.x / 60) * TAU; settle.t = REST + TAU * Math.ceil((th - REST) / TAU); }
    }
    draw();
    return m || homing;
  });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZA);
      over = x > -44 && x < 50 && y > -28 && y < 28;
      rpm = over ? Math.round(lerp(12, 60, clamp((x + 30) / 60, 0, 1))) : 0;
      sp.t = rpm; if (over) homing = false;
      read.textContent = over ? rpm + "rpm" : "rest";
      B.wake();
    },
    leave: () => { over = false; sp.t = 0; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "chestnutroaster",
  means: "A chestnut roaster over coals: the pointer turns the crank, and the perforated drum spins faster further along it.",
  rules: [1, 3, 5, 7, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 85], [221, 109], [265, 135], null],
  mount,
});
