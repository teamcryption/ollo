/**
 * Head block: the multi-sheave pulley on a loft beam that turns a fly set's
 * lines down toward the rail. Three sheaves stand side by side on one axle,
 * the lines run over their tops and drop to a trim clamp below. The pointer
 * pulls the line: the lower it stands, the further the clamp is drawn down,
 * and every sheave turns to pay the line out. At rest the clamp hangs part
 * way down, bright. The slider is how quickly the line follows.
 *
 * The pattern: a continuous pull on one spring; the hit is a fixed band made
 * from the rest pose, read by the pointer's height on screen.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings,
  spring, stepS, disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const R = 15, CZ = 54, YS = [2, 9, 16], TH = 4, REST = 0.2, RUN = 36, XR = 28;
const endZ = (u) => 24 - RUN * u;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.2);
  fit(C, [[-8, -12, 24], [8, 34, 24], [8, -12, 32], [-8, 34, 32], [0, 0, CZ + R + 2], [-XR, YS[0] + 2, CZ + R], [19, 2, endZ(1) - 5], [19, 22, endZ(1) - 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-8, -12, 8, 34, 2, 1);
  put(solid(g), prism(P, front, br, bi, 24, 32));
  const [pr, pi] = rings(-7, -2, 7, 24, 2, 1);
  put(solid(g), prism(P, front, pr, pi, 32, 35));
  const sheaves = YS.map((y, k) => {
    const ring = (yy, r) => circ(r, 40).map((q) => P(q.u, yy, CZ + q.v));
    mk("path", { d: poly(hull(ring(y, R).concat(ring(y + TH, R)))) }, g);
    mk("path", { class: "nf lo", d: poly(ring(y + TH, R - 2.2)) }, g);
    const spokes = mk("path", { class: "nf lo" }, g);
    place(flatDot(g, C, 0.8, "dot off"), P(0, y + TH, CZ));
    // the line over this sheave's top, back toward the loft, and its drop on the near side
    const arc = [];
    for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 - (i / 8) * (Math.PI / 2); arc.push(P(R * Math.cos(a), y + TH / 2, CZ + R * Math.sin(a))); }
    const top = mk("path", { class: "nf sil", d: open([P(-XR, y + TH / 2, CZ + R)].concat(arc)) }, g);
    const drop = mk("path", { class: "nf sil" }, g);
    return { k, y, spokes, top, drop };
  });
  // the axle's cap on the near side, and the trim clamp the lines drop to
  const cap = [];
  for (const y of [YS[2] + TH, YS[2] + TH + 2.5]) cap.push(...circ(3, 16).map((q) => P(q.u, y, CZ + q.v)));
  mk("path", { class: "sil", d: poly(hull(cap)) }, g);
  place(flatDot(g, C, 1, "dot m"), P(0, YS[2] + TH + 2.5, CZ));
  const clampS = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const u = sp.x;
    if (Math.abs(u - drawn) < 1e-4) return;
    drawn = u;
    const z = endZ(u), th = (u * RUN) / R;
    for (const s of sheaves) s.drop.setAttribute("d", open([P(R, s.y + TH / 2, CZ), P(R, s.y + TH / 2, z)]));
    const [cr, ci] = rings(R - 3, YS[0] - 1, R + 3, YS[2] + TH + 1, 1.5, 0.8);
    put(clampS, prism(P, front, cr, ci, z - 5, z));
    for (const s of sheaves) {
      let d = "";
      for (let i = 0; i < 3; i++) {
        const a = -th + (i * 2 * Math.PI) / 3;
        d += "M" + P(3 * Math.cos(a), s.y + TH, CZ + 3 * Math.sin(a)).join(",") + "L" + P(11.5 * Math.cos(a), s.y + TH, CZ + 11.5 * Math.sin(a)).join(",");
      }
      s.spokes.setAttribute("d", d);
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const box = [[-8, -12, 24], [8, 34, 32], [0, 0, CZ + R], [-XR, YS[0], CZ + R], [19, 2, endZ(1) - 5], [19, 22, endZ(1) - 5]].map((p) => P(...p));
  const x0 = Math.min(...box.map((p) => p[0])) - 20, x1 = Math.max(...box.map((p) => p[0])) + 20;
  const y0 = Math.min(...box.map((p) => p[1])) - 10, y1 = Math.max(...box.map((p) => p[1])) + 20;
  const top = P(R, YS[1], CZ - 10)[1], bot = P(R, YS[1], endZ(1))[1];
  function set(p) {
    const on = p && p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1;
    sp.t = on ? clamp((p[1] - top) / (bot - top), 0, 1) : REST;
    clampS.sil.classList.toggle("hi", true);
    for (const s of sheaves) { s.top.classList.toggle("hi", !!on); s.drop.classList.toggle("hi", !!on); }
    read.textContent = on ? (sp.t * 3.6).toFixed(1) + " m" : "rest";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(p), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "headblock",
  means: "A three-sheave head block on a loft beam: the pointer pulls the line down, and the sheaves turn to pay it out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[234, 117], [236, 190], [238, 256], null],
  mount,
});
