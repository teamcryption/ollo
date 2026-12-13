/**
 * Plate reverb: a studio reverb plate, a thin steel sheet hung on springs
 * between two posts on a low frame, with a damper board hinged on the frame
 * in front of it. The pointer is where the damper should be: the nearer it
 * is to the plate, the further the damper swings in and the shorter the
 * decay. At rest the damper stands a little tilted and the transducer on the
 * plate is bright. The read-out is the decay. The slider is how far the
 * damper may swing.
 *
 * The pattern: a continuous swing (a spring on one angle); the hit is on a
 * level plane at the plate's mid height, which never moves.
 */
const {
  Cam, clamp, fit, facing, fillet, hull, lerp, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const XL = 50, Z0 = 16, Z1 = 72, HY = 22, HZ = 9, DH = 36, DX = 38, TH = 1.8, MID = 40;
const TMAX = Math.asin((HY - 4) / DH), T0 = 0.16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-64, -14, 0], [64, 34, 0], [64, -14, 0], [-64, 34, 0], [-58, 0, Z1 + 6], [58, 0, Z1 + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-64, -14, 64, 34, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 7));
  const post = (x) => { const [r, i] = rings(x - 3, -3, x + 3, 3, 1.4, 0.6); put(solid(g), prism(P, front, r, i, 7, Z1 + 6)); };
  post(-56);
  const [pr, pi] = rings(-XL, -1, XL, 1, 0.8, 0.3);
  put(solid(g), prism(P, front, pr, pi, Z0, Z1));
  const lamp = flatDot(g, C, 2.2, "dot");
  place(lamp, P(0, 1.2, Z1 - 10));
  mk("path", { class: "nf lo", d: [Z0 + 3, Z1 - 3].map((z) => seg(P(-53, 0, z + 2), P(-XL, 0, z)) + seg(P(XL, 0, z), P(53, 0, z + 2))).join("") }, g);
  post(56);
  const [hr, hi] = rings(-DX, HY - 1.6, DX, HY + 1.6, 1, 0.5);
  put(solid(g), prism(P, front, hr, hi, 7, HZ));
  const dmp = solid(g);
  const th = spring(T0);
  let tmax = TMAX * value, over = null, last = NaN;

  /** A point of the damper: x along it, h up from the hinge, t through its thickness, tilted by a. */
  const at = (x, h, t, a) => P(x, HY - h * Math.sin(a) + t * Math.cos(a), HZ + h * Math.cos(a) + t * Math.sin(a));

  function draw() {
    const a = th.x;
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    const pts = [];
    for (const x of [-DX, DX]) for (const h of [0, DH]) for (const t of [0, TH]) pts.push(at(x, h, t, a));
    const h8 = hull(pts);
    put(dmp, { sil: poly(fillet(h8, h8.map(() => 2.5))), crease: open([at(-DX + 1.5, DH, TH, a), at(DX, DH, TH, a), at(DX, 1.5, TH, a)]) });
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    th.t = over ? clamp((HY + 14 - over[1]) / (HY + 14), 0, 1) * tmax : T0;
    dmp.sil.classList.toggle("hi", !!over);
    lamp.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? lerp(5, 0.4, th.t / TMAX).toFixed(1) + " s" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], MID);
      over = Math.abs(x) < 74 && y > -40 && y < 60 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { tmax = TMAX * v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "platereverb",
  means: "A reverb plate hung in its frame: the damper board swings toward the plate as the pointer nears it, and the decay shortens.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[84, 128], [206, 154], [301, 193], null],
  mount,
});
