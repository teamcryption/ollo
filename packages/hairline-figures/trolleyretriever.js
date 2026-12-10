/**
 * Trolley retriever: a winch on a low base, a drum between two flanges on
 * its bearings, and a rope paid out along the ground to the clip that hooks
 * the trolleys. The pointer is where the clip should be: the rope reels in or
 * pays out on a spring and the drum turns with it, its spokes showing the
 * spin. At rest the rope is part out, the clip bright. The slider is how
 * quickly the drum follows.
 *
 * The pattern: a continuous pull (terrain's spring, on one length); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DZ = 26, DR = 10, FR = 14, DW = 13, L0 = 16, L1 = 72, REST = 48;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-22, -22, 0], [DR + L1 + 8, 24, 0], [DR + L1 + 8, -22, 0], [-22, 24, 0], [0, 0, DZ + FR], [0, 18, DZ + FR]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  // a ring round the drum's axis (along y), at y, radius r, turned by a
  const disc = (y, r, n = 32) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(r * Math.cos(a), y, DZ + r * Math.sin(a)); });
  const cyl = (y0, y1, r) => { const s = solid(g); s.sil.setAttribute("d", poly(hull(disc(y0, r).concat(disc(y1, r))))); s.cr.setAttribute("d", poly(disc(y1, r - 1.2))); return s; };

  box(-22, -22, 22, 24, 0, 6, 3, 1.2);
  box(-4, -21, 4, -16, 6, DZ, 2, 0.8);
  cyl(-DW - 3, -DW, FR);
  const drum = cyl(-DW, DW, DR);
  const wraps = mk("path", { class: "nf lo" }, drum.g);
  const near = cyl(DW, DW + 3, FR), spokes = mk("path", { class: "nf lo" }, near.g);
  box(-3, 18, 3, 22, 6, DZ - 4, 1.5, 0.6);
  const rope = mk("path", { class: "nf" }, g);
  const clip = solid(g);
  clip.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const L = Math.round(sp.x * 100) / 100;
    if (L === last) return;
    last = L;
    const phi = -L / DR, hub = P(0, DW + 3, DZ);
    let d = "";
    for (let k = 0; k < 3; k++) { const a = phi + (k * 2 * Math.PI) / 3; d += seg(hub, P(FR * 0.8 * Math.cos(a), DW + 3, DZ + FR * 0.8 * Math.sin(a))); }
    spokes.setAttribute("d", d);
    const n = Math.round((L1 - L) / 9) + 1;
    let w = "";
    for (let k = 0; k < n; k++) { const y = -DW + 2 + (k * (2 * DW - 4)) / Math.max(1, n - 1); w += seg(P(DR * 0.7, y, DZ + DR * 0.7), P(DR, y, DZ)); }
    wraps.setAttribute("d", w);
    const xe = DR + L;
    rope.setAttribute("d", seg(P(DR, 0, DZ), P(xe, 0, 3)));
    const [o, i] = rings(xe, -3.5, xe + 7, 3.5, 2, 0.8);
    put(clip, prism(P, front, o, i, 0, 6));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(L) {
    sp.t = L ?? REST;
    read.textContent = L == null ? "rest" : Math.round(L) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      aim(x < -26 || x > DR + L1 + 24 || Math.abs(y) > 40 ? null : clamp(x - DR, L0, L1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "trolleyretriever",
  means: "A trolley retriever winch: the rope's clip follows the pointer, and the drum spins as the rope reels in or pays out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[311, 248], [214, 199], [160, 175], null],
  mount,
});
