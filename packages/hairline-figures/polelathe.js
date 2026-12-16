/**
 * Pole lathe: a timber bed of two rails on trestle legs, two poppets holding
 * a billet between centres, and a springy pole overhead from a post at the
 * far end. A cord runs from the pole's tip, wraps round the billet and drops
 * to a treadle on the floor. The pointer's height presses the treadle down:
 * the pole bends, the billet spins, its grain lines rolling round. At rest
 * the treadle is just lifted, bright. The slider is how far it may press.
 *
 * The pattern: a continuous reach on one spring; the hit is the pointer's
 * screen height, which never moves with the drawing.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, put, rings, spring, stepS,
  disposer, mk, pointer, register, solid,
} = HL;

const YC = 10, ZC = 48, R = 6, BX0 = 30, BX1 = 80, CX = 56, TX0 = 51, TX1 = 61, TY0 = 5, TY1 = 60, TURNS = 2.5, REST = 0.12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-10, 6, 106], [-2, 14, 106], [4, -2, 0], [106, 22, 0], [106, -2, 30], [0, 0, 30], [TX0, TY1 + 4, 0], [TX1, TY1 + 4, 0], [CX + 2, YC, 101]], 200, 166);
  const P = proj(C), front = facing(C);
  const o = P(0, 0, 0), q = P(1, 1, 0), zz = P(0, 0, 1), H = (q[1] - o[1]) / (o[1] - zz[1]);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // far to near: the post, the legs, the back rail, the low cord, the treadle, the front rail
  box(-10, 6, -2, 14, 0, 104, 2, 0.8);
  box(4, -2, 14, 22, 0, 22, 2, 0.8);
  box(96, -2, 106, 22, 0, 22, 2, 0.8);
  box(0, 0, 110, 6, 22, 30, 2, 0.8);
  const low = mk("path", { class: "nf" }, g), tread = mk("path", { class: "sil hi" }, g), treadTop = mk("path", { class: "nf lo" }, g);
  box(TX0 - 2, TY1 - 2, TX1 + 2, TY1 + 4, 0, 3, 1.2, 0.5);
  box(0, 14, 110, 20, 22, 30, 2, 0.8);
  box(22, 2, 30, 18, 30, 58, 2, 0.8);
  const billet = mk("path", { class: "sil" }, g), grain = mk("path", { class: "nf lo" }, g), wrap = mk("path", { class: "nf" }, g);
  box(80, 2, 88, 18, 30, 58, 2, 0.8);
  const high = mk("path", { class: "nf" }, g), pole = mk("path", { class: "sil" }, g);

  const ring = (x, k0, k1, n) => { const o = []; for (let k = k0; k <= k1; k++) { const a = (k / n) * Math.PI * 2; o.push(P(x, YC + R * Math.cos(a), ZC + R * Math.sin(a))); } return o; };
  billet.setAttribute("d", poly(hull(ring(BX0, 0, 31, 32).concat(ring(BX1, 0, 31, 32)))));
  // the cord's turns round the billet: only the half that faces us
  const faces = (a) => Math.cos(a) + H * Math.sin(a) > 0.05;
  let wd = "";
  for (const x of [CX - 2.4, CX, CX + 2.4]) {
    const pts = [];
    for (let k = 0; k <= 48; k++) { const a = (k / 48) * Math.PI * 2 - Math.PI; if (faces(a)) pts.push(P(x, YC + (R + 0.4) * Math.cos(a), ZC + (R + 0.4) * Math.sin(a))); }
    wd += open(pts);
  }
  wrap.setAttribute("d", wd);

  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    // the treadle, hinged on the floor in front, its free end under the billet
    const zE = lerp(18, 3, t), T = 2.5;
    const c = [[TX0, TY0, zE], [TX1, TY0, zE], [TX0, TY0, zE - T], [TX1, TY0, zE - T], [TX0, TY1, T], [TX1, TY1, T], [TX0, TY1, 0], [TX1, TY1, 0]];
    tread.setAttribute("d", poly(hull(c.map((p) => P(...p)))));
    const zAt = (y) => lerp(zE, T, (y - TY0) / (TY1 - TY0));
    treadTop.setAttribute("d", poly([P(TX0 + 0.8, TY0 + 1, zAt(TY0 + 1)), P(TX1 - 0.8, TY0 + 1, zAt(TY0 + 1)), P(TX1 - 0.8, TY1 - 1, zAt(TY1 - 1)), P(TX0 + 0.8, TY1 - 1, zAt(TY1 - 1))]));
    low.setAttribute("d", open([P(CX, YC + R * 0.2, ZC - R), P(CX, YC, zAt(YC))]));
    // the pole, bowed down by the cord at its tip
    const tip = lerp(100, 74, t), zp = (u) => 98 + (tip - 98) * u * u + 5 * u * (1 - u), top = [], bot = [];
    for (let k = 0; k <= 16; k++) { const u = k / 16, x = lerp(-6, CX + 2, u), w = lerp(3.4, 1.3, u); top.push(P(x, YC, zp(u) + w)); bot.unshift(P(x, YC, zp(u) - w)); }
    const pts = top.concat(bot);
    pole.setAttribute("d", poly(fillet(pts, pts.map(() => 1.2))));
    high.setAttribute("d", open([P(CX, YC, ZC + R), P(CX, YC, zp(62 / 64))]));
    // the billet's grain lines, turned by the treadle's travel
    const phi = t * TURNS * Math.PI * 2;
    let d = "";
    for (let j = 0; j < 8; j++) {
      const a = phi + (j / 8) * Math.PI * 2, y = YC + R * Math.cos(a), z = ZC + R * Math.sin(a);
      if (faces(a)) d += open([P(BX0 + 1, y, z), P(CX - 4, y, z)]) + open([P(CX + 4, y, z), P(BX1 - 1, y, z)]);
    }
    grain.setAttribute("d", d);
  }
  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  draw(REST);
  read.textContent = "rest";

  const y1 = P(CX, YC, ZC + 10)[1], y2 = P(CX, TY1, 0)[1];
  function move([sx, sy]) {
    if (Math.abs(sx - 200) > 170 || sy < 8 || sy > 314) return leave();
    const t = clamp((sy - y1) / (y2 - y1), 0.04, 1) * lerp(0.5, 1, reach);
    sp.t = t;
    read.textContent = (t * TURNS).toFixed(1) + " turns";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "polelathe",
  means: "A pole lathe: pressing the treadle down as far as the pointer bends the overhead pole and spins the billet on its cord.",
  rules: [1, 3, 5, 6, 8],
  range: [0, 1, 1],
  tour: [[200, 170], [158, 270], [190, 215], null],
  mount,
});
