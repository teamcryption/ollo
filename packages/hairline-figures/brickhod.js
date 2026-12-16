/**
 * Brick hod: a V-shaped trough of two boards with end boards, set on the
 * top of its pole. The pointer's side is where it tips: the trough turns on
 * its pole toward that side, on a spring, and the read-out gives the angle.
 * At rest it leans a little, its mouth bright. The slider is the most it tips.
 *
 * The pattern: a continuous aim (a spring on an angle); the hit is a fixed
 * band of screen x, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rad, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 30, PH = 64, REST = 10;
const E = [0.6124, 0.6124, 0.5];
const SEC = fillet([[-14, 15], [0, -1], [14, 15]], [2.5, 2.5, 2.5], 4);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-L, -30, PH + 24], [L, 30, PH + 24], [L, 30, PH - 6], [-L, -30, PH - 6], [0, 0, 0], [L, 0, 0]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(5, 24), circ(3.6, 24), 0, 1.6));
  put(solid(g), prism(P, front, circ(2.2, 20), null, 1.6, PH + 2));
  const body = solid(g);
  const mouth = mk("path", { class: "nf" }, g), fold = mk("path", { class: "nf lo" }, g);
  const bricks = [[-L + 3, -2], [1, L - 4]].map(([u0, u1]) => ({ u0, u1, s: solid(g) }));
  const sp = spring(REST);
  let last = NaN, over = false;

  function draw(t) {
    if (t === last) return;
    last = t;
    const c = Math.cos(rad(t)), s = Math.sin(rad(t));
    const W = (u, v, w) => P(u, v * c + w * s, PH + 4 - v * s + w * c);
    const pts = [];
    for (const u of [-L, L]) for (const [v, w] of SEC) pts.push(W(u, v, w));
    body.sil.setAttribute("d", poly(hull(pts)));
    const up = s * E[1] + c * E[2] > 0.05;
    if (up) {
      mouth.setAttribute("d", poly(rrect(-L + 2, -11.5, L - 2, 11.5, 2, 4).map((q) => W(q.u, q.v, 13.5))));
      fold.setAttribute("d", seg(W(-L + 2, 0, 1.5), W(L - 2, 0, 1.5)));
      body.cr.setAttribute("d", "");
      for (const b of bricks) {
        const ring = rrect(b.u0, -6, b.u1, 6, 1.5, 4), inner = rrect(b.u0 + 1, -5, b.u1 - 1, 5, 0.8, 4);
        const keep = (q) => 0.6124 * q.nu + q.nv * (0.6124 * c - 0.5 * s) > 0;
        b.s.sil.setAttribute("d", poly(hull(ring.map((q) => W(q.u, q.v, 13)).concat(ring.map((q) => W(q.u, q.v, 19))))));
        b.s.cr.setAttribute("d", open(run(inner, keep).map((q) => W(q.u, q.v, 19))));
      }
    } else {
      for (const b of bricks) { b.s.sil.setAttribute("d", ""); b.s.cr.setAttribute("d", ""); }
      mouth.setAttribute("d", "");
      fold.setAttribute("d", "");
      const near = SEC.map(([v, w]) => W(L - 1.5, v * 0.88, w * 0.88 + 1));
      body.cr.setAttribute("d", open(near));
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(Math.round(sp.x * 100) / 100); return m; });
  bag.add(B.unregister);

  function setTarget(sx, sy) {
    over = sx != null && Math.abs(sx - 200) < 175 && sy > 20 && sy < 300;
    sp.t = over ? clamp((200 - sx) / 110, -1, 1) * max : REST;
    body.sil.classList.toggle("hi", over);
    mouth.classList.toggle("hi", !over);
    mouth.classList.toggle("lo", over);
    read.textContent = over ? Math.round(Math.abs(sp.t)) + "°" : "rest";
    B.wake();
  }
  setTarget(null);
  bag.add(pointer(stage, { move: (p) => setTarget(p[0], p[1]), leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "brickhod",
  means: "A brick hod on its pole: the V-shaped trough tips toward the pointer's side, and the read-out gives the angle.",
  rules: [1, 3, 5, 8],
  range: [20, 40, 60],
  tour: [[120, 150], [280, 150], [200, 120], null],
  mount,
});
