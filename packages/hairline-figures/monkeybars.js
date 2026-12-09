/**
 * Monkey bars: two posts and a ladder at one end, two posts at the other, two
 * rails across the top joined by eleven rungs, and a swing handle hanging on
 * two ropes from one rung. The pointer picks a rung by where it stands: the
 * handle travels along the bars to it, swinging back as it goes and settling
 * under it. At rest the handle hangs a little swung under rung four, bright.
 * The slider is how far the handle swings.
 *
 * The pattern: one of many in a single row (bookshelf); the pick is the rung
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, clamp, circ, facing, fit, prism, proj, rings, seg, spring, stepS, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 11, SP = 11, X0 = 8, L = X0 * 2 + (N - 1) * SP, W = 18, H = 44, FAV = 3, DROP = 22;
const rx = (k) => X0 + k * SP;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [L, 0, 0], [0, W, 0], [L, W, 0], [0, 0, H + 2], [L, W, H + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const post = (x, y) => put(solid(g), prism(P, front, disc(x, y, 1.7), null, 0, H));
  const rail = (y) => { const [r, i] = rings(-2, y - 1.4, L + 2, y + 1.4, 1.4, 0.5); put(solid(g), prism(P, front, r, i, H - 1, H + 1.6)); };
  post(0, 0); post(L, 0); rail(0);
  let d = "";
  for (let k = 0; k < N; k++) d += seg(P(rx(k), 0, H + 0.4), P(rx(k), W, H + 0.4));
  for (const z of [11, 22, 33]) d += seg(P(0, 0, z), P(0, W, z));
  mk("path", { class: "nf sil", d }, g);
  const hang = mk("g", {}, g), ropes = mk("path", { class: "nf sil" }, hang), grip = solid(hang);
  grip.sil.classList.add("hi");
  post(0, W); post(L, W); rail(W);

  const pos = tween(rx(FAV)), sw = spring(4);
  let last = rx(FAV), drawn = "";
  function draw(x, s) {
    const key = x.toFixed(2) + s.toFixed(2);
    if (key === drawn) return;
    drawn = key;
    const bx = x + s, bz = H - DROP + Math.abs(s) * 0.12;
    ropes.setAttribute("d", seg(P(x, 4, H), P(bx, 4, bz)) + seg(P(x, W - 4, H), P(bx, W - 4, bz)));
    const [r, i] = rings(bx - 1.6, 2.4, bx + 1.6, W - 2.4, 1.4, 0.5);
    put(grip, prism(P, front, r, i, bz - 3, bz));
  }
  let target = -1;
  const B = register(stage, (dt, now) => {
    const x = tval(pos, now), v = dt > 0 ? (x - last) / dt : 0;
    last = x;
    sw.t = target < 0 ? 4 : clamp(-v * 0.09 * amp, -9, 9);
    const m = stepS(sw, dt);
    draw(x, sw.x);
    return m || !tdone(pos, now);
  });
  bag.add(B.unregister);

  const mids = Array.from({ length: N }, (_, k) => P(rx(k), W / 2, H));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 12 && Math.abs(mids[best][1] - sy) < 60 ? best : -1;
  }
  function choose(k) {
    if (k === target) return;
    target = k;
    tset(pos, rx(k < 0 ? FAV : k), performance.now(), 0);
    read.textContent = k < 0 ? "rest" : "rung " + (k + 1);
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  draw(rx(FAV), 4);
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "monkeybars",
  means: "Monkey bars: a swing handle travels along the rungs to the one nearest the pointer, swinging as it goes.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 2],
  tour: [[124, 93], [215, 138], [276, 168], null],
  mount,
});
