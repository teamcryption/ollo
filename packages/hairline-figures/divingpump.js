/**
 * Diving air pump: a wooden pump case with a big spoked flywheel on each
 * side, a hose fitting on its lid and a pressure gauge on its face. The
 * pointer is how hard the crew pumps, read along the case: the flywheels
 * turn on a spring and the gauge needle rises with them. At rest the wheels
 * are part-way round and the needle, the one bright mark, sits low.
 * The slider is how quickly the wheels answer (a stiffer or softer spring).
 *
 * The pattern: a continuous value (terrain's spring); the hit is on a fixed
 * plane through the case, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 28, BY = 16, BH = 32, WX = 33, WT = 2.5, WR = 21, WZ = 31, GX = -2, GZ = 17, GR = 8, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-WX - WT, -WR, WZ + WR], [WX + WT, WR, WZ - WR], [-BX, BY, 0], [BX, -BY, 0], [WX + WT + 7, WR, WZ], [-WX - WT, WR, WZ + WR], [WX + WT, -WR, WZ + WR]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disk = (x, r, n = 40, a0 = 0) => Array.from({ length: n }, (_, i) => { const t = a0 + (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), WZ + r * Math.sin(t)); });

  /** A flywheel between x0 and x1, its spokes on the face at xv; knob sticks out when out is set. */
  function wheel(x0, x1, xv, out) {
    const grp = mk("g", {}, g);
    mk("path", { class: "sil", d: poly(hull(disk(x0, WR).concat(disk(x1, WR)))) }, grp);
    mk("path", { class: "nf lo", d: poly(disk(xv, WR - 3.2)) }, grp);
    const spokes = mk("path", { class: "nf lo" }, grp);
    mk("path", { class: "nf", d: poly(disk(xv, 3.5, 16)) }, grp);
    const knob = out ? mk("path", { class: "nf" }, grp) : null;
    return (th) => {
      let d = "";
      for (let k = 0; k < 5; k++) { const a = th + (k / 5) * Math.PI * 2; d += seg(P(xv, 3.5 * Math.cos(a), WZ + 3.5 * Math.sin(a)), P(xv, (WR - 3.2) * Math.cos(a), WZ + (WR - 3.2) * Math.sin(a))); }
      spokes.setAttribute("d", d);
      if (knob) {
        const y = (WR - 5) * Math.cos(th), z = WZ + (WR - 5) * Math.sin(th);
        const end = Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * Math.PI * 2; return P(xv + 7, y + 2 * Math.cos(t), z + 2 * Math.sin(t)); });
        knob.setAttribute("d", seg(P(xv, y, z), P(xv + 7, y, z)) + poly(end));
      }
    };
  }

  const far = wheel(-WX - WT, -WX, -WX, false);
  mk("path", { class: "nf sil", d: seg(P(-WX, 0, WZ), P(-BX, 0, WZ)) }, g);
  // the case, its hose fitting, and the gauge on the face toward us
  const [br, bi] = rings(-BX, -BY, BX, BY, 5, 1.4);
  const box = solid(g);
  put(box, prism(P, front, br, bi, 0, BH));
  mk("path", { class: "nf lo", d: seg(P(-BX + 2, BY, 5), P(BX - 2, BY, 5)) }, box.g);
  const [hr, hi] = rings(12, -10, 19, -3, 3.5, 0.9);
  put(solid(g), prism(P, front, hr, hi, BH, BH + 6));
  const gp = (u, w) => P(GX + u, BY + 0.2, GZ + w);
  const ring = (r, n) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return gp(r * Math.cos(t), r * Math.sin(t)); });
  mk("path", { d: poly(ring(GR, 36)) }, g);
  let ticks = "";
  for (let k = 0; k <= 4; k++) { const a = ((225 - 67.5 * k) * Math.PI) / 180; ticks += seg(gp((GR - 1.6) * Math.cos(a), (GR - 1.6) * Math.sin(a)), gp((GR - 3.4) * Math.cos(a), (GR - 3.4) * Math.sin(a))); }
  mk("path", { class: "nf lo", d: ticks + poly(ring(1.2, 10)) }, g);
  const needle = mk("path", { class: "nf hi" }, g);
  const near = wheel(WX, WX + WT, WX + WT, true);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;
  function draw() {
    const p = sp.x;
    if (p === last) return;
    last = p;
    const th = 0.6 + p * Math.PI * 3;
    far(th); near(th);
    const a = ((225 - 270 * clamp(p, 0, 1)) * Math.PI) / 180;
    needle.setAttribute("d", seg(gp(0, 0), gp((GR - 2.4) * Math.cos(a), (GR - 2.4) * Math.sin(a))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over == null ? "rest" : (over * 4).toFixed(1) + " bar";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BH / 2);
      over = Math.abs(x) > 62 || Math.abs(y) > 48 ? null : Math.round(clamp((x + 40) / 80, 0, 1) * 40) / 40;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "divingpump",
  means: "A diving air pump: the pointer sets how hard it is pumped, the flywheels turn and the pressure gauge needle rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[146, 139], [228, 173], [254, 193], null],
  mount,
});
