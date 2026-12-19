/**
 * Allwin: the old wall machine where a flicked ball bounces down through a
 * field of pins into one of a row of cups. A cabinet with a glazed face, the
 * launch channel curling over its top right, staggered pins, five cups along
 * the bottom. The pointer chooses the cup: the ball hops over the pins to the
 * cup under it on the 700ms ease and that cup is bright. At rest the ball sits
 * in the middle cup, the winner, which is bright. The slider is balls per win.
 *
 * The pattern: a single row picked by screen x, a discrete tween.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, rrect, tween, tset, tval, tdone,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const X = 58, ZT = 116, CZ = 20, CUPS = [-36, -18, 0, 18, 36], PAY = [1, 2, 4, 2, 1], FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let per = value;
  const C = Cam(45, 0.5, 1.75);
  const pts = [[-X, -9, 0], [X, -9, 0], [X, 0, 0], [-X, 0, 0], [-X, -9, ZT], [X, 0, ZT]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C), F = (x, z) => P(x, 0.3, z);
  const g = mk("g", {}, svg);
  const [cr, ci] = rings(-X, -9, X, 0, 4, 1.6);
  put(solid(g), prism(P, front, cr, ci, 0, ZT));
  mk("path", { class: "nf lo", d: poly(rrect(-X + 5, 7, X - 5, ZT - 7, 6, 6).map((q) => F(q.u, q.v))) }, g);
  // the launch channel, up the right and curling over the top
  const ch = [];
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 0.8; ch.push(F(X - 30 + 21 * Math.cos(a), ZT - 32 + 21 * Math.sin(a))); }
  mk("path", { class: "nf lo", d: open([F(X - 9, 12), ...ch]) }, g);
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 6 - (r % 2); c++) {
      const e = mk("ellipse", { rx: 1.1 * C.S, ry: 1.1 * C.S, class: "dot off" }, g);
      place(e, F(-40 + c * 16 + (r % 2) * 8, 42 + r * 12));
    }
  }
  const cups = CUPS.map((x) => mk("path", {
    class: "nf sil",
    d: open([F(x - 6.5, CZ + 8), F(x - 5.6, CZ + 2), F(x - 3.5, CZ - 1), F(x + 3.5, CZ - 1), F(x + 5.6, CZ + 2), F(x + 6.5, CZ + 8)]),
  }, g));
  const ball = mk("ellipse", { rx: 3.4 * C.S, ry: 3.4 * C.S }, g);

  const tx = tween(CUPS[FAV]);
  let from = CUPS[FAV], to = CUPS[FAV], last = "";
  function draw(now) {
    const x = tval(tx, now), span = Math.abs(to - from) || 1, f = clamp(Math.abs(x - from) / span, 0, 1);
    const z = CZ + 3 + (30 + span * 0.3) * Math.sin(Math.PI * f);
    const key = x.toFixed(2) + "," + z.toFixed(2);
    if (key === last) return;
    last = key;
    place(ball, F(x, z));
  }
  const B = register(stage, (dt, now) => { draw(now); return !tdone(tx, now); });
  bag.add(B.unregister);

  const cx = CUPS.map((x) => F(x, CZ)[0]);
  const scr = pts.map((q) => P(...q)), xs = scr.map((q) => q[0]), ys = scr.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function pick([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    let k = 0;
    cx.forEach((c, i) => { if (Math.abs(c - sx) < Math.abs(cx[k] - sx)) k = i; });
    return k;
  }
  let cur = -1;
  function set(k) {
    const now = performance.now(), kk = k < 0 ? FAV : k;
    cur = k;
    if (CUPS[kk] !== to) { from = tval(tx, now); to = CUPS[kk]; tset(tx, to, now, 0); }
    cups.forEach((c, i) => c.classList.toggle("hi", i === kk));
    read.textContent = k < 0 ? "rest" : PAY[k] * per + " balls";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(pick(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { per = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "allwin",
  means: "An Allwin wall machine: the pointer picks a cup and the ball hops over the pins into it.",
  rules: [1, 4, 5, 8],
  range: [1, 2, 5],
  tour: [[150, 204], [217, 238], [239, 249], null],
  mount,
});
