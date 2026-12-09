/**
 * Porcelain furnace: a dental lab kiln, a base with a column at the back
 * carrying the round firing head, and under it the firing platform on a lift
 * stem with a tray on top. The pointer's distance from the platform is how
 * far it lowers out of the head: near, it comes down on a spring and goes
 * bright, cooling as it goes. At rest it hangs just out of the head, the tray
 * bright. The slider is how far down it travels.
 *
 * The pattern: one continuous value from a fixed screen point (spring).
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = 28, CY = 32, HZ0 = 52, HZ1 = 76, BZ = 18, TOP = 46, LOW = 24;
const disc = (r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + CX, v: q.v + CY }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[0, 0, 0], [56, 60, 0], [56, 0, 0], [0, 60, 0], [CX - 21, CY - 21, HZ1], [CX + 21, CY + 21, HZ1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const rr = (x0, y0, x1, y1, r, b) => { const n = 4; return [HL.rrect(x0, y0, x1, y1, r, n), HL.rrect(x0 + b, y0 + b, x1 - b, y1 - b, r - b, n)]; };
  put(solid(g), prism(P, front, ...rr(0, 0, 56, 60, 6, 1.8), 0, BZ));
  put(solid(g), prism(P, front, ...rr(18, 2, 38, 12, 4, 1.2), BZ, HZ1 - 4));
  const stem = solid(g), plat = solid(g), tray = solid(g);
  put(solid(g), prism(P, front, disc(21), disc(19.5), HZ0, HZ1));

  const zp = spring(TOP - 6);
  let last = NaN, t = 0, over = false;
  function draw() {
    if (zp.x === last) return;
    last = zp.x;
    put(stem, prism(P, front, disc(3, 20), disc(2.2, 20), BZ, zp.x - 3));
    put(plat, prism(P, front, disc(15), disc(13.6), zp.x - 3, zp.x));
    put(tray, prism(P, front, disc(7.5, 32), disc(6.4, 32), zp.x, zp.x + 2.4));
  }
  const B = register(stage, (dt) => { const m = stepS(zp, dt); draw(); return m; });
  bag.add(B.unregister);

  const AT = P(CX, CY, LOW);
  function retarget() {
    const on = over && t > 0.05;
    zp.t = TOP - 6 - (over ? t * (TOP - 6 - LOW) * reach : 0);
    tray.sil.classList.toggle("hi", true);
    plat.sil.classList.toggle("hi", on);
    read.textContent = over ? Math.round(940 - t * reach * 520) + "°C" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const d = Math.hypot(p[0] - AT[0], p[1] - AT[1]);
      over = d < 230; t = clamp(1 - (d - 25) / 150, 0, 1); retarget();
    },
    leave: () => { over = false; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "porcelainfurnace",
  means: "A porcelain furnace: near the pointer the firing platform lowers out of the head, further and cooler the closer it comes.",
  rules: [3, 4, 5, 8],
  range: [0.5, 1, 1],
  tour: [[303, 74], [196, 190], [97, 242], null],
  mount,
});
