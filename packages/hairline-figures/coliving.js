/**
 * Co-living building, cut open: two back walls on a slab, a wall of eight
 * private sleeping pods stacked two high, each with a rounded doorway and a
 * mattress, and in front the shared kitchen floor: a tall fridge and a
 * counter run with a hob on the side wall, an island with stools. The pointer
 * picks a pod: it slides out on its rails toward the kitchen, the pods round
 * it slide less and later. At rest the pods sit unevenly, one bright.
 * The slider is the stagger.
 *
 * The pattern: a grid on a face plane, picked on fixed rest positions.
 */
const {
  Cam, circ, facing, fillet, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZB = 2, PW = 18, PD = 16, PH = 12, GAP = 3.5, X0 = 8, Y0 = 3, FAV = 5;
const REST = [2, 0, 4, 1, 0, 3, 1, 0], REACH = [10, 4, 1.5, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-4, -4, 0], [96, -4, 0], [96, 70, 0], [-4, 70, 0], [0, 0, 32], [92, 0, 32]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.9) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const flat = (pts, r = 0.6) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  const disc = (x, y, r) => circ(r, 16).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  box(g, -4, -4, 96, 70, 0, ZB, 6, 1.6);
  box(g, 0, 0, 3, 66, ZB, 30, 0.8, 0.6);
  mk("path", { class: "nf", d: flat([[3, 40, ZB + 9], [3, 58, ZB + 9], [3, 58, ZB + 22], [3, 40, ZB + 22]]) + seg(P(3, 49, ZB + 9), P(3, 49, ZB + 22)) }, g);
  box(g, 3, 0, 94, 3, ZB, 30, 0.8, 0.6);

  const pods = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const i = r * 4 + c, x = X0 + c * (PW + GAP), z = ZB + r * (PH + 0.5), grp = mk("g", {}, g);
    // the rails it slides on
    mk("path", { class: "nf lo", d: seg(P(x + 3, Y0, z), P(x + 3, Y0 + PD + 10, z)) + seg(P(x + PW - 3, Y0, z), P(x + PW - 3, Y0 + PD + 10, z)) }, grp);
    pods.push({ i, r, c, x, z, body: solid(grp), door: mk("path", { class: "nf" }, grp), bed: mk("path", { class: "nf lo" }, grp), s: tween(REST[i]), last: NaN });
  }
  function draw(p, s) {
    const y0 = Y0 + s, y1 = y0 + PD, { x, z } = p;
    put(p.body, prism(P, front, ...rings(x, y0, x + PW, y1, 3, 1.2), z, z + PH));
    p.door.setAttribute("d", flat([[x + 3, y1, z + 2], [x + PW - 3, y1, z + 2], [x + PW - 3, y1, z + PH - 2], [x + 3, y1, z + PH - 2]], 2.4));
    p.bed.setAttribute("d", seg(P(x + 4, y1, z + 4.4), P(x + PW - 4, y1, z + 4.4)));
  }

  // the kitchen: fridge and counter run on the side wall, the island and stools
  box(g, 3, 30, 13, 40, ZB, ZB + 24, 1, 0.8);
  mk("path", { class: "nf lo", d: seg(P(13, 31, ZB + 15), P(13, 39, ZB + 15)) + seg(P(13, 37.5, ZB + 17), P(13, 37.5, ZB + 21)) }, g);
  box(g, 3, 42, 12, 66, ZB, ZB + 9, 1, 0.8);
  let hob = "";
  for (const y of [49, 57]) hob += poly(disc(7.5, y, 2.2).map((q) => P(q.u, q.v, ZB + 9)));
  mk("path", { class: "nf lo", d: hob }, g);
  box(g, 34, 40, 70, 48, ZB, ZB + 9, 1.2, 0.9);
  mk("path", { class: "nf lo", d: flat([[52, 41.5, ZB + 9], [60, 41.5, ZB + 9], [60, 45.5, ZB + 9], [52, 45.5, ZB + 9]], 1) }, g);
  for (const x of [40, 52, 64]) put(solid(g), prism(P, front, disc(x, 54, 2.4), disc(x, 54, 1.4), ZB, ZB + 6));

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of pods) { const s = tval(p.s, now); if (s !== p.last) { draw(p, s); p.last = s; } if (!tdone(p.s, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = pods.map((p) => P(p.x + PW / 2, Y0 + PD, p.z + PH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = 20;
    mids.forEach((m, i) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const p of pods) {
      const d = a < 0 ? 0 : Math.abs(p.c - pods[a].c) + Math.abs(p.r - pods[a].r);
      const f = from < 0 ? 0 : Math.abs(p.c - pods[from].c) + Math.abs(p.r - pods[from].r);
      tset(p.s, a < 0 ? REST[p.i] : REACH[Math.min(3, d)], now, f * stag);
      p.body.sil.classList.toggle("hi", p.i === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : "pod " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "coliving",
  means: "A cut-open co-living floor: the sleeping pod under the pointer slides out over the shared kitchen, the pods round it less.",
  rules: [1, 2, 3, 6],
  range: [0, 45, 90],
  tour: [[195, 155], [224, 149], [253, 184], null],
  mount,
});
