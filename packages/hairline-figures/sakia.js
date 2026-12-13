/**
 * Sakia: a Persian water wheel, a spoked wheel standing on its axle between
 * two posts over a well, clay pots tied round its rim, mouths forward, to
 * scoop at the bottom and spill at the top. The pointer sets the pace: the
 * further right it is, the further the wheel turns on its spring, lifting
 * the pots round. The pot passing the top is bright. At rest the wheel waits
 * with a pot just past the top. The slider is how far one pace turns it.
 *
 * The pattern: a continuous input on a spring; the hit reads the pointer's
 * screen x only, which the turning wheel never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, rrect, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const E = [1, 0, 0], D = [0, 1, 0];
const ZC = 54, R = 36, N = 12, REST = 8, TURN = 150;
const POT = fillet([[-6, -2], [-3, -4.8], [3, -4.8], [5, -2], [6.6, -2.2], [6.6, 2.2], [5, 2], [3, 4.8], [-3, 4.8], [-6, 2]], [2, 3, 3, 1, 0.6, 0.6, 1, 3, 3, 2], 3);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pace = value;
  const C = Cam(45, 0.5, 2.3);
  const W = (s, d, z) => P0(s * E[0] + d * D[0], s * E[1] + d * D[1], z);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, r = R + 12; ext.push([r * Math.cos(a) * E[0], r * Math.cos(a) * E[1], ZC + r * Math.sin(a)]); }
  ext.push([12 * D[0], 12 * D[1], 0], [-12 * D[0], -12 * D[1], 0]);
  fit(C, ext, 200, 164);
  const P0 = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const circle = (r, d, n = 48) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return W(r * Math.cos(t), d, ZC + r * Math.sin(t)); });

  const turn = (ring) => ring.map((q) => ({ u: q.u * E[0] + q.v * D[0], v: q.u * E[1] + q.v * D[1], nu: q.nu * E[0] + q.nv * D[0], nv: q.nu * E[1] + q.nv * D[1] }));
  mk("path", { class: "nf dash", d: poly(ringAt(P0, turn(rrect(-30, -9, 30, 9, 8, 6)), 0)) }, g);
  const post = (d) => { const x = d * D[0], y = d * D[1], [r, i] = rings(x - 2.6, y - 2.6, x + 2.6, y + 2.6, 1.2, 0.6); put(solid(g), prism(P0, front, r, i, 0, ZC + 5)); };
  post(-11);
  mk("path", { class: "nf lo", d: poly(circle(R, -3)) + poly(circle(R - 4, -3)) }, g);
  const spokes = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf sil", d: poly(circle(R, 3)) }, g);
  mk("path", { class: "nf lo", d: poly(circle(R - 4, 3)) }, g);
  const spokesNear = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "sil", d: poly(circle(4, 3, 20)) }, g);
  const pots = Array.from({ length: N }, () => mk("path", { class: "sil" }, g));
  const mouths = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf sil", d: seg(W(0, -11, ZC), W(0, 11, ZC)) }, g);
  post(11);

  const ang = spring(REST);
  let last = NaN;
  function draw() {
    const a0 = (ang.x * Math.PI) / 180;
    if (Math.abs(a0 - last) < 1e-4) return;
    last = a0;
    let sp = "";
    for (let k = 0; k < 8; k++) { const a = a0 + (k / 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); sp += seg(W(4 * c, 3, ZC + 4 * s), W((R - 4) * c, 3, ZC + (R - 4) * s)); }
    spokesNear.setAttribute("d", sp);
    let top = -1, best = -2, md = "";
    pots.forEach((el, k) => {
      const a = a0 + (k / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      // pot axis along the tangent (mouth leading the turn), centre just outside the rim
      const tc = -s, ts = c, rc = R + 6;
      el.setAttribute("d", poly(POT.map(([u, w]) => W(rc * c + u * tc + w * c, 0, ZC + rc * s + u * ts + w * s))));
      const at = (u, w) => W(rc * c + u * tc + w * c, 0, ZC + rc * s + u * ts + w * s);
      md += seg(at(5, -2), at(5, 2)) + seg(at(-1, -4.6), at(-1, 4.6));
      if (s > best) { best = s; top = k; }
    });
    mouths.setAttribute("d", md);
    pots.forEach((el, k) => el.classList.toggle("hi", k === top));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const on = p && p[0] > 30 && p[0] < 370 && p[1] > 20 && p[1] < 300;
    const t = on ? clamp((p[0] - 60) / 280, 0, 1) : 0;
    ang.t = on ? REST + TURN * pace * t : REST;
    read.textContent = on ? Math.round(6 + 42 * pace * t) + " l/min" : "rest";
    B.wake();
  }
  spokes.remove();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { pace = v; }, destroy: bag.dispose };
}

hairline({
  name: "sakia",
  means: "A Persian water wheel: the further right the pointer, the further the wheel turns, its clay pots lifting water round.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[122, 114], [200, 71], [278, 192], null],
  mount,
});
