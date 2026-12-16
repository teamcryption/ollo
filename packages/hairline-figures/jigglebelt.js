/**
 * Vibrating belt: a column on a broad base with a motor head on top, and a
 * wide belt looping forward from the head at waist height. The pointer is
 * where the hips are: the loop pulls out toward it and swings to its side on
 * springs, and every new pull sets the strap shaking, a loose spring that
 * rings down. At rest the loop hangs half out, skewed, bright. Read-out: the
 * vibration rate the pull sets.
 *
 * The pattern: a continuous pull, the hit on the belt's own plane, which
 * never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZB = 50, HB = 4.5, W = 10, X0 = 8, REST = [42, -5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let far = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-24, -20, 0], [24, 20, 0], [-24, 20, 0], [24, -20, 0], [-9, -11, 58], [X0 + 70, -22, ZB + HB], [X0 + 70, 22, ZB], [X0 + 70, 0, ZB - HB]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-24, -20, 24, 20, 7, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  const [cr, ci] = rings(-4, -4, 4, 4, 3.5, 1.1);
  put(solid(g), prism(P, front, cr, ci, 5, 45));
  const [hr, hi] = rings(-9, -11, X0, 11, 4.5, 1.5);
  put(solid(g), prism(P, front, hr, hi, 43, 58));
  const face = mk("path", { class: "fo" }, g), belt = mk("path", { class: "nf sil hi" }, g);
  const len = spring(REST[0]), sk = spring(REST[1]), wob = spring(0, { c: 3 });
  let last = "", over = false;

  function draw() {
    const key = [len.x, sk.x, wob.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const L = len.x, cx = X0 + L - W, u = [];
    for (let i = 0; i <= 6; i++) u.push([X0 + ((cx - X0) * i) / 6, -W]);
    for (let i = 1; i < 16; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 16; u.push([cx + W * Math.cos(a), W * Math.sin(a)]); }
    for (let i = 6; i >= 0; i--) u.push([X0 + ((cx - X0) * i) / 6, W]);
    const pts = u.map(([x, y]) => {
      const f = (x - X0) / L, dv = (sk.x + wob.x * Math.sin(f * Math.PI * 1.5)) * f;
      return [x, y + dv];
    });
    const topP = pts.map(([x, y]) => P(x, y, ZB + HB)), botP = pts.map(([x, y]) => P(x, y, ZB - HB));
    let lo = 0, hiI = 0;
    topP.forEach((p, i) => { if (p[0] < topP[lo][0]) lo = i; if (p[0] > topP[hiI][0]) hiI = i; });
    const n = pts.length - 1;
    face.setAttribute("d", poly(topP.concat(botP.slice().reverse())));
    belt.setAttribute("d", open(topP) + open(botP) + seg(topP[0], botP[0]) + seg(topP[n], botP[n]) + seg(topP[lo], botP[lo]) + seg(topP[hiI], botP[hiI]));
  }
  const B = register(stage, (dt) => { const a = stepS(len, dt), b = stepS(sk, dt), c = stepS(wob, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function set(L, s, label) {
    if (Math.abs(L - len.t) > 1 || Math.abs(s - sk.t) > 1) wob.x = clamp(wob.x + (s >= sk.t ? 3 : -3), -5, 5);
    len.t = L; sk.t = s;
    read.textContent = label;
    B.wake();
  }
  function move(p) {
    const [x, y] = unproj(C, p[0], p[1], ZB);
    over = x > X0 - 6 && x < X0 + 90 && Math.abs(y) < 44;
    if (!over) return set(REST[0], REST[1], "rest");
    const L = clamp(x - X0 + 6, 18, far), s = clamp(y * 0.35, -9, 9);
    set(L, s, Math.round(12 + L / 3) + " Hz");
  }
  bag.add(pointer(stage, { move, leave: () => set(REST[0], REST[1], "rest") }));
  bag.add(() => svg.replaceChildren());
  draw();
  read.textContent = "rest";
  return { set: (v) => { far = v; }, destroy: bag.dispose };
}

hairline({
  name: "jigglebelt",
  means: "A vibrating belt machine: the strap loop pulls out toward the pointer and shakes as it goes.",
  rules: [1, 3, 5, 8],
  range: [40, 56, 70],
  tour: [[244, 163], [314, 154], [251, 196], null],
  mount,
});
