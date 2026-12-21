/**
 * Pillow fort: a rug with two rows of sofa cushions stood on end and a
 * blanket draped over them as a tent, ridge along the middle. The pointer
 * along the fort picks how long it is: cushions up to there stand, the rest
 * lie flat, staggered from the pointer, and the blanket runs to the last one
 * standing. At rest three pairs stand, a fourth lies flat, the ridge bright.
 *
 * The pattern: one of many in a row (riffle), as a length; the hit is on the
 * rug's plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, lerp, open, poly, prism, proj, rings, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, ST = 17, X0 = -42, Y = 15, TH = 5, H = 16, RIDGE = 30, REST = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[X0 - 10, -Y - 22, 0], [X0 + N * ST + 8, Y + 22, 0], [X0 + N * ST + 8, -Y - 22, 0], [X0 - 10, Y + 22, 0], [X0, 0, RIDGE]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [rr, ri] = rings(X0 - 10, -Y - 22, X0 + N * ST + 8, Y + 22, 10, 2);
  put(solid(g), prism(P, front, rr, ri, 0, 1.4));
  const mkRow = () => { const a = []; for (let k = 0; k < N; k++) a.push({ k, s: solid(g), u: tween(k < REST ? 1 : 0), last: NaN }); return a; };
  const back = mkRow();
  const blanket = mk("g", {}, g), slopeB = mk("path", { class: "" }, blanket), slopeF = mk("path", { class: "sil" }, blanket), folds = mk("path", { class: "nf lo" }, blanket);
  const fr = mkRow();
  const len = tween(REST * ST);
  let lastL = NaN;

  function cushion(c, side, u) {
    if (u === c.last) return;
    c.last = u;
    const x = X0 + c.k * ST + 1, w = lerp(H, TH, u), z1 = lerp(TH, H, u);
    const y0 = side < 0 ? -Y - w : Y, y1 = side < 0 ? -Y : Y + w;
    const [r, i] = rings(x, y0, x + ST - 2, y1, 2.4, 1);
    put(c.s, prism(P, front, r, i, 1.4, 1.4 + z1));
  }
  function blanketAt(L) {
    if (L === lastL) return;
    lastL = L;
    const xa = X0 - 2, xb = X0 + L + 1, top = H + 2;
    const face = (y) => poly(fillet([P(xa, 0, RIDGE), P(xb, 0, RIDGE), P(xb, y, top), P(xa, y, top)], [2, 2, 2, 2], 3));
    slopeB.setAttribute("d", face(-Y - 2));
    slopeF.setAttribute("d", face(Y + 2));
    const f = [];
    for (let x = xa + ST; x < xb - 4; x += ST) f.push(open([P(x, 1, RIDGE - 1), P(x - 3, Y, top + 1)]));
    folds.setAttribute("d", f.join(""));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const c of back) { cushion(c, -1, tval(c.u, now)); if (!tdone(c.u, now)) m = true; }
    for (const c of fr) { cushion(c, 1, tval(c.u, now)); if (!tdone(c.u, now)) m = true; }
    blanketAt(Math.max(ST * 0.6, tval(len, now)));
    return m || !tdone(len, now);
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, n = a < 0 ? REST : a + 1;
    act = a;
    for (const row of [back, fr]) row.forEach((c) => {
      tset(c.u, c.k < n ? 1 : 0, now, from < 0 ? 0 : Math.abs(c.k - from) * value);
      c.s.sil.classList.toggle("hi", a >= 0 && c.k === a && row === fr);
    });
    tset(len, n * ST, now, 0);
    slopeF.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : 2 * n + " cush";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      if (x < X0 - 12 || x > X0 + N * ST + 10 || Math.abs(y) > Y + 26) return setActive(-1);
      setActive(clamp(Math.floor((x - X0) / ST), 0, N - 1));
    },
    leave: () => setActive(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { value = v; }, destroy: bag.dispose };
}

hairline({
  name: "pillowfort",
  means: "A pillow fort: the pointer along it picks its length, cushions stand up to there and the blanket tent runs to the last one.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[140, 150], [200, 170], [260, 200], null],
  mount,
});
