/**
 * Pitot head: an air-data probe on its mounting flange, a faired mast and an
 * L-bend tube running forward to a tapered tip with its pressure port, a
 * heater collar near the root. The pointer is where the wind comes from: the
 * head swings on its mast to face it, and the read-out is the airspeed. At
 * rest it points forward and a little left. The slider is how quickly the
 * head follows.
 *
 * The pattern: a continuous aim (officechairs' spring, on one angle); the hit
 * is on the flange's plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const MH = 40, AX = MH + 3.6, PR = 3.4, PL = 46, REST = -0.55, FAR = 120;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.4);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([PL * Math.cos(a), PL * Math.sin(a), AX + PR], [PL * Math.cos(a), PL * Math.sin(a), AX - PR]); }
  fit(C, [...ext, [-20, -20, 0], [20, 20, 0], [20, -20, 0], [-20, 20, 0]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(19, 48), circ(17.6, 48), 0, 3));
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.3; place(flatDot(g, C, 1.2, "dot m"), P(15 * Math.cos(a), 15 * Math.sin(a), 3)); }
  const mast = solid(g), head = mk("g", {}, g);
  const tube = mk("path", { class: "sil hi" }, head), collar = mk("path", { class: "nf lo" }, head), port = mk("path", { class: "nf" }, head);
  // the mast's airfoil footprint, leading edge toward +x; it tapers to the top
  const foot = rings(-11, -3.6, 9, 3.6, 3.4, 1.2), topR = rings(-7, -2.6, 7, 2.6, 2.5, 1);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function ringAlong(a, x, r, n = 20) {
    const c = Math.cos(a), s = Math.sin(a);
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2, w = r * Math.cos(t);
      return P(x * c - w * s, x * s + w * c, AX + r * Math.sin(t));
    });
  }

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const fp = turn(foot[0], a), tp = turn(topR[0], a), ti = turn(topR[1], a);
    const ringAt3 = (ring, z) => ring.map((q) => P(q.u, q.v, z));
    mast.sil.setAttribute("d", poly(hull(ringAt3(fp, 3).concat(ringAt3(tp, MH)))));
    mast.cr.setAttribute("d", open(ringAt(P, run(ti, front), MH)));
    const pts = ringAlong(a, -6, PR).concat(ringAlong(a, PL - 10, PR), ringAlong(a, PL, 1.2));
    tube.setAttribute("d", poly(hull(pts)));
    collar.setAttribute("d", poly(ringAlong(a, 8, PR + 0.2)));
    const tipFace = Math.cos(a) + Math.sin(a) > -0.2;
    port.setAttribute("d", tipFace ? poly(ringAlong(a, PL, 0.6, 10)) : "");
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      const [x, y] = over, r = Math.hypot(x, y);
      if (r > 4) sp.t = sp.t + wrap(Math.atan2(y, x) - sp.t);
      read.textContent = Math.round(120 + r * 4) + " km/h";
    } else { sp.t = sp.t + wrap(REST - sp.t); read.textContent = "rest"; }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > FAR ? null : [x, y];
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
  name: "pitothead",
  means: "A pitot head on its flange: the probe swings on its mast into the wind, toward the pointer, and reads the airspeed.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 235], [300, 240], [235, 165], null],
  mount,
});
