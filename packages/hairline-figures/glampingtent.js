/**
 * Glamping tent: a canvas safari tent on a timber deck, with a bed, a rug and
 * a lantern inside, a side window, guy ropes to their pegs and a step
 * out in front. The two front flaps open as the pointer comes to
 * the doorway and gather back to their ties; the one on the pointer's side
 * goes further, and the window's canvas rolls up with them. The slider is how quickly they follow.
 *
 * The pattern: one continuous input, a spring per flap; the hit is on the
 * plane of the tent's front, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and a few builders: boxes, round things, panes and lines. */
function kit(svg, S, ext) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0), ax = P(1, 0, 0), az = P(0, 0, 1);
  const W3 = (pts) => pts.map((q) => P(...q));
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const pane = (pts, r = 1.2) => poly(fillet(W3(pts), pts.map(() => r * S), 3));
  const rod = (pts) => open(W3(pts));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8, s = solid(p)) => {
    const [a, i] = rings(x0, y0, x1, y1, r, b || 0.5);
    put(s, prism(P, front, a, b ? i : null, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const at = (R) => circ(R, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(p);
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  // the point under the pointer on the wall plane y = y, as [x, z]
  const onY = (p, y) => {
    const x = (p[0] - O[0]) / (ax[0] - O[0]) + y;
    return [x, (p[1] - O[1] - (ax[1] - O[1]) * (x + y)) / (az[1] - O[1])];
  };
  return { C, P, g, W3, line, pane, rod, box, fy, fx, top, cyl, onY };
}
const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
const W = 68, YF = 62, DK = 5, EV = DK + 30, RG = DK + 58, MX = W / 2, REST = [7, 13], MAXA = 74;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { g, P, W3, line, pane, rod, box, fx, top, cyl, onY } = kit(svg, 2.12, [[-10, 98, -4], [92, 98, -4], [92, -8, -4], [MX, 0, RG], [MX, 66, RG], [-10, -8, 0]]);
  const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  // the lawn, the ropes' pegs on the near side, and the timber deck with its step
  box(g, -12, -10, 92, 100, -4, 0, 12, 1.6);
  box(g, -3, -2, W + 3, 90, 0, DK, 1.6, 0.9);
  for (let y = 66; y < 90; y += 4) line(g, rod([[-2, y, DK], [W + 2, y, DK]]));
  box(g, 22, 90, 46, 96, 0, 2.4, 1.2, 0.7);

  // inside: the canvas opening, the far-left wall's foot, the rug and the bed
  const apex = [MX, YF, RG - 1], eL = [0, YF, EV], eR = [W, YF, EV];
  line(g, pane([[0, YF, DK], [W, YF, DK], eR, apex, eL], 0.3), "sil");
  line(g, rod([[0, YF, DK], [0, 10, DK]]) + rod([[0, 34, DK], [0, 34, EV]]));
  line(g, top(DK, 34, 38, 58, 60, 2), "");
  line(g, top(DK, 36, 40, 56, 58, 1.4));
  box(g, 4, 27, 30, 29.5, DK, DK + 22, 1.2, 0.7);
  box(g, 4, 29, 30, 59, DK, DK + 6, 1.4, 0.8);
  box(g, 3.4, 29, 30.6, 59.6, DK + 6, DK + 11, 2.4, 1);
  for (const x of [5.5, 17.6]) box(g, x, 31, x + 10.8, 38, DK + 11, DK + 14, 2, 0.8);
  line(g, rod([[3.4, 44, DK + 11], [30.6, 44, DK + 11], [30.6, 44, DK + 6.4]]) + rod([[3.4, 47, DK + 11], [30.6, 47, DK + 11], [30.6, 47, DK + 6.4]]));
  // a lantern on the pole by the bed
  line(g, rod([[MX + 6, 58, RG - 8], [MX + 6, 58, DK + 36]]));
  cyl(g, MX + 6, 58, 2.6, DK + 29, DK + 36, 0.7);

  // the side wall with its rolled window, and the long roof over it with an eave
  line(g, pane([[W, 0, DK], [W, YF, DK], [W, YF, EV], [W, 0, EV]], 0.5), "sil");
  line(g, fx(W, 14, DK + 7, 46, DK + 20, 1.4), "");
  line(g, rod([[W, 24.6, DK + 7.4], [W, 24.6, DK + 19.6]]) + rod([[W, 35.4, DK + 7.4], [W, 35.4, DK + 19.6]]) + rod([[W, 14.6, DK + 13.4], [W, 45.4, DK + 13.4]]));
  const blind = line(g, "", ""), roll = line(g, "", "");
  const flaps = [0, 1].map(() => { const f = mk("g", {}, g); return { sil: line(f, "", "sil"), cr: line(f, "") }; });
  const r0 = [MX, -2, RG], r1 = [MX, YF + 5, RG], s0 = [W + 5, -2, EV - 4.3], s1 = [W + 5, YF + 5, EV - 4.3], l1 = [-5, YF + 5, EV - 4.3];
  const edge = (a, b) => poly(hull(W3([a, b, [a[0], a[1], a[2] - 1.8], [b[0], b[1], b[2] - 1.8]])));
  line(g, edge(r1, l1), "sil");
  line(g, pane([r0, r1, s1, s0], 0.6), "sil");
  line(g, rod([lerp3(r0, s0, 0.94), lerp3(r1, s1, 0.94)]) + [0.34, 0.67].map((t) => rod([lerp3(r0, r1, t), lerp3(s0, s1, t)])).join(""));

  // the poles that carry the eaves, the guy ropes and their pegs
  for (const y of [8, 36, 64]) {
    line(g, rod([[W + 5, y, EV - 4.3], [W + 19, y, 0]]), "nf");
    line(g, rod([[W + 18.4, y, 2.4], [W + 19.6, y, -0.6]]), "nf sil");
  }
  // a stump table with a lantern on it, out on the deck
  cyl(g, 8, 78, 5, DK, DK + 8, 0.9);
  cyl(g, 8, 78, 2.4, DK + 8, DK + 13, 0.6);

  // a flap at angle a: its free edge swings from the middle out to its tie on the corner
  const sp = REST.map((v) => spring(v, opt(value))), last = [NaN, NaN];
  function draw(i, a) {
    const s = i ? 1 : -1, t = a / MAXA, Y = YF + 0.4, at = (x, z) => [MX + s * x, Y, z];
    const mid = lerp(0, 26.5, t), foot = lerp(0, 24, t), tie = DK + 20;
    const free = [at(0, RG - 1), at(mid * 0.46, lerp(DK + 40, DK + 45, t)), at(mid, tie), at(foot, DK + 0.4)];
    const free2 = fillet(W3(free), [0, 22, 14, 0], 6).map((q) => q);
    flaps[i].sil.setAttribute("d", poly([...free2, P(...at(MX, DK)), P(...at(MX, EV))]));
    flaps[i].cr.setAttribute("d", [0.3, 0.62].map((k) => open(fillet(W3([
      at(MX * k * 0.5, RG - 1 - 28 * k * 0.5), at(lerp(mid, MX, k), tie), at(lerp(foot, MX, k), DK + 1),
    ]), [0, 14, 0], 5))).join("") + (t > 0.35 ? rod([at(mid - 0.5, tie + 1), at(MX, tie + 3)]) : ""));
  }
  function drawBlind(t) {
    const z = DK + lerp(7, 18, t);
    blind.setAttribute("d", fx(W, 13.4, z, 46.6, DK + 20.6, 0.4));
    roll.setAttribute("d", fx(W, 12.4, z - 1.6, 47.6, z + 1.8, 1.6));
  }
  const B = register(stage, (dt) => {
    let m = false;
    sp.forEach((s, i) => {
      if (stepS(s, dt)) m = true;
      if (s.x !== last[i]) draw(i, (last[i] = s.x));
    });
    if (m || last[2] === undefined) drawBlind((last[2] = (last[0] + last[1]) / 2 / MAXA));
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST, side = 1;
    if (p) {
      const [x, z] = onY(p, YF), d = Math.hypot(x - MX, (z - DK - 22) * 0.8);
      const open1 = MAXA * clamp(1.25 - d / 80, 0.12, 1);
      side = x > MX ? 1 : 0;
      t = [open1 * (side ? 0.86 : 1), open1 * (side ? 1 : 0.86)];
    }
    sp.forEach((s, i) => { s.t = t[i]; });
    flaps.forEach((f, i) => f.sil.classList.toggle("hi", i === side));
    read.textContent = p ? Math.round(t[side]) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => sp.forEach((s) => Object.assign(s, opt(v))), destroy: bag.dispose };
}

hairline({
  name: "glampingtent",
  means: "A safari tent on its deck: the front flaps tie back as the pointer comes to the doorway, showing the bed inside.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[116, 164], [173, 159], [212, 212], null],
  mount,
});
