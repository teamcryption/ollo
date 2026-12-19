/**
 * Chain pump: a square-pallet chain pump, a long trough laid on a slope and
 * propped on a trestle, an endless chain of square pallets running up its
 * open top, a toothed sprocket at the head and a crank on the near side. The
 * pointer sets the pumping rate: the further up the trough it goes, the more
 * the crank turns and the further the pallets travel up, on one spring. At
 * rest the sprocket is bright; turning, the crank is. The slider is how
 * quickly the chain follows.
 *
 * The pattern: a continuous travel (terrain's spring, on one phase); the hit
 * is on the ground's plane, which never moves.
 */
const { Cam, clamp, fillet, fit, hull, lerp, poly, proj, seg, spring, stepS, disposer, mk, pointer, register } = HL;

const H = [Math.SQRT1_2, -Math.SQRT1_2, 0], Y = [Math.SQRT1_2, Math.SQRT1_2, 0], A = -72, Bh = 62, ZA = 6, ZB = 64, W = 7, D = 12;
const LEN = Math.hypot(Bh - A, ZB - ZA), U = [(Bh - A) / LEN, (ZB - ZA) / LEN], NP = 11, GAP = LEN / NP, REST = 0.35;
/** A world point at distance s along the trough's floor, side offset y, height n off the floor. */
const at = (s, y, n) => { const h = A + U[0] * s - U[1] * n, z = ZA + U[1] * s + U[0] * n; return [H[0] * h + Y[0] * y, H[1] * h + Y[1] * y, z]; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 2.0, C = Cam(45, 0.5, S);
  fit(C, [at(-6, -W, 0), at(LEN + 14, W, D + 14), at(0, W, -6), at(LEN, -W, -ZB), at(LEN, 22, 0), at(LEN + 10, 22, D + 18)], 200, 168);
  const P = proj(C), Q = (p) => P(...p), round = (pts) => poly(fillet(pts, pts.map(() => 2), 3));
  const g = mk("g", {}, svg);
  const leg = (y) => ribbonSeg(Q(at(LEN - 8, y, 0)), P(H[0] * (Bh - 14) + Y[0] * y * 1.6, H[1] * (Bh - 14) + Y[1] * y * 1.6, 0), 1.6 * S);
  mk("path", { class: "sil", d: leg(-W) }, g);
  // the trough: one box along the slope, its open top as a dim inner outline
  const box = [];
  for (const s of [0, LEN]) for (const y of [-W, W]) for (const n of [0, D]) box.push(Q(at(s, y, n)));
  mk("path", { class: "sil", d: round(hull(box)) }, g);
  mk("path", { class: "nf lo", d: round([at(3, -W + 1.4, D), at(LEN - 3, -W + 1.4, D), at(LEN - 3, W - 1.4, D), at(3, W - 1.4, D)].map(Q)) + seg(Q(at(0, W, D)), Q(at(LEN, W, D))) }, g);
  mk("path", { class: "sil", d: leg(W) }, g);
  // the chain along the top, then the pallets on it
  mk("path", { class: "nf lo", d: seg(Q(at(4, 0, D + 4)), Q(at(LEN, 0, D + 4))) }, g);
  const pals = Array.from({ length: NP }, () => mk("path", { class: "sil" }, g));
  // the head: sprocket, axle and crank
  const cs = at(LEN + 2, 0, D + 4);
  const wheel = (r, n, y) => Array.from({ length: n * 4 }, (_, i) => { const a = (i / (n * 4)) * Math.PI * 2, rr = r + (i % 4 < 2 ? 2.2 : 0); return [cs[0] + Y[0] * y + H[0] * rr * Math.cos(a), cs[1] + Y[1] * y + H[1] * rr * Math.cos(a), cs[2] + rr * Math.sin(a)]; });
  const sprocket = mk("path", { class: "sil", d: poly(hull(wheel(10, 10, -2.5).concat(wheel(10, 10, 2.5)).map(Q))) }, g);
  mk("path", { class: "nf lo", d: poly(fillet(wheel(10, 10, 2.5).map(Q), Array(40).fill(0.8), 2)) }, g);
  mk("path", { class: "sil", d: ribbonSeg(Q([cs[0] + Y[0] * 2, cs[1] + Y[1] * 2, cs[2]]), Q([cs[0] + Y[0] * 20, cs[1] + Y[1] * 20, cs[2]]), 1.5 * S) }, g);
  const crank = mk("path", { class: "sil" }, g), handle = mk("path", { class: "sil" }, g);
  const ph = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  // the fixed hit band, from the trough's rest pose
  const [xA, yA] = Q(at(0, 0, D / 2)), [xB, yB] = Q(at(LEN, 0, D / 2));
  let last = NaN, over = false;

  function draw() {
    if (Math.abs(ph.x - last) < 1e-4) return;
    last = ph.x;
    const off = (ph.x * 3 * GAP) % GAP;
    pals.forEach((el, i) => {
      const s = i * GAP + off;
      el.setAttribute("d", s < 6 || s > LEN - 8 ? "" : round([at(s, -W + 1.6, D - 2), at(s, W - 1.6, D - 2), at(s, W - 1.6, D + 9), at(s, -W + 1.6, D + 9)].map(Q)));
    });
    const a = ph.x * 3 * GAP / 10, e = [cs[0] + Y[0] * 20 + H[0] * 13 * Math.cos(a), cs[1] + Y[1] * 20 + H[1] * 13 * Math.cos(a), cs[2] + 13 * Math.sin(a)];
    crank.setAttribute("d", ribbonSeg(Q([cs[0] + Y[0] * 20, cs[1] + Y[1] * 20, cs[2]]), Q(e), 1.8 * S));
    handle.setAttribute("d", ribbonSeg(Q(e), Q([e[0] + Y[0] * 10, e[1] + Y[1] * 10, e[2]]), 1.9 * S));
  }
  const B = register(stage, (dt) => { const m = stepS(ph, dt); draw(); return m; });
  bag.add(B.unregister);

  function show(v) {
    ph.t = v;
    sprocket.classList.toggle("hi", !over);
    crank.classList.toggle("hi", over); handle.classList.toggle("hi", over);
    read.textContent = over ? Math.round(v * 60) + " l/min" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const f = (p[0] - xA) / (xB - xA), yMid = lerp(yA, yB, clamp(f, 0, 1));
      over = f > -0.15 && f < 1.15 && Math.abs(p[1] - yMid) < 70;
      show(over ? lerp(0.05, 1, clamp(f, 0, 1)) : REST);
    },
    leave: () => { over = false; show(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  show(REST);
  return { set: (v) => { ph.k = 100 * v; ph.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

/** A straight rod between two screen points, capped round. */
function ribbonSeg(a, b, w) {
  const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, al = Math.atan2(dy, dx), pts = [];
  for (let k = 0; k <= 6; k++) { const t = al - Math.PI / 2 + (k * Math.PI) / 6; pts.push([b[0] + w * Math.cos(t), b[1] + w * Math.sin(t)]); }
  for (let k = 0; k <= 6; k++) { const t = al + Math.PI / 2 + (k * Math.PI) / 6; pts.push([a[0] + w * Math.cos(t), a[1] + w * Math.sin(t)]); }
  return m ? poly(pts) : "";
}

hairline({
  name: "chainpump",
  means: "A square-pallet chain pump on a slope: the further up the trough the pointer goes, the more the crank turns and the pallets climb.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 200], [220, 160], [320, 120], null],
  mount,
});
