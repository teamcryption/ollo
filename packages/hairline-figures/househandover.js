/**
 * Deed scroll: a parchment deed on a desk pad, rolled on two turned rods, with
 * ruled lines, a wax seal and two ribbon tails over its edge. The pointer
 * draws the rolls apart: the farther it is from the middle, the more sheet is
 * out and the thinner the rolls; the roll nearest it is bright. At rest the
 * deed is half open and its seal is bright. The slider is the longest sheet.
 *
 * The pattern: one continuous spring; the hit is on the pad's plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 60, Z = 3, HMIN = 17, REST = 29, SX = -9, SY = W - 14;
const LINES = [[-42, 20, 40], [-34, 9, 51], [-26, 9, 47], [-18, 9, 51], [-10, 9, 32], [-2, 9, 34], [6, 9, 32], [14, 9, 51], [22, 9, 45], [30, 9, 51], [38, 9, 28]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, over = null, drawn = NaN;
  const C = Cam(45, 0.5, 2.12);
  fit(C, [[-62, -14, 0], [62, -14, 0], [62, W + 16, 0], [-62, W + 16, 0], [-50, -10, 14]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [pr, pi] = rings(-62, -14, 62, W + 16, 6, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, Z));

  const sheet = mk("path", { class: "sil" }, g), rule = mk("path", { class: "nf lo" }, g);
  // two ribbon tails from under the seal, notched, over the near edge of the sheet
  for (const [a, b] of [[-5, -9], [1, 5]]) {
    const t = [[SX + a, SY], [SX + a + 5, SY], [SX + b + 5, W + 11], [SX + b + 2.5, W + 7.5], [SX + b, W + 11]];
    mk("path", { class: "", d: poly(fillet(t.map((p) => P(...p, Z + 0.3)), [0, 0, 1, 1, 1], 3)) }, g);
  }
  const at = (r) => circ(r, 40).map((q) => ({ ...q, u: q.u + SX, v: q.v + SY }));
  const seal = solid(g);
  put(seal, prism(P, front, at(8), null, Z, Z + 2.4));
  mk("path", { class: "nf lo", d: poly(at(5.4).map((q) => P(q.u, q.v, Z + 2.4))) }, seal.g);

  const ringY = (x, y, z, r, n = 36) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x + r * Math.cos(a), y, z + r * Math.sin(a)); });
  const rolls = [-1, 1].map((s) => {
    const grp = mk("g", {}, g), el = (c) => mk("path", { class: c }, grp);
    return { s, knobF: el(""), body: el("sil"), end: el("nf lo"), rod: el(""), knob: el("sil"), cap: el("nf lo") };
  });

  function draw(h) {
    if (h === drawn) return;
    drawn = h;
    sheet.setAttribute("d", poly([[-h, 0], [h, 0], [h, W], [-h, W]].map((p) => P(...p, Z))));
    rule.setAttribute("d", LINES.filter((l) => Math.abs(l[0]) < h).map(([x, a, b]) => seg(P(x, a, Z), P(x, b, Z))).join(""));
    const r = lerp(8.4, 5, clamp((h - HMIN) / (50 - HMIN), 0, 1));
    for (const o of rolls) {
      const x = o.s * h, z = Z + r, tube = (a, b, q) => poly(hull(ringY(x, a, z, q).concat(ringY(x, b, z, q))));
      o.knobF.setAttribute("d", tube(-8, 0, 3.4));
      o.body.setAttribute("d", tube(0, W, r));
      // the rolled edge: one turn of a spiral on the near end
      const sp = [];
      for (let i = 0; i <= 44; i++) { const a = -Math.PI / 2 + (i / 44) * Math.PI * 3.4, q = r * (1 - 0.14 - 0.3 * (i / 44)); sp.push(P(x + q * Math.cos(a), W, z + q * Math.sin(a))); }
      o.end.setAttribute("d", HL.open(sp));
      o.rod.setAttribute("d", tube(W, W + 4, 1.9));
      o.knob.setAttribute("d", tube(W + 4, W + 9, 3.4));
      o.cap.setAttribute("d", poly(ringY(x, W + 9, z, 2.4)));
    }
  }
  const sp = spring(REST, { eps: 0.02 });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? REST : clamp(Math.abs(over), HMIN, max);
    for (const o of rolls) for (const e of [o.body, o.knob]) e.classList.toggle("hi", over !== null && (over < 0 ? -1 : 1) === o.s);
    seal.sil.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : Math.round(sp.t * 2) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], Z); over = Math.abs(x) < 76 && y > -30 && y < W + 24 ? x : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "househandover",
  means: "A sealed deed on two rods: it unrolls as the pointer moves out from its middle, the roll nearest the pointer bright.",
  rules: [1, 3, 5, 8],
  range: [40, 50, 52],
  tour: [[273, 201], [142, 105], [235, 180], null],
  mount,
});
