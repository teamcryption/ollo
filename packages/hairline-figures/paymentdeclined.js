/**
 * Payment declined: a card reader at the head of a short runway, a card half
 * in its slot, and a barrier arm on a post at either side. Moving the pointer
 * down the runway swings the two arms over until they cross in front of the
 * slot, and the card is thrown back out. At rest the arms stand open, the
 * card bright in the slot. The slider is how far the card is thrown.
 *
 * The pattern: one continuous travel along y, read on the ground plane.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 66, YF = 18, H = 56, RZ = 12, PV = 14, LEN = 68, CL = 46, OPEN = [80, 66], SHUT = 39;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let toss = value;
  const C = Cam(45, 0.5, 2);
  fit(C, [[-16, -6, -5], [W + 16, -6, -5], [-16, 98, -5], [W + 16, 98, -5], [-2, 26, PV + LEN + 2], [W - 20, 32, PV + LEN]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, z0, z1, b = 1) => {
    const [a, c] = rings(x0, y0, x1, y1, r, b), s = solid(g);
    put(s, prism(P, front, a, c, z0, z1));
    return s;
  };
  const frame = (x0, z0, x1, z1, r) => poly(fillet([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [r, r, r, r], 4).map(([x, z]) => P(x, YF, z)));

  box(-16, -6, W + 16, 98, 10, -5, 0, 1.6);
  box(0, 0, W, YF, 5, 0, H, 1.6);
  mk("path", { class: "nf lo", d: frame(11, 29, W - 11, H - 6, 3) + frame(16, 34, 36, 39, 1.5) }, g);
  for (let i = 0; i < 3; i++) mk("path", { class: "dot m", d: poly(Array.from({ length: 16 }, (_, j) => P(41 + i * 5 + 1.3 * Math.cos(j * 0.3927), YF, 36.5 + 1.3 * Math.sin(j * 0.3927)))) }, g);
  box(-11, 21, -1, 31, 2.5, 0, PV + 6, 1);
  box(8, YF, W - 8, 92, 4, 0, RZ, 1.4);
  mk("path", { d: frame(9, RZ + 0.5, W - 9, RZ + 7, 2) }, g);
  // the runway's edge lines, running out from the slot
  mk("path", { class: "nf dash", d: seg(P(W / 2, YF + 4, RZ), P(W / 2, 88, RZ)) }, g);
  const card = solid(g), marks = mk("path", { class: "nf lo" }, g);
  card.sil.classList.add("hi");
  box(W + 1, 27, W + 11, 37, 2.5, 0, PV + 6, 1);
  // an arm: a striped bar with a short tail, turning on its post in the x–z plane
  const arms = [[-4, 31, 1], [W + 4, 37, -1]].map(([x, y, s]) => ({ x, y, s, bar: mk("path", { class: "sil" }, g), str: mk("path", { class: "nf lo" }, g) }));

  const t = spring(0);
  let last = NaN;
  function arm(a, deg) {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), at = (u, w, y) => P(a.x + a.s * (u * c - w * s), y, PV + u * s + w * c);
    const out = fillet([[-9, -4.2], [LEN, -2.6], [LEN, 2.6], [-9, 4.2]], [2, 2.4, 2.4, 2], 4);
    a.bar.setAttribute("d", poly(hull(out.flatMap(([u, w]) => [at(u, w, a.y), at(u, w, a.y + 3.5)]))));
    let d = poly(Array.from({ length: 20 }, (_, i) => at(2.2 * Math.cos(i * 0.3142), 2.2 * Math.sin(i * 0.3142), a.y + 3.5)));
    for (let u = 10; u < LEN - 5; u += 8) d += seg(at(u, -3.1, a.y + 3.5), at(u + 4, 2.9, a.y + 3.5));
    a.str.setAttribute("d", d);
  }
  const swing = (v, i) => lerp(OPEN[i], SHUT, v);
  function draw(v) {
    if (v === last) return;
    last = v;
    const y1 = lerp(YF + 27, YF + 27 + toss, v), y0 = Math.max(YF + 0.2, y1 - CL), z = RZ + 2.2;
    const [a, b] = rings(15, y0, W - 15, y1, 3, 0.8);
    put(card, prism(P, front, a, b, RZ, z));
    const chip = poly(fillet([[20, y1 - 18], [28, y1 - 18], [28, y1 - 10], [20, y1 - 10]], [1.5, 1.5, 1.5, 1.5], 3).map(([x, y]) => P(x, y, z)));
    const strip = (y) => (y > y0 + 1 ? seg(P(15.6, y, z), P(W - 15.6, y, z)) : "");
    marks.setAttribute("d", chip + seg(P(33, y1 - 6, z), P(46, y1 - 6, z)) + strip(y1 - CL + 6) + strip(y1 - CL + 13));
    arms.forEach((m, i) => arm(m, swing(v, i)));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(t.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], RZ), on = q && q[0] > -60 && q[0] < W + 24 && q[1] > -60 && q[1] < 106;
    t.t = on ? clamp((q[1] - 12) / 58, 0, 1) : 0;
    read.textContent = on ? Math.round(OPEN[0] - swing(t.t, 0)) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { toss = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "paymentdeclined",
  means: "A card reader with two barrier arms: down the runway, the arms cross over the slot and the card is thrown back.",
  rules: [3, 5, 6, 8],
  range: [24, 38, 44],
  tour: [[251, 172], [208, 193], [163, 216], null],
  mount,
});
