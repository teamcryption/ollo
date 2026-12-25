/**
 * Waterfront apartments: three blocks of flats stepping down along a quay,
 * a roof terrace on each step, two cruisers moored on the water in front.
 * Every flat has a balcony: those near the pointer slide out over the quay,
 * less the farther they are from it, later too. At rest they stand unevenly,
 * one bright. The slider is the stagger.
 *
 * The pattern: a falloff from one chosen cell (riffle over a wall); the hit
 * is on each balcony's resting middle.
 */
const {
  Cam, facing, fillet, fit, hull, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XE = 118, YE = 100, BW = 34, BX = 8, WY = 44, QY = 66, ZQ = 8, FH = 12, FL = [6, 4, 2], OUT = 17, FAV = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[0, 0, 0], [XE, 0, 0], [0, YE, 0], [XE, YE, 0], [BX, 8, ZQ + 6 * FH + 9]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(0, 0, XE, QY, 2.5, 1.5, 0, ZQ);
  box(0, QY, XE, YE, 1, 0.6, 0, 2.5);
  mk("path", { d: [[6, 74, 14], [52, 72, 10], [52, 92, 16], [100, 76, 12], [8, 95, 10], [104, 94, 9]].map(([x, y, l]) => seg(P(x, y, 2.5), P(x + l * 0.8, y, 2.5))).join(""), class: "nf lo" }, g);
  // bollards along the quay edge
  for (const x of [14, 46, 78, 110]) box(x - 1.3, QY - 5, x + 1.3, QY - 2.4, 1.3, 0.4, ZQ, ZQ + 4);

  const cells = [];
  FL.forEach((n, b) => {
    const x0 = BX + b * BW, x1 = x0 + BW, zt = ZQ + n * FH + 3;
    if (b === 0) { box(x0, 8, x1, WY, 1.5, 1.6, ZQ, zt); box(x0 + 7, 14, x1 - 9, 30, 1.5, 1, zt, zt + 7); }
    else {
      box(x0, 8, x1, WY, 1.5, 1.6, ZQ, zt);
      box(x1 - 14, 13, x1 - 5, 25, 1.5, 0.9, zt, zt + 3.5);
    }
    // windows on the end wall this step leaves showing
    let d = "";
    const from = b < 2 ? FL[b + 1] : 0;
    for (let f = from; f < n; f++) for (const y of [14, 28]) d += poly([P(x1, y, ZQ + f * FH + 4.5), P(x1, y + 8, ZQ + f * FH + 4.5), P(x1, y + 8, ZQ + f * FH + 10.5), P(x1, y, ZQ + f * FH + 10.5)]);
    mk("path", { d, class: "nf lo" }, g);
    for (let f = 0; f < n; f++) {
      const z = ZQ + f * FH + 1.5, k = cells.length;
      mk("path", { d: poly([P(x0 + 6, WY, z), P(x1 - 6, WY, z), P(x1 - 6, WY, z + 9.5), P(x0 + 6, WY, z + 9.5)]) + seg(P(x0 + BW / 2, WY, z), P(x0 + BW / 2, WY, z + 9.5)), class: "nf lo" }, g);
      cells.push({ b, f, x0: x0 + 3.5, x1: x1 - 3.5, z, rest: [4, 7, 5, 8, 4.5, 6, 5, 9, 4, 6.5, 8, 5][k] });
    }
  });
  // paint lower storeys first: a balcony pushed out passes in front of the one below
  const balG = mk("g", {}, g);
  for (const c of [...cells].sort((a, b) => a.f - b.f || a.b - b.b)) { c.el = solid(balG); c.d = tween(c.rest); c.last = NaN; }

  const boat = (x0, x1, y0, y1) => {
    const ym = (y0 + y1) / 2, z = 2.5;
    const plan = (d) => fillet([[x0 + d, y0 + d], [x1 - 13, y0 + d], [x1 - d * 2, ym], [x1 - 13, y1 - d], [x0 + d, y1 - d]], [2, 8, 1.5, 8, 2]);
    const at = (p, h) => p.map(([x, y]) => P(x, y, h));
    mk("path", { d: poly(hull(at(plan(2.4), z).concat(at(plan(0), z + 5.5)))), class: "sil" }, g);
    mk("path", { d: poly(at(plan(1.5), z + 5.5)), class: "nf lo" }, g);
    box(x0 + 8, y0 + 3.4, x1 - 15, y1 - 3.4, 2, 1, z + 5.5, z + 10.5);
  };
  boat(8, 50, 78, 92); boat(64, 102, 78, 91);

  function draw(c, d) {
    d = Math.round(d * 20) / 20;
    if (d === c.last) return;
    c.last = d;
    const [o, i] = rings(c.x0, WY, c.x1, WY + d, 1.2, 0.8);
    put(c.el, prism(P, front, o, i, c.z - 1, c.z + 4));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cells) { draw(c, tval(c.d, now)); if (!tdone(c.d, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = cells.map((c) => P((c.x0 + c.x1) / 2, WY + 4, c.z + 4));
  function hit([sx, sy]) {
    let best = -1, bd = 46;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cells.forEach((c, k) => {
      const far = (j) => (j < 0 ? 0 : Math.hypot(c.b - cells[j].b, c.f - cells[j].f));
      tset(c.d, a < 0 ? c.rest : Math.max(3, OUT - far(a) * 4.2), now, far(from) * stag);
      c.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : OUT * 10 + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "waterfrontflats",
  means: "Stepped flats on a quay with two boats: balconies slide out around the pointer, less and later the farther they are.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[158, 110], [205, 180], [262, 236], null],
  mount,
});
