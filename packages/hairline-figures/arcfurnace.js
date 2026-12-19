/**
 * Arc furnace: a round steel shell with a tapping spout, a shallow domed roof
 * and three graphite electrodes standing through it in a triangle, each with
 * its clamp collar. Each electrode lowers into the shell by how near the
 * pointer is to it, so the one under the pointer drops furthest and the
 * others follow less. At rest they stand at uneven heights and one is
 * bright. The slider is the reach.
 *
 * The pattern: a field of springs with a falloff (terrain); the hit is on a
 * fixed plane at the roof's height.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, ringAt, unproj, spring, stepS, r2,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RS = 40, HS = 26, RT = 36, ER = 5, TOP = 92, DROP = 30, FAV = 2;
const REST = [6, 13, 3];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let R = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-RS, -RS, 0], [RS + 12, RS, 0], [RS, -RS, 0], [-RS, RS, 0], [-10, -10, TOP + 6], [10, 10, TOP + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, RS, 64), disc(0, 0, RS - 2, 64), 0, HS));
  const roof = [];
  for (const [r, z] of [[RS + 1, HS], [RS - 2, HS + 4], [32, HS + 7], [22, RT - 1], [14, RT]]) roof.push(...ringAt(P, disc(0, 0, r, 48), z));
  mk("path", { class: "sil", d: poly(hull(roof)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, RS - 2, 48), HS + 4)) }, g);
  const spout = solid(g);
  put(spout, prism(P, front, disc(RS + 4, 0, 6, 20), disc(RS + 4, 0, 4.8, 20), HS - 8, HS - 3));

  const pos = [[13, 0], [-6.5, 11.3], [-6.5, -11.3]];
  const els = pos.map(([x, y], k) => ({ k, x, y, s: spring(REST[k]), last: NaN }))
    .sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const e of els) { e.body = solid(g); e.collar = solid(g); }

  function draw(e) {
    const dz = r2(e.s.x);
    if (dz === e.last) return;
    e.last = dz;
    const top = TOP - dz;
    put(e.body, prism(P, front, disc(e.x, e.y, ER), disc(e.x, e.y, ER - 1), RT - 2, top));
    put(e.collar, prism(P, front, disc(e.x, e.y, ER + 2.5), disc(e.x, e.y, ER + 1.3), top - 18, top - 13));
  }
  const B = register(stage, (dt) => { let m = false; for (const e of els) { if (stepS(e.s, dt)) m = true; draw(e); } return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = FAV, bd = Infinity;
    for (const e of els) {
      if (over) {
        const d = Math.hypot(e.x - over[0], e.y - over[1]);
        e.s.t = DROP * clamp(1 - d / R, 0.12, 1);
        if (d < bd) { bd = d; near = e.k; }
      } else e.s.t = REST[e.k];
    }
    for (const e of els) e.body.sil.classList.toggle("hi", e.k === near);
    const ne = els.find((e) => e.k === near);
    read.textContent = over ? Math.round(ne.s.t * 2) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], RT);
      over = Math.hypot(x, y) > RS + 25 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  for (const e of els) draw(e);
  retarget();
  return { set: (v) => { R = v; }, destroy: bag.dispose };
}

hairline({
  name: "arcfurnace",
  means: "An electric arc furnace: its three electrodes lower into the shell, the one nearest the pointer the furthest.",
  rules: [1, 3, 5, 8],
  range: [30, 50, 80],
  tour: [[207, 150], [174, 166], [219, 172], null],
  mount,
});
