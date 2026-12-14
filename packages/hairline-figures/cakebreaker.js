/**
 * Oilcake breaker: a cast body on two feet with a flared hopper on top, a
 * window in its end showing the two toothed rollers that mesh inside, and a
 * crank handle on the end of one roller's shaft. The pointer, across the
 * figure, sets how fast the handle is turned: the crank swings round on a
 * spring and the rollers turn against each other with it. At rest the handle
 * is a quarter round, bright. The slider is how stiffly the crank follows.
 *
 * The pattern: a continuous turn (terrain's spring, on an angle); the hit is
 * the pointer's screen x against the rest frame, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FX = 18, GZ = 33, GY = 7.4, GR = 6.4, TD = 1.5, NT = 10, ARM = 13, REST = 14, MAX = 60;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-20, -27, 0], [FX + 10, 27, 0], [FX + 10, -27, 0], [-20, 27, 0], [-20, -27, 66], [20, 27, 66]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); };

  // feet, body, hopper (a solid wider at its top: two rings by hand)
  box(solid(g), -16, -24, 16, -17, 0, 20, 2, 1);
  box(solid(g), -16, 17, 16, 24, 0, 20, 2, 1);
  box(solid(g), -FX, -24, FX, 24, 18, 48, 4, 1.4);
  const foot = rrect(-13, -18, 13, 18, 3, 6), top = rrect(-20, -27, 20, 27, 4, 6), mouth = rrect(-18.5, -25.5, 18.5, 25.5, 2.5, 6);
  const hop = solid(g);
  put(hop, { sil: poly(hull(ringAt(P, foot, 48).concat(ringAt(P, top, 64)))), crease: poly(ringAt(P, mouth, 64)) });

  // the end face: a window, two toothed rollers seen end on, then the crank
  const face = (y, z) => P(FX + 0.01, y, z);
  const win = rrect(-17, 22, 17, 44, 4, 6).map((q) => face(q.u, q.v));
  mk("path", { class: "nf lo", d: poly(win) }, g);
  const gears = mk("path", { class: "nf lo" }, g), hubs = mk("path", { class: "nf lo" }, g);
  const arm = mk("path", { class: "nf sil" }, g), knob = solid(g);
  const disc = (x, r, cy, cz) => Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return P(x, cy + r * Math.cos(a), cz + r * Math.sin(a)); });
  hubs.setAttribute("d", poly(disc(FX, 1.6, -GY, GZ)) + poly(disc(FX, 1.6, GY, GZ)));

  function gear(cy, a) {
    const pts = [];
    for (let i = 0; i < NT * 4; i++) {
      const b = a + (i / (NT * 4)) * Math.PI * 2, r = i % 4 < 2 ? GR + TD : GR - TD;
      pts.push(face(cy + r * Math.cos(b), GZ + r * Math.sin(b)));
    }
    return poly(pts);
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = Math.round(sp.x * 100) / 100;
    if (v === last) return;
    last = v;
    const a = Math.PI / 2 - (v * 6 * Math.PI) / 180;
    gears.setAttribute("d", gear(-GY, -a + Math.PI / (NT * 2)) + gear(GY, a));
    const ky = GY + ARM * Math.cos(a), kz = GZ + ARM * Math.sin(a);
    arm.setAttribute("d", seg(P(FX + 1, GY, GZ), P(FX + 1, ky, kz)));
    knob.sil.setAttribute("d", poly(hull(disc(FX + 1, 2, ky, kz).concat(disc(FX + 9, 2, ky, kz)))));
    knob.cr.setAttribute("d", poly(disc(FX + 9, 1.2, ky, kz)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const xL = P(-20, 27, 0)[0], xR = P(FX + 10, -27, 0)[0];
  function set(on, target) {
    sp.t = on ? target : REST;
    knob.sil.classList.toggle("hi", !on);
    gears.setAttribute("class", on ? "nf hi" : "nf lo");
    read.textContent = on ? Math.round(target) + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < xL - 20 || sx > xR + 20 || sy < 30 || sy > 300) return set(false);
      set(true, Math.round(clamp((sx - xL) / (xR - xL), 0, 1) * MAX));
    },
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  set(false);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "cakebreaker",
  means: "An oilcake breaker: the pointer sets how fast the crank turns, and the toothed rollers in its window turn with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 170], [224, 163], [280, 170], null],
  mount,
});
