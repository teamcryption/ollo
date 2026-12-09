/**
 * Samovar: a bellied urn on a neck and a square foot, a chimney crown on top
 * with a small teapot sitting on it, two looped side handles, and a tap at
 * the front with a tea glass standing under it. The pointer's height pours:
 * as it moves down, tea runs from the tap and the glass fills to match. At
 * rest the glass stands a third full, its tea bright. The slider is how far
 * the tap opens, the most the glass can take.
 *
 * The pattern: one continuous value from the pointer's height (a spring).
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BODY = [[13, 12], [19, 16], [22, 24], [22, 37], [19, 45], [14, 50]];
const POT = [[5, 58], [8, 61], [8.6, 64.5], [7, 68], [4, 70]];
const W = Math.SQRT1_2, TR = 31, TZ = 27, NZ = 22, GR0 = 6.4, GR1 = 7.8, GH = 15, REST = 0.35, ML = 200;
const at = (r, z, ux = W, uy = W) => [r * ux, r * uy, z];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.9);
  const ext = [[-15, -15, 0], [15, 15, 0], [15, -15, 0], [-15, 15, 0], [0, 0, 73], at(28, 44, W, -W), at(28, 44, -W, W), at(TR + GR1, 0), at(TR + GR1, GH)];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C), S = C.S;
  const g = mk("g", {}, svg);
  const lathe = (prof, x = 0, y = 0) => poly(hull(prof.flatMap(([r, z]) => ringAt(P, disc(x, y, r, 40), z))));
  const capsule = (a, b, r) => {
    const pts = [];
    for (const q of [a, b]) for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; pts.push([q[0] + r * Math.cos(t), q[1] + r * Math.sin(t)]); }
    return poly(hull(pts));
  };

  // the foot and its neck
  const [fr, fi] = rings(-15, -15, 15, 15, 6, 1.5);
  put(solid(g), prism(P, front, fr, fi, 0, 4));
  const neck = solid(g);
  neck.sil.setAttribute("d", lathe([[8, 4], [12, 12]]));
  // the side handles, behind the urn where they meet it
  for (const [ux, uy] of [[W, -W], [-W, W]]) {
    const loop = fillet([[19, 44], [27, 44], [28, 37], [21, 33]], [0, 3, 3, 0], 4).map(([r, z]) => P(...at(r, z, ux, uy)));
    mk("path", { class: "nf", d: open(loop) }, g);
  }
  // the urn, its shoulder as the crease, one waist band
  const urn = solid(g);
  urn.sil.setAttribute("d", lathe(BODY));
  urn.cr.setAttribute("d", open(ringAt(P, run(circ(12.5, 40), front), 50)));
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(22, 48), front), 30)) }, urn.g);
  // the chimney crown, the teapot's handle, body, lid knob and spout
  const [cr, ci] = rings(-7, -7, 7, 7, 7, 1.2);
  put(solid(g), prism(P, front, cr, ci, 50, 58));
  mk("path", { class: "nf", d: open(fillet([[-7.5, 66], [-12, 66], [-12.5, 61], [-7.5, 60]], [0, 2.5, 2.5, 0], 4).map(([y, z]) => P(0, y, z))) }, g);
  const pot = solid(g);
  pot.sil.setAttribute("d", lathe(POT));
  pot.cr.setAttribute("d", open(ringAt(P, run(circ(5, 32), front), 68.4)));
  mk("path", { class: "sil", d: capsule(P(0, 0, 70), P(0, 0, 72.5), 1.6 * S) }, g);
  mk("path", { class: "sil", d: capsule(P(0, 7, 63), P(0, 13.5, 67.5), 1.3 * S) }, g);

  // the glass under the tap, then its tea
  const glass = solid(g);
  glass.sil.setAttribute("d", poly(hull(ringAt(P, disc(TR * W, TR * W, GR0), 0).concat(ringAt(P, disc(TR * W, TR * W, GR1), GH)))));
  glass.cr.setAttribute("d", poly(ringAt(P, disc(TR * W, TR * W, GR1 - 0.8), GH)));
  const stream = mk("path", { class: "nf" }, g), teaBody = mk("path", { class: "lo" }, g), tea = mk("path", { class: "nf" }, g);
  // the tap: pipe, nozzle and the key on top
  mk("path", { class: "sil", d: capsule(P(...at(19, TZ)), P(...at(TR, TZ)), 1.9 * S) }, g);
  mk("path", { class: "sil", d: capsule(P(...at(TR, TZ)), P(...at(TR, NZ)), 1.4 * S) }, g);
  mk("path", { class: "sil", d: capsule(P(...at(26, TZ + 2)), P(...at(26, TZ + 6, W * 1.25, W * 0.75)), 1.1 * S) }, g);

  const sp = spring(REST);
  let last = NaN, pour = false;
  function draw(f) {
    if (f === last) return;
    last = f;
    const z = 1 + f * (GH - 2.5), c = TR * W;
    const top = ringAt(P, disc(c, c, lerp(GR0, GR1, z / GH) - 0.9), z);
    tea.setAttribute("d", f < 0.01 ? "" : poly(top));
    teaBody.setAttribute("d", f < 0.01 ? "" : poly(hull(top.concat(ringAt(P, disc(c, c, GR0 - 0.9), 1)))));
    stream.setAttribute("d", pour ? seg(P(...at(TR, NZ - 1.4)), P(c, c, z)) : "");
  }
  const B = register(stage, (dt) => {
    const moving = stepS(sp, dt);
    draw(sp.x);
    return moving;
  });
  bag.add(B.unregister);

  // the hit: a fixed box round the figure; the pointer's height is the pour
  const box = ext.map((p) => P(...p));
  const bx0 = Math.min(...box.map((q) => q[0])) - 8, bx1 = Math.max(...box.map((q) => q[0])) + 8;
  const by0 = Math.min(...box.map((q) => q[1])) - 8, by1 = Math.max(...box.map((q) => q[1])) + 8;
  function fill([sx, sy]) {
    if (sx < bx0 || sx > bx1 || sy < by0 || sy > by1) return -1;
    return clamp((sy - by0) / (by1 - by0), 0, 1) * most;
  }
  function setFill(f) {
    const on = f >= 0;
    sp.t = on ? f : REST;
    pour = on && f > 0.02;
    last = NaN;
    tea.classList.toggle("hi", true);
    stream.classList.toggle("hi", pour);
    read.textContent = on ? Math.round((f * ML) / 5) * 5 + " ml" : "rest";
    B.wake();
  }
  setFill(-1);
  bag.add(pointer(stage, { move: (p) => setFill(fill(p)), leave: () => setFill(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "samovar",
  means: "A samovar with a teapot on its chimney: as the pointer moves down, tea runs from the tap and fills the glass under it.",
  rules: [3, 5, 8],
  range: [0.5, 0.85, 1],
  tour: [[200, 120], [200, 250], [200, 190], null],
  mount,
});
