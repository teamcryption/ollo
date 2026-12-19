/**
 * Cash carrier: a shop's wire railway, a taut wire between two stations on
 * their posts, a sprung launcher handle at one end, and the cup hanging from
 * its two-wheel carriage under the wire. The pointer calls the cup: it zips
 * along the wire toward the pointer's place on it, on a spring, and the
 * hanger leans with its speed. At rest the cup waits near the counter end,
 * bright. The slider is the run's length in metres.
 *
 * The pattern: a value along one line; the pick is the pointer's x against
 * the wire's resting ends on screen, which never move.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S0 = 55, WZ = 82, SMIN = -43, SMAX = 43, REST = -34;
const at = (s) => [s, -s];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let len = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-S0 - 8, S0 - 8, 0], [S0 + 8, -S0 + 8, 0], [-S0 + 8, S0 + 8, 0], [-S0, S0, WZ + 10], [S0, -S0, WZ + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const station = (s, el) => {
    const [x, y] = at(s);
    block(x - 8, y - 8, x + 8, y + 8, 3, 1, 0, 3);
    block(x - 2, y - 2, x + 2, y + 2, 1.5, 0.5, 3, WZ - 6);
    return block(x - 6, y - 4, x + 6, y + 4, 2.5, 1, WZ - 6, WZ + 6, el);
  };

  // far station first (smaller x + y is the same for both, so the far one is the right one on screen)
  station(S0);
  const wire = mk("path", { class: "nf", d: seg(P(...at(-S0), WZ), P(...at(S0), WZ)) }, g);
  const cup = solid(g), hanger = mk("path", { class: "nf lo" }, cup.g), wheels = mk("path", { class: "nf" }, cup.g);
  const near = station(-S0);
  const [hx, hy] = at(-S0);
  mk("path", { class: "nf lo", d: seg(P(hx, hy, WZ + 2), P(hx - 10, hy + 2, WZ - 10)) }, near.g);
  put(solid(g), prism(P, front, circ(2, 16).map((q) => ({ ...q, u: q.u + hx - 10, v: q.v + hy + 2 })), circ(1.2, 16).map((q) => ({ ...q, u: q.u + hx - 10, v: q.v + hy + 2 })), WZ - 14, WZ - 10));


  const sp = spring(REST, { eps: 0.03 });
  let drawn = NaN, over = null;
  const ring = circ(6, 24), inner = circ(4.8, 24), ring2 = circ(5, 24), in2 = circ(3.8, 24);
  function draw() {
    const lean = clamp(sp.v === undefined ? 0 : sp.v * 0.04, -6, 6);
    const key = sp.x.toFixed(2) + "," + lean.toFixed(2);
    if (key === drawn) return;
    drawn = key;
    const [x, y] = at(sp.x), [cx, cy] = at(sp.x - lean);
    const mv = (r) => r.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
    const lid = prism(P, front, mv(ring), mv(inner), WZ - 28, WZ - 24), body = prism(P, front, mv(ring2), mv(in2), WZ - 38, WZ - 28);
    put(cup, { sil: body.sil + lid.sil, crease: lid.crease });
    hanger.setAttribute("d", seg(P(x - 3, y + 3, WZ - 1), P(cx, cy, WZ - 24)) + seg(P(x + 3, y - 3, WZ - 1), P(cx, cy, WZ - 24)));
    const wh = (dx) => { const pts = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push(P(x + dx + 2.2 * Math.cos(a), y - dx - 2.2 * Math.cos(a), WZ + 2.2 * Math.sin(a)).join(",")); } return "M" + pts.join("L"); };
    wheels.setAttribute("d", wh(-3) + wh(3));
  }
  cup.sil.classList.add("hi");
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  /** The wire's place under the pointer: its x between the wire's two resting ends on screen. */
  const a0 = P(...at(SMIN), WZ), a1 = P(...at(SMAX), WZ);
  function hit([sx, sy]) {
    const t = (sx - a0[0]) / (a1[0] - a0[0]);
    const wy = a0[1] + (a1[1] - a0[1]) * clamp(t, 0, 1);
    return t > -0.1 && t < 1.1 && sy > wy - 40 && sy < wy + 110 ? lerp0(clamp(t, 0, 1)) : null;
  }
  const lerp0 = (t) => SMIN + (SMAX - SMIN) * t;
  function retarget() {
    sp.t = over === null ? REST : over;
    read.textContent = over === null ? "rest" : (((over - SMIN) / (SMAX - SMIN)) * len).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { over = hit(p); retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { len = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "cashcarrier",
  means: "A shop's cash railway: the cup on its carriage zips along the wire toward the pointer, its hanger leaning.",
  rules: [1, 3, 5, 8],
  range: [6, 12, 20],
  tour: [[130, 140], [225, 140], [285, 140], null],
  mount,
});
