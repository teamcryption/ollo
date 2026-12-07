/**
 * Contact lens case: a small tray with two round wells, a screw cap on each,
 * one cap marked with a dot and the other with a bar. The pointer picks the
 * cap on its side and unscrews it upward, turning as it rises, to show the
 * lens resting in the well. At rest both are closed, the dotted cap bright.
 * The slider is how far a cap lifts.
 */
const { Cam, fit, facing, prism, proj, rings, circ, spring, stepS, disposer, mk, pointer, put, register, solid, open, unproj } = HL;
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const W = 56, D = 26, TZ = 6, CR = 10, CH = 6;
const WELLS = [[14, 13], [42, 13]];
function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value, over = null;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [14, 13, TZ + CH + 22], [42, 13, TZ + CH + 22]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [tr, ti] = rings(0, 0, W, D, 9, 1.8);
  put(solid(g), prism(P, front, tr, ti, 0, TZ));
  const caps = WELLS.map(([x, y], i) => {
    put(solid(g), prism(P, front, disc(x, y, CR - 1.5), disc(x, y, CR - 2.2), TZ, TZ + 2.5));
    const dome = mk("path", { class: "nf lo" }, g);
    dome.setAttribute("d", open(Array.from({ length: 13 }, (_, k) => { const a = Math.PI * (k / 12); return P(x + 5 * Math.cos(a) * Math.SQRT1_2, y - 5 * Math.cos(a) * Math.SQRT1_2, TZ + 2.5 + 2.4 * Math.sin(a)); })));
    const s = solid(g), mark = mk("path", { class: "nf sil" }, g);
    return { x, y, i, s, mark, sp: spring(0, { k: 110, c: 15 }) };
  });
  function draw(c) {
    const z = TZ + 1 + c.sp.x, top = z + CH, turn = c.sp.x * 0.12 + (c.i ? 0.6 : 0);
    put(c.s, prism(P, front, disc(c.x, c.y, CR), disc(c.x, c.y, CR - 1.2), z, top));
    if (c.i === 0) { const [cx, cy] = P(c.x + 3 * Math.cos(turn), c.y + 3 * Math.sin(turn), top); c.mark.setAttribute("d", `M${cx - 0.8} ${cy}a0.8 0.8 0 1 0 1.6 0a0.8 0.8 0 1 0 -1.6 0`); }
    else c.mark.setAttribute("d", open([P(c.x - 4 * Math.cos(turn), c.y - 4 * Math.sin(turn), top), P(c.x + 4 * Math.cos(turn), c.y + 4 * Math.sin(turn), top)]));
  }
  caps.forEach(draw);
  const B = register(stage, (dt) => { let m = false; for (const c of caps) { if (stepS(c.sp, dt)) m = true; draw(c); } return m; });
  bag.add(B.unregister);
  function retarget() {
    for (const c of caps) { c.sp.t = over === c.i ? lift : 0; c.s.sil.classList.toggle("hi", over == null ? c.i === 0 : over === c.i); }
    read.textContent = over == null ? "rest" : over === 0 ? "left open" : "right open";
    B.wake();
  }
  retarget();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [wx] = unproj(C, sx, sy, TZ); const i = wx < W / 2 ? 0 : 1; if (i !== over) { over = i; retarget(); } },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; retarget(); }, destroy: bag.dispose };
}
hairline({
  name: "lenscase",
  means: "A contact lens case: the pointer unscrews the cap on its side, which turns as it rises to show the lens in its well.",
  rules: [1, 3, 5, 8],
  range: [6, 14, 20],
  tour: [[175, 170], [228, 150], [180, 165], null],
  mount,
});
