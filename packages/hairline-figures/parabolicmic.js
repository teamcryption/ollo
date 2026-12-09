/**
 * Parabolic microphone: a deep dish on a short mast over a round foot, the
 * microphone held at its focus. The pointer is the sound: the dish turns on
 * its mast to face it, on a spring. At rest it looks off to the lower left,
 * tilted up, its rim bright. When it turns away the bright goes to its back.
 * The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (spotlights' can, on one angle); the hit is on
 * the ground plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 64, RR = 36, DEPTH = 22, RBK = 12, TILT = 0.24, REST = -0.6;
const V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-50, -50, 0], [50, 50, 0], [50, -50, 0], [-50, 50, 0], [0, 0, H + RR + 14], [0, 0, H - RR - 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(26, 48), circ(24.5, 48), 0, 5));
  const [mr, mi] = rings(-2.5, -2.5, 2.5, 2.5, 2.5, 0.6);
  put(solid(g), prism(P, front, mr, mi, 5, H));
  const dish = mk("path", { class: "sil" }, g), rim = mk("path", { class: "nf hi" }, g);
  const mic = mk("path", { class: "nf sil" }, g);
  const yaw = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", over = false;

  function ring(c, d, u, v, r) {
    return Array.from({ length: 40 }, (_, i) => {
      const t = (i / 40) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
  }

  function draw() {
    const key = yaw.x.toFixed(3);
    if (key === last) return;
    last = key;
    const a = yaw.x, d = [Math.cos(a) * Math.cos(TILT), Math.sin(a) * Math.cos(TILT), Math.sin(TILT)];
    const u = [Math.sin(a), -Math.cos(a), 0];
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const o = [0, 0, H], at = (s) => o.map((x, j) => x + d[j] * s);
    const back = ring(at(-2), d, u, v, RBK), lip = ring(at(DEPTH), d, u, v, RR);
    dish.setAttribute("d", poly(hull(back.concat(lip))));
    const faces = d[0] * V[0] + d[1] * V[1] + d[2] * V[2] > 0;
    rim.setAttribute("d", poly(faces ? lip : back));
    rim.setAttribute("class", faces ? "nf hi" : "nf lo");
    dish.classList.toggle("hi", !faces);
    mic.setAttribute("d", faces ? seg(P(...at(1)), P(...at(DEPTH + 6))) : "");
  }

  const B = register(stage, (dt) => { const m = stepS(yaw, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    yaw.t = yaw.x + ((((t - yaw.x + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    const deg = Math.round((((yaw.t * 180) / Math.PI) % 360 + 360) % 360);
    read.textContent = over ? `${deg}°` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r < 120;
      if (!over) return aim(REST);
      if (r > 4) aim(Math.atan2(y, x));
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST);
  draw();
  return {
    set: (v) => { yaw.k = 100 * v; yaw.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "parabolicmic",
  means: "A parabolic microphone on a mast: the dish turns to face wherever the pointer is, like listening for a sound.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 160], [110, 215], [290, 215], null],
  mount,
});
