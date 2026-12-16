/**
 * Disc cutter: a steel block split by a slot, a metal sheet slid through it,
 * holes of several sizes on the top and a punch standing in the largest. The
 * pointer is how far the punch is driven: across the block it sinks on a
 * spring through the top into the sheet. At rest the punch stands proud and
 * the sheet is bright. The slider is how quickly the punch follows (a stiffer
 * or softer spring).
 *
 * The pattern: a continuous drive (one spring); the hit is a fixed screen band
 * taken from the rest pose, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 0.1, TOP = 28, H = [10, 2];
const HOLES = [[-14, -7, 2.4], [-15, 5, 3.6], [-2, -9, 1.8], [-3, 8, 4.6]];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.95);
  const ext = [[-40, -16, 0], [40, 16, 0], [40, -16, 0], [-40, 16, 0], [-26, -16, TOP], [26, 16, TOP], [H[0] - 7, H[1] - 7, 60], [H[0] + 7, H[1] + 7, 60]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-26, -16, 26, 16, 3, 1);
  put(solid(g), prism(P, front, br, bi, 0, 10));
  const sheet = solid(g);
  const [sr, si] = rings(-40, -12, 40, 12, 1.5, 0.6);
  put(sheet, prism(P, front, sr, si, 10, 11));
  put(solid(g), prism(P, front, br, bi, 11.6, TOP));
  for (const [x, y, r] of HOLES) mk("path", { class: "nf lo", d: poly(ringAt(P, disc(x, y, r), TOP)) }, g);
  mk("path", { class: "nf", d: poly(ringAt(P, disc(H[0], H[1], 6.2), TOP)) }, g);
  const body = solid(g), head = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const s = sp.x;
    if (Math.abs(s - drawn) < 1e-4) return;
    drawn = s;
    const zt = TOP + 28 - 22 * s;
    put(body, prism(P, front, disc(H[0], H[1], 5.6), null, TOP, zt));
    put(head, prism(P, front, disc(H[0], H[1], 6.8), disc(H[0], H[1], 5.6), zt, zt + 4));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const box = ext.map((q) => P(...q)), xs = box.map((q) => q[0]), ys = box.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  let over = null;
  function retarget() {
    sp.t = over ?? REST;
    const on = over !== null;
    sheet.sil.classList.toggle("hi", !on);
    body.sil.classList.toggle("hi", on);
    head.sil.classList.toggle("hi", on);
    read.textContent = on ? `${Math.round(over * 22)} mm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inside = p[0] > X0 - 10 && p[0] < X1 + 10 && p[1] > Y0 - 10 && p[1] < Y1 + 10;
      over = inside ? clamp((p[0] - X0) / (X1 - X0), 0, 1) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "disccutter",
  means: "A disc cutter: across the block the punch drives down through the top and into the sheet in the slot.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[217, 89], [140, 180], [290, 220], null],
  mount,
});
