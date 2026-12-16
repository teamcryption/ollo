/**
 * Retouching desk: a lightbox desk on two side panels, its glass panel hinged
 * at the back edge and held up on a pair of props. The pointer is where the
 * retoucher leans in: the nearer it comes to the front, the lower the glass
 * leans toward it, on a spring, between an upright stop and a low one. At
 * rest the glass stands at a working angle, its edge bright. The slider is
 * how quickly the glass follows.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, fit, hull, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS, clamp, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DZ = 38, HX = -30, L = 54, T = 2.2, LO = 10, HI = 58, REST = 30;
const GLASS = rrect(0, -36, L, 36, 3, 4), INNER = rrect(4, -32, L - 4, 32, 1.5, 4);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2);
  const t1 = (HI * Math.PI) / 180;
  fit(C, [[-34, -44, 0], [34, 44, 0], [34, -44, 0], [-34, 44, 0], [HX + L * Math.cos(t1), 36, DZ + L * Math.sin(t1)], [HX, -36, DZ + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (const y of [-42, 37]) { const [r, i] = rings(-30, y, 30, y + 5, 1.6, 0.6); put(solid(g), prism(P, front, r, i, 0, DZ - 3)); }
  const [tr, ti] = rings(-34, -44, 34, 44, 3, 1.6);
  put(solid(g), prism(P, front, tr, ti, DZ - 3, DZ));
  put(solid(g), prism(P, front, rings(HX - 3, -38, HX + 2, 38, 1.5, 0.6)[0], null, DZ, DZ + 2.5));
  const props = mk("path", { class: "nf sil" }, g);
  const glass = solid(g);
  glass.sil.classList.add("hi");
  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  const at = (u, v, h, t) => P(HX + u * Math.cos(t) - h * Math.sin(t), v, DZ + 2 + u * Math.sin(t) + h * Math.cos(t));
  function draw() {
    if (Math.abs(a.x - drawn) < 1e-3) return;
    drawn = a.x;
    const t = (a.x * Math.PI) / 180;
    const foot = HX + 0.62 * L * Math.cos(t) + 4;
    props.setAttribute("d", [-28, 28].map((v) => seg(P(foot, v, DZ), at(0.62 * L, v, 0, t))).join(""));
    glass.sil.setAttribute("d", poly(hull(GLASS.map((q) => at(q.u, q.v, 0, t)).concat(GLASS.map((q) => at(q.u, q.v, T, t))))));
    glass.cr.setAttribute("d", poly(INNER.map((q) => at(q.u, q.v, T, t))));
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);
  const rest = () => { a.t = REST; read.textContent = "rest"; B.wake(); };

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(y) > 70 || x < -80 || x > 90) return rest();
      const d = Math.round(clamp(HI - (x + 40) * 0.45, LO, HI));
      a.t = d; read.textContent = `${d}°`; B.wake();
    },
    leave: rest,
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return { set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "retouchdesk",
  means: "A retouching desk: its glass panel leans lower as the pointer comes to the front, and stands back up as it leaves.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[242, 220], [143, 170], [285, 241], null],
  mount,
});
