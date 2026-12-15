/**
 * Farm layout: a block of land cut into five fields round a gambrel barn and
 * its silo. Each field grows its own crop: ridges of wheat, stands of corn,
 * round cabbages, long hedgerows, an orchard. The pointer picks a field: its
 * crop grows tall, rising outward from the pointer, and the fields beside it
 * grow a little. At rest the farm is half grown, unevenly, one field bright.
 * The slider is the stagger.
 *
 * The pattern: one of many on the ground plane, which never moves; every
 * plant is a tween.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 152, D = 124;
// each field: x0, y0, x1, y1, the crop's kind, its rest height, its full height in cm
const FIELDS = [
  [58, 4, 102, 58, "wheat", 0.5, 110], [106, 4, 148, 58, "corn", 0.3, 240], [4, 64, 54, 120, "cabbage", 0.55, 45],
  [58, 64, 102, 120, "hedge", 0.22, 90], [106, 64, 148, 120, "tree", 0.42, 320],
];
const FAV = 4;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.56);
  fit(C, [[0, 0, -6], [W, D, -6], [W, 0, -6], [0, D, -6], [28, 8, 52]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const e = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(e, prism(P, front, o, i, z0, z1)); return e; };
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);

  block(0, 0, W, D, -6, 0, 4, 1.6);
  const beds = FIELDS.map(([x0, y0, x1, y1]) => block(x0, y0, x1, y1, 0, 1.4, 2.5, 1.6));

  // the barn: a gambrel prism along y, its gable to the front, and the silo beside it
  const bx0 = 6, bx1 = 36, by0 = 8, by1 = 48, GA = [[bx0, 0], [bx0, 19], [bx0 + 4.5, 31], [21, 39], [bx1 - 4.5, 31], [bx1, 19], [bx1, 0]];
  const ga = (y, e = 0) => GA.map(([x, z]) => P(x + Math.sign(x - 21) * (z > 0 && z < 31 ? e : 0), y, z));
  path(poly(hull(ga(by0).concat(ga(by1)))), "sil");
  const f = ga(by1), bk = ga(by0);
  path(open([f[1], f[2], f[3], f[4], f[5]]) + seg(bk[5], f[5]) + seg(bk[4], f[4]), "nf");
  const onF = (pts) => pts.map(([x, z]) => P(x, by1, z));
  path(poly(onF([[14, 0.4], [14, 15], [28, 15], [28, 0.4]])), "nf");
  path(open(onF([[14, 0.4], [21, 15], [28, 0.4]])) + seg(...onF([[21, 0.4], [21, 15]])), "nf lo");
  path(poly(onF([[18, 22], [18, 29], [24, 29], [24, 22]])), "nf");
  for (const y of [14, 24, 34]) path(poly([P(bx1, y, 6), P(bx1, y + 6, 6), P(bx1, y + 6, 13), P(bx1, y, 13)]), "nf lo");
  const sx = 46, sy = 20, sr = 7, dome = ringAt(P, disc(sx, sy, sr), 0);
  for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); dome.push(...ringAt(P, disc(sx, sy, sr * Math.cos(t)), 42 + sr * Math.sin(t))); }
  path(poly(hull(dome)), "sil");
  for (const z of [10, 20, 30, 42]) path(open(ringAt(P, HL.run(disc(sx, sy, sr), front), z)), "nf lo");

  // the crops, field by field from the far corner, each plant drawn for a growth of 0 to 1
  const plants = [], add = (fi, x, y, draw) => plants.push({ fi, x, y, draw, t: tween(FIELDS[fi][5]), last: NaN });
  const mound = (fi, x0, y0, x1, y1, top, jag) => {
    const a = path("", "sil"), b = path("", "nf lo"), along = y1 - y0 > x1 - x0;
    add(fi, (x0 + x1) / 2, (y0 + y1) / 2, (h) => {
      const z = 2.4 + h * top, p = prism(P, front, rrect(x0, y0, x1, y1, 2.2, 4), rrect(x0 + 1.4, y0 + 1.4, x1 - 1.4, y1 - 1.4, 0.8, 4), 1.4, z);
      a.setAttribute("d", p.sil);
      let d = p.crease;
      if (jag) for (let i = 1; i < 9; i++) { const y = y0 + ((y1 - y0) * i) / 9; d += seg(P(x1, y, 1.8), P(x1, y, z - 0.8)); }
      else for (let i = 1; i < 6; i++) { const x = x0 + ((x1 - x0) * i) / 6; d += seg(P(x - 1.5, along ? y0 : y1, z * 0.5), P(x + 1.5, along ? y0 : y1, z * 0.5)); }
      b.setAttribute("d", d);
    });
  };
  FIELDS.forEach(([x0, y0, x1, y1, kind], fi) => {
    if (kind === "wheat") for (let i = 0; i < 5; i++) mound(fi, x0 + 3.4 + i * 7.8, y0 + 4, x0 + 9.4 + i * 7.8, y1 - 4, 15, true);
    if (kind === "hedge") for (let i = 0; i < 5; i++) mound(fi, x0 + 4, y0 + 4 + i * 10, x1 - 4, y0 + 10.5 + i * 10, 15, false);
    if (kind === "corn" || kind === "cabbage" || kind === "tree") {
      const [nx, ny] = { corn: [4, 4], cabbage: [4, 4], tree: [3, 3] }[kind], px = (x1 - x0 - 4) / nx, py = (y1 - y0 - 4) / ny;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x = x0 + 2 + px * (i + 0.5), y = y0 + 2 + py * (j + 0.5), [cx, cy] = P(x, y, 1.4), under = path("", "nf"), el = path("", "sil"), inr = path("", "nf lo");
        add(fi, x, y, (h) => {
          if (kind === "corn") {
            const H = 8 + h * 34, w = 2.6 + h * 1.6, leaf = (s, v, r) => `M${cx} ${cy - H * v}q${s * r * 0.6} ${-H * 0.26} ${s * r} ${-H * 0.06}q${-s * r * 0.5} ${-H * 0.02} ${-s * r} ${H * 0.16}Z`;
            under.setAttribute("d", leaf(-1, 0.18, 5 + 5 * h) + leaf(1, 0.3, 5 + 5 * h));
            el.setAttribute("d", `M${cx} ${cy}C${cx - w * 1.5} ${cy - H * 0.4} ${cx - w} ${cy - H * 0.9} ${cx} ${cy - H}C${cx + w} ${cy - H * 0.9} ${cx + w * 1.5} ${cy - H * 0.4} ${cx} ${cy}Z`);
            inr.setAttribute("d", `M${cx} ${cy - H * 0.2}V${cy - H * 0.8}`);
          } else {
            const tree = kind === "tree", r = tree ? 4.5 + h * 6 : 3.4 + h * 4.6, up = tree ? 4 + h * 18 + r : r * 0.75, ty = cy - up;
            if (tree) under.setAttribute("d", `M${cx} ${cy}V${ty}`);
            el.setAttribute("d", `M${cx - r} ${ty}A${r} ${r} 0 1 1 ${cx + r} ${ty}A${r} ${r} 0 1 1 ${cx - r} ${ty}Z`);
            inr.setAttribute("d", tree ? `M${cx + r * 0.6} ${ty}Q${cx + r * 0.5} ${ty + r * 0.55} ${cx} ${ty + r * 0.62}` : `M${cx - r * 0.6} ${ty - r * 0.3}Q${cx} ${ty + r * 0.5} ${cx + r * 0.6} ${ty - r * 0.3}M${cx} ${ty + r * 0.1}V${ty + r * 0.8}`);
          }
        });
      }
    }
  });

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const p of plants) {
      const v = clamp(tval(p.t, now), 0, 1);
      if (v !== p.last) { p.last = v; p.draw(v); }
      if (!tdone(p.t, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  const mid = FIELDS.map(([x0, y0, x1, y1]) => [(x0 + x1) / 2, (y0 + y1) / 2]);
  let act = -2;
  function setActive(a, at) {
    if (a === act) return;
    act = a;
    const now = performance.now();
    plants.forEach((p) => {
      const d = a < 0 ? 0 : Math.hypot(mid[p.fi][0] - mid[a][0], mid[p.fi][1] - mid[a][1]);
      tset(p.t, a < 0 ? FIELDS[p.fi][5] : p.fi === a ? 1 : d < 65 ? 0.2 : 0.06, now, at ? (Math.hypot(p.x - at[0], p.y - at[1]) / 12) * stag : 0);
    });
    beds.forEach((b, i) => b.sil.classList.toggle("hi", i === (a < 0 ? FAV : a)));
    read.textContent = a < 0 ? "rest" : FIELDS[a][6] + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); setActive(FIELDS.findIndex(([x0, y0, x1, y1]) => x > x0 - 2 && x < x1 + 2 && y > y0 - 3 && y < y1 + 3), [x, y]); },
    leave: () => setActive(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "farmplan",
  means: "A farm laid out in five fields round its barn and silo: the crop under the pointer grows tall, the others draw back.",
  rules: [1, 2, 3, 5],
  range: [0, 40, 80],
  tour: [[205, 180], [120, 190], [270, 190], null],
  mount,
});
