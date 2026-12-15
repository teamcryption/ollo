/**
 * Train station: an arched glass train shed with a clock tower behind it, a
 * platform running out of its mouth and one track beside it. The pointer says
 * how far along the track the train stands: it slides out from under the roof
 * and back in. At rest it is half out, bright. The slider is the train's reach.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 122, D = 54, SH = 62, YC = 27, TY0 = 30, TY1 = 45, IN = 65, OUT = 118, REST = 77;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-18, 0, -4], [X1, 0, -4], [-18, D, -4], [X1, D, -4], [-9, 20, 78]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const path = (p, d, cls) => mk("path", { d, class: cls }, p);
  box(g, -18, 0, X1, D, -4, 0, 4, 1.4);

  // the clock tower and the low front building, behind the shed
  box(g, -17, 3, 0, 51, 0, 20, 1.5, 1.2);
  box(g, -16, 20, -2, 34, 20, 62, 1.5, 1.2);
  const ry = (r, z) => circ(r, 28).map((q) => P(-9 + q.u, 34, z + q.v)), rx = (r, z) => circ(r, 28).map((q) => P(-2, 27 + q.u, z + q.v));
  path(g, poly(ry(5, 54)) + poly(rx(5, 54)), "nf");
  path(g, seg(P(-9, 34, 54), P(-9, 34, 57.6)) + seg(P(-9, 34, 54), P(-6.4, 34, 54)) + seg(P(-2, 27, 54), P(-2, 27, 57.6)) + seg(P(-2, 27, 54), P(-2, 24.4, 54)), "nf");
  box(g, -17.5, 18.5, -0.5, 35.5, 62, 64.5, 1.5, 1);
  const cap = solid(g), foot = rrect(-15.5, 20.5, -2.5, 33.5, 1, 3);
  put(cap, { sil: poly(hull(foot.map((q) => P(q.u, q.v, 64.5)).concat([P(-9, 27, 77)]))), crease: seg(P(-2.8, 33.2, 64.8), P(-9, 27, 76.5)) });

  // an arch in the plane x: from the near foot over the top to the far foot
  const arch = (x, r, t0 = 0, t1 = Math.PI, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const t = lerp(t0, t1, i / n); return P(x, YC + r * Math.cos(t), 8 + r * 0.98 * Math.sin(t)); });
  const gate = (x, r) => [P(x, YC + r, 0), ...arch(x, r), P(x, YC - r, 0)];
  // inside: far wall ribs, seen through the mouth
  path(g, poly(gate(SH, 21)), "lo");
  path(g, [50, 38, 26, 14].map((x) => open(arch(x, 21)) + seg(P(x, YC - 21, 0), P(x, YC - 21, 8))).join("") + seg(P(0, YC - 21, 8), P(SH, YC - 21, 8)), "nf lo");
  // track, platform, its lamps and bench
  path(g, seg(P(0, 33.5, 0), P(X1 - 3, 33.5, 0)) + seg(P(0, 41.5, 0), P(X1 - 3, 41.5, 0)), "nf lo");
  box(g, 1, 8, X1 - 2, 26, 0, 4, 1, 1.6);
  for (const x of [78, 108]) {
    path(g, seg(P(x, 13, 4), P(x, 13, 27)) + open([P(x, 13, 26), P(x, 17, 28), P(x, 20, 26)]), "nf");
    path(g, poly(hull(circ(2.4, 14).map((q) => P(x + q.u, 20 + q.v, 24)).concat(circ(1, 10).map((q) => P(x + q.u, 20 + q.v, 26.5))))), "");
  }
  box(g, 86, 12, 100, 16, 6, 7.4, 0.6, 0.5); box(g, 86, 11, 100, 12, 7, 12, 0.4, 0.3);

  // the train: a straight body and a raked nose
  const tg = mk("g", {}, g), sil = mk("path", { class: "sil hi" }, tg), marks = mk("path", { class: "nf lo" }, tg), glass = mk("path", { class: "nf" }, tg);
  const sec = (x, y0, y1, z0, z1, r) => rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v));
  function drawTrain(h) {
    const t = h - 60;
    sil.setAttribute("d", poly(hull([...sec(t, TY0, TY1, 2, 20, 3), ...sec(h - 13, TY0, TY1, 2, 20, 3), ...sec(h - 5, TY0 + 0.6, TY1 - 0.6, 2, 15, 3), ...sec(h, TY0 + 2.5, TY1 - 2.5, 2.5, 8.5, 2.5)])));
    let d = seg(P(t, TY1, 7), P(h - 6, TY1, 7)) + seg(P(t, TY1 - 2, 19.8), P(h - 14, TY1 - 2, 19.8)) + seg(P(h - 35, TY1, 2), P(h - 35, TY1, 18));
    for (const o of [56, 49, 42, 31, 24]) d += poly([P(h - o, TY1, 10.5), P(h - o + 5, TY1, 10.5), P(h - o + 5, TY1, 15.5), P(h - o, TY1, 15.5)]);
    marks.setAttribute("d", d);
    glass.setAttribute("d", poly([P(h - 11.5, 33, 19), P(h - 11.5, 42, 19), P(h - 5.4, 41.4, 14.6), P(h - 5.4, 33.6, 14.6)]) + poly([P(h - 17, TY1, 10.5), P(h - 10, TY1, 10.5), P(h - 14, TY1, 15.5), P(h - 17, TY1, 15.5)]));
  }

  // the shed's skin, cut open at its mouth: painted over the part of the train still inside
  const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
  const skin = hull([...gate(0, 25), ...gate(SH, 25)]), mouth = gate(SH, 21);
  if (area(skin) * area(mouth) > 0) mouth.reverse();
  path(g, poly(skin) + poly(mouth), "fo");
  // its outline leaves the mouth's foot open, so nothing crosses the track
  const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.1, A = P(SH, YC + 25, 0), Z = P(SH, YC - 25, 0);
  let edge = "";
  skin.forEach((q, i) => { const r = skin[(i + 1) % skin.length]; if (!same(q, Z) && !same(r, Z)) edge += seg(q, r); });
  path(g, edge + open(gate(SH, 21)) + seg(A, P(SH, YC + 21, 0)) + seg(Z, P(SH, YC - 21, 0)), "nf sil");
  path(g, open(gate(SH, 25)), "nf");
  let rb = seg(P(0, YC + 25, 8), P(SH, YC + 25, 8));
  for (const x of [10, 20, 30, 40, 51]) rb += seg(P(x, YC + 25, 0), P(x, YC + 25, 8)) + open(arch(x, 25, 0, 2.2, 16));
  for (const a of [0.75, 1.5]) { const y = YC + 25 * Math.cos(a), z = 8 + 24.5 * Math.sin(a); rb += seg(P(0, y, z), P(SH, y, z)); }
  path(g, rb, "nf lo");

  const head = spring(REST);
  let last = NaN;
  const B = register(stage, (dt) => {
    const moving = stepS(head, dt);
    if (head.x !== last) { last = head.x; drawTrain(last); }
    return moving;
  });
  bag.add(B.unregister);
  function aim(p) {
    if (p) { const w = unproj(C, p[0], p[1], 0)[0]; head.t = clamp(REST + (w - REST) * reach, IN, OUT); read.textContent = Math.round((head.t - IN) * 2) + " m"; }
    else { head.t = REST; read.textContent = "rest"; }
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "trainstation",
  means: "A train under an arched shed: it slides out along the platform to stand where the pointer is, and back under the roof.",
  rules: [3, 5, 6, 8],
  range: [0.4, 1.4, 2],
  tour: [[330, 250], [190, 180], [280, 225], null],
  mount,
});
