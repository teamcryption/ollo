/**
 * Radial engine: a round crankcase on a stand, seven finned cylinders
 * radiating from it, and a two-blade propeller on a spinner in front. The
 * pointer is the throttle: the nearer it comes, the further the propeller
 * winds round on its spring, and the read-out gives the rpm. At rest the prop
 * stands a little off vertical and the spinner is bright. The slider is how
 * quickly the propeller follows (a stiffer or softer spring).
 *
 * The pattern: a spring on one angle (aeolipile); the hit is on the floor's
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 44, RC = 12, NC = 7, CL = 27, CR = 4.2, PL = 36, REST = rad(20), TURNS = Math.PI * 5.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  // a point in the engine's frame: f along the shaft (+x), p across (+y), q up
  const W = (f, p, q) => [f, p, H + q];
  fit(C, [W(-12, -PL, -PL), W(-12, PL, PL), W(18, PL, PL), W(18, -PL, -PL), [-20, -16, 0], [20, 16, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const at = (f, p, q) => P(...W(f, p, q));
  const ring = (f, r, n = 32, cp = 0, cq = 0) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return at(f, cp + r * Math.cos(t), cq + r * Math.sin(t));
  });
  const g = mk("g", {}, svg);

  const [sr, si] = rings(-22, -16, 16, 16, 4, 1.4);
  put(solid(g), prism(P, front, sr, si, 0, 4));
  put(solid(g), prism(P, front, rings(-6, -5, 4, 5, 2, 0.8)[0], null, 4, H - RC + 2));

  // a cylinder along a direction in the p-q plane, from the case out to CL
  const cyl = (th) => {
    const c = Math.cos(th), s = Math.sin(th), pts = [], ends = [];
    for (const [r, rr] of [[RC - 2, CR], [CL, CR], [CL + 2, CR - 1.2]]) {
      const ringPts = Array.from({ length: 20 }, (_, i) => {
        const t = (i / 20) * Math.PI * 2, a = rr * Math.cos(t), b = rr * Math.sin(t);
        return at(a, r * c - b * s, r * s + b * c);
      });
      pts.push(...ringPts); ends.push(ringPts);
    }
    return { sil: poly(hull(pts)), fins: [RC + 6, RC + 10, RC + 14].map((r) => {
      const q = Array.from({ length: 21 }, (_, i) => { const t = -Math.PI / 2 + (i / 20) * Math.PI, b = (CR + 0.9) * Math.sin(t); return at((CR + 0.9) * Math.cos(t), r * c - b * s, r * s + b * c); });
      return "M" + q.map((x) => x.map((v) => v.toFixed(2)).join(",")).join("L");
    }).join("") };
  };
  const depth = (th) => 0.61 * Math.cos(th) + 0.5 * Math.sin(th);
  const ths = Array.from({ length: NC }, (_, k) => Math.PI / 2 + (k / NC) * Math.PI * 2).sort((a, b) => depth(a) - depth(b));
  const drawCyl = (th) => { const c = cyl(th), s = solid(g); s.sil.setAttribute("d", c.sil); s.cr.setAttribute("d", c.fins); };
  ths.filter((th) => depth(th) < 0).forEach(drawCyl);
  const caseS = solid(g);
  caseS.sil.setAttribute("d", poly(hull(ring(-7, RC + 1, 40).concat(ring(7, RC, 40)))));
  caseS.cr.setAttribute("d", poly(ring(7, RC - 1.4, 40)));
  ths.filter((th) => depth(th) >= 0).forEach(drawCyl);

  const prop = mk("path", { class: "sil" }, g);
  const spin = solid(g);
  spin.sil.setAttribute("d", poly(hull(ring(8, 5.5, 24).concat([at(17, 0, 0)]))));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    let d = "";
    for (const b0 of [a, a + Math.PI]) {
      const side = [], back = [];
      for (let i = 0; i <= 10; i++) {
        const u = i / 10, r = 4 + (PL - 4) * u, w = 0.16 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + 0.02;
        side.push(at(12 + 1.5 * u, r * Math.cos(b0 + w), r * Math.sin(b0 + w)));
        back.unshift(at(12 - 1.5 * u, r * Math.cos(b0 - w * 0.6), r * Math.sin(b0 - w * 0.6)));
      }
      d += poly(side.concat(back));
    }
    prop.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(near) {
    const on = near > 0;
    sp.t = REST + near * TURNS;
    prop.classList.toggle("hi", on);
    spin.sil.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(near * 24) * 100 + " rpm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0), r = Math.hypot(x - 10, y);
      retarget(r > 110 ? 0 : clamp(1 - (r - 18) / 80, 0.08, 1));
    },
    leave: () => retarget(0),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(0);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "radialengine",
  means: "A seven-cylinder radial engine: the nearer the pointer comes, the further the propeller winds round, like a throttle opening.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[215, 251], [215, 190], [170, 240], null],
  mount,
});
