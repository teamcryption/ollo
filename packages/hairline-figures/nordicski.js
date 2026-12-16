/**
 * Nordic ski machine: a long base rail on two feet, a pair of narrow skis
 * with toe straps riding on it, a flywheel at the front and an upright
 * leaning back to a hip pad. The pointer is where the stride goes: the ski on
 * the pointer's side slides toward it and the other slides the opposite way,
 * further the further along the rail the pointer is, and the leading ski is
 * bright. At rest the skis stand mid-stride, the near ski bright. The slider
 * is how quickly the skis follow (a stiffer or softer spring).
 *
 * The pattern: a continuous stride (one spring per ski); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, facing, mk, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5], SL = 28, YS = 6.5, MAX = 22, REST = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-70, -18, 0], [72, 18, 0], [-70, 18, 0], [72, -18, 0], [50, -13, 56], [50, 13, 56]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  function slab(o, u, v, w, hu, hv, hw, r, b) {
    const pt = (s, q, t) => P(...[0, 1, 2].map((j) => o[j] + u[j] * s + v[j] * q + w[j] * t));
    const R = rrect(-hu, -hv, hu, hv, r, 4), I = rrect(-hu + b, -hv + b, hu - b, hv - b, Math.max(0.3, r - b), 4);
    const sg = Math.sign(w[0] * V[0] + w[1] * V[1] + w[2] * V[2]) || 1;
    return { sil: poly(hull(R.map((q) => pt(q.u, q.v, hw)).concat(R.map((q) => pt(q.u, q.v, -hw))))), crease: poly(I.map((q) => pt(q.u, q.v, sg * hw))) };
  }
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, a, i, z0, z1); };

  put(solid(g), box(-69, -18, -63, 18, 2.5, 0.8, 0, 3));
  put(solid(g), box(59, -16, 65, 16, 2.5, 0.8, 0, 3));
  put(solid(g), box(-70, -4, 70, 4, 3, 1, 3, 6));
  const skis = [-YS, YS].map((y, k) => {
    const grp = mk("g", {}, g);
    return { k, y, s: solid(grp), strap: solid(grp), sp: spring(k ? REST : -REST, { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN };
  });
  // the upright leans back from the front of the rail to the hip pad
  const dir = [-0.26, 0, 0.966], nrm = [0.966, 0, 0.26];
  put(solid(g), slab([60, 0, 29], [0, 1, 0], dir, nrm, 2.4, 25, 2.2, 2, 0.7));
  const pad = solid(g);
  put(pad, slab([50.5, 0, 50], [0, 1, 0], dir, [-nrm[0], 0, -nrm[2]], 13, 6.5, 2.6, 5, 1.3));
  // the flywheel, a disc standing at the front
  const disc = (y) => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return P(68 + 8.5 * Math.cos(t), y, 10 + 8.5 * Math.sin(t)); });
  const fw = solid(g);
  put(fw, { sil: poly(hull(disc(-2).concat(disc(2)))), crease: poly(Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return P(68 + 3 * Math.cos(t), 2, 10 + 3 * Math.sin(t)); })) });

  function draw(ski) {
    const d = ski.sp.x;
    if (Math.abs(d - ski.drawn) < 0.01) return;
    ski.drawn = d;
    put(ski.s, box(d - SL, ski.y - 3.4, d + SL, ski.y + 3.4, 3.2, 1, 6, 7.6));
    put(ski.strap, box(d + 4, ski.y - 3.4, d + 10, ski.y + 3.4, 1.6, 0.6, 7.6, 10.5));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const ski of skis) { if (stepS(ski.sp, dt)) m = true; draw(ski); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let lead = 1;
    if (over) {
      const d = clamp(over[0] * 0.32, -MAX, MAX);
      lead = over[1] >= 0 ? 1 : 0;
      skis[lead].sp.t = d; skis[1 - lead].sp.t = -d;
    } else { skis[1].sp.t = REST; skis[0].sp.t = -REST; }
    skis.forEach((ski) => ski.s.sil.classList.toggle("hi", ski.k === lead));
    read.textContent = over ? Math.round(Math.abs(skis[1].sp.t) * 4) + " cm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) < 85 && Math.abs(y) < 40 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const ski of skis) { ski.sp.k = 100 * v; ski.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "nordicski",
  means: "A nordic ski machine: the skis slide in opposite directions along the rail, the near one toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[76, 138], [288, 194], [296, 239], null],
  mount,
});
