/**
 * Payment success: a card terminal on a counter with its receipt starting to
 * come out, and beside it a plinth with a big tick medal still sunk in its
 * slot. Moving the pointer up the terminal, from the keys to the receipt,
 * feeds the paper out and lifts the medal clear of the plinth on its post.
 * At rest the medal peeks out, its tick bright. The slider is the lift.
 *
 * The pattern: one continuous travel along y, read on the ground plane.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 50, X1 = 90, Y0 = 12, Y1 = 68, ZB = 22, ZF = 10, MX = 21, MY = 24, MR = 24, ZP = 10, REST = 0.3;
const TICK = [[-13, -1], [-8.5, 3.5], [-3.5, -2], [7, 19], [12.8, 16], [-3.5, -11]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-8, 0, -5], [98, 0, -5], [-8, 76, -5], [98, 76, -5], [MX, MY, ZP + 34 + MR + 4], [X0, Y0, 76]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, z0, z1, b = 1) => {
    const [a, c] = rings(x0, y0, x1, y1, r, b), s = solid(g);
    put(s, prism(P, front, a, c, z0, z1));
    return s;
  };
  box(-8, 0, 98, 76, 10, -5, 0, 1.6);

  // the medal stands in the plinth's slot: plinth, slot, post, disc
  box(-4, 10, 46, 38, 5, 0, 5, 1.2);
  box(0, 14, 42, 34, 4, 5, ZP, 1.2);
  const slot = fillet([[MX - MR - 1, MY - 4], [MX + MR + 1, MY - 4], [MX + MR + 1, MY + 4], [MX - MR - 1, MY + 4]].map(([x, y]) => [clamp(x, 2.5, 39.5), y]), [2, 2, 2, 2], 4);
  mk("path", { class: "nf lo", d: poly(slot.map(([x, y]) => P(x, y, ZP))) }, g);
  const post = mk("path", {}, g), disc = mk("path", { class: "sil" }, g), rim = mk("path", { class: "nf lo" }, g), tick = mk("path", { class: "sil hi" }, g);

  // the terminal: a wedge with a screen and a keypad on its slope
  const prof = fillet([[Y0, 0], [Y1, 0], [Y1, ZF], [Y0 + 8, ZB], [Y0, ZB]], [1, 2, 4, 3, 2], 4);
  mk("path", { class: "sil", d: poly(hull(prof.flatMap(([y, z]) => [P(X0, y, z), P(X1, y, z)]))) }, g);
  mk("path", { class: "nf lo", d: open(prof.filter((q) => q[1] >= ZF - 2 && q[0] > Y0).map(([y, z]) => P(X1 - 1.2, y, z))) + seg(P(X0 + 2, Y1 - 1.4, ZF - 0.4), P(X1 - 2, Y1 - 1.4, ZF - 0.4)) }, g);
  const top = (x, y) => P(x, y, ZB - ((y - Y0 - 8) / (Y1 - Y0 - 8)) * (ZB - ZF));
  const pad = (x0, y0, x1, y1, r) => poly(fillet([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [r, r, r, r], 4).map((q) => top(...q)));
  mk("path", { d: pad(X0 + 5, 25, X1 - 5, 40, 2.5) }, g);
  let keys = "";
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) keys += pad(X0 + 5 + i * 10.8, 44 + j * 6.8, X0 + 13.4 + i * 10.8, 48.6 + j * 6.8, 1.6);
  mk("path", { class: "nf lo", d: keys + seg(P(X0 + 4, Y0 + 5, ZB), P(X1 - 4, Y0 + 5, ZB)) }, g);
  const paper = mk("path", { class: "sil" }, g), lines = mk("path", { class: "nf lo" }, g);

  const t = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const cz = ZP + lerp(2, MR + 5 * lift + 3, v), z = (q) => Math.max(ZP, q);
    const ring = (r, y) => Array.from({ length: 72 }, (_, i) => P(MX + r * Math.cos((i / 72) * 6.2832) * 1, y, z(cz + r * Math.sin((i / 72) * 6.2832))));
    const up = cz - MR > ZP + 0.5;
    post.setAttribute("d", up ? poly([[-4, ZP], [4, ZP], [4, cz - MR + 2], [-4, cz - MR + 2]].map(([a, b]) => P(MX + a, MY, b))) : "");
    disc.setAttribute("d", poly(hull(ring(MR, MY - 3).concat(ring(MR, MY + 3)))));
    const arc = (r) => { const pts = []; for (let i = 0; i <= 72; i++) { const a = -Math.PI / 2 + (i / 72) * 6.2832, b = cz + r * Math.sin(a); if (b > ZP) pts.push(P(MX + r * Math.cos(a), MY + 3, b)); } return open(pts); };
    rim.setAttribute("d", arc(MR - 0.8) + arc(MR - 5));
    tick.setAttribute("d", poly(fillet(TICK, [1.4, 1.4, 1, 1.4, 1.4, 1.4], 4).map(([a, b]) => P(MX + a * 0.92, MY + 3, z(cz + b * 0.92 - 2.5)))));
    // the receipt: up out of the slot, leaning back as it grows, torn at the top
    const h = lerp(9, 50, v), yy = (q) => Y0 + 5 - 7 * Math.pow(q / 50, 2), at = (x, q) => P(x, yy(q), ZB + q), edge = [];
    for (let i = 0; i <= 14; i++) edge.push(at(X0 + 6 + i * 2, h + (i % 2 ? 1.8 : 0)));
    const lo = [], hi = [];
    for (let i = 0; i <= 8; i++) { lo.push(at(X0 + 6, (h * i) / 8)); hi.unshift(at(X0 + 34, (h * i) / 8)); }
    paper.setAttribute("d", poly(lo.concat(edge, hi)));
    let d = "";
    for (let k = 0; k < 8; k++) { const q = h - 5 - k * 5.4; if (q > 2) d += k === 5 ? "" : seg(at(X0 + 10, q), at(X0 + [26, 22, 24, 20, 25, 0, 30, 30][k], q)) + (k < 5 ? seg(at(X0 + 27.5, q), at(X0 + 30, q)) : ""); }
    lines.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(t.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], ZP), on = q && q[0] > -60 && q[0] < 106 && q[1] > -60 && q[1] < 84;
    t.t = on ? clamp((62 - q[1]) / 42, 0, 1) : REST;
    read.textContent = on ? Math.round(t.t * 100) + "%" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "paymentsuccess",
  means: "A card terminal beside a sunken medal: up the keys, the receipt feeds out and the big tick medal rises.",
  rules: [3, 5, 6, 8],
  range: [0, 1, 1.8],
  tour: [[198, 228], [239, 208], [270, 192], null],
  mount,
});
