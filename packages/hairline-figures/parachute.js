/**
 * Parachute: a round canopy with a vent at its crown, its suspension lines
 * gathered down to a harness. The pointer pulls the canopy open: the farther
 * it is from the canopy's axis, the wider the canopy spreads and the flatter
 * its dome, on a spring. At rest it hangs part open, the vent bright. The
 * slider is how far the canopy can spread.
 *
 * The pattern: a continuous reach (a spring on one number); the hit is the
 * pointer's screen distance from the axis, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, run, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZS = 54, RMIN = 14, RMAX = 46, NL = 12, LV = 6, REST = 0.55;
const ZH = 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value, over = false;
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-RMAX, -RMAX, ZS], [RMAX, RMAX, ZS], [RMAX, -RMAX, ZS], [-RMAX, RMAX, ZS], [0, 0, ZS + 36], [0, 0, -2]], 200, 166);
  const P = proj(C), front = facing(C);
  const cx = P(0, 0, ZS)[0], hw = Math.max(...circ(1, 48).map((q) => P(q.u, q.v, ZS)[0])) - cx;
  const g = mk("g", {}, svg);
  const lines = mk("path", { class: "nf" }, g);
  const [hr, hi] = rings(-5, -4, 5, 4, 2, 0.8);
  put(solid(g), prism(P, front, hr, hi, 0, ZH));
  mk("path", { class: "nf lo", d: seg(P(-5, 4, ZH - 4), P(5, 4, ZH - 4)) + seg(P(5, -4, ZH - 4), P(5, 4, ZH - 4)) }, g);
  const canopy = solid(g), gores = mk("path", { class: "nf lo" }, canopy.g), vent = mk("path", { class: "nf" }, canopy.g);
  const s = spring(REST);
  let drawn = NaN;

  function draw() {
    const o = clamp(s.x, 0, 1);
    if (o === drawn) return;
    drawn = o;
    const R = lerp(RMIN, RMAX * top, o), H = lerp(34, 18, o), rv = Math.max(2, R * 0.12);
    const lvl = (t) => circ(lerp(R, rv, t * t), 48).map((q) => P(q.u, q.v, ZS + H * Math.sin((t * Math.PI) / 2)));
    const pts = [];
    for (let k = 0; k <= LV; k++) pts.push(...lvl(k / LV));
    const hem = circ(R - 1.2, 48);
    canopy.sil.setAttribute("d", poly(hull(pts)));
    canopy.cr.setAttribute("d", open(ringAt(P, run(hem, front), ZS + 1.5)));
    let d = "", gd = "";
    for (let i = 0; i < NL; i++) {
      const a = (i / NL) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      d += seg(P(R * ca, R * sa, ZS), P(ca * 3, sa * 2.5, ZH));
      if (front({ nu: ca, nv: sa })) {
        const gp = [];
        for (let k = 0; k <= LV; k++) { const t = k / LV, r = lerp(R, rv, t * t); gp.push(P(r * ca, r * sa, ZS + H * Math.sin((t * Math.PI) / 2))); }
        gd += open(gp);
      }
    }
    lines.setAttribute("d", d);
    gores.setAttribute("d", gd);
    vent.setAttribute("d", poly(circ(rv, 24).map((q) => P(q.u, q.v, ZS + H))));
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(o) {
    s.t = o ?? REST;
    vent.classList.toggle("hi", o == null);
    canopy.sil.classList.toggle("hi", o != null);
    read.textContent = o == null ? "rest" : Math.round(o * 100) + "%";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = true; retarget(clamp((Math.abs(p[0] - cx) / hw - RMIN) / (RMAX * top - RMIN), 0, 1)); },
    leave: () => { over = false; retarget(null); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { top = v; drawn = NaN; B.wake(); if (!over) retarget(null); }, destroy: bag.dispose };
}

hairline({
  name: "parachute",
  means: "A round parachute on its lines over a harness: the canopy spreads open as the pointer moves away from its axis.",
  rules: [1, 3, 5, 8],
  range: [0.6, 0.9, 1],
  tour: [[260, 150], [340, 143], [150, 200], null],
  mount,
});
