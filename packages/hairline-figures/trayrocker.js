/**
 * Tray rocker: a lab rocker, a low motor base with a fulcrum block and a
 * rimmed tray on top. The pointer is where the tray should dip: it rocks
 * toward the side the pointer is on, on a spring, as far as its stop. At rest
 * it is held a few degrees off level, its rim bright. The slider is how
 * quickly the tray follows.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, fit, hull, poly, prism, proj, rings, rrect, unproj, spring, stepS, clamp, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 24, MAX = 12, REST = 5, T = 6;
const TRAY = rrect(-44, -32, 44, 32, 6, 4), INNER = rrect(-41.6, -29.6, 41.6, 29.6, 3.6, 4);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-46, -34, 0], [46, 34, 0], [46, -34, PZ + 16], [-46, 34, PZ + 16], [-46, -34, PZ + 16]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-30, -22, 30, 22, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 14));
  const [fr, fi] = rings(-4, -16, 4, 16, 1.5, 0.6);
  put(solid(g), prism(P, front, fr, fi, 14, PZ));
  const knob = solid(g);
  put(knob, prism(P, front, rings(21, 12, 27, 18, 2.5, 0.8)[0], null, 6, 9));
  const tray = solid(g);
  tray.sil.classList.add("hi");
  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  const at = (q, h, t) => P(q.u * Math.cos(t) - h * Math.sin(t), q.v, PZ + q.u * Math.sin(t) + h * Math.cos(t));
  function draw() {
    if (Math.abs(a.x - drawn) < 1e-3) return;
    drawn = a.x;
    const t = (a.x * Math.PI) / 180;
    const sil = hull(TRAY.map((q) => at(q, 0, t)).concat(TRAY.map((q) => at(q, T, t))));
    tray.sil.setAttribute("d", poly(sil));
    tray.cr.setAttribute("d", poly(INNER.map((q) => at(q, T, t))));
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(x) > 80 || Math.abs(y) > 70) { a.t = REST; read.textContent = "rest"; }
      else { const d = clamp(-x * 0.3, -MAX, MAX); a.t = d; read.textContent = `${Math.round(d)}°`; }
      B.wake();
    },
    leave: () => { a.t = REST; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return { set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "trayrocker",
  means: "A lab tray rocker: the tray rocks toward the side the pointer is on, up to its stop, and settles back a little off level.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[115, 165], [268, 242], [285, 250], null],
  mount,
});
