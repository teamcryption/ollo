/**
 * Torpedo car: a steelworks ladle car, a long cigar-shaped vessel lying in
 * two cradles on a deck carried by two bogies on rails, with a pouring mouth
 * at the middle of its belly. The pointer is where the iron should go: the
 * vessel rolls on its long axis so the mouth turns toward it, on a spring. At
 * rest the mouth is tipped a little toward us, bright. The slider is how far
 * the vessel may roll.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, open, poly, prism, proj, facing, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CAM = [0.612, 0.612, 0.5], ZC = 36, REST = 22;
const PROF = [[-62, 7], [-54, 11.5], [-44, 15], [-32, 17], [32, 17], [44, 15], [54, 11.5], [62, 7]];
const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function obox(P, o, U, V, W, a, b, h, r, ins) {
  const at = (q, w) => P(...add(add(add(o, U, q.u), V, q.v), W, w));
  const ring = rrect(-a, -b, a, b, r, 4), inn = rrect(-a + ins, -b + ins, a - ins, b - ins, Math.max(0.3, r - ins), 4);
  const end = dot(W, CAM) >= 0 ? h : 0;
  return { sil: poly(hull(ring.map((q) => at(q, 0)).concat(ring.map((q) => at(q, h))))), crease: poly(inn.map((q) => at(q, end))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxT = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-64, -18, 0], [64, 18, 0], [-64, 18, 0], [64, -18, 0], [0, 0, ZC + 30], [0, 20, ZC + 25], [0, -20, ZC + 25]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // rails, bogies with their near wheels, the deck and the two cradles
  mk("path", { class: "nf lo", d: seg(P(-72, -9, 0), P(72, -9, 0)) + seg(P(-72, 9, 0), P(72, 9, 0)) }, g);
  for (const bx of [-40, 40]) {
    const [r, i] = rings(bx - 15, -12, bx + 15, 12, 3, 1);
    put(solid(g), prism(P, front, r, i, 3, 12));
    for (const wx of [bx - 8, bx + 8]) {
      const w = [];
      for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; w.push(P(wx + 5 * Math.cos(a), 12.5, 5 + 5 * Math.sin(a))); }
      mk("path", { d: poly(w) }, g);
      mk("path", { class: "nf lo", d: seg(P(wx - 1.2, 12.5, 5), P(wx + 1.2, 12.5, 5)) }, g);
    }
  }
  const [dr, di] = rings(-58, -13, 58, 13, 4, 1.4);
  put(solid(g), prism(P, front, dr, di, 12, 17));
  for (const cx of [-30, 30]) { const [r, i] = rings(cx - 6, -11, cx + 6, 11, 2.5, 1); put(solid(g), prism(P, front, r, i, 17, 24)); }

  // the vessel: a body of revolution along x, two riding bands, and the mouth
  const mouthBack = solid(g);
  const vessel = solid(g);
  const pts = [];
  for (const [x, r] of PROF) for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; pts.push(P(x, r * Math.cos(a), ZC + r * Math.sin(a))); }
  vessel.sil.setAttribute("d", poly(hull(pts)));
  const f0 = Math.atan2(CAM[2], CAM[1]), band = (x, r) => {
    const out = [];
    for (let k = 0; k <= 20; k++) { const a = f0 - Math.PI / 2 + (k / 20) * Math.PI; out.push(P(x, r * Math.cos(a), ZC + r * Math.sin(a))); }
    return open(out);
  };
  vessel.cr.setAttribute("d", band(-32, 17.4) + band(32, 17.4) + band(-44, 15.3) + band(44, 15.3));
  const mouthFront = solid(g);
  mouthBack.sil.classList.add("hi"); mouthFront.sil.classList.add("hi");

  const th = spring(REST);
  let last = NaN;
  function draw() {
    const t = Math.round(th.x * 20) / 20;
    if (t === last) return;
    last = t;
    const a = (t * Math.PI) / 180, d = [0, Math.sin(a), Math.cos(a)], V = [0, Math.cos(a), -Math.sin(a)];
    const box = obox(P, add([0, 0, ZC], d, 14), [1, 0, 0], V, d, 13, 9, 15, 4, 1.6);
    const fr = dot(d, CAM) > 0, on = fr ? mouthFront : mouthBack, off = fr ? mouthBack : mouthFront;
    put(on, box); put(off, { sil: "", crease: "" });
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(y) {
    th.t = y === null ? REST : clamp(y / 34, -1, 1) * maxT;
    read.textContent = y === null ? "rest" : `${Math.round(th.t)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(Math.abs(x) > 85 || Math.abs(y) > 80 ? null : y);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { maxT = v; }, destroy: bag.dispose };
}

hairline({
  name: "torpedocar",
  means: "A torpedo ladle car: the long vessel rolls on its axis so its pouring mouth turns toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [40, 70, 85],
  tour: [[254, 182], [140, 235], [200, 205], null],
  mount,
});
