/**
 * Flower vases: three round vases of different heights on a low shelf, each
 * with a few stems and a bloom on every stem. The pointer picks the vase under
 * it and its blooms open wide on springs while the stems straighten; at rest
 * they are buds, the tallest vase's bright. The slider is how wide they open.
 */
const { Cam, fit, facing, prism, proj, rings, circ, spring, stepS, disposer, mk, pointer, put, register, solid, open, unproj } = HL;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const VS = [[0, 0, 7, 20, [[-3, 0, 20], [2, -2, 26], [3, 3, 16]]], [34, 0, 9, 32, [[-4, 1, 22], [0, -3, 30], [4, 2, 24], [1, 4, 14]]], [66, 0, 6, 16, [[-2, 0, 18], [3, 1, 22]]]];
function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let bloom = value, over = null;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-14, -14, 0], [80, 14, 0], [80, -14, 0], [-14, 14, 0], [34, 0, 32 + 34], [0, 0, 50]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [br, bi] = rings(-14, -14, 80, 14, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  const vases = VS.map(([x, y, r, h, stems], i) => {
    const sg = mk("g", {}, g);
    const parts = stems.map(([dx, dy, l]) => ({ dx, dy, l, st: mk("path", { class: "nf sil" }, sg), head: mk("path", {}, sg) }));
    put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - 1.2), 4, 4 + h * 0.75));
    const neck = solid(g);
    put(neck, prism(P, front, disc(x, y, r * 0.7), disc(x, y, r * 0.7 - 1), 4 + h * 0.75, 4 + h));
    return { x, y, r, h, i, parts, neck, sp: spring(0, { k: 90, c: 11 }) };
  });
  function draw(v) {
    const o = v.sp.x, z0 = 4 + v.h;
    for (const p of v.parts) {
      const lean = 1 - o * 0.5, tx = v.x + p.dx * 1.6 * lean, ty = v.y + p.dy * 1.6 * lean, tz = z0 + p.l * (0.85 + o * 0.15);
      p.st.setAttribute("d", open([P(v.x + p.dx * 0.25, v.y + p.dy * 0.25, z0 - 2), P(tx, ty, tz)]));
      const c = P(tx, ty, tz), rr = (2.4 + o * 3.2) * C.S, pts = [];
      // five round petals: the radius swells and dips five times round the bloom
      for (let k = 0; k < 60; k++) { const a = (k / 60) * Math.PI * 2, rk = rr * (0.55 + 0.45 * Math.abs(Math.cos(2.5 * a))); pts.push([c[0] + rk * Math.cos(a), c[1] + rk * Math.sin(a) * 0.8 - rr * 0.3]); }
      p.head.setAttribute("d", "M" + pts.map((q) => q.join(" ")).join("L") + "Z");
    }
  }
  vases.forEach(draw);
  const B = register(stage, (dt) => { let m = false; for (const v of vases) { if (stepS(v.sp, dt)) m = true; draw(v); } return m; });
  bag.add(B.unregister);
  function retarget() {
    for (const v of vases) { v.sp.t = over === v.i ? bloom : 0; v.neck.sil.classList.toggle("hi", over == null ? v.i === 1 : over === v.i); }
    read.textContent = over == null ? "rest" : "vase " + (over + 1);
    B.wake();
  }
  retarget();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [wx] = unproj(C, sx, sy, 20); const i = wx < 17 ? 0 : wx < 50 ? 1 : 2; if (i !== over) { over = i; retarget(); } },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { bloom = v; retarget(); }, destroy: bag.dispose };
}
hairline({
  name: "flowervases",
  means: "Three flower vases: the vase under the pointer opens its buds into wide blooms while its stems straighten.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[150, 160], [205, 140], [255, 175], null],
  mount,
});
