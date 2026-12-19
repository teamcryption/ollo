/**
 * Horse walker: a round exercise pen, a low kerb ring round a central tower with
 * a pointed cap, and four overhead arms each hanging a divider gate. The pointer
 * walks the lead horse: the arms turn round the tower to bring the nearest gate
 * behind it, at a pace set by how far out the pointer is. At rest the arms sit
 * askew and one gate is bright. The slider is how briskly the arms follow.
 *
 * The pattern: a continuous aim (a spring on the arms' angle), paint order
 * moved per arm; the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, ringAt, rings, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RK = 62, TOP = 40, ARM = 54, N = 4, REST = 0.3, FAV = 1;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([RK * Math.cos(a), RK * Math.sin(a), 0]); }
  ext.push([0, 0, TOP + 12]);
  fit(C, ext, 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), prism(P, front, circ(RK, 96), circ(RK - 1.6, 96), 0, 3));
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; place(flatDot(g, C, 0.8, "dot off"), P((RK - 8) * Math.cos(a), (RK - 8) * Math.sin(a), 0)); }
  const tower = mk("g", {}, g);
  put(solid(tower), prism(P, front, circ(8, 32), circ(6.6, 32), 0, 3));
  put(solid(tower), prism(P, front, circ(4, 24), null, 3, TOP + 2));
  mk("path", { class: "sil", d: poly(hull(ringAt(P, circ(8, 32), TOP + 2).concat(ringAt(P, circ(0.8, 12), TOP + 12)))) }, tower);

  const [ar, ai] = rings(4, -1.6, ARM, 1.6, 0.8, 0.5), [gr, gi] = rings(ARM - 14, -0.9, ARM - 1, 0.9, 0.5, 0.3);
  const arms = Array.from({ length: N }, (_, k) => {
    const grp = mk("g", {}, g);
    return { k, grp, gate: solid(grp), bar: solid(grp), off: (k / N) * Math.PI * 2 };
  });
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, pace = 0, over = null;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const behind = [], ahead = [];
    for (const a of arms) {
      const t = sp.x + a.off;
      put(a.gate, prism(P, front, turn(gr, t), turn(gi, t), 8, TOP - 3));
      put(a.bar, prism(P, front, turn(ar, t), turn(ai, t), TOP - 3, TOP));
      a.depth = Math.cos(t) + Math.sin(t);
      (a.depth < 0 ? behind : ahead).push(a);
    }
    behind.sort((p, q) => p.depth - q.depth).forEach((a) => tower.before(a.grp));
    ahead.sort((p, q) => p.depth - q.depth).forEach((a) => g.append(a.grp));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    let near = null;
    if (over) {
      const az = Math.atan2(over[1], over[0]);
      let bd = Infinity;
      for (const a of arms) { const d = Math.abs(wrap(az - (sp.t + a.off))); if (d < bd) { bd = d; near = a; } }
      sp.t = sp.t + wrap(az - (sp.t + near.off));
    } else sp.t = sp.t + wrap(REST - sp.t);
    for (const a of arms) {
      const on = over ? a === near : a.k === FAV;
      a.gate.sil.classList.toggle("hi", on);
      a.bar.sil.classList.toggle("hi", on);
    }
    read.textContent = over ? pace.toFixed(1) + " rpm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > RK + 30 || r < 6 ? null : [x, y];
      pace = Math.min(r, RK) / RK * 4 + 0.5;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "horsewalker",
  means: "A horse walker: the overhead arms turn round the central tower to bring the nearest gate behind the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 200], [250, 220], [260, 140], null],
  mount,
});
