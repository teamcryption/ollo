/**
 * Optigan: a low organ cabinet with a key bed along its near edge and an
 * optical disc lying on its top, read by a bridge-shaped head over the far
 * rim. The pointer spins the disc: nearer the spindle is faster, and the disc
 * runs round further on its spring. At rest the disc sits still, its index
 * line askew, and the head is bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous value on a spring; the hit is on the disc's plane,
 * which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const DX = -14, DR = 32, TOP = 22, REST = rad(-40);
const disc = (x, y, r, n = 64) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-54, -46, 0], [54, 46, 0], [54, -46, 0], [-54, 46, 0], [-54, -46, TOP + 9], [54, 46, TOP + 4]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [cr, ci] = rings(-54, -46, 54, 46, 8, 2);
  put(solid(g), prism(P, front, cr, ci, 0, TOP));
  // the key bed along the near edge, keys as dim seams
  const [kr, ki] = rings(30, -40, 48, 40, 3, 1);
  put(solid(g), prism(P, front, kr, ki, TOP, TOP + 3));
  let keys = "";
  for (let y = -34; y <= 34; y += 6) keys += seg(P(31.5, y, TOP + 3), P(46.5, y, TOP + 3));
  mk("path", { class: "nf lo", d: keys }, g);
  // the disc, its tracks, the turning index
  const plate = solid(g);
  put(plate, prism(P, front, disc(DX, 0, DR), disc(DX, 0, DR - 1.4), TOP, TOP + 2));
  for (const r of [11, 18, 25]) mk("path", { class: "nf lo", d: "M" + disc(DX, 0, r, 48).map((q) => P(q.u, q.v, TOP + 2).join(",")).join("L") + "Z" }, g);
  const index = mk("path", { class: "nf lo" }, g);
  const dots = [[14, 2.1], [21, 4.0], [27, 1.0]].map(([r, o]) => ({ r, o, el: flatDot(g, C, 1.3, "dot m") }));
  put(solid(g), prism(P, front, disc(DX, 0, 3, 24), null, TOP + 2, TOP + 5));
  // the reading head, a bridge over the far rim
  const head = solid(g);
  const [hr, hi] = rings(DX - 4, -42, DX + 4, -22, 2, 0.8);
  put(head, prism(P, front, hr, hi, TOP, TOP + 9));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const a = sp.x, at = (r, o) => P(DX + r * Math.cos(a + o), r * Math.sin(a + o), TOP + 2);
    index.setAttribute("d", seg(at(6, 0), at(30, 0)));
    for (const d of dots) place(d.el, at(d.r, d.o));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    let rpm = 0;
    if (over) {
      rpm = Math.round(lerp(80, 20, clamp(over / DR, 0, 1)));
      sp.t = REST + rpm * rad(9);
    } else sp.t = REST;
    head.sil.classList.toggle("hi", !over);
    plate.sil.classList.toggle("hi", !!over);
    read.textContent = over ? rpm + " rpm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP + 2), r = Math.hypot(x - DX, y);
      over = r > DR + 24 ? null : Math.max(r, 0.01);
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
  name: "optigan",
  means: "An Optigan cabinet with its optical disc: the pointer spins the disc, faster nearer the spindle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[194, 149], [176, 160], [214, 138], null],
  mount,
});
