/**
 * Space station module: an open cylinder with its upper near side cut away.
 * Racks of drawers line the far wall, a round hatch closes the far end, and a
 * solar wing stands out behind. The drawer under the pointer floats out into
 * the cabin, and the ones round it a little, staggered from it. At rest a few
 * have drifted, one bright. The slider is the stagger.
 *
 * The pattern: one of many on a grid; the hit is on the racks' own face,
 * which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg,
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
const R = 32, ZC = 36, X0 = -38, X1 = 38, YB = -12, FL = ZC - 11, NX = 4, NZ = 3, CW = 18.4, CH = 10.8;
const REST = [2, 0, 5, 1, 0, 13, 1, 3, 4, 0, 2, 0], FAV = 5, FAR = [30, 10, 4, 1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const arc = (x, a, b, r = R, n = 40) => Array.from({ length: n + 1 }, (_, i) => {
    const t = ((a + ((b - a) * i) / n) * Math.PI) / 180;
    return [x, r * Math.cos(t), ZC + r * Math.sin(t)];
  });
  const { g, P, W3, line, pane, rod, box, fy, onY } = kit(svg, 2.0, [[-38, 20, 10], [38, 32, 36], [38, 0, 4], [-38, 0, 68], [16, -92, 30], [-16, -92, 48], [-16, -40, 48]]);

  // the solar wing on its mast, behind the module
  const wz = (x) => ZC + 6 - x * 0.55, wing = (x, y) => [x, y, wz(x)];
  line(g, rod([[0, -20, wz(0)], [0, -42, wz(0)]]), "nf sil");
  line(g, pane([wing(-17, -40), wing(17, -40), wing(17, -94), wing(-17, -94)], 1.2), "sil");
  let cells = seg(P(...wing(0, -41)), P(...wing(0, -93)));
  for (let y = -49; y > -92; y -= 9) cells += seg(P(...wing(-16, y)), P(...wing(16, y)));
  line(g, cells);

  // the far end and its hatch: a ring, a door, a window in it
  line(g, poly(W3(arc(X0, 0, 360))), "sil");
  line(g, poly(W3(arc(X0, 0, 360, R - 2))));
  const disc = (r, n = 40) => poly(circ(r, n).map((q) => P(X0, 11 + q.u, ZC + 8 + q.v)));
  line(g, disc(13), "");
  line(g, disc(10.6) + disc(4));
  // the floor, the near side's lower skin under it, and the racks' face
  line(g, pane([[X0, YB, FL], [X1, YB, FL], [X1, 30, FL], [X0, 30, FL]], 0.2), "");
  line(g, poly(W3([...arc(X0, -51, -20), ...arc(X1, -20, -51)])), "sil");
  line(g, rod([[X0 + 3, 24, FL], [X1 - 3, 24, FL]]) + rod([[X0 + 3, 20, FL], [X1 - 3, 20, FL]]) + rod(arc(0, -51, -20)));
  line(g, fy(YB, X0, FL, X1, ZC + 29, 0.4), "");

  const cells3 = [];
  for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) {
    const x = X0 + 1.6 + i * CW, z = FL + 0.8 + k * CH, n = i * NZ + k;
    line(g, fy(YB, x, z, x + CW - 1.6, z + CH - 1.2, 1));
    cells3.push({ i, k, x, z, s: null, tw: HL.tween(REST[n]), last: NaN });
  }
  for (const c of cells3) { c.s = solid(g); c.f = line(c.s.g, ""); c.h = line(c.s.g, "", "nf"); }

  // the roof over the racks, and the cut end: the racks' side and the space under the floor
  line(g, poly(W3([...arc(X0, 90, 129), ...arc(X1, 129, 90)])), "sil");
  line(g, rod(arc(-12, 92, 129)) + rod(arc(14, 92, 129)));
  line(g, poly(W3([...arc(X1, 90, 340, R, 70), [X1, YB, FL], ...arc(X1, 113.6, 90, R - 2, 8)])), "sil");
  line(g, rod([...arc(X1, 116, 332, R - 2.4, 60)]) + rod([[X1, YB - 2, FL - 2], [X1, YB - 2, ZC + 25]]) + rod([[X1, YB - 2, FL - 2], [X1, 25, FL - 2]]));

  function draw(c, o) {
    const y = YB + o, x1 = c.x + CW - 1.6, z1 = c.z + CH - 1.2;
    box(g, c.x, YB - 0.4, x1, y + 0.8, c.z, z1, 0.5, o > 3 ? 1 : 0, c.s);
    c.f.setAttribute("d", fy(y + 0.8, c.x + 1.6, c.z + 1.4, x1 - 1.6, z1 - 1.6, 0.8));
    c.h.setAttribute("d", rod([[c.x + 5.5, y + 0.8, c.z + 4.6], [x1 - 5.5, y + 0.8, c.z + 4.6]]));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const c of cells3) {
      const v = HL.tval(c.tw, now);
      if (v !== c.last) draw(c, (c.last = v));
      if (!HL.tdone(c.tw, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  function hit(p) {
    const [x, z] = onY(p, YB);
    if (x < X0 - 22 || x > X1 + 14 || z < FL - 26 || z > ZC + 40) return -1;
    return clamp(Math.floor((x - X0 - 1) / CW), 0, NX - 1) * NZ + clamp(Math.floor((z - FL) / CH), 0, NZ - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = cells3[a >= 0 ? a : Math.max(act, 0)];
    act = a;
    cells3.forEach((c, n) => {
      const d = Math.abs(c.i - from.i) + Math.abs(c.k - from.k);
      HL.tset(c.tw, a < 0 ? REST[n] : FAR[Math.min(d, 3)], now, d * stag);
      c.s.sil.classList.toggle("hi", n === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : FAR[0] * 2 + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "spacestationmodule",
  means: "A space station module cut open: the rack drawer under the pointer floats out, and the ones round it follow.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[131, 148], [196, 167], [233, 155], null],
  mount,
});
