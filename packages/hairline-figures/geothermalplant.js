/**
 * Geothermal plant: a cut block of ground with bent rock layers on its two
 * open faces and a hot, cracked bed at the bottom. On top stand the power
 * hall, a row of cooling towers and the wellheads, piped together. Each well
 * runs down its face toward the hot bed: the one nearest the pointer drills
 * to the pointer's depth, the others follow less. At rest the wells stand at
 * uneven depths, the deepest bright. The deeper
 * they reach together, the taller the steam stands over the towers. The slider is how deep a well may go.
 *
 * The pattern: a field of depths, one spring each, read on the cut faces.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's kit: boxes, drums, round bars and face lines, all opaque. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const path = (to, d, cls = "nf lo") => mk("path", { class: cls, d }, to);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 0.8) => {
    const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1, R1 = R) => {
    const s = solid(to), foot = at(circ(R, 32), x, y), top = at(circ(R1, 32), x, y), b = Math.min(1, R1 * 0.3);
    put(s, { sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(at(circ(R1 - b, 32), x, y), front), z1)) });
    return s;
  };
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 24 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 12), b + r * S * Math.sin(i * Math.PI / 12)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const line = (pts) => open(pts.map((p) => P(...p)));
  return { P, front, path, box, at, drum, bar, line };
}

const S = 1.42, X = 128, Y = 104, D = 80;
// face 0 is the left cut (y = Y, along x), face 1 the right one (x = X, along y)
const WELLS = [[0, 20, 34], [0, 54, 66], [0, 88, 46], [1, 72, 58], [1, 28, 30]];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, S);
  let deep = value, over = null;
  fit(C, [[0, 0, 36], [X, 0, 0], [0, Y, 0], [X, Y, -D], [18, 18, 76]], 200, 166);
  const { P, path, box, drum, bar, line } = kit(C, S);
  const g = mk("g", {}, svg);
  const on = (f, u, z) => (f ? [X, u, z] : [u, Y, z]);
  box(g, 0, 0, X, Y, -D, 0, 2);
  // the layers: one bent line each, carried round the corner
  const layer = (z, amp, ph, cls) => {
    const wave = (s) => z + amp * Math.sin(s / 24 + ph) + amp * 0.4 * Math.sin(s / 11 + ph);
    const pts = [];
    for (let s = 0; s <= X + Y; s += 4) pts.push(s === 0 ? [1.3, Y, wave(0)] : s === X + Y ? [X, 1.3, wave(s)] : s <= X ? [s, Y, wave(s)] : [X, Y - (s - X), wave(s)]);
    path(g, line(pts), cls);
  };
  layer(-13, 1.6, 0, "nf lo"); layer(-30, 2.6, 1, "nf lo"); layer(-50, 3, 2.2, "nf lo"); layer(-67, 2, 0.6, "nf");
  // the hot bed: broken stones along the foot
  for (const [f, u, k] of [[0, 10, 1], [0, 28, 0.8], [0, 44, 1.1], [0, 66, 0.8], [0, 82, 1], [0, 104, 0.9], [1, 88, 0.9], [1, 70, 0.8], [1, 52, 1.1], [1, 32, 0.8], [1, 14, 1]]) {
    path(g, poly(fillet([[-6, -4], [-3, 2], [3, 3.5], [7, -1], [4, -4.5]].map(([a, b]) => P(...on(f, u + a * k, -74 + b * k))), [2, 2, 2, 2, 2])), "nf");
  }
  const wells = WELLS.map(([f, u, d]) => ({ f, u, d, hole: path(g, "", "nf dash"), bit: path(g, "", "sil"), pipe: path(g, "", "sil"), joints: path(g, "", "nf lo"), sp: spring(d), last: NaN }));

  // three cooling towers along the back, waisted, with a dark mouth
  const tower = (x, y) => {
    const prof = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [11 - 8.4 * t + 5.6 * t * t, t * 38]; });
    const left = prof.map(([r, z]) => { const [a, b] = P(x, y, z); return [a - r * S, b]; }), right = prof.map(([r, z]) => { const [a, b] = P(x, y, z); return [a + r * S, b]; });
    const arc = (r, z, a0) => { const [a, b] = P(x, y, z); return Array.from({ length: 13 }, (_, i) => { const q = a0 + i * Math.PI / 12; return [a + r * S * Math.cos(q), b + r * S * 0.5 * Math.sin(q)]; }); };
    path(g, poly([...arc(8.2, 38, 0), ...arc(8.2, 38, Math.PI)]), "");
    path(g, poly([...arc(6.4, 37.4, 0), ...arc(6.4, 37.4, Math.PI)]), "nf lo");
    const puffs = [2, 1, 0].map((i) => ({ i, el: path(g, "", "") }));
    path(g, poly([...left.slice().reverse(), ...arc(11, 0, 0).reverse(), ...right, ...arc(8.2, 38, 0)]), "sil");
    return (h) => { for (const { i, el } of puffs) el.setAttribute("d", bar([[x - i * 1.5 * h, y + i * 1.5 * h, 38 + (i * 11 + 4) * h]], 5.6 + i * 1.9 * h)); };
  };
  const steam = [tower(18, 18), tower(46, 18), tower(74, 18)];
  // the power hall: a long block with a stepped roof, doors and windows
  box(g, 22, 42, 84, 72, 0, 18, 1.5);
  box(g, 28, 48, 78, 66, 18, 23, 1.5);
  for (let i = 0; i < 5; i++) path(g, line([[28 + i * 9, 72, 9], [34 + i * 9, 72, 9], [34 + i * 9, 72, 14], [28 + i * 9, 72, 14], [28 + i * 9, 72, 9]]));
  path(g, line([[84, 50, 0.5], [84, 50, 12], [84, 64, 12], [84, 64, 0.5]]), "nf");
  box(g, 96, 20, 114, 42, 0, 12, 1.5); drum(g, 105, 31, 6, 12, 20);
  // the pipe run and the wellheads at the cut edge
  path(g, bar([[98, 54, 5], [98, 84, 5]], 1.6), ""); path(g, bar([[84, 58, 5], [98, 58, 5]], 1.6), ""); path(g, bar([[20, 84, 5], [98, 84, 5]], 1.6), "");
  for (const w of wells) {
    const x = w.f ? X - 6 : w.u, y = w.f ? w.u : Y - 6;
    path(g, w.f ? bar([[98, w.u > 50 ? w.u : 54, 5], [x, w.u, 5]], 1.6) : bar([[x, 84, 5], [x, y, 5]], 1.6), "");
    box(g, x - 5, y - 5, x + 5, y + 5, 0, 3); drum(g, x, y, 3, 3, 12);
    path(g, bar([[x - 4.5, y + 4.5, 13], [x + 4.5, y - 4.5, 13]], 1.6), "");
  }

  let blown = NaN;
  const B = register(stage, (dt) => {
    let more = false;
    for (const w of wells) {
      more = stepS(w.sp, dt) || more;
      if (w.sp.x === w.last) continue;
      w.last = w.sp.x;
      const { f, u } = w, d = w.sp.x, q = (a, z) => P(...on(f, u + a, z));
      w.pipe.setAttribute("d", poly([q(-3, 0), q(3, 0), q(3, -d + 4), q(-3, -d + 4)]));
      w.bit.setAttribute("d", poly([q(-5, -d + 5), q(5, -d + 5), q(5, -d - 1), q(3.4, -d - 4), q(-3.4, -d - 4), q(-5, -d - 1)]));
      w.hole.setAttribute("d", line([on(f, u, -d - 4), on(f, u, -68)]));
      let j = "";
      for (let z = 9; z < d - 6; z += 9) j += line([on(f, u - 3, -z), on(f, u + 3, -z)]);
      w.joints.setAttribute("d", j);
    }
    const mean = wells.reduce((s, w) => s + w.sp.x, 0) / wells.length;
    if (mean !== blown) { blown = mean; steam.forEach((f, i) => f(clamp((mean - 6) / 46 * [1.1, 0.8, 1][i], 0.25, 1.3))); }
    return more;
  });
  bag.add(B.unregister);
  const mid = P(X, Y, 0)[0], unit = P(0, 0, 0)[1] - P(0, 0, 1)[1], along = (w) => P(...on(w.f, w.u, 0))[0];
  function retarget() {
    let pick = 1, d = 0;
    if (over) {
      pick = wells.reduce((m, w, i) => (Math.abs(along(w) - over[0]) < Math.abs(along(wells[m]) - over[0]) ? i : m), 0);
      const f = over[0] > mid ? 1 : 0, w = wells[pick], a = P(...on(f, 0, 0)), b = P(...on(f, 100, 0));
      const top = a[1] + (b[1] - a[1]) * (over[0] - a[0]) / (b[0] - a[0]);
      d = clamp((over[1] - top) / unit, 12, deep);
    }
    wells.forEach((w, i) => {
      w.sp.t = over ? (i === pick ? d : w.d + (d - w.d) * (Math.abs(i - pick) === 1 ? 0.8 : 0.55)) : w.d;
      for (const el of [w.pipe, w.bit]) el.classList.toggle("hi", i === pick);
    });
    read.textContent = over ? Math.round(d * 4) * 10 + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { over = p; retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { deep = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "geothermalplant",
  means: "A geothermal plant: the well nearest the pointer drills down to the pointer's depth, and the steam rises with it.",
  rules: [2, 3, 4, 6],
  range: [50, 72, 76],
  tour: [[130, 230], [180, 190], [270, 220], null],
  mount,
});
