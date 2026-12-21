/**
 * Neighbourhood watch: a street of three different houses, gable roofs, a
 * chimney, doors and windows, and a lamp on the pavement. The pointer picks
 * the house nearest it on screen: its windows light and their blinds roll
 * up, the next house's half up, staggered out from it. At rest only the lamp
 * is bright. The slider is the stagger.
 */
const {
  Cam, fit, facing, fillet, hull, poly, prism, proj, rings, circ, seg, tset, tval, tween, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = [{ x: 0, w: 34, h: 30, r: 16 }, { x: 44, w: 40, h: 40, r: 12 }, { x: 94, w: 30, h: 26, r: 18 }];
const D = 26, X1 = 124, REST = [0.35, 0.7, 0.2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-8, -6, -4], [X1 + 8, 56, -4], [X1 + 8, -6, -4], [-8, 56, -4], [64, D / 2, 54]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const el = solid(g); const [a, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, a, i, z0, z1)); return el; };
  box(-8, -6, X1 + 8, 56, -4, 0, 4, 1.6);
  const kerb = mk("path", { class: "nf lo" }, g);
  kerb.setAttribute("d", seg(P(-6, 40, 0), P(X1 + 6, 40, 0)));
  const wins = [];
  H.forEach((o, k) => {
    const x0 = o.x, x1 = o.x + o.w, ym = D / 2;
    box(x0, 0, x1, D, 0, o.h, 1, 0.5);
    if (k === 1) box(x0 + 6, 3, x0 + 12, 8, o.h, o.h + o.r + 4, 0.6, 0.3);
    const pts = [[x0 - 2, -2, o.h], [x1 + 2, -2, o.h], [x1 + 2, D + 2, o.h], [x0 - 2, D + 2, o.h], [x0 - 2, ym, o.h + o.r], [x1 + 2, ym, o.h + o.r]].map((q) => P(...q));
    const hp = hull(pts);
    const roof = mk("path", {}, g); roof.setAttribute("d", poly(fillet(hp, hp.map(() => 1.2))));
    const rl = mk("path", { class: "nf lo" }, g);
    rl.setAttribute("d", seg(pts[4], pts[5]) + seg(pts[5], pts[2]));
    const door = mk("path", { class: "nf" }, g);
    const dx = k === 1 ? x0 + 17 : x0 + 4;
    door.setAttribute("d", poly([P(dx, D, 0), P(dx + 7, D, 0), P(dx + 7, D, 14), P(dx, D, 14)]));
    const slots = k === 1 ? [[x0 + 5, 4, 14], [x0 + 28, 4, 14], [x0 + 5, 22, 32], [x0 + 17, 22, 32], [x0 + 29, 22, 32]]
      : [[x0 + 16, 5, 14], [x0 + 4, 18, o.h - 4], [x0 + o.w - 12, 18, o.h - 4]];
    slots.forEach(([wx, z0, z1], j) => {
      const fr = mk("path", { class: "nf lo" }, g), bl = mk("path", { class: "nf lo" }, g);
      fr.setAttribute("d", poly([P(wx, D, z0), P(wx + 8, D, z0), P(wx + 8, D, z1), P(wx, D, z1)]));
      wins.push({ k, j, wx, z0, z1, fr, bl, t: tween(REST[k]), last: "" });
    });
  });
  // the lamp on the pavement, nearest the viewer
  box(37, 45, 41, 49, 0, 2, 1, 0.5);
  const at = (r) => circ(r, 12).map((q) => ({ ...q, u: q.u + 39, v: q.v + 47 }));
  put(solid(g), prism(P, front, at(1), at(0.5), 2, 46));
  const head = box(35, 43, 43, 51, 46, 50, 2, 0.8);
  const cap = box(37, 45, 41, 49, 50, 52, 1, 0.4);

  function draw(w, t) {
    const key = t.toFixed(3);
    if (key === w.last) return;
    w.last = key;
    const z = w.z1 - (w.z1 - w.z0) * (1 - t) * 0.95;
    w.bl.setAttribute("d", seg(P(w.wx, D, z), P(w.wx + 8, D, z)) + seg(P(w.wx + 4, D, z), P(w.wx + 4, D, w.z1)));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const w of wins) { draw(w, tval(w.t, now)); if (!tdone(w.t, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = H.map((o) => P(o.x + o.w / 2, D, o.h / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 50 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const fx = from >= 0 ? H[from].x + H[from].w / 2 : 0;
    for (const w of wins) {
      const d = Math.abs(w.k - a), t = a < 0 ? REST[w.k] : d === 0 ? 0 : d === 1 ? 0.5 : 0.85;
      tset(w.t, a >= 0 && d === 0 ? 0.02 : t, now, from < 0 ? 0 : Math.abs(w.wx - fx) * stag / 10);
      w.fr.setAttribute("class", a === w.k ? "nf hi" : "nf lo");
    }
    head.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : `house ${a + 1}`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "neighbourhoodwatch",
  means: "A street of three houses and a lamp: the house nearest the pointer lights its windows, blinds rolling up, its neighbour half.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[150, 120], [201, 143], [262, 175], null],
  mount,
});
