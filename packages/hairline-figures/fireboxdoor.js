/**
 * Firebox door: a cast stove on four short legs with a flue on top, and on
 * its front a pair of butterfly doors over the fire grate, each door with a
 * round draft vent and a latch. The pointer is where the heat is wanted:
 * each door swings open by how near the pointer is to it, on a spring. At
 * rest the right door stands ajar, bright. The slider is the stiffness.
 *
 * The pattern: a continuous falloff per part (terrain), the hit tested
 * against each door's closed pose, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS, circ,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 30, BY = 24, Z0 = 6, Z1 = 56, DW = 19, DZ0 = 14, DZ1 = 44, OPEN = 115, REST = [0, 28];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [-8, 0, 80], [BX + DW, -BY, DZ1], [BX + DW, BY, DZ0]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (const [x, y] of [[-BX + 5, -BY + 5], [BX - 5, -BY + 5], [-BX + 5, BY - 5], [BX - 5, BY - 5]]) {
    const [r, i] = rings(x - 3, y - 3, x + 3, y + 3, 1.5, 0.6);
    put(solid(g), prism(P, front, r, i, 0, Z0));
  }
  const [br, bi] = rings(-BX, -BY, BX, BY, 4, 1.6);
  put(solid(g), prism(P, front, br, bi, Z0, Z1));
  const [fr, fi] = rings(-14, -6, -2, 6, 6, 1.2);
  put(solid(g), prism(P, front, fr, fi, Z1, Z1 + 4));
  put(solid(g), prism(P, front, circ(4.5, 28).map((q) => ({ ...q, u: q.u - 8 })), circ(3.6, 28).map((q) => ({ ...q, u: q.u - 8 })), Z1 + 4, 80));
  // the fire opening behind the doors, and its grate bars
  const F = (y, z) => P(BX + 0.2, y, z);
  mk("path", { class: "lo", d: poly(fillet([F(-DW - 1, DZ0 - 1), F(DW + 1, DZ0 - 1), F(DW + 1, DZ1 + 1), F(-DW - 1, DZ1 + 1)], [1.5, 1.5, 1.5, 1.5])) }, g);
  mk("path", { class: "nf lo", d: [-12, -6, 0, 6, 12].map((y) => seg(F(y, DZ0 + 2), F(y, DZ0 + 12))).join("") }, g);

  const doors = [-1, 1].map((s) => ({ s, grp: mk("g", {}, g), sp: spring(REST[(s + 1) / 2], { k: 100 * value, c: 18 * Math.sqrt(value) }), last: NaN }));
  for (const d of doors) {
    d.body = solid(d.grp); d.vent = mk("path", { class: "nf lo" }, d.grp); d.latch = mk("path", { class: "nf sil" }, d.grp);
    d.mid = P(BX, d.s * DW / 2, (DZ0 + DZ1) / 2);
  }

  function draw(d) {
    const a = d.sp.x;
    if (a === d.last) return;
    d.last = a;
    const t = (a * Math.PI) / 180, s = d.s, hy = s * DW;
    const al = [Math.sin(t), -s * Math.cos(t)], nm = [Math.cos(t), s * Math.sin(t)];
    const W = (u, z, o) => P(BX + 0.5 + al[0] * u + nm[0] * o, hy + al[1] * u + nm[1] * o, z);
    const pts = [];
    for (const u of [0, DW]) for (const z of [DZ0, DZ1]) for (const o of [0, 1.8]) pts.push(W(u, z, o));
    const h = hull(pts);
    d.body.sil.setAttribute("d", poly(fillet(h, h.map(() => 1.2))));
    d.body.cr.setAttribute("d", poly(fillet([W(2.5, DZ0 + 2.5, 1.8), W(DW - 2.5, DZ0 + 2.5, 1.8), W(DW - 2.5, DZ1 - 2.5, 1.8), W(2.5, DZ1 - 2.5, 1.8)], [1, 1, 1, 1])));
    d.vent.setAttribute("d", poly(Array.from({ length: 24 }, (_, i) => { const f = (i / 24) * Math.PI * 2; return W(DW / 2 + 4.5 * Math.cos(f), DZ1 - 10 + 4.5 * Math.sin(f), 1.8); })));
    d.latch.setAttribute("d", seg(W(DW - 3.5, DZ0 + 9, 2.4), W(DW - 3.5, DZ0 + 17, 2.4)));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const d of doors) { if (stepS(d.sp, dt)) m = true; draw(d); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let best = null;
    for (const d of doors) {
      const f = p ? clamp((150 - Math.hypot(p[0] - d.mid[0], p[1] - d.mid[1])) / 110, 0, 1) : -1;
      d.sp.t = f < 0 ? REST[(d.s + 1) / 2] : Math.round(OPEN * f);
      if (!best || d.sp.t > best.sp.t) best = d;
    }
    const on = p && best.sp.t > 0;
    doors.forEach((d) => d.body.sil.classList.toggle("hi", p ? on && d === best : d.s > 0));
    read.textContent = on ? best.sp.t + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => doors.forEach((d) => { d.sp.k = 100 * v; d.sp.c = 18 * Math.sqrt(v); }), destroy: bag.dispose };
}

hairline({
  name: "fireboxdoor",
  means: "A stove's firebox with butterfly doors: each door swings open by how near the pointer is to it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[250, 158], [215, 190], [200, 120], null],
  mount,
});
