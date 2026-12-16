/**
 * Finger exerciser: a hand trainer, a palm rest behind a base with four
 * spring-loaded finger keys. The pointer counts: the keys up to the one under
 * it press down, one by one outward from the pointer, the chosen key bright.
 * At rest the springs stand at uneven heights, one key bright. The slider is
 * how deep a key presses.
 */
const {
  Cam, clamp, facing, fit, open, prism, proj, rings, unproj, tween, tset, tval, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, KW = 12, GX = 3, X0 = 6, W = X0 * 2 + N * KW + (N - 1) * GX, BH = 12, CAP = 5, CY = 15;
const REST = [13, 9, 11.5, 10], UP = 14, FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value, over = null;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[0, -16, 0], [W, 28, 0], [0, 28, 0], [W, -16, 0], [0, -16, BH + 16], [W, -16, BH + 16], [W, CY, BH + UP + CAP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  block(0, -16, W, -2, 7, 1.6, 0, BH + 16);
  block(0, -2, W, 28, 5, 1.4, 0, BH);
  const keys = [];
  for (let i = 0; i < N; i++) {
    const x0 = X0 + i * (KW + GX), cx = x0 + KW / 2;
    keys.push({ i, x0, cx, coil: mk("path", { class: "nf lo", d: "" }, g), cap: solid(g), tw: tween(REST[i]), drawn: NaN });
  }
  const gapOf = (i, a) => (a === null ? REST[i] : i <= a ? 2.2 + (1 - depth) * 3 : UP);

  function draw(k, now) {
    const gp = tval(k.tw, now);
    if (gp === k.drawn) return;
    k.drawn = gp;
    const pts = [];
    for (let s = 0; s <= 8; s++) pts.push(P(k.cx + (s === 0 || s === 8 ? 0 : s % 2 ? -3.2 : 3.2), CY, BH + (gp * s) / 8));
    k.coil.setAttribute("d", open(pts));
    block(k.x0, 7, k.x0 + KW, 23, 2.5, 1, BH + gp, BH + gp + CAP, k.cap);
  }
  const B = register(stage, (dt, now) => {
    let m = false;
    for (const k of keys) { draw(k, now); if (!tdone(k.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now();
    for (const k of keys) {
      tset(k.tw, gapOf(k.i, over), now, over === null ? 0 : Math.abs(k.i - over) * 45);
      k.cap.sil.classList.toggle("hi", over === null ? k.i === FAV : k.i === over);
    }
    read.textContent = over === null ? "rest" : over + 1 + "/" + N;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BH);
      if (x < -8 || x > W + 8 || y < -20 || y > 40) over = null;
      else { let bd = Infinity; for (const k of keys) { const d = Math.abs(P(k.cx, CY, BH + REST[k.i] + CAP)[0] - p[0]); if (d < bd) { bd = d; over = k.i; } } }
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { depth = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "fingerexerciser",
  means: "A finger exerciser: four spring keys press down one by one up to the key under the pointer, counting fingers.",
  rules: [1, 2, 4, 5],
  range: [0.4, 0.8, 1],
  tour: [[165, 136], [197, 149], [237, 174], null],
  mount,
});
