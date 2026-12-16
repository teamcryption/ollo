/**
 * Snow roller: a long wooden drum of staves in two sections, carried in a
 * frame of two side beams with a driver's seat on uprights above it and a
 * tongue with a doubletree out front. The pointer, on the ground, is where the
 * roller should be: the whole frame travels there on a spring and the staves
 * turn as the drum rolls. At rest it stands a little back, the seat bright.
 * The slider is how stiffly it follows.
 *
 * The pattern: a continuous travel (terrain's spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, open, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 17, DX = 26, BX = 31, T = 18, REST = -6, NS = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-BX, -T - 66, 0], [BX, T + 22, 0], [BX, -T - 66, 0], [-BX, T + 22, 0], [-BX, -T, 45], [BX, T + 8, 45]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); };
  const end = (x, r, cy) => Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [x, cy + r * Math.cos(a), R + r * Math.sin(a)]; });
  const vis = (b) => 0.612 * Math.cos(b) + 0.5 * Math.sin(b) > 0.04;

  const dtree = solid(g), tongue = solid(g), cross = solid(g), beamF = solid(g), upF = solid(g);
  const drum = solid(g), staves = mk("path", { class: "nf lo" }, drum.g);
  const beamN = solid(g), upN = solid(g), seat = solid(g);
  const ty = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const t = Math.round(ty.x * 100) / 100;
    if (t === last) return;
    last = t;
    box(dtree, -14, t - 68, 14, t - 64, 14, 18);
    box(tongue, -2, t - 66, 2, t - 26, 14, 18);
    box(cross, -BX, t - 26, BX, t - 22, 13, 19);
    box(beamF, -BX, t - 22, -BX + 4, t + 22, 13, 19);
    box(upF, -BX, t + 1, -BX + 4, t + 5, 19, 42);
    const ends = end(-DX, R, t).concat(end(DX, R, t)).map((p) => P(...p));
    drum.sil.setAttribute("d", poly(hull(ends)));
    drum.cr.setAttribute("d", poly(end(DX, R - 1.2, t).map((p) => P(...p))));
    let d = "";
    for (let i = 0; i < NS; i++) {
      const b = (i / NS) * Math.PI * 2 - t / R;
      if (!vis(b)) continue;
      const y = t + R * Math.cos(b), z = R + R * Math.sin(b);
      d += seg(P(-DX, y, z), P(-1, y, z)) + seg(P(1, y, z), P(DX, y, z));
    }
    const mid = [];
    for (let i = 0; i <= 48; i++) { const b = (i / 48) * Math.PI * 2 - 2.5; if (vis(b)) mid.push(P(0, t + R * Math.cos(b), R + R * Math.sin(b))); }
    staves.setAttribute("d", d + open(mid) + poly(end(DX, 3, t).map((p) => P(...p))));
    box(beamN, BX - 4, t - 22, BX, t + 22, 13, 19);
    box(upN, BX - 4, t + 1, BX, t + 5, 19, 42);
    box(seat, -BX, t - 2, BX, t + 8, 42, 45, 2, 1);
  }

  const B = register(stage, (dt) => { const m = stepS(ty, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(on, target) {
    ty.t = on ? target : REST;
    seat.sil.classList.toggle("hi", !on);
    drum.sil.classList.toggle("hi", on);
    read.textContent = on ? (((target + T) / (2 * T)) * 4).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(x) > 60 || y < -T - 80 || y > T + 50) return set(false);
      set(true, clamp(Math.round(y), -T, T));
    },
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  set(false);
  draw();
  return {
    set: (v) => { ty.k = 100 * v; ty.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "snowroller",
  means: "A snow roller: the drum of staves rolls its frame to where the pointer is on the ground, turning as it goes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[190, 190], [141, 218], [165, 205], null],
  mount,
});
