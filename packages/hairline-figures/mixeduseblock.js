/**
 * Mixed-use building: a cut-open block of three floors, a shop under an
 * awning, an office of desks, a flat with a bed and a sofa, under a roof
 * garden. Each floor is a tray with two back walls and a corner column; the
 * floors separate around the one under the pointer, more there and less
 * beyond. At rest the office stands a little apart, bright. The slider is the
 * size of the gap. Picking is by each floor's fixed rest band.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, seg,
  tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

const X = 32, Y = 26, FH = 21, GAP = 22, NAMES = ["shop", "office", "flat", "roof"], REST = [5, 11, 5], FAV = 1, STEP = 50;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value, over = -1, last = "";
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[-X - 8, -Y - 8, -4], [X + 16, Y + 8, -4], [X + 16, -Y - 8, -4], [-X - 8, Y + 8, -4], [-X, -Y, 3 * FH + 2 * GAP + 14]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const lift = (P(0, 0, 1)[1] - P(0, 0, 0)[1]);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(p); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const path = (p, d, cls) => mk("path", { class: cls, d }, p);
  const face = (x, y0, y1, z0, z1) => poly([P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)]);
  const faceY = (y, x0, x1, z0, z1) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);

  // the pavement, with a kerb line and a bollard pair
  box(g, -X - 8, -Y - 8, X + 16, Y + 8, -4, 0, 3, 1.6);
  path(g, seg(P(X + 12, -Y - 6, 0), P(X + 12, Y + 6, 0)), "nf lo");

  // a tray: slab, the two back walls (x low, y low), the corner column; built at z 0 and lifted whole
  function tray(k) {
    const t = mk("g", {}, g), H = 17;
    const slab = box(t, -X, -Y, X, Y, 0, 2.4, 2, 1);
    box(t, -X, -Y, -X + 2, Y, 2.4, 2.4 + H, 0.6, 0.4);
    box(t, -X + 2, -Y, X, -Y + 2, 2.4, 2.4 + H, 0.6, 0.4);
    return { k, t, slab, H, z0: 2.4 };
  }
  const floors = [0, 1, 2].map(tray);
  const z = 2.4;
  // shop: shelves on the back wall, a counter, a door frame and an awning over the street
  { const t = floors[0].t;
    path(t, faceY(-Y + 2.1, -24, -6, z + 4, z + 4) + faceY(-Y + 2.1, -24, -6, z + 9, z + 9) + faceY(-Y + 2.1, -24, -6, z + 14, z + 14), "nf lo");
    box(t, -24, -Y + 2, -6, -Y + 6, z, z + 15, 0.6, 0.4);
    box(t, -4, -8, 16, -2, z, z + 9, 1, 0.6);
    box(t, -X + 2, 6, -X + 8, 20, z, z + 12, 0.8, 0.5);
    path(t, poly([P(X, -Y + 2, z + 17), P(X, 6, z + 17), P(X + 10, 6, z + 12), P(X + 10, -Y + 2, z + 12)]), "");
    let st = ""; for (let y = -Y + 6; y < 6; y += 5) st += seg(P(X, y, z + 17), P(X + 10, y, z + 12));
    path(t, st, "nf lo");
    path(t, seg(P(X + 10, -Y + 2, z + 12), P(X + 10, -Y + 2, z)) + seg(P(X + 10, 6, z + 12), P(X + 10, 6, z)), "nf"); }
  // office: a long glazed back wall, two desks with screens and chairs
  { const t = floors[1].t;
    let m = ""; for (let x = -X + 8; x < X; x += 8) m += seg(P(x, -Y + 2.1, z + 3), P(x, -Y + 2.1, z + 15));
    path(t, faceY(-Y + 2.1, -X + 4, X - 4, z + 3, z + 15), "nf lo"); path(t, m, "nf lo");
    for (const [x, y] of [[-14, -6], [12, -6], [-14, 12], [12, 12]]) {
      box(t, x - 8, y - 4, x + 8, y + 4, z + 7, z + 8.4, 0.6, 0.4);
      path(t, seg(P(x - 6, y, z), P(x - 6, y, z + 7)) + seg(P(x + 6, y, z), P(x + 6, y, z + 7)), "nf");
      box(t, x - 3.5, y - 3, x + 3.5, y - 2, z + 8.4, z + 13, 0.4, 0.3);
    } }
  // flat: a bed against the back wall, a sofa, a window with a sill
  { const t = floors[2].t;
    path(t, face(-X + 2.1, -14, 2, z + 5, z + 14), "nf");
    box(t, -X + 2, 6, -X + 4, Y - 4, z, z + 11, 0.6, 0.4);
    box(t, -X + 4, 6, -6, Y - 4, z, z + 6, 2, 0.8);
    box(t, -X + 6, 8, -X + 12, Y - 6, z + 6, z + 8, 1, 0.5);
    box(t, 4, -Y + 2, 24, -Y + 8, z, z + 5, 1.5, 0.8);
    box(t, 4, -Y + 2, 24, -Y + 4.5, z + 5, z + 10, 1, 0.5);
    box(t, 16, 6, 24, 14, z, z + 6, 1, 0.5); }
  // the roof: slab with a parapet, a planter tree and a water tank
  const roof = { k: 3, t: mk("g", {}, g) };
  { const t = roof.t;
    roof.slab = box(t, -X, -Y, X, Y, 0, 3, 2, 1);
    box(t, -X, -Y, -X + 1.6, Y, 3, 6, 0.5, 0.3); box(t, -X + 1.6, -Y, X, -Y + 1.6, 3, 6, 0.5, 0.3);
    box(t, -24, -18, -10, -10, 3, 13, 1.5, 0.7);
    put(solid(t), prism(P, front, circ(5, 24).map((q) => ({ ...q, u: q.u - 17, v: q.v - 14 })), null, 13, 14));
    box(t, 6, 2, 20, 16, 3, 8, 1.5, 0.7);
    path(t, poly(hull(ringAt(P, circ(6, 24).map((q) => ({ ...q, u: q.u + 13, v: q.v + 9 })), 8).concat(ringAt(P, circ(2, 12).map((q) => ({ ...q, u: q.u + 13, v: q.v + 9 })), 20)))), "sil");
  }
  // a corner column on each floor, at the open corner, painted last in its tray
  floors.forEach((f) => box(f.t, X - 3, Y - 3, X, Y, 2.4, 2.4 + f.H, 1, 0.5));
  const parts = [...floors, roof];
  parts.forEach((p, i) => { p.base = i * FH; p.tw = tween(i ? REST.slice(0, i).reduce((s, v) => s + v, 0) : 0); });

  function draw(zs) { parts.forEach((p, i) => p.t.setAttribute("transform", `translate(0 ${(lift * (p.base + zs[i])).toFixed(2)})`)); }
  const B = register(stage, (dt, now) => {
    let m = false;
    const zs = parts.map((p) => { if (!tdone(p.tw, now)) m = true; return tval(p.tw, now); });
    const key = zs.map((n) => n.toFixed(2)).join();
    if (key !== last) { last = key; draw(zs); }
    return m;
  });
  bag.add(B.unregister);

  const restGaps = () => REST;
  function retarget() {
    const now = performance.now();
    const gaps = over < 0 ? restGaps() : [0, 1, 2].map((i) => GAP * amp * clamp(1 - Math.abs(i + 0.5 - over) * 0.55, 0.12, 1));
    let acc = 0;
    parts.forEach((p, i) => { if (i) acc += gaps[i - 1]; tset(p.tw, acc, now, over < 0 ? 0 : Math.abs(i - over) * STEP); });
    parts.forEach((p) => p.slab.sil.classList.toggle("hi", p.k === (over < 0 ? FAV : over)));
    read.textContent = over < 0 ? "rest" : NAMES[over];
    B.wake();
  }
  const mids = parts.map((p, i) => P(X, Y, p.base + REST.slice(0, i).reduce((s, v) => s + v, 0) + (i < 3 ? FH / 2 : 4)));
  bag.add(pointer(stage, {
    move: (p) => {
      let k = -1, bd = Infinity;
      mids.forEach((m, i) => { const d = Math.abs(m[1] - 14 - p[1]); if (d < bd) { bd = d; k = i; } });
      over = Math.abs(p[0] - 200) < 110 && bd < 40 ? k : -1;
      retarget();
    },
    leave: () => { over = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "mixeduseblock",
  means: "A cut-open mixed-use block, shop, office, flat and roof garden: the floors separate around the one under the pointer.",
  rules: [1, 2, 3, 5],
  range: [0.4, 0.8, 1],
  tour: [[203, 240], [203, 193], [203, 150], null],
  mount,
});
