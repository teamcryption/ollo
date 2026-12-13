/**
 * Dry washer: a sloped riffle tray on four splayed legs, a hopper with a
 * classifier screen on its high end, and a pleated bellows under the tray
 * worked by a long hand lever. The pointer is how hard it is pumped: across
 * the figure, the lever drops, the bellows squeezes and the tray is shaken
 * down its slope, on a spring. At rest the bellows is half open, bright. The
 * slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value (terrain's spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TL = 60, TW = 13, BTOP = 34, REST = 0.3;
const V = [0.612, 0.612, 0.5];
const zt = (u) => 44 - (u / TL) * 12;

function tube(P, a, b, r0, r1, n = 16) {
  let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const L = Math.hypot(...d) || 1; d = d.map((x) => x / L);
  const w = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]]; const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI, cs = Math.cos(t) * r, sn = Math.sin(t) * r;
    return P(c[0] + cs * u[0] + sn * v[0], c[1] + cs * u[1] + sn * v[1], c[2] + cs * u[2] + sn * v[2]);
  });
  const A = ring(a, r0), B = ring(b, r1), toB = d[0] * V[0] + d[1] * V[1] + d[2] * V[2] > 0;
  return { sil: poly(hull(A.concat(B))), end: poly(toB ? B : A) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[0, -16, 0], [78, 16, 0], [78, -16, 0], [0, 16, 0], [-1, -14, 57], [17, 14, 57], [-1, 14, 57]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const el = (cls) => mk("path", { class: cls }, g);
  const leg = (x, y, dy) => el("sil").setAttribute("d", tube(P, [x - 2, y + dy, 0], [x, y, zt(x) - 2], 1.6, 1.6).sil);
  leg(6, -10, -3); leg(54, -10, -3);
  const bel = solid(g), pleats = el("nf lo"), lever = el("sil"), knob = el("sil");
  bel.sil.classList.add("hi");
  leg(6, 10, 3); leg(54, 10, 3);
  const tray = el("sil"), rim = el("nf lo"), riff = el("nf lo"), hop = solid(g), screen = el("nf lo");
  const [br, bi] = rings(16, -10, 44, 10, 2, 0.8);
  const trO = rrect(0, -TW, TL, TW, 3, 8), trI = rrect(1.5, -TW + 1.5, TL - 1.5, TW - 1.5, 1.6, 8);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const c = Math.round(sp.x * 1e4) / 1e4;
    if (c === last) return;
    last = c;
    const h = 20 - 11 * c, zb = BTOP - h, s = 3.5 * c;
    put(bel, prism(P, front, br, bi, zb, BTOP));
    let pl = "";
    for (let i = 1; i < 4; i++) pl += open(ringAt(P, run(br, front), zb + (h * i) / 4));
    pleats.setAttribute("d", pl);
    const lz = zb + 1, ex = 72, ez = lz - 4 + 16 * (0.5 - c);
    lever.setAttribute("d", tube(P, [44, 0, lz], [ex, 0, ez], 1.4, 1.2).sil);
    knob.setAttribute("d", tube(P, [ex - 1, 0, ez], [ex + 5, 0, ez], 2.3, 2.3).sil);
    const at = (ring, dz) => ring.map((q) => P(q.u + s, q.v, zt(q.u) + dz));
    tray.setAttribute("d", poly(hull(at(trO, -2).concat(at(trO, 3)))));
    rim.setAttribute("d", poly(at(trI, 3)));
    riff.setAttribute("d", [20, 28, 36, 44, 52].map((u) => seg(P(u + s, -11.5, zt(u) + 1), P(u + s, 7.5, zt(u) + 1))).join(""));
    const [hr, hi] = rings(-1 + s, -14, 17 + s, 14, 2.5, 1);
    put(hop, prism(P, front, hr, hi, 47, 56));
    let sc = "";
    for (let k = 1; k < 4; k++) sc += seg(P(s + k * 4.5, -13, 56), P(s + k * 4.5, 13, 56)) + seg(P(s, -14 + k * 7, 56), P(s + 16, -14 + k * 7, 56));
    screen.setAttribute("d", sc);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST, on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), q = x - y;
      if (Math.abs(q - 36) < 100 && x + y > -150 && x + y < 140) { on = true; t = clamp((q + 10) / 90, 0, 1); }
    }
    sp.t = t;
    read.textContent = on ? Math.round(30 + t * 90) + " rpm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "drywasher",
  means: "A dry washer: the hand lever squeezes the bellows and the riffle tray shakes down its slope as the pointer crosses it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 182], [180, 141], [250, 280], null],
  mount,
});
