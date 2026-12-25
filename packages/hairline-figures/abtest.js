/**
 * A/B test: two versions of a web page standing on the pans of a balance,
 * with ten visitors as beads in front of them. The pointer backs a side:
 * visitors hop across to it one after another, its pan drops and the other
 * rises, the further out the harder. At rest the second page is winning
 * narrowly, bright. The slider is how far the beam may tilt.
 *
 * The pattern: a spring for the beam, a tween for each visitor; the hit is
 * the pointer's x on screen against the post, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ARM = 56, PIV = 34, PAN = PIV + 12, PW = 27, YB = 20, S = 1.78, REST = 0.4, PH = 42;
// the two layouts on the page's face, as boxes [u0, z0, u1, z1, r] and lines [u0, z, u1]
const FACE = [
  { box: [[-19, 15, 19, 32, 2]], cta: [-9, 4, 9, 10, 3], line: [[-19, 37, -8], [3, 37, 8], [13, 37, 19]] },
  { box: [[-19, 5, -2, 32, 2]], cta: [3, 5, 19, 12, 3], line: [[-19, 37, -8], [3, 37, 19], [3, 30, 19], [3, 25, 19], [3, 20, 13]] },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let tilt = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-ARM - PW, 40, 30], [ARM + PW, 0, 30], [30, 40, 0], [ARM + PW, 40, PAN - 20], [-ARM - PW, 2, PAN + PH + 18]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (el, b, r, i, z0, z1) => { const [o, n] = rings(b[0], b[1], b[2], b[3], r, i); put(el, prism(P, front, o, n, z0, z1)); };
  const shift = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  // the stand: a foot, a post, the beam and its pivot
  block(solid(g), [-30, 2, 30, 38], 9, 1.6, 0, 6);
  block(solid(g), [-7, YB - 7, 7, YB + 7], 3, 1, 6, 10);
  put(solid(g), prism(P, front, shift(circ(4, 32), 0, YB), shift(circ(3, 32), 0, YB), 10, PIV + 5));
  const stems = [0, 1].map(() => mk("path", { class: "sil" }, g)), beam = { sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) };
  const pin = []; for (let i = 0; i < 24; i++) { const a = (i / 12) * Math.PI; pin.push(P(3 * Math.cos(a), YB + 4, PIV + 3 * Math.sin(a))); }
  mk("path", { class: "sil", d: poly(pin) }, g);

  const sides = [-1, 1].map((s, k) => {
    const q = mk("g", {}, g);
    return { s, k, pan: solid(q), page: solid(q), marks: mk("path", { class: "nf lo" }, q), cta: mk("path", { class: "nf" }, q) };
  });
  const upright = (b, y, cx, z) => rrect(b[0], b[1], b[2], b[3], b[4], 5).map((p) => P(cx + p.u, y, z + p.v));
  function drawSide(d, z) {
    const cx = d.s * ARM, f = FACE[d.k], y = 11;
    block(d.pan, [cx - PW, 1, cx + PW, 39], 6, 1.3, z, z + 4);
    const b = [-23, 0, 23, PH, 3.5], near = upright(b, y, cx, z + 4), far = upright(b, y - 4, cx, z + 4);
    d.page.sil.setAttribute("d", poly(hull(near.concat(far))));
    d.page.cr.setAttribute("d", poly(upright([-21.8, 1.2, 21.8, PH - 1.2, 2.6], y, cx, z + 4)));
    d.marks.setAttribute("d", f.box.map((q) => poly(upright(q, y, cx, z + 4))).join("") + f.line.map((l) => seg(P(cx + l[0], y, z + 4 + l[1]), P(cx + l[2], y, z + 4 + l[1]))).join(""));
    d.cta.setAttribute("d", poly(upright(f.cta, y, cx, z + 4)));
  }
  // ten visitors: two always on each side, six that can be won over
  const seat = (i) => [-18 + (i % 4) * 12, i < 4 ? 20 : 32];
  const beads = Array.from({ length: 10 }, (_, i) => ({ i, w: tween(0), c: mk("ellipse", { class: "sil", rx: 4 * S, ry: 4 * S }, g), a: mk("path", { class: "nf lo" }, g) }));
  const sp = spring(REST, { eps: 0.002 });
  let drawn = NaN;
  function draw(now) {
    const t = sp.x, dz = t * tilt, zs = [PAN + dz, PAN - dz];
    if (t * 1000 + tilt !== drawn) {
      drawn = t * 1000 + tilt;
      sides.forEach((d, k) => drawSide(d, zs[k]));
      const end = (s, w, h) => [YB - w, YB + w].flatMap((y) => [P(s * (ARM + 3), y, PIV - s * dz - h), P(s * (ARM + 3), y, PIV - s * dz + h)]);
      beam.sil.setAttribute("d", poly(hull(end(-1, 3, 2.6).concat(end(1, 3, 2.6)))));
      beam.cr.setAttribute("d", seg(P(-ARM - 2, YB + 2.2, PIV + dz + 2.6), P(ARM + 2, YB + 2.2, PIV - dz + 2.6)));
      stems.forEach((e, k) => { const r = shift(circ(3, 20), sides[k].s * ARM, YB); e.setAttribute("d", poly(hull(ringAt(P, r, PIV + (k ? -dz : dz)).concat(ringAt(P, r, zs[k] + 1))))); });
    }
    for (const b of beads) {
      const w = tval(b.w, now), [ax, ay] = seat(b.i), [bx, by] = seat(b.i - 2 < 0 ? b.i : b.i - 2);
      const [cx, cy] = P(lerp(ax - ARM, bx + ARM, w), lerp(ay, by, w), lerp(zs[0], zs[1], w) + 8 + 34 * Math.sin(Math.PI * w)), arc = [];
      b.c.setAttribute("cx", cx); b.c.setAttribute("cy", cy);
      for (let i = 0; i <= 8; i++) { const q = Math.PI * (1.05 + i * 0.075); arc.push([cx + 4.4 * Math.cos(q), cy + 4.4 * Math.sin(q)]); }
      b.a.setAttribute("d", open(arc));
    }
  }
  const B = register(stage, (dt, now) => { const m = stepS(sp, dt); draw(now); return m || beads.some((b) => !tdone(b.w, now)); });
  bag.add(B.unregister);

  const mid = P(0, YB, PIV)[0];
  let over = null;
  function retarget(first) {
    const now = performance.now(), t = over ?? REST, onB = clamp(Math.round(5 + 3 * t), 2, 8);
    sp.t = t;
    beads.forEach((b) => {
      const to = b.i >= 10 - onB ? 1 : 0;
      if (first) b.w = tween(to); else tset(b.w, to, now, (to ? 9 - b.i : b.i) * 35);
    });
    sides.forEach((d) => d.page.sil.classList.toggle("hi", d.k === (t < 0 ? 0 : 1)));
    read.textContent = over === null ? "rest" : (t < 0 ? "A " : "B ") + Math.round(50 + 30 * Math.abs(t)) + "%";
    B.wake();
  }
  retarget(true);
  bag.add(pointer(stage, {
    move: (p) => { const d = (p[0] - mid) / 75; over = Math.abs(d) < 0.06 ? 0.06 * (Math.sign(d) || 1) : clamp(d, -1, 1); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { tilt = v; drawn = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "abtest",
  means: "Two versions of a page on a balance: visitors hop to the side the pointer backs, and the winning page drops.",
  rules: [1, 3, 5, 8],
  range: [8, 16, 20],
  tour: [[141, 111], [312, 212], [240, 150], null],
  mount,
});
