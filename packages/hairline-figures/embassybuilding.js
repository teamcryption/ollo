/**
 * Embassy: a formal villa with a hipped roof, a columned portico and steps,
 * behind a fence with a gate and a guard box. The pointer's height raises the
 * flag on the pole: it climbs and fills out, the gates swing open and a car
 * drives in to the steps. At rest the flag is low on the pole, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous value on a spring.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const POLE = [-49, 26], TOP = 98, EAVE = 38, FY = 54;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-60, 93, -4], [56, -40, -4], [56, 93, -4], [-92, 26, TOP], [-49, 26, TOP + 4]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (cls, d, to = g) => mk("path", { class: cls, d }, to);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 1, to = g) => {
    const s = solid(to), [a, c] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, c, z0, z1));
    return s;
  };
  const shape = (pts) => { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => 1.6), 3)); };
  const quad = (a, b, c, d, r = 0.8) => fillet([[a, b], [c, b], [c, d], [a, d]], [r, r, r, r], 3);
  const onX = (x, y0, z0, y1, z1, r) => poly(quad(y0, z0, y1, z1, r).map(([y, z]) => P(x, y, z)));
  const onY = (y, x0, z0, x1, z1, r) => poly(quad(x0, z0, x1, z1, r).map(([x, z]) => P(x, y, z)));

  box(-60, -40, 56, 93, -4, 0, 5, 2);
  // the villa: walls, two rows of windows, a string course, a hipped roof
  box(-36, -34, 36, 0, 0, EAVE, 1, 0.8);
  line("nf lo", open([P(-35, 0, 20), P(35, 0, 20)]) + open([P(36, -1, 20), P(36, -33, 20)]));
  let d = "";
  for (const x of [-29, -20, 20, 29]) d += onY(0, x - 2.6, 6, x + 2.6, 16) + onY(0, x - 2.6, 24, x + 2.6, 33);
  for (const y of [-27, -17, -7]) d += onX(36, y - 2.6, 6, y + 2.6, 16) + onX(36, y - 2.6, 24, y + 2.6, 33);
  line("nf", d);
  line("sil", shape([[-39, -37, EAVE], [39, -37, EAVE], [-39, 3, EAVE], [39, 3, EAVE], [-39, 3, EAVE + 2], [39, 3, EAVE + 2], [39, -37, EAVE + 2], [-21, -17, 56], [21, -17, 56]]));
  line("nf lo", open([P(-38, 3, EAVE + 2), P(38, 3, EAVE + 2), P(38, -36, EAVE + 2)]) + open([P(21, -17, 55), P(38.5, 2.5, EAVE + 2)]));
  for (const x of [-12, 14]) box(x - 3, -20, x + 3, -14, 52, 62, 0.8, 0.8);

  // the portico: steps, door, columns, pediment
  box(-19, 0, 19, 20, 0, 2.2, 1, 1);
  box(-17, 0, 17, 16, 2.2, 4.4, 1, 1);
  line("nf", onY(0, -4.5, 4.6, 4.5, 22));
  for (const x of [-13, -4.5, 4.5, 13]) put(solid(g), prism(P, front, circ(1.9, 18).map((q) => ({ ...q, u: q.u + x, v: q.v + 12 })), circ(1.2, 18).map((q) => ({ ...q, u: q.u + x, v: q.v + 12 })), 4.4, 27));
  line("sil", shape([27, 31].flatMap((z) => [[-17, 0, z], [17, 0, z], [-17, 16, z], [17, 16, z]]).concat([[0, 0, 41], [0, 16, 41]])));
  line("nf lo", poly([[-13.5, 32], [13.5, 32], [0, 39.5]].map(([x, z]) => P(x, 16, z))) + open([P(-16, 16, 30.6), P(16, 16, 30.6), P(17, 1, 30.6)]));
  line("nf lo", seg(P(-9, 21, 0), P(-9, 90, 0)) + seg(P(9, 21, 0), P(9, 90, 0)));

  // the pole and its flag
  box(POLE[0] - 4, POLE[1] - 4, POLE[0] + 4, POLE[1] + 4, 0, 4, 1, 1);
  put(solid(g), prism(P, front, circ(0.9, 12).map((q) => ({ ...q, u: q.u + POLE[0], v: q.v + POLE[1] })), circ(0.4, 12).map((q) => ({ ...q, u: q.u + POLE[0], v: q.v + POLE[1] })), 4, TOP));
  line("", poly(circ(3.2, 20).map((q) => { const p = P(POLE[0], POLE[1], TOP + 1.6); return [p[0] + q.u, p[1] + q.v]; })));
  const flag = line("sil hi", ""), fold = line("nf lo", "");

  // the fence left of the gate, the car, then all that stands in front of it
  const fence = (a, b) => {
    line("", onY(FY, a, 0, b, 11, 0.4));
    let r = "";
    for (let x = a + 4; x < b; x += 4.5) r += seg(P(x, FY, 1), P(x, FY, 10));
    line("nf lo", r);
    for (const x of [a, b]) box(x - 2, FY - 2, x + 2, FY + 2, 0, 16, 0.8, 0.8);
  };
  const leaf = () => [line("", ""), line("nf lo", "")];
  fence(-55, -13);
  const left = leaf(), car = mk("g", {}, g);
  const bar = (pts, r, x0, x1) => line("sil", poly(hull(fillet(pts, pts.map(() => r), 5).flatMap(([y, z]) => [P(x0, y, z), P(x1, y, z)]))), car);
  bar([[23, 2.5], [49, 2.5], [49, 9], [23, 8.5]], 2, -6.5, 6.5);
  bar([[29, 8.8], [47, 9], [43, 15.5], [33, 15.5]], 1.8, -5.5, 5.5);
  for (const [p, q] of [[31, 37.4], [38.8, 45]]) line("nf", poly([[p + (p < 35 ? 1 : 0), 9.6], [q, 9.6], [q - (q > 40 ? 2 : 0), 14.2], [p + (p < 35 ? 2.8 : 0), 14.2]].map(([y, z]) => P(5.7, y, z))), car);
  line("nf lo", open([P(-4.5, 49, 6), P(4.5, 49, 6)]), car);
  for (const y of [28, 43.5]) line("", poly(circ(3, 22).map((q) => P(6.7, y + q.u, 3 + q.v))), car);
  const right = leaf();
  box(38, 32, 50, 44, 0, 19, 1, 0.8);
  line("nf", onY(44, 40.5, 1, 46, 15) + onX(50, 35, 9, 41, 15));
  line("sil", shape([[36, 30, 19], [52, 30, 19], [36, 46, 19], [52, 46, 19], [44, 38, 27]]));
  line("nf lo", open([P(44, 38, 25.5), P(51, 45, 19.6)]));
  fence(13, 51);

  function draw(t) {
    const z0 = lerp(18, TOP - 29, t), len = lerp(16, 40, t), amp = lerp(2.6, 2.6, t), sag = lerp(8, 1, t), up = [], lo = [], mid = [];
    for (let i = 0; i <= 18; i++) {
      const u = i / 18, w = amp * Math.sin(u * 6.6), x = POLE[0] - 1 - len * u, y = POLE[1] + w, s = -sag * u * u;
      up.push(P(x, y, z0 + 27 + s)); lo.push(P(x, y, z0 + s)); mid.push([P(x, y, z0 + 18 + s), P(x, y, z0 + 9 + s)]);
    }
    flag.setAttribute("d", poly(up.concat(lo.reverse())));
    fold.setAttribute("d", open(mid.map((m) => m[0])) + open(mid.map((m) => m[1])));
    const k = 42 * (1 - clamp((t - 0.3) / 0.7, 0, 1)), o = P(0, 0, 0), q = P(0, k, 0);
    car.setAttribute("transform", `translate(${q[0] - o[0]} ${q[1] - o[1]})`);
    const a = lerp(0.1, 1.5, clamp(t / 0.4, 0, 1)), c = Math.cos(a) * 10.6, s = Math.sin(a) * 10.6;
    [left, right].forEach(([pane, bars], i) => {
      const h = i ? -1 : 1, at = (u, z) => P(h * (-11 + c * u), FY - s * u, z);
      pane.setAttribute("d", poly([at(0, 0.5), at(1, 0.5), at(1, 12), at(0, 14)]));
      bars.setAttribute("d", [0.25, 0.5, 0.75].map((u) => seg(at(u, 1.5), at(u, 11.6))).join(""));
    });
  }

  const REST = 0.12, sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const B = register(stage, (dt) => {
    const more = stepS(sp, dt);
    if (sp.x !== last) { last = sp.x; draw(clamp(sp.x, 0, 1)); }
    return more;
  });
  bag.add(B.unregister);
  draw(REST);

  // the hit: the pointer's own place on the still frame, never the drawing
  function aim(p) {
    const on = p && p[0] > 30 && p[0] < 370 && p[1] > 16 && p[1] < 308;
    sp.t = on ? clamp((250 - p[1]) / 190, 0, 1) : REST;
    read.textContent = on ? "flag " + lerp(2, 12, sp.t).toFixed(1) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "embassybuilding",
  means: "An embassy villa behind its gate: the flag climbs the pole with the pointer, the gates swing open and a car drives in.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 200], [112, 130], [110, 70], null],
  mount,
});
