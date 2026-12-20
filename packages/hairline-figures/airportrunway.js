/**
 * Airport runway: a runway with its threshold bars, centreline and edge
 * lights, a taxiway that joins it twice, a control tower, and an airliner
 * lined up at the far end. The pointer's place along the runway flies the
 * plane there: it rolls, lifts its nose and climbs, its outline left dashed
 * on the ground, and the lights it has passed come up. The slider is how
 * steeply it climbs.
 *
 * The pattern: one continuous value (the take-off) on a spring; the hit is on
 * the ground plane, which never moves.
 */
const { Cam, circ, clamp, facing, fillet, fit, flatDot, hull, open, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const YR = 22, HW = 17, X0 = -44, X1 = 22, Z = 9;
const disc = (x, r, y = 0, z = 0, n = 20) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [x, y + r * Math.cos(a), z + r * Math.sin(a)]; });
const plate = (pts, z0, z1) => pts.flatMap(([x, y]) => [[x, y, z0], [x, y, z1]]);
const wing = (s) => [[12, 4 * s], [-8, 4 * s], [-21, 37 * s], [-14, 37 * s]];
const stab = (s) => [[-27, 1 * s], [-36, 1 * s], [-40, 15 * s], [-35, 15 * s]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let climb = value;
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[-86, -50, -5], [86, 46, -5], [86, -50, -5], [-86, 46, -5], [-20, -10, 62]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (cls, d) => mk("path", { class: cls, d: d || "" }, g);
  const bx = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, a, i, z0, z1)); };
  const flat = (pts, r) => poly(fillet(pts, pts.map(() => r)).map(([x, y]) => P(x, y, 0)));

  bx(-86, -50, 86, 46, -5, 0, 10, 1.6);
  // the taxiway with its two links, then the runway over their ends
  path("nf", flat([[-80, -32], [66, -32], [66, 8], [50, 8], [50, -18], [-48, -18], [-48, 8], [-64, 8], [-64, -18], [-80, -18]], 5));
  path("nf lo dash", open([[-56, 4], [-56, -25], [58, -25], [58, 4]].map(([x, y]) => P(x, y, 0))));
  path("", flat([[-82, YR - HW], [82, YR - HW], [82, YR + HW], [-82, YR + HW]], 2));
  let marks = "";
  for (let k = 0; k < 6; k++) { const y = YR - 12.5 + k * 5; for (const x of [-77, 64]) marks += poly([P(x, y - 1, 0), P(x + 13, y - 1, 0), P(x + 13, y + 1, 0), P(x, y + 1, 0)]); }
  for (let x = -54; x < 56; x += 20) marks += poly([P(x, YR - 0.9, 0), P(x + 11, YR - 0.9, 0), P(x + 11, YR + 0.9, 0), P(x, YR + 0.9, 0)]);
  path("nf lo", marks);
  const lights = [];
  for (let x = -74; x <= 76; x += 15) for (const y of [YR - HW - 2.5, YR + HW + 2.5]) { const el = flatDot(g, C, 1.3, "dot off"); HL.place(el, P(x, y, 0)); lights.push({ x, el, on: false }); }
  // a round-roofed hangar, its doors slid half open, and the control tower
  const arch = (y) => Array.from({ length: 23 }, (_, i) => { const a = (Math.PI * (i - 1)) / 20; return i === 0 || i === 22 ? P(34 + (i ? -19 : 19), y, 0) : P(34 + 19 * Math.cos(a), y, 5 + 13 * Math.sin(a)); });
  path("sil", poly(hull(arch(-47).concat(arch(-33)))));
  path("nf lo", poly(arch(-33)) + open([P(21, -33, 0), P(21, -33, 11), P(47, -33, 11), P(47, -33, 0)]) + seg(P(28, -33, 0), P(28, -33, 11)) + seg(P(40, -33, 0), P(40, -33, 11)));
  const cone = (r0, r1, z0, z1) => path("sil", poly(hull(ringAt(P, circ(r0, 32), z0).concat(ringAt(P, circ(r1, 32), z1)).map(([x, y]) => [x + off[0], y + off[1]]))));
  const o = P(0, 0, 0), t = P(70, -40, 0), off = [t[0] - o[0], t[1] - o[1]];
  cone(5, 3.6, 0, 33); cone(5.5, 9, 32, 41); cone(10, 9, 41, 43.5); cone(1, 0.6, 43.5, 52);
  path("nf lo", [-35, 0, 45, 90, 125].map((d) => { const a = (d * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return seg(P(70 + 6.2 * c, -40 + 6.2 * s, 33.5), P(70 + 9 * c, -40 + 9 * s, 41)); }).join(""));

  const shadow = path("nf dash"), el = {};
  for (const k of ["gear", "engF", "wingF", "stabF", "fin", "body", "trim", "stabN", "engN", "wingN"]) el[k] = path(k === "trim" || k === "gear" ? "nf lo" : "sil");
  el.body.classList.add("hi");
  const sp = spring(0);
  let last = NaN, over = null;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const u = clamp(sp.x, 0, 1), up = clamp((u - 0.2) / 0.8, 0, 1), lift = climb * up * up * (3 - 2 * up), a = 0.26 * Math.min(1, up * 2.2), c = Math.cos(a), s = Math.sin(a), px = X0 + (X1 - X0) * u;
    const T = ([x, y, z]) => P(px + x * c - z * s, YR + y, Z + lift + x * s + z * c + 10 * s);
    const H = (pts) => poly(hull(pts.map(T)));
    const eng = (k) => H(disc(13, 3.6, 15 * k, -4).concat(disc(1, 2.8, 15 * k, -4)));
    el.body.setAttribute("d", H(disc(-42, 1.2, 0, 3).concat(disc(-22, 5.6, 0, 0.6), disc(22, 6), disc(31, 4.6, 0, -0.4), disc(37, 1.6, 0, -1.4))));
    const pts = []; for (let x = -20; x <= 20; x += 5) pts.push(seg(T([x, 5.8, 1.4]), T([x + 2, 5.8, 1.4])));
    el.trim.setAttribute("d", pts.join("") + open([[30, 4.2, 2], [33, 2.4, 2], [34, 0, 2.2]].map(T)));
    el.fin.setAttribute("d", H([[-24, -0.7, 4], [-24, 0.7, 4], [-40, 0.7, 4], [-36, 0.7, 21], [-36, -0.7, 21], [-43, 0.7, 21], [-43, -0.7, 21]]));
    el.wingF.setAttribute("d", H(plate(wing(-1), -2.6, -1.4))); el.wingN.setAttribute("d", H(plate(wing(1), -2.6, -1.4)));
    el.stabF.setAttribute("d", H(plate(stab(-1), 2, 3))); el.stabN.setAttribute("d", H(plate(stab(1), 2, 3)));
    el.engF.setAttribute("d", eng(-1)); el.engN.setAttribute("d", eng(1));
    el.gear.setAttribute("d", [[26, 0], [-4, 5], [-4, -5]].map(([x, y]) => seg(T([x, y, -4]), T([x, y, -8.6]))).join(""));
    const G = (q) => poly(q.map(([x, y]) => P(px + x, YR + y, 0)));
    shadow.setAttribute("d", lift < 6 ? "" : G([[37, 0], [30, 5], [12, 5], [-14, 37], [-21, 37], [-8, 5], [-30, 4], [-35, 15], [-40, 15], [-38, 0], [-40, -15], [-35, -15], [-30, -4], [-8, -5], [-21, -37], [-14, -37], [12, -5], [30, -5]]));
    for (const l of lights) { const on = over !== null && l.x < px + 10; if (on !== l.on) { l.on = on; l.el.setAttribute("class", on ? "dot m" : "dot off"); } }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget() {
    sp.t = over ?? 0;
    const up = clamp((sp.t - 0.2) / 0.8, 0, 1);
    read.textContent = over === null ? "rest" : Math.round(climb * 10 * up * up * (3 - 2 * up)) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, 0); over = Math.abs(x) > 130 || Math.abs(y) > 110 ? null : clamp((x + 70) / 90, 0, 1); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { climb = v; last = NaN; draw(); retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "airportrunway",
  means: "An airport runway: the airliner rolls toward the pointer, lifts its nose and climbs, and the edge lights come up behind it.",
  rules: [1, 3, 5, 8],
  range: [24, 42, 54],
  tour: [[170, 170], [240, 210], [200, 190], null],
  mount,
});
