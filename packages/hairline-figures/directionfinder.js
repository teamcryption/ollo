/**
 * Direction finder: a receiver cabinet with a dial on its lid, a mast and a
 * round loop antenna on top. The pointer is the station: the loop turns on
 * its spring until its plane points at it, the dial's needle turns with it,
 * and the read-out gives the bearing. At rest the loop stands a little turned,
 * bright. The slider is how stiff the loop's spring is.
 *
 * The pattern: a continuous aim (anemometer's spring on an angle); the hit is
 * on the plane through the loop's centre, which never moves.
 */
const {
  Cam, circ, facing, fit, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 24, H = 74, RL = 22, TUBE = 2.6, REST = 0.55;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  const ext = [[-28, -22, 0], [28, 22, 0], [28, -22, 0], [-28, 22, 0]];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([RL * Math.cos(a), RL * Math.sin(a), H + RL]); }
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-28, -22, 28, 22, 5, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, TOP));
  // the dial on the lid: a ring of ticks and a needle
  mk("path", { class: "nf lo", d: poly(circ(13, 48).map((q) => P(q.u, q.v, TOP + 0.2))) }, g);
  let ticks = "";
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ticks += seg(P(11 * Math.cos(a), 11 * Math.sin(a), TOP + 0.2), P(13 * Math.cos(a), 13 * Math.sin(a), TOP + 0.2)); }
  mk("path", { class: "nf lo", d: ticks }, g);
  const needle = mk("path", { class: "nf" }, g);
  put(solid(g), prism(P, front, circ(4, 24), circ(3, 24), TOP, TOP + 3));
  put(solid(g), prism(P, front, circ(1.8, 16), null, TOP + 3, H - RL + 1));
  const back = mk("path", { class: "nf" }, g), loop = mk("path", { class: "nf sil" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function ring(a, r) {
    const pts = [];
    for (let i = 0; i < 48; i++) { const t = (i / 48) * Math.PI * 2; pts.push(P(r * Math.cos(t) * Math.cos(a), r * Math.cos(t) * Math.sin(a), H + r * Math.sin(t))); }
    return pts;
  }
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const a = sp.x;
    back.setAttribute("d", poly(ring(a, RL - TUBE)));
    loop.setAttribute("d", poly(ring(a, RL)));
    needle.setAttribute("d", seg(P(0, 0, TOP + 0.3), P(10 * Math.cos(a), 10 * Math.sin(a), TOP + 0.3)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    if (over) sp.t = sp.t + wrap(Math.atan2(over[1], over[0]) - sp.t);
    else sp.t = sp.t + wrap(REST - sp.t);
    loop.classList.add("hi");
    const deg = Math.round(((sp.t * 180) / Math.PI % 360 + 360) % 360);
    read.textContent = over ? String(deg).padStart(3, "0") + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H), r = Math.hypot(x, y);
      over = r > RL + 60 || r < 3 ? null : [x, y];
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
  name: "directionfinder",
  means: "A radio direction finder: the loop antenna turns on its mast to the pointer's bearing, and the dial's needle turns with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 63], [235, 80], [165, 88], null],
  mount,
});
