/**
 * Washing line: two posts on small feet with a sagging line between them and
 * four cloths pegged along it. The pointer is the wind: near the line it lifts
 * every cloth's lower edge out sideways, each on its own spring, the cloth under
 * it most. At rest they hang almost still, the nearest bright. The slider is the
 * wind's strength.
 */
const { Cam, fit, facing, prism, proj, rings, spring, stepS, disposer, mk, pointer, put, register, solid, open, poly, unproj } = HL;
const L = 120, H = 62, SAG = 6;
const CL = [[12, 18, 26], [36, 14, 20], [58, 20, 30], [86, 18, 22]]; // [x, width, drop]
const lineZ = (x) => H - 2 - SAG * Math.sin((Math.PI * x) / L);
function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wind = value, over = null;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-6, -6, 0], [L + 6, 6, 0], [L / 2, 30, 0], [0, 0, H + 2], [L, 0, H + 2]], 200, 160);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const post = (x) => {
    const [fr, fi] = rings(x - 6, -6, x + 6, 6, 3, 1.2); put(solid(g), prism(P, front, fr, fi, 0, 3));
    const [pr, pi] = rings(x - 1.6, -1.6, x + 1.6, 1.6, 1, 0.5); put(solid(g), prism(P, front, pr, pi, 3, H + 2));
  };
  post(0);
  const pts = Array.from({ length: 31 }, (_, k) => { const x = (k / 30) * L; return P(x, 0, lineZ(x)); });
  mk("path", { class: "nf sil", d: open(pts) }, g);
  const cloths = CL.map(([x, w, dr], i) => {
    const el = mk("path", {}, g), peg = mk("path", { class: "nf lo" }, g);
    return { x, w, dr, el, peg, sp: spring(2, { k: 60, c: 7 }), i };
  });
  function draw(c) {
    const s = c.sp.x, z0 = lineZ(c.x), z1 = lineZ(c.x + c.w);
    c.el.setAttribute("d", poly([P(c.x, 0, z0), P(c.x + c.w, 0, z1), P(c.x + c.w, s, z1 - c.dr + Math.abs(s) * 0.35), P(c.x, s, z0 - c.dr + Math.abs(s) * 0.35)]));
    c.peg.setAttribute("d", open([P(c.x + 2, 0, z0 + 2), P(c.x + 2, 0, z0 - 3)]) + " " + open([P(c.x + c.w - 2, 0, z1 + 2), P(c.x + c.w - 2, 0, z1 - 3)]));
  }
  cloths.forEach(draw);
  post(L);
  const B = register(stage, (dt) => { let m = false; for (const c of cloths) { if (stepS(c.sp, dt)) m = true; draw(c); } return m; });
  bag.add(B.unregister);
  function retarget() {
    for (const c of cloths) {
      const near = over == null ? 0 : Math.max(0, 1 - Math.abs(over - (c.x + c.w / 2)) / 70);
      c.sp.t = over == null ? 2 : 4 + wind * (0.35 + 0.65 * near);
      c.el.classList.toggle("hi", over != null && near > 0.75);
    }
    read.textContent = over == null ? "rest" : "wind";
    B.wake();
  }
  retarget();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [wx] = unproj(C, sx, sy, H * 0.6); const v = wx > -15 && wx < L + 15 ? wx : null; if (v == null ? over != null : over == null || Math.abs(v - over) > 4) { over = v; retarget(); } },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wind = v; retarget(); }, destroy: bag.dispose };
}
hairline({
  name: "washingline",
  means: "A washing line: the pointer is the wind, lifting each pegged cloth's lower edge out sideways, the cloth under it most.",
  rules: [1, 3, 5, 8],
  range: [6, 16, 24],
  tour: [[150, 150], [200, 165], [250, 185], null],
  mount,
});
