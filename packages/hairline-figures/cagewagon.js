/**
 * Cage wagon: a circus wagon on four spoked wheels, a roof over its body, a
 * barred window in the left half of its long side and a sliding shutter on a
 * rail, a shaft at its front. The pointer is how far the shutter is open: it
 * slides along the side on a spring, off the bars and over the solid panel.
 * At rest it stands part open and the barred window's frame is bright. The
 * slider is how quickly the shutter follows.
 *
 * The pattern: a continuous slide (terrain's spring, on one length); the hit
 * reads the pointer along the wagon's screen axis, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 50, W = 18, Z0 = 20, Z1 = 60, WR = 12, WZ = 13, OPEN = 48, REST = 30;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-L - 4, -W - 4, 0], [L + 30, W + 4, 0], [L + 4, -W - 4, Z1 + 4], [-L - 4, W + 4, Z1 + 4], [-L, W + 4, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (cx, cy, r, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(cx + r * Math.cos(t), cy, WZ + r * Math.sin(t)); });

  function wheel(cx, cy, spokes) {
    const grp = mk("g", {}, g);
    mk("path", { class: "sil", d: poly(hull(disc(cx, cy, WR).concat(disc(cx, cy + 3, WR)))) }, grp);
    mk("path", { class: "nf lo", d: poly(disc(cx, cy + 3, WR - 2.2)) }, grp);
    if (spokes) {
      let d = "";
      for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2 + 0.3; d += seg(P(cx, cy + 3, WZ), P(cx + (WR - 2.2) * Math.cos(t), cy + 3, WZ + (WR - 2.2) * Math.sin(t))); }
      mk("path", { class: "nf lo", d }, grp);
      mk("path", { class: "nf", d: poly(disc(cx, cy + 3.2, 2.2, 12)) }, grp);
    }
  }
  // far wheels, body, roof
  wheel(-32, -W - 3, false); wheel(32, -W - 3, false);
  const [br, bi] = rings(-L, -W, L, W, 4, 1.5);
  put(solid(g), prism(P, front, br, bi, Z0, Z1));
  const [rr, ri] = rings(-L - 4, -W - 4, L + 4, W + 4, 5, 2);
  put(solid(g), prism(P, front, rr, ri, Z1, Z1 + 4));
  // the long side: the window's frame and bars, the solid panel, the rail
  const Y = W + 0.2, face = (x, z, y = Y) => P(x, y, z);
  const rect = (x0, x1, z0, z1, y) => fillet([face(x0, z0, y), face(x1, z0, y), face(x1, z1, y), face(x0, z1, y)], [2, 2, 2, 2]);
  const frame = mk("path", { class: "nf", d: poly(rect(-46, -2, 25, 55, Y)) }, g);
  let bars = "";
  for (let x = -41; x < -3; x += 5.5) bars += seg(face(x, 25.5), face(x, 54.5));
  mk("path", { class: "nf", d: bars }, g);
  mk("path", { class: "nf lo", d: poly(rect(4, 44, 27, 53, Y)) }, g);
  mk("path", { class: "nf lo", d: seg(face(-47, 57.5), face(47, 57.5)) }, g);
  const shut = mk("path", { class: "sil" }, g), grip = mk("path", { class: "nf lo" }, g);
  // the shaft and the near wheels
  mk("path", { class: "nf sil", d: seg(P(L, -4, 24), P(L + 28, -2, 8)) + seg(P(L, 4, 24), P(L + 28, 2, 8)) + seg(P(L + 28, -6, 8), P(L + 28, 6, 8)) }, g);
  wheel(-32, W + 1, true); wheel(32, W + 1, true);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function draw() {
    const o = sp.x;
    if (Math.abs(o - last) < 1e-3) return;
    last = o;
    const x0 = -47 + o;
    shut.setAttribute("d", poly(rect(x0, x0 + 46, 24, 57, Y + 1.2)));
    grip.setAttribute("d", seg(face(x0 + 40, 36, Y + 1.4), face(x0 + 40, 45, Y + 1.4)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(o) {
    sp.t = o;
    frame.classList.toggle("hi", !over);
    shut.classList.toggle("hi", over);
    read.textContent = over ? Math.round(o * 2) + " cm" : "rest";
    B.wake();
  }
  const o0 = P(0, Y, 40), ex = P(1, Y, 40), e = [ex[0] - o0[0], ex[1] - o0[1]], ee = e[0] * e[0] + e[1] * e[1];
  const top = P(-L, -W, Z1 + 4)[1], bot = P(L, W + 4, 0)[1];
  bag.add(pointer(stage, {
    move: (p) => {
      const wx = ((p[0] - o0[0]) * e[0] + (p[1] - o0[1]) * e[1]) / ee;
      over = Math.abs(wx) < 70 && p[1] > top - 20 && p[1] < bot + 20;
      set(over ? clamp((wx + 40) / 80, 0, 1) * OPEN : REST);
    },
    leave: () => { over = false; set(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  set(REST);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "cagewagon",
  means: "A circus cage wagon: the pointer slides its side shutter along the rail, off the barred window, and the read-out gives the gap.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[127, 118], [240, 175], [185, 145], null],
  mount,
});
