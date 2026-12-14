/**
 * Coil winding machine: a bench base with a headstock, a flanged bobbin on a
 * horizontal spindle and a tailstock, and a wire guide that runs on a
 * traverse behind it. The pointer along the bobbin is how far the winding
 * has got: the wound layer, its turns and the guide follow it on a spring.
 * At rest it is a third wound and the coil is bright. The slider is how
 * thick the layer builds.
 *
 * The pattern: one spring on a position, from the pointer on a fixed plane.
 */
const { Cam, clamp, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid, facing } = HL;

const AX = 40, B0 = -40, B1 = 40, CORE = 7, FL = 19, REST = -28, V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let thick = 7 * value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-74, -28, 0], [70, 28, 0], [70, -28, 0], [-74, 28, 0], [-72, 0, 62], [0, -24, 64], [B1, 0, AX + FL]], 200, 166);
  const P = proj(C), front = facing(C);
  /** a round bar along x, from x0 to x1, its near end as the crease */
  const ringX = (x, r, n = 32) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), AX + r * Math.sin(t)); });
  const cylX = (x0, x1, r) => ({ sil: poly(hull(ringX(x0, r).concat(ringX(x1, r)))), crease: poly(ringX(x1, r)) });
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-74, -28, 70, 28, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, 10));
  const [hr, hi] = rings(-74, -16, -52, 16, 6, 1.6);
  put(solid(g), prism(P, front, hr, hi, 10, 62));
  // the traverse behind, its guide and the wire
  const [tr, ti] = rings(-46, -27, 46, -17, 4, 1.4);
  put(solid(g), prism(P, front, tr, ti, 10, 22));
  const guide = solid(g), eye = mk("path", { class: "nf lo" }, g), wire = mk("path", { class: "nf sil" }, g);
  put(solid(g), cylX(-52, B0, 3));
  put(solid(g), cylX(B0 - 3, B0, FL));
  put(solid(g), cylX(B0, B1, CORE));
  const coil = solid(g), turns = mk("path", { class: "nf lo" }, g);
  coil.sil.classList.add("hi");
  put(solid(g), cylX(B1, B1 + 3, FL));
  put(solid(g), cylX(B1 + 3, 56, 3));
  const [sr, si] = rings(54, -10, 66, 10, 4, 1.4);
  put(solid(g), prism(P, front, sr, si, 10, AX + 6));
  const sp = spring(REST);
  let last = NaN;

  function draw() {
    const xw = sp.x;
    if (Math.abs(xw - last) < 0.01) return;
    last = xw;
    const R = CORE + thick;
    put(coil, cylX(B0, xw, R));
    // the turns: the front half of a ring every 3 units along the wound layer
    let d = "";
    for (let x = B0 + 3; x < xw - 1; x += 3) {
      const half = Array.from({ length: 13 }, (_, i) => { const t = -Math.PI / 2 + 0.25 + (i / 12) * (Math.PI - 0.5) + Math.PI * 0.25; return P(x, R * Math.cos(t), AX + R * Math.sin(t)); });
      d += open(half);
    }
    turns.setAttribute("d", d);
    const [gr, gi] = rings(xw - 6, -28, xw + 6, -16, 3, 1.2);
    put(guide, prism(P, front, gr, gi, 22, 34));
    eye.setAttribute("d", seg(P(xw, -22, 34), P(xw, -22, 44)));
    wire.setAttribute("d", seg(P(xw, -22, 44), P(xw, -R * 0.35, AX + R * 0.94)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? REST : clamp(over, B0 + 6, B1 - 2);
    read.textContent = over === null ? "rest" : Math.round(((sp.t - B0) / (B1 - B0)) * 400 * thick / 7) + " t";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], AX), [u, v] = unproj(C, p[0], p[1], 0);
      over = (x > -56 && x < 60 && Math.abs(y) < 30) || (u > -74 && u < 70 && Math.abs(v) < 28) ? (Math.abs(y) < 30 ? x : u) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { thick = 7 * v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "coilwinder",
  means: "A coil winding machine: the bobbin winds its wire on as far as the pointer, the guide running along behind.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[170, 120], [244, 139], [205, 130], null],
  mount,
});
