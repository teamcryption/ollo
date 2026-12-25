/**
 * Market hall: an iron-and-glass hall on slender columns, its pitched roof
 * carrying a raised lantern along the ridge and a fan of glazing in the end,
 * over a row of stalls heaped with produce. The pointer along the hall lifts
 * the roof off its columns bay by bay, the nearest highest, and the stalls
 * show. At rest the roof sits closed, its near gable bright. The slider is
 * how high the bays rise.
 *
 * The pattern: a falloff along a row, one spring per bay; the hit is the
 * pointer's screen x along the resting eave.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, BAY = 28, L = N * BAY, D = 56, M = D / 2, ZE = 23, LIFT = 30;
// the roof's section, from the near eave over the lantern to the far one: [y, z above the eave]
const SEC = [[D + 2, 0], [M + 11, 18], [M + 11, 24], [M + 13, 24], [M, 36], [M - 13, 24], [M - 11, 24], [M - 11, 18], [-2, 0]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-7, -7, 0], [L + 8, -7, 0], [L + 8, D + 9, -4], [-7, D + 9, -4], [0, M, ZE + 36 + LIFT - 4]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const face = (par, pts, cls = "sil", r = 1) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r))) }, par);
  const lines = (par, list, cls = "nf lo") => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, par);
  const column = (x, y) => {
    const at = (r, z) => ringAt(P, circ(r, 14).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), z);
    mk("path", { class: "sil", d: poly(hull([...at(0.9, 0), ...at(0.9, ZE)])) }, g);
    mk("path", { class: "sil", d: poly(hull([...at(1.9, 0), ...at(1.6, 3)])) }, g);
    mk("path", { class: "sil", d: poly(hull([...at(1, ZE - 3), ...at(2.2, ZE - 0.4)])) }, g);
  };
  const pile = (x, y, z, r) => mk("path", { d: poly(ringAt(P, circ(1, 18), 0).map((_, i) => { const c = P(x, y, z + r * 0.6), q = i * Math.PI / 9; return [c[0] + r * 1.9 * Math.cos(q), c[1] + r * 1.9 * Math.sin(q)]; })) }, g);

  box(g, -7, -7, L + 8, D + 9, -4, 0, 6, 1.8);
  for (let k = 0; k <= N; k++) column(k * BAY, 1);
  // the stalls, two rows either side of the aisle: a sloped tray of produce on a counter, a striped awning over every other one
  for (const row of [0, 1]) for (let k = 0; k < N; k++) {
    const x = k * BAY + 4, x1 = x + 20, y = row ? 37 : 8, y1 = y + 12;
    box(g, x, y, x1, y1, 0, 8, 0.9, 0.9);
    lines(g, [5, 10, 15].map((d) => [[x + d, y1, 1.5], [x + d, y1, 6.5]]));
    if ((k + row) % 2) {
      for (const rx of [0, 1, 2, 3]) for (const ry of [0, 1]) pile(x + 3 + rx * 4.7, y + 3.4 + ry * 5, 8, 2.1);
    } else {
      lines(g, [[[x + 1, y + 11, 8], [x + 1, y + 11, 18]], [[x1 - 1, y + 11, 8], [x1 - 1, y + 11, 18]], [[x1 - 1, y + 1, 8], [x1 - 1, y + 1, 20]]], "nf");
      for (const rx of [0, 1, 2, 3]) pile(x + 3 + rx * 4.7, y + 8, 8, 2.1);
      face(g, [[x - 1, y - 1, 21], [x1 + 1, y - 1, 21], [x1 + 1, y1 + 2, 16.5], [x - 1, y1 + 2, 16.5]], "sil", 0.8);
      lines(g, [1, 2, 3, 4].map((i) => [[x - 1 + i * 4.4, y - 1, 21], [x - 1 + i * 4.4, y1 + 2, 16.5]]));
      const hem = [];
      for (let i = 0; i < 5; i++) for (let j = 0; j <= 6; j++) hem.push(P(x - 1 + (i + j / 6) * 4.4, y1 + 2, 16.5 - 1 - 2 * Math.sin(j * Math.PI / 6)));
      mk("path", { class: "", d: poly([P(x - 1, y1 + 2, 16.5), ...hem, P(x1 + 1, y1 + 2, 16.5)]) }, g);
    }
  }
  for (let k = 0; k <= N; k++) column(k * BAY, D - 1);

  // the roof, bay by bay from the far end: end gable, near slope, lantern side, top slope
  const bays = Array.from({ length: N }, (_, k) => {
    const par = mk("g", {}, g), p = (c) => mk("path", { class: c }, par);
    return { k, end: p("sil"), fan: p("nf lo"), skirt: p("sil"), side: p(""), cap: p("sil"), bars: p("nf lo"), sp: spring(0), last: NaN };
  });
  const arc = (x, z, r, n = 20) => Array.from({ length: n + 1 }, (_, i) => P(x, M + r * Math.cos(i * Math.PI / n), z + r * 0.62 * Math.sin(i * Math.PI / n)));
  function draw(b) {
    const x0 = b.k * BAY - (b.k ? 0 : 2), x1 = (b.k + 1) * BAY + (b.k === N - 1 ? 2 : 0), z = ZE + b.sp.x;
    const q = (x, i, d = 0) => P(x, SEC[i][0], z + SEC[i][1] + d);
    b.end.setAttribute("d", poly([...SEC.map((_, i) => q(x1, i)), q(x1, 8, -2.4), q(x1, 0, -2.4)]));
    const fan = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => i * Math.PI / 8).map((t) => [M + 6 * Math.cos(t), z + 1 + 3.7 * Math.sin(t), M + 24 * Math.cos(t), z + 1 + 14.9 * Math.sin(t)]);
    b.fan.setAttribute("d", open(arc(x1, z + 1, 24)) + open(arc(x1, z + 1, 15)) + open(arc(x1, z + 1, 6)) + fan.map(([a, c, d, e]) => seg(P(x1, a, c), P(x1, d, e))).join("") + seg(q(x1, 8), q(x1, 0)) + [-6, 0, 6].map((d) => seg(P(x1, M + d, z + 19), P(x1, M + d, z + 33 - Math.abs(d) * 0.9))).join(""));
    const quad = (i, j) => poly([q(x0, i), q(x1, i), q(x1, j), q(x0, j)]);
    b.skirt.setAttribute("d", poly([q(x0, 0, -2.4), q(x1, 0, -2.4), q(x1, 0), q(x1, 1), q(x0, 1), q(x0, 0)]));
    b.side.setAttribute("d", quad(1, 2));
    b.cap.setAttribute("d", poly([q(x0, 3), q(x1, 3), q(x1, 4), q(x0, 4)]));
    const bars = [seg(q(x0, 0), q(x1, 0)), seg(P(x0, M + 20, z + 9.9), P(x1, M + 20, z + 9.9))];
    for (let i = 1; i < 6; i++) { const x = x0 + (x1 - x0) * i / 6; bars.push(seg(q(x, 0), q(x, 1)), seg(q(x, 3), q(x, 4))); if (i % 2 === 0) bars.push(seg(q(x, 1), q(x, 2, -1))); }
    b.bars.setAttribute("d", bars.join(""));
  }

  const B = register(stage, (dt) => {
    let mv = false;
    for (const b of bays) {
      if (stepS(b.sp, dt)) mv = true;
      if (b.sp.x !== b.last) { b.last = b.sp.x; draw(b); }
    }
    return mv;
  });
  bag.add(B.unregister);
  const pa = P(0, D, ZE)[0], pb = P(L, D, ZE)[0];
  function aim(p) {
    const on = p && p[0] > pa - 24 && p[0] < pb + 110 && p[1] > 16 && p[1] < 310;
    const u = on ? clamp((p[0] - pa) / (pb - pa), 0, 1) * N - 0.5 : 0, pick = on ? clamp(Math.round(u), 0, N - 1) : N - 1;
    for (const b of bays) {
      b.sp.t = on ? reach * LIFT * (0.36 + 0.64 * Math.exp(-Math.pow(b.k - u, 2) / 2.4)) : 0;
      b.end.classList.toggle("hi", b.k === pick && (!on || pick === N - 1));
      b.skirt.classList.toggle("hi", on && b.k === pick);
      b.cap.classList.toggle("hi", on && b.k === pick);
    }
    read.textContent = on ? Math.round(bays[pick].sp.t * 10) + " cm" : "rest";
    B.wake();
  }
  let held = null;
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim((held = p)), leave: () => aim((held = null)) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(held); }, destroy: bag.dispose };
}

hairline({
  name: "coveredmarket",
  means: "An iron-and-glass market hall over rows of stalls: the pointer lifts its roof bay by bay, the nearest highest, to show the produce.",
  rules: [1, 3, 5, 6],
  range: [0.4, 0.9, 1],
  tour: [[85, 168], [178, 215], [233, 242], null],
  mount,
});
