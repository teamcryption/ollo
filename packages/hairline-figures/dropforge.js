/**
 * Drop forge: a two-column forging hammer, a heavy anvil block with a die and
 * a billet on it, two columns carrying a crosshead, and a ram on its lift rod
 * between them. The pointer's height along the hammer is where the ram is
 * lifted to; a press drops it onto the billet. At rest the ram hangs just
 * lifted, the billet bright. The slider is how far the ram can rise.
 *
 * The pattern: a continuous lift (triphammer's spring) read from the pointer's
 * screen height over columns that never move.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, spring, stepS, circ,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BASE = 20, DIE = 28, BIL = 34, RH = 24, TOP = 140, REST = 42, CY = 25;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, cur = -1;
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[-30, -40, 0], [30, 40, 0], [30, -40, 0], [-30, 40, 0], [-10, -40, TOP + 12], [10, 40, TOP + 12]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const s = (x0, y0, x1, y1, r, b, z0, z1) => { const el = solid(g); put(el, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return el; };
  s(-30, -40, 30, 40, 5, 1.8, 0, BASE - 6);
  s(-24, -18, 24, 18, 4, 1.4, BASE - 6, BASE);
  s(-7, -CY - 7, 7, -CY + 7, 2.5, 1, BASE, TOP);
  s(-13, -14, 13, 14, 3, 1.2, BASE, DIE);
  const billet = s(-7, -9, 7, 9, 3.2, 1.2, DIE, BIL);
  const ram = solid(g), rod = solid(g);
  s(-7, CY - 7, 7, CY + 7, 2.5, 1, BASE, TOP);
  s(-10, -CY - 10, 10, CY + 10, 3.5, 1.4, TOP, TOP + 12);
  const [ro, ri] = rings(-12, -16, 12, 16, 3.5, 1.4);

  const z = spring(REST);
  let last = NaN;
  function draw() {
    if (Math.abs(z.x - last) < 1e-3) return;
    last = z.x;
    put(ram, prism(P, front, ro, ri, z.x, z.x + RH));
    put(rod, prism(P, front, circ(3, 24), circ(2, 24), z.x + RH, TOP));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(z, dt); draw(); return m; });
  bag.add(B.unregister);

  const ky = P(0, 0, 0)[1] - P(0, 0, 1)[1], y0 = P(0, 0, 0)[1];
  const xL = P(-30, 40, 0)[0] - 10, xR = P(30, -40, 0)[0] + 10, yT = P(0, 0, TOP + 12)[1] - 10, yB = P(30, 40, 0)[1] + 10;
  const top = () => BIL + (TOP - 4 - RH - BIL) * reach;
  function set(v, drop) {
    cur = v;
    z.t = v < 0 ? REST : drop ? BIL : clamp(v, BIL, top());
    const on = v >= 0;
    billet.sil.classList.toggle("hi", !on);
    ram.sil.classList.toggle("hi", on);
    read.textContent = on ? ((z.t - BIL) / 50).toFixed(1) + " m" : "rest";
    B.wake();
  }
  set(-1);
  const hit = ([sx, sy]) => (sx < xL || sx > xR || sy < yT || sy > yB ? -1 : Math.max(BIL, (y0 - sy) / ky - RH / 2));
  bag.add(pointer(stage, {
    move: (p) => set(hit(p)),
    down: (p) => { const v = hit(p); if (v >= 0) set(v, true); },
    leave: () => set(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; if (cur >= 0) set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "dropforge",
  means: "A two-column drop forge: the ram rises between the columns to the pointer's height and drops onto the glowing billet.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[200, 139], [200, 80], [200, 200], null],
  mount,
});
