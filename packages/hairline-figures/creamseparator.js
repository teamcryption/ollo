/**
 * Cream separator: a milk tank on top, the spinning bowl under it with two
 * spouts, a column with a crank on its side, and a cup under each spout. The
 * pointer turns the crank: over the separator the crank and bowl spin, faster
 * the higher the pointer, and cream and skim pour from the spouts into the
 * cups, the streams lengthening with speed. When it leaves they slow and the
 * crank settles back. At rest the crank is still, bright. The slider is how
 * quickly it takes up speed.
 *
 * The pattern: a continuous speed (terrain's spring) integrated into an angle;
 * the hit is the figure's fixed screen box, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 1.1, TAU = Math.PI * 2, HUB = [12, 0, 28], ARM = 15;
const BOWL = [[38, 9], [42, 14], [52, 14], [57, 9]], TANK = [[60, 9], [64, 19], [80, 19]];
const CUPS = [[0, 32], [34, 0]], TIPS = [[0, 26, 52], [28, 0, 44]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-20, -20, 0], [20, 20, 0], [40, 0, 0], [0, 38, 0], [-19, -19, 80], [19, 19, 80], [HUB[0] + 8, ARM, HUB[2] + ARM]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const lathe = (prof, zl) => {
    const s = solid(g), r = prof.reduce((a, [z, rr]) => (z <= zl ? rr : a), prof[0][1]);
    s.sil.setAttribute("d", poly(hull(prof.flatMap(([z, rr]) => ringAt(P, circ(rr, 32), z)))));
    s.cr.setAttribute("d", open(ringAt(P, run(circ(r - 0.8, 32), front), zl)));
  };
  box(-20, -20, 20, 20, 8, 2, 0, 4);
  box(-6, -6, 6, 6, 6, 1.5, 4, 38);
  lathe(BOWL, 52);
  lathe(TANK, 79);
  mk("path", { class: "nf sil", d: seg(P(0, 12, 54), P(...TIPS[0])) + seg(P(12, 0, 46), P(...TIPS[1])) }, g);
  const marks = Array.from({ length: 8 }, () => mk("circle", { class: "dot off", r: 0 }, g));
  const crank = mk("path", { class: "nf sil hi" }, g);
  const streams = TIPS.map((_, k) => mk("path", { class: "nf dash" }, g));
  CUPS.forEach(([x, y]) => box(x - 6, y - 6, x + 6, y + 6, 6, 1.2, 0, 11));

  const sp = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) }), settle = spring(REST);
  let th = REST, over = false, homing = false, last = "";
  function draw() {
    const a = Math.round(th * 500) / 500, f = clamp(sp.x / 30, 0, 1), key = a + "," + f.toFixed(3);
    if (key === last) return;
    last = key;
    marks.forEach((el, k) => {
      const t = (k / 8) * TAU + a * 3;
      if (0.612 * Math.cos(t) + 0.612 * Math.sin(t) < 0.15) { el.setAttribute("r", 0); return; }
      const [x, y] = P(14.2 * Math.cos(t), 14.2 * Math.sin(t), 47);
      el.setAttribute("cx", x.toFixed(2)); el.setAttribute("cy", y.toFixed(2)); el.setAttribute("r", 1.2);
    });
    const end = [HUB[0], ARM * Math.cos(a), HUB[2] + ARM * Math.sin(a)];
    crank.setAttribute("d", seg(P(6, 0, HUB[2]), P(...HUB)) + seg(P(...HUB), P(...end)) + seg(P(...end), P(end[0] + 7, end[1], end[2])));
    TIPS.forEach(([x, y, z], k) => {
      const [cx, cy] = CUPS[k];
      streams[k].setAttribute("d", f > 0.05 ? seg(P(x, y, z), P(lerp(x, cx, f), lerp(y, cy, f), lerp(z, 11, f))) : "");
    });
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

  const xL = P(-20, 38, 0)[0] - 10, xR = P(40, -20, 0)[0] + 10, yT = P(0, 0, 80)[1], yB = P(20, 38, 0)[1];
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = sx > xL && sx < xR && sy > yT - 14 && sy < yB + 10;
      const rpm = over ? Math.round(lerp(20, 60, clamp((yB - sy) / (yB - yT), 0, 1))) : 0;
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
  name: "creamseparator",
  means: "A cream separator: the pointer turns the crank, the bowl spins, and cream and skim pour from two spouts into cups.",
  rules: [1, 3, 5, 7, 8],
  range: [0.5, 1, 1.6],
  tour: [[198, 75], [198, 115], [198, 200], null],
  mount,
});
