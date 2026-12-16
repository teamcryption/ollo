/**
 * Klaxon: a motor horn on its bracket, a round motor drum with a plunger on
 * top and a flared trumpet out of its front. The pointer near the plunger
 * presses it down, harder the closer it comes; pressed past halfway, the horn
 * sounds and its mouth flares a little and takes the bright. At rest the
 * plunger stands up, its cap bright. The slider is how far the plunger goes.
 *
 * The pattern: one continuous press on a spring; the hit is on the fixed
 * plane through the plunger's base, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AZ = 17, BR = 12, PX = -18, PZ = AZ + BR, ROD = 12, MOUTH = 15;
const V = [0.612, 0.612, 0.5];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function ring3(c, d, r, n = 28) {
  let u = [d[1], -d[0], 0], un = Math.hypot(u[0], u[1]);
  if (un < 1e-6) { u = [1, 0, 0]; un = 1; }
  u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t), q = [0, 1, 2].map((j) => cs * u[j] + sn * v[j]);
    return { p: [c[0] + r * q[0], c[1] + r * q[1], c[2] + r * q[2]], f: q[0] * V[0] + q[1] * V[1] + q[2] * V[2] > 0 };
  });
}
function tube(P, a, b, ra, rb) {
  const d = nrm(sub(b, a)), A = ring3(a, d, ra), Bq = ring3(b, d, rb);
  return { sil: poly(hull(A.concat(Bq).map((s) => P(...s.p)))), end: poly(Bq.map((s) => P(...s.p))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-36, -12, 0], [-36, 12, 0], [42, -16, AZ], [42, 16, AZ], [42, 0, AZ + MOUTH + 2], [PX, 0, PZ + ROD + 4], [42, 0, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the bracket plate, then the motor drum with its seam band and front cap
  const [br, bi] = rings(-34, -10, -4, 10, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, AZ - BR + 1));
  const drum = tube(P, [-34, 0, AZ], [-2, 0, AZ], BR, BR);
  mk("path", { class: "sil", d: drum.sil }, g);
  const band = ring3([-25, 0, AZ], [1, 0, 0], BR).filter((s) => s.f).map((s) => P(...s.p));
  mk("path", { class: "nf lo", d: drum.end + open(band) }, g);
  // the plunger: a rod and a round cap, redrawn as it goes down
  const rod = mk("path", { class: "nf sil" }, g), cap = solid(g);
  // the trumpet: a short neck, then the flared bell and its lip
  const neck = tube(P, [-2, 0, AZ], [8, 0, AZ], 4, 4.5);
  mk("path", { class: "sil", d: neck.sil }, g);
  const bell = mk("path", { class: "sil" }, g), mouth = mk("path", { class: "nf" }, g), lip = mk("path", { class: "nf lo" }, g);

  const press = spring(0);
  let last = NaN, over = false;
  function draw() {
    const v = Math.round(press.x * 1000) / 1000;
    if (v === last) return;
    last = v;
    const top = PZ + ROD - v * 9 * depth;
    rod.setAttribute("d", tube(P, [PX, 0, PZ - 1], [PX, 0, top], 1.6, 1.6).sil);
    const [cr, ci] = rings(PX - 6, -6, PX + 6, 6, 6, 1.2);
    put(cap, prism(P, front, cr, ci, top, top + 2.6));
    const m = MOUTH * (1 + 0.1 * clamp(v * 2 - 1, 0, 1)), b = tube(P, [8, 0, AZ], [40, 0, AZ], 4.5, m);
    bell.setAttribute("d", b.sil);
    mouth.setAttribute("d", b.end);
    lip.setAttribute("d", poly(ring3([40, 0, AZ], [1, 0, 0], m - 2).map((s) => P(...s.p))));
    const loud = v > 0.5;
    mouth.classList.toggle("hi", loud);
    cap.sil.classList.toggle("hi", !loud);
    read.textContent = over ? Math.round(64 + 46 * v) + " dB" : "rest";
  }
  const B = register(stage, (dt) => { const m = stepS(press, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { over = false; press.t = 0; last = NaN; B.wake(); return; }
    const [x, y] = unproj(C, p[0], p[1], PZ), d = Math.hypot(x - PX, y);
    over = d < 70;
    press.t = over ? clamp(1 - (d - 6) / 44, 0.04, 1) : 0;
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  return { set: (v) => { depth = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "klaxon",
  means: "A klaxon horn: the pointer presses the plunger down, and past halfway the trumpet's mouth flares and sounds.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.2],
  tour: [[152, 87], [196, 128], [273, 171], null],
  mount,
});
