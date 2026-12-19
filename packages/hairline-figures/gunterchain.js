/**
 * Gunter chain: a surveyor's chain of long wire links joined end to end,
 * a D-shaped handle at the start and a brass tally tag at the fifth joint.
 * The links not yet laid stand folded in a sheaf. The pointer is how far
 * the chain should reach: links fall out of the sheaf one after another and
 * lie flat toward it, staggered from the sheaf. At rest three links are out,
 * the last one laid bright. The slider is the stagger.
 *
 * The pattern: a count along one row (toaster); the hit is on the ground,
 * which never moves.
 */
const {
  Cam, clamp, fit, hull, poly, proj, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, register,
} = HL;

const N = 9, L = 21, W = 3.6, UP = 1.45, GAP = 1.6, REST = 6, TAG = 5;
const loop = rrect(0.8, -W, L - 0.8, W, W, 4);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.3);
  const T = (s, w, z) => [s, w, z];
  fit(C, [T(-17, -11, 0), T(N * L + 4, 8, 0), T(N * L + 4, -8, 0), T(-17, 11, 0), T(L, 0, L + 2), T(N * L - L, 0, L + 2)], 200, 166);
  const P0 = proj(C), P = P0;
  const g = mk("g", {}, svg);
  // the handle: a grip across the chain, and the wire D that holds it
  const grip = [];
  for (let i = 0; i <= 12; i++) { const t = (i / 12) * Math.PI * 2; grip.push(P(-13 + 2.8 * Math.cos(t), -10, 2.8 + 2.8 * Math.sin(t)), P(-13 + 2.8 * Math.cos(t), 10, 2.8 + 2.8 * Math.sin(t))); }
  mk("path", { class: "nf sil", d: seg(P(-13, -8, 2.8), P(0, 0, 0.4)) + seg(P(-13, 8, 2.8), P(0, 0, 0.4)) }, g);
  mk("path", { class: "sil", d: poly(hull(grip)) }, g);
  const joints = mk("path", { class: "nf lo" }, g);
  const tag = mk("path", { class: "nf" }, g);
  const links = [];
  for (let k = 0; k < N; k++) {
    const laid = k < REST;
    links.push({ k, el: mk("path", { class: "nf sil" }, g), x: tween(laid ? k * L : REST * L + (k - REST) * GAP), a: tween(laid ? 0 : UP), last: "" });
  }

  function draw(l, x, a) {
    const key = x.toFixed(2) + "," + a.toFixed(3);
    if (key === l.last) return false;
    l.last = key;
    const c = Math.cos(a), s = Math.sin(a);
    l.el.setAttribute("d", poly(loop.map((q) => P(x + q.u * c, q.v, 0.4 + q.u * s))));
    return true;
  }
  function drawJoints(n) {
    let d = "";
    for (let k = 1; k <= n && k < N; k++) {
      const pts = [];
      for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; pts.push(P(k * L + 1.8 * Math.cos(t), 1.8 * Math.sin(t), 0.4)); }
      d += poly(pts);
    }
    joints.setAttribute("d", d);
    tag.setAttribute("d", n > TAG ? poly([[0, -2], [5, -3.4], [7.5, 0], [5, 3.4], [0, 2]].map(([x, y]) => P(TAG * L + x + 1, y, 0.5))) : "");
  }

  let n = -1;
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const l of links) { draw(l, tval(l.x, now), tval(l.a, now)); if (!tdone(l.x, now) || !tdone(l.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function setCount(m, over) {
    read.textContent = over ? m * 10 + " lk" : "rest";
    if (m === n) return;
    const now = performance.now(), from = n < 0 ? m : n;
    n = m;
    links.forEach((l, k) => {
      const laid = k < m, delay = Math.abs(k - from) * stag;
      tset(l.x, laid ? k * L : m * L + (k - m) * GAP, now, delay);
      tset(l.a, laid ? 0 : UP, now, delay);
      l.el.classList.toggle("hi", k === m - 1);
    });
    drawJoints(m);
    B.wake();
  }
  function aim(p) {
    if (!p) return setCount(REST, false);
    const [gx, gy] = unproj(C, p[0], p[1], 0), x = gx, y = gy;
    if (Math.abs(y) > 30 || x < -16 || x > N * L + 20) return setCount(REST, false);
    setCount(clamp(Math.round(x / L), 1, N), true);
  }
  setCount(REST, false);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "gunterchain",
  means: "A surveyor's Gunter chain: links fall out of the folded sheaf one by one and lie flat toward the pointer.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[240, 190], [320, 229], [150, 140], null],
  mount,
});
