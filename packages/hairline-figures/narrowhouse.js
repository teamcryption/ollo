/**
 * Narrow house: a slim canal house with a stepped gable, squeezed between a
 * flat-roofed block and a pitched one. Each of its five floors is a drawer:
 * the floor under the pointer slides out over the pavement, showing its room,
 * and the floors beside it follow less and later. At rest the third floor
 * stands a little out, bright. The slider is how far a drawer slides. Picking
 * is by each floor's fixed rest band on the facade.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, seg,
  tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

const FX = 22, HY = 12, ST = 19, N = 5, OUT = 27, FAV = 2, STEP = 50;
const REST = [0.6, 2.5, 9, 3, 1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value, over = -1, last = "";
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-26, -58, 0], [FX + OUT + 6, 58, -4], [FX + OUT + 6, -58, -4], [-26, 58, 0], [0, 0, N * ST + 22]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls, p = g) => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(p); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const face = (x, y0, y1, z0, z1) => poly([P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)]);

  box(g, -26, -58, FX + OUT + 6, 58, -4, 0, 3, 1.6);
  path(seg(P(FX + 6, -56, 0), P(FX + 6, 56, 0)), "nf lo");
  // the far neighbour: a flat-roofed block with a parapet and three rows of windows
  box(g, -22, -52, FX, -HY - 1, 0, 66, 1.5, 1);
  let w = ""; for (const z of [10, 30, 50]) for (const y of [-46, -36, -26]) w += face(FX, y, y + 6, z, z + 10);
  path(w, "nf lo");
  // the house: walls, the roof slope over the near neighbour, the stepped gable
  const TOPZ = N * ST;
  box(g, -20, -HY, FX, HY, 0, TOPZ, 1, 0.7);
  path(poly([P(-20, HY, TOPZ), P(FX - 2, HY, TOPZ), P(FX - 2, 0, TOPZ + 20), P(-20, 0, TOPZ + 20)]), "");
  const steps = [[HY, 0], [HY, 6], [8, 6], [8, 12], [4, 12], [4, 18], [2, 18], [2, 22]];
  const gab = steps.concat(steps.slice().reverse().map(([y, z]) => [-y, z]));
  path(poly(gab.map(([y, z]) => P(FX, y, TOPZ + z))), "sil");
  path(poly([P(FX, -2.5, TOPZ + 7), P(FX, 2.5, TOPZ + 7), P(FX, 2.5, TOPZ + 13), P(FX, -2.5, TOPZ + 13)]), "nf lo");
  // the near neighbour: lower, pitched, a door and a shop window
  box(g, -22, HY + 1, FX, 52, 0, 46, 1.5, 1);
  path(poly([P(-22, HY + 1, 46), P(FX, HY + 1, 46), P(FX, 32, 60), P(-22, 32, 60)]), "");
  path(poly([P(FX, 32, 60), P(FX, 52, 46), P(-22, 52, 46), P(-22, 32, 60)]), "");
  path(face(FX, 18, 34, 4, 16) + face(FX, 40, 47, 0, 15) + face(FX, 18, 26, 26, 37) + face(FX, 34, 42, 26, 37), "nf lo");

  // the drawers, bottom to top: each a cavity in the facade, then its tray
  const rooms = [
    [[0, -9, 10, -2, 0, 9], [0, 3, 12, 9, 0, 3]],             // a shop counter and a bench
    [[2, -10, 14, -1, 0, 5], [2, -10, 4, -1, 5, 11]],         // a bed with its headboard
    [[3, -9, 13, 1, 0, 7], [5, 4, 9, 8, 0, 4]],               // a table and a stool
    [[1, -10, 15, -3, 0, 6], [1, -10, 3, -3, 6, 12], [6, 2, 10, 7, 0, 9]], // a sofa and a lamp
    [[1, -10, 13, -1, 0, 6]],                                  // a bath
  ];
  const floors = [];
  for (let k = 0; k < N; k++) {
    const z = k * ST + 0.8;
    path(face(FX, -HY + 1.5, HY - 1.5, z, z + ST - 2.5), "");
    path(open([P(FX, -HY + 1.5, z + ST - 2.5), P(FX - 6, -HY + 1.5, z + ST - 2.5), P(FX - 6, -HY + 1.5, z), P(FX, -HY + 1.5, z)]), "nf lo");
    const tr = mk("g", {}, g), f = { k, z, tw: tween(REST[k]), slab: solid(tr), wall: solid(tr), items: rooms[k].map(() => solid(tr)), panel: solid(tr) };
    f.win = path("", "nf", tr);
    floors.push(f);
  }
  function drawFloor(f, e) {
    const z = f.z, x1 = FX + e, y0 = -HY + 1.6, y1 = HY - 1.6, h = ST - 2.6, cl = (a) => Math.max(a, FX);
    const pr = (s, x0, ya, xb, yb, za, zb, r = 0.8) => {
      const a0 = cl(x0), a1 = xb;
      if (a1 - a0 < 0.4) { put(s, { sil: "", crease: "" }); return; }
      const [ri, ii] = rings(a0, ya, a1, yb, Math.min(r, (a1 - a0) / 2), Math.min(0.5, (a1 - a0) / 3));
      put(s, prism(P, front, ri, ii, za, zb));
    };
    pr(f.slab, x1 - OUT - 2, y0, x1, y1, z, z + 1.6);
    pr(f.wall, x1 - OUT - 2, y0, x1, y0 + 1.4, z + 1.6, z + 7);
    rooms[f.k].forEach(([a, b, c, d, za, zb], i) => pr(f.items[i], x1 - 2 - OUT + a + 2, b, x1 - 2 - OUT + c + 2, d, z + 1.6 + za, z + 1.6 + zb));
    pr(f.panel, x1 - 1.6, y0, x1, y1, z, z + h, 0.5);
    const X = x1, wd = f.k ? face(X, -7, -1, z + 5, z + 14) + face(X, 1, 7, z + 5, z + 14) : face(X, -8, -1, z + 1.6, z + 14) + face(X, 1, 8, z + 6, z + 14);
    f.win.setAttribute("d", wd);
  }

  const B = register(stage, (dt, now) => {
    let m = false;
    const es = floors.map((f) => { if (!tdone(f.tw, now)) m = true; return tval(f.tw, now); });
    const key = es.map((n) => n.toFixed(2)).join();
    if (key !== last) { last = key; floors.forEach((f, i) => drawFloor(f, Math.max(0.6, es[i]))); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now();
    floors.forEach((f) => {
      const d = Math.abs(f.k - over);
      tset(f.tw, over < 0 ? REST[f.k] : 0.6 + (OUT - 1) * amp * clamp(1 - d * 0.62, 0.04, 1), now, over < 0 ? 0 : d * STEP);
      f.panel.sil.classList.toggle("hi", f.k === (over < 0 ? FAV : over));
    });
    read.textContent = over < 0 ? "rest" : over ? "floor " + over : "ground";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      let k = -1, bd = Infinity;
      floors.forEach((f) => { const c = P(FX + 8, 0, f.z + ST / 2), d = Math.abs(c[1] - p[1]); if (d < bd && Math.abs(c[0] - p[0]) < 44) { bd = d; k = f.k; } });
      over = bd < 20 ? k : -1;
      retarget();
    },
    leave: () => { over = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "narrowhouse",
  means: "A slim canal house squeezed between two blocks: the floor under the pointer slides out like a drawer to show its room.",
  rules: [1, 2, 3, 5],
  range: [0.4, 0.8, 1],
  tour: [[219, 219], [219, 163], [219, 106], null],
  mount,
});
