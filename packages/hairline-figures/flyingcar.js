/**
 * Flying taxi: a passenger drone, a canopied pod on two skids with four
 * arms and four rotors, standing on the round pad of a rooftop. The higher
 * the pointer above the roof, the higher the taxi lifts, its pad left bare.
 * At rest it sits on its skids, the pod bright. The slider is the ceiling.
 *
 * The pattern: one part answering where the pointer stands (spring).
 */
const {
  Cam, fit, facing, circ, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const B0 = 0, B1 = 60, RZ = 22, PZ = 24, CX = 30, CY = 30, ARM = 21;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let ceil = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[B0, B0, 0], [B1, B1, 0], [B1, B0, 0], [B0, B1, 0], [CX - 31, CY - 31, PZ + 45 + 22], [CX + 31, CY + 31, PZ + 45]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the building's top floors, a parapet and windows on the two faces we see
  const [bR, bI] = rings(B0, B0, B1, B1, 5, 1.6);
  const bld = solid(g);
  put(bld, prism(P, front, bR, bI, 0, RZ));
  let w = "";
  for (const z of [4, 13]) for (let k = 0; k < 4; k++) {
    const a = 8 + k * 12;
    w += poly([P(B1, a, z), P(B1, a + 7, z), P(B1, a + 7, z + 6), P(B1, a, z + 6)]);
    w += poly([P(a, B1, z), P(a + 7, B1, z), P(a + 7, B1, z + 6), P(a, B1, z + 6)]);
  }
  mk("path", { d: w, class: "nf lo" }, bld.g);
  // the pad: a low disc with its ring and touchdown marks
  const pad = circ(25, 28).map((s) => ({ ...s, u: s.u + CX, v: s.v + CY }));
  const padIn = circ(17, 28).map((s) => ({ ...s, u: s.u + CX, v: s.v + CY }));
  const ps = solid(g);
  put(ps, prism(P, front, pad, null, RZ, PZ));
  ps.cr.setAttribute("d", poly(ringAt(P, padIn, PZ)) + seg(P(CX - 5, CY, PZ), P(CX + 5, CY, PZ)) + seg(P(CX, CY - 5, PZ), P(CX, CY + 5, PZ)));

  // the taxi, redrawn at its height
  const tg = mk("g", {}, g);
  const farRot = mk("path", { class: "" }, tg), arms = mk("path", { class: "nf sil" }, tg);
  const sideRot = mk("path", { class: "" }, tg);
  const skids = mk("path", { class: "nf sil" }, tg);
  const pod = solid(tg), cab = solid(tg);
  const nearRot = mk("path", { class: "" }, tg), hubs = mk("path", { class: "nf lo" }, tg);
  const disc = (x, y, z) => poly(ringAt(P, circ(10, 20).map((s) => ({ ...s, u: s.u + x, v: s.v + y })), z));
  const [oR, oI] = rings(CX - 15, CY - 10, CX + 15, CY + 10, 9, 1.4);
  const foot = rrect(CX - 13, CY - 8.5, CX + 13, CY + 8.5, 8, 6), top = rrect(CX - 7, CY - 6, CX + 6, CY + 6, 5, 6), tin = rrect(CX - 5.8, CY - 4.8, CX + 4.8, CY + 4.8, 3.8, 6);
  const h = spring(0);
  let last = NaN;
  function draw(lift) {
    const z = Math.round((PZ + lift) * 20) / 20;
    if (z === last) return;
    last = z;
    const rz = z + 18;
    const tips = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [CX + a * ARM, CY + b * ARM]);
    farRot.setAttribute("d", disc(...tips[0], rz));
    sideRot.setAttribute("d", disc(...tips[1], rz) + disc(...tips[2], rz));
    arms.setAttribute("d", tips.map((t) => seg(P(CX, CY, z + 14), P(t[0], t[1], rz)) + seg(P(t[0], t[1], rz), P(t[0], t[1], rz - 3))).join(""));
    let s = "";
    for (const y of [CY - 10, CY + 10]) s += seg(P(CX - 15, y, z), P(CX + 15, y, z)) + seg(P(CX - 8, y, z), P(CX - 7, y, z + 5)) + seg(P(CX + 8, y, z), P(CX + 7, y, z + 5));
    skids.setAttribute("d", s);
    put(pod, prism(P, front, oR, oI, z + 5, z + 13));
    put(cab, { sil: poly(hull(ringAt(P, foot, z + 13).concat(ringAt(P, top, z + 22)))), crease: open(ringAt(P, run(tin, front), z + 22)) });
    nearRot.setAttribute("d", disc(...tips[3], rz));
    hubs.setAttribute("d", tips.map((t) => poly(ringAt(P, circ(1.5, 8).map((q) => ({ ...q, u: q.u + t[0], v: q.v + t[1] })), rz))).join(""));
  }
  const L = register(stage, (dt) => { const m = stepS(h, dt); draw(h.x); return m; });
  bag.add(L.unregister);
  draw(0);
  pod.sil.classList.add("hi");

  const padY = P(CX, CY, PZ)[1], [lx] = P(B0, B1, 0), [rx] = P(B1, B0, 0);
  function lift(p) {
    if (!p || p[0] < lx - 30 || p[0] > rx + 30 || p[1] > padY + 40) { h.t = 0; read.textContent = "rest"; return L.wake(); }
    h.t = clamp((padY + 20 - p[1]) / 150, 0.08, 1) * ceil;
    read.textContent = Math.round(h.t * 1.5) + " m";
    L.wake();
  }
  lift(null);
  bag.add(pointer(stage, { move: lift, leave: () => lift(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { ceil = v; L.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "flyingcar",
  means: "A passenger drone taxi on a rooftop pad: the higher the pointer above the roof, the higher its four rotors lift it.",
  rules: [1, 3, 5, 8],
  range: [20, 34, 45],
  tour: [[200, 150], [180, 60], [230, 110], null],
  mount,
});
