/**
 * Kickbike: a big spoked front wheel, a small rear wheel, a low deck between
 * them, a fork, a riser and a wide handlebar with grips. The pointer is where
 * to ride: a kick sends the whole bike rolling along its axis toward the
 * pointer, on a spring, the spokes turning as it goes; its deck is bright.
 * At rest it stands a little back. The slider is the spring's stiffness.
 *
 * The pattern: a continuous position on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, poly, proj, rings, prism, facing, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RF = 21, XF = 40, RR = 11, XR = -44, W = 2.6, REACH = 22, REST = -8, HEAD = [30, 0, 54], BAR = 72;

function tube(P, A, B, r, n = 12) {
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const f = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (O) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r;
    return P(O[0] + c * u[0] + s * v[0], O[1] + c * u[1] + s * v[1], O[2] + c * u[2] + s * v[2]);
  });
  return poly(hull(ring(A).concat(ring(B))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[XR - RR - REACH, 0, 0], [XF + RF + REACH, 0, 0], [XF + REACH, 0, 2 * RF], [HEAD[0] - 4 - REACH, -20, BAR + 2], [HEAD[0] - 4 + REACH, 20, BAR + 2], [XR - REACH, 0, 2 * RR]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const el = (cls) => mk("path", { class: cls }, g);
  const rearW = el("sil"), rearS = el("nf lo"), stays = el("sil");
  const deck = solid(g);
  const forkF = el("sil"), down = el("sil"), frontW = el("sil"), frontR = el("nf lo"), frontS = el("nf lo"), forkN = el("sil");
  const gripL = el("sil"), riser = el("sil"), bar = el("sil"), gripR = el("sil");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  const wheel = (x, R, phi, sil, rim, spokes) => {
    const ring = (y, r) => Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * Math.PI * 2; return P(x + r * Math.cos(t), y, R + r * Math.sin(t)); });
    sil.setAttribute("d", poly(hull(ring(-W, R).concat(ring(W, R)))));
    if (rim) rim.setAttribute("d", poly(ring(W, R - 3.2)));
    const hub = P(x, W, R);
    spokes.setAttribute("d", Array.from({ length: 8 }, (_, k) => {
      const t = phi + (k * Math.PI) / 4, r = R - 3.2;
      return seg(hub, P(x + r * Math.cos(t), W, R + r * Math.sin(t)));
    }).join(""));
  };

  function draw() {
    const dx = sp.x;
    if (Math.abs(dx - drawn) < 1e-3) return;
    drawn = dx;
    const q = (x, y, z) => [x + dx, y, z];
    wheel(XR + dx, RR, -dx / RR, rearW, null, rearS);
    stays.setAttribute("d", tube(P, q(XR, 0, RR), q(-30, 0, 9), 1.4));
    const [dr, di] = rings(-32 + dx, -7, 16 + dx, 7, 4, 1.3);
    put(deck, prism(P, front, dr, di, 7, 10));
    const hd = q(...HEAD), hubF = (y) => q(XF, y, RF);
    forkF.setAttribute("d", tube(P, hubF(-W - 1.6), q(HEAD[0], -W - 1.6, HEAD[2] - 4), 1.3));
    down.setAttribute("d", tube(P, q(14, 0, 9), hd, 2.2));
    wheel(XF + dx, RF, -dx / RF, frontW, frontR, frontS);
    forkN.setAttribute("d", tube(P, hubF(W + 1.6), q(HEAD[0], W + 1.6, HEAD[2] - 4), 1.3));
    const top = q(HEAD[0] - 4, 0, BAR);
    gripL.setAttribute("d", tube(P, q(HEAD[0] - 4, -20, BAR), q(HEAD[0] - 4, -13, BAR), 2));
    riser.setAttribute("d", tube(P, q(HEAD[0], 0, HEAD[2] - 6), top, 2));
    bar.setAttribute("d", tube(P, q(HEAD[0] - 4, -14, BAR), q(HEAD[0] - 4, 14, BAR), 1.1));
    gripR.setAttribute("d", tube(P, q(HEAD[0] - 4, 13, BAR), q(HEAD[0] - 4, 20, BAR), 2));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(x) {
    sp.t = x ?? REST;
    deck.sil.classList.toggle("hi", true);
    read.textContent = x == null ? "rest" : `${Math.round(6 + Math.abs(x - REST) * 0.5)} km/h`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(y) > 80 || Math.abs(x) > 130) return aim(null);
      aim(clamp(x, -REACH, REACH));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "kickbike",
  means: "A kickbike: a kick rolls it along toward the pointer, big front wheel and small rear wheel turning, its deck bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[260, 200], [150, 150], [220, 180], null],
  mount,
});
