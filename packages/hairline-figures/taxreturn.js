/**
 * Tax return: a two-tier letter tray with a folder on top and a form that
 * slides in and out below it, beside a desk calculator and stacks of coins.
 * The pointer draws the form along: pushed home, the return is filed and the
 * refund piles up in coins, stack after stack. At rest the form is most of
 * the way out, bright, and the stacks are low and uneven. The slider is how
 * high the coins can pile.
 *
 * The pattern: one part answering where the pointer is, the rest following it.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 10, X1 = 78, Y0 = 8, Y1 = 66, FL = 60, FZ = 10, IN = Y0 + 3, OUT = 54, REST = 0.24, CT = 4;
const PILES = [[102, 22, 0.75], [128, 22, 1], [152, 26, 0.55]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value, over = null, last = "";
  const C = Cam(45, 0.5, 1.56);
  fit(C, [[0, 0, -5], [168, 0, -5], [0, 122, -5], [168, 122, -5], [8, 8, 50], [128, 10, 48]], 200, 164);
  const P = proj(C), front = facing(C);
  const back = mk("g", {}, svg), sheet = mk("g", {}, svg), upper = mk("g", {}, svg), coins = mk("g", {}, svg), near = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(to); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const path = (to, cls, d) => mk("path", { class: cls, d }, to);
  box(back, 0, 0, 168, 122, -5, 0, 7, 1.8);
  // the lower tier: floor, back wall and far side
  box(back, X0, Y0, X1, Y1, 0, 8, 3, 1.2);
  for (const [x, y] of [[X0 + 1, Y0 + 1], [X1 - 5, Y0 + 1]]) box(back, x, y, x + 4, y + 4, 8, 30, 1.4, 0.8);
  // the form: a sheet with a heading, rows, tick boxes and a total
  const page = path(sheet, "sil", ""), print = path(sheet, "nf lo", ""), total = path(sheet, "nf", "");
  // the upper tier on its front posts, with a tabbed folder on it
  for (const x of [X0 + 1, X1 - 5]) box(upper, x, Y1 - 5, x + 4, Y1 - 1, 8, 30, 1.4, 0.8);
  box(upper, X0, Y0, X1, Y1, 30, 35, 3, 1.2);
  box(upper, X0 + 9, Y0 + 4, X0 + 34, Y0 + 14, 35, 38, 2, 1);
  box(upper, X0 + 6, Y0 + 9, X1 - 6, Y1 - 5, 35, 38, 2, 1);
  box(upper, X0 + 8, Y0 + 11, X1 - 5, Y1 - 4, 38, 41, 2, 1);
  path(upper, "nf lo", seg(P(X0 + 20, Y0 + 24, 41), P(X1 - 20, Y0 + 24, 41)) + seg(P(X0 + 20, Y0 + 31, 41), P(X1 - 30, Y0 + 31, 41)));
  // the calculator: a thick body, its raised display and its keys
  box(near, 98, 50, 152, 112, 0, 9, 5, 1.6);
  box(near, 104, 55, 146, 69, 9, 14, 2, 1.2);
  path(near, "nf lo", seg(P(126, 62, 14), P(140, 62, 14)));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) if (!(r === 2 && c === 3)) box(near, 104 + c * 11, 74 + r * 11.5, 112.5 + c * 11, 82.5 + r * 11.5 + (r === 1 && c === 3 ? 11.5 : 0), 9, 12, 2, 1.2);

  const piles = PILES.map(([x, y, k]) => ({ x, y, k, els: Array.from({ length: 14 }, () => solid(coins)) }));
  piles.forEach((p) => p.els.forEach((s, n) => {
    const j = [0, 0.7, -0.5, 0.4, -0.8][n % 5], at = (r) => circ(r, 40).map((q) => ({ ...q, u: q.u + p.x + j, v: q.v + p.y - j }));
    s.paths = prism(P, front, at(11), at(8.4), n * CT, n * CT + CT);
  }));
  const pos = spring(REST);
  function draw() {
    const f = pos.x, key = f.toFixed(4) + "," + most;
    if (key === last) return;
    last = key;
    const y = OUT + (IN - OUT) * f, x0 = X0 + 7, x1 = X1 - 7;
    page.setAttribute("d", prism(P, front, rings(x0, y, x1, y + FL, 2, 1)[0], null, FZ - 2, FZ).sil);
    const row = (a, b, v) => seg(P(x0 + a, y + v, FZ), P(x0 + b, y + v, FZ)), tick = (a, v) => poly(ringAt(P, rrect(x0 + a, y + v - 2.5, x0 + a + 5, y + v + 2.5, 0.8, 3), FZ));
    print.setAttribute("d", [12, 20, 28, 36].map((v, n) => tick(6, v) + row(15, [42, 36, 46, 32][n], v)).join("") + row(6, 26, 50));
    total.setAttribute("d", poly(ringAt(P, rrect(x0 + 30, y + 44, x1 - 5, y + 55, 1.6, 4), FZ)) + open([P(x0 + 7, y + 20, FZ), P(x0 + 8.5, y + 21.5, FZ), P(x0 + 11, y + 17, FZ)]) + open([P(x0 + 7, y + 12, FZ), P(x0 + 8.5, y + 13.5, FZ), P(x0 + 11, y + 9, FZ)]));
    for (const p of piles) {
      const n = Math.max(1, Math.round(1 + (most * p.k - 1) * f));
      p.els.forEach((s, j) => put(s, j < n ? s.paths : { sil: "", crease: "" }));
    }
  }
  const B = register(stage, (dt) => { const on = stepS(pos, dt); draw(); return on; });
  bag.add(B.unregister);
  page.classList.add("hi");
  function aim() {
    pos.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(over * 100) + "%";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const y = unproj(C, p[0], p[1], FZ)[1]; over = clamp((104 - y) / 84, 0, 1); aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); aim();
  return { set: (v) => { most = v; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "taxreturn",
  means: "A tax return: the form slides into its tray as the pointer pushes it, and the refund piles up in coins.",
  rules: [1, 3, 5, 8],
  range: [6, 10, 14],
  tour: [[130, 240], [190, 200], [240, 120], null],
  mount,
});
