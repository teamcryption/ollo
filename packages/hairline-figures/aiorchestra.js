/**
 * AI orchestra: a music machine on one plinth, a pinned drum turning in its
 * cradle above a comb of tines, and beside it a tall speaker cabinet with a
 * big cone and a tweeter. The pointer along the machine sets the tempo: the
 * drum rolls round, its pins sweeping past the comb, and the cone pushes out
 * further the faster it plays. At rest the drum is still, bright.
 *
 * The pattern: one continuous value on springs; the hit is the pointer's
 * screen x along the resting machine.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 8.5, X1 = 53.5, YC = 15, ZC = 27, R = 8, NP = 8, SX = 80, SY = 30, SZ = 24;
const PINS = [[0.2, 2.1, 4.0], [1.0, 3.2, 5.1], [0.6, 2.6, 4.6], [1.6, 3.8], [0.3, 1.4, 4.3, 5.6], [2.2, 3.5, 5.0], [0.9, 2.9], [1.8, 4.1, 5.4]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-6, -6, -3], [98, -6, -3], [98, 38, -3], [-6, 38, -3], [80, 0, 46], [80, 46, 24]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const disc = (x, z, r, y, n = 28) => { const pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push(P(x + r * Math.cos(a), y, z + r * Math.sin(a))); } return pts; };
  const endRing = (x, r) => { const pts = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; pts.push(P(x, YC + r * Math.cos(a), ZC + r * Math.sin(a))); } return pts; };

  box(g, -6, -6, 98, 38, -3, 0, 6, 1.6);
  box(g, 0, 2, 62, 28, 0, 12, 2, 1);
  mk("path", { class: "nf lo", d: poly(disc(52, 6, 2.6, 28, 20)) + seg(P(8, 28, 4), P(40, 28, 4)) }, g);
  box(g, 4, 11, 8, 19, 12, 31, 0.8, 0.6);

  // the drum: a cylinder along x, its pins redrawn as it turns
  const drum = mk("path", { class: "sil" }, g), dcr = mk("path", { class: "nf lo" }, g), pins = mk("path", { class: "nf" }, g);
  drum.setAttribute("d", poly(hull(endRing(X0, R).concat(endRing(X1, R)))));
  dcr.setAttribute("d", poly(endRing(X1 - 1, R - 1)) + seg(P(X1, YC, ZC), P(X1 + 1.6, YC, ZC)));
  box(g, 10, 24, 52, 27.5, 12, 17, 0.8, 0.6);
  const tines = [];
  for (let x = 12; x < 51; x += 3) tines.push(seg(P(x, 25.5, 17), P(x, 22.4, 21.6)));
  mk("path", { class: "nf lo", d: tines.join("") }, g);
  box(g, 54, 11, 58, 19, 12, 31, 0.8, 0.6);

  // the speaker: cabinet, tweeter and the cone that pushes out with the tempo
  box(g, 68, 0, 92, SY, 0, 44, 2, 1);
  mk("path", { class: "nf", d: poly(disc(SX, 38, 2.6, SY + 0.2, 18)) }, g);
  const rim = mk("path", { class: "" }, g), mid = mk("path", { class: "" }, g), cap = mk("path", { class: "" }, g);
  rim.setAttribute("d", poly(disc(SX, SZ, 10, SY + 0.2, 36)));

  const rot = spring(0), push = spring(2);
  let last = NaN, lastP = NaN;
  function drawPins(r) {
    if (r === last) return;
    last = r;
    const d = [];
    for (let k = 0; k < NP; k++) {
      const x = X0 + 3 + k * ((X1 - X0 - 6) / (NP - 1));
      for (const a0 of PINS[k]) {
        const a = a0 + r, c = Math.cos(a), s = Math.sin(a);
        if (0.61 * c + 0.5 * s < 0.15) continue;
        d.push(seg(P(x, YC + R * c, ZC + R * s), P(x, YC + (R + 2) * c, ZC + (R + 2) * s)));
      }
    }
    pins.setAttribute("d", d.join(""));
  }
  function drawCone(p) {
    if (p === lastP) return;
    lastP = p;
    mid.setAttribute("d", poly(hull(disc(SX, SZ, 9, SY + 0.4, 36).concat(disc(SX, SZ, 3.6, SY + 1 + p, 24)))));
    cap.setAttribute("d", poly(disc(SX, SZ, 3.6, SY + 1 + p, 24)));
  }
  const B = register(stage, (dt) => {
    const m1 = stepS(rot, dt), m2 = stepS(push, dt);
    drawPins(rot.x); drawCone(push.x);
    return m1 || m2;
  });
  bag.add(B.unregister);

  const a = P(0, 28, 0)[0], b = P(92, 0, 0)[0];
  function aim(p) {
    const on = p && p[0] > a - 10 && p[0] < b + 10 && p[1] > 40 && p[1] < 290;
    const u = on ? clamp((p[0] - a) / (b - a), 0, 1) : 0;
    rot.t = u * 3 * reach;
    push.t = 2 + u * 12 * reach;
    drum.classList.toggle("hi", true);
    read.textContent = on ? Math.round(60 + u * 120 * reach) + " bpm" : "rest";
    B.wake();
  }
  let held = null;
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim((held = p)), leave: () => aim((held = null)) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(held); }, destroy: bag.dispose };
}

hairline({
  name: "aiorchestra",
  means: "A music machine with a pinned drum playing into a speaker: moving along it rolls the drum faster and pushes the cone out.",
  rules: [1, 3, 5],
  range: [0.5, 1, 1.2],
  tour: [[140, 150], [232, 151], [290, 150], null],
  mount,
});
