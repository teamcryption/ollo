/**
 * Wall of death: a round wooden drum, open at the top, its staves on the
 * outside and a motorcycle and rider on the inside of the far wall. The
 * pointer sends the rider up the wall: the higher on the drum it points, the
 * higher the bike rides, on a spring, its track a dashed ring round the wall.
 * At rest the bike rides low and is bright. The slider is how quickly the
 * rider climbs.
 *
 * The pattern: a continuous height (terrain's spring, on one number); the hit
 * reads the pointer's screen y against the drum's rest box, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, proj, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const R = 64, H = 40, LO = 7, HI = H - 12, REST = 11, K = 1.5;
const S2 = Math.SQRT1_2, T = [S2, -S2, 0], N = [S2, S2, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, H], [-R, R, H], [-R, -R, H], [R, R, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ring = circ(R, 72), inner = circ(R - 2.4, 72), fr = run(ring, front);
  const sil = poly(hull(ringAt(P, ring, 0).concat(ringAt(P, ring, H))));
  mk("path", { d: sil, class: "sil" }, g);
  mk("path", { d: poly(ringAt(P, inner, 0.2)), class: "nf lo" }, g);
  const track = mk("path", { class: "nf dash" }, g);
  const bike = mk("g", {}, g);
  const wheels = [mk("path", { class: "sil" }, bike), mk("path", { class: "sil" }, bike)];
  const frame = mk("path", { class: "nf" }, bike), head = mk("path", { class: "sil" }, bike);
  // the near wall covers the floor and anything low behind it
  mk("path", { d: poly(ringAt(P, fr, H).concat(ringAt(P, fr, 0).reverse())), class: "fo" }, g);
  let staves = "";
  for (let a = 52; a <= 218; a += 14) { const c = Math.cos(a * Math.PI / 180) * R, s = Math.sin(a * Math.PI / 180) * R; staves += seg(P(c, s, 1.5), P(c, s, H - 1.5)); }
  mk("path", { d: staves, class: "nf lo" }, g);
  mk("path", { d: open(ringAt(P, fr, H)), class: "nf" }, g);
  mk("path", { d: poly(ringAt(P, inner, H)), class: "nf lo" }, g);
  mk("path", { d: sil, class: "nf sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const circle = (L, a, b, r, n = 18) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return L(a + r * Math.cos(t), b + r * Math.sin(t)); });
  function draw() {
    const h = sp.x;
    if (Math.abs(h - last) < 1e-3) return;
    last = h;
    track.setAttribute("d", poly(ringAt(P, circ(R - 2.4, 72), h)));
    // the bike lies along the far wall, its wheels in a plane leaning out from it
    const c = [-(R - 3) * S2, -(R - 3) * S2, h], w = [-N[0] * 0.3, -N[1] * 0.3, 0.95];
    const L = (a, b) => P(c[0] + K * (a * T[0] + b * w[0]), c[1] + K * (a * T[1] + b * w[1]), c[2] + K * b * w[2]);
    wheels[0].setAttribute("d", poly(circle(L, -7, 0, 4.2)));
    wheels[1].setAttribute("d", poly(circle(L, 7, 0, 4.2)));
    frame.setAttribute("d", seg(L(-7, 0), L(-1, 4.5)) + seg(L(-1, 4.5), L(7, 0)) + seg(L(-4, 4.8), L(3, 4.8)) + seg(L(3, 4.8), L(5.5, 7.5)) + seg(L(-1.5, 5), L(0.5, 9.5)) + seg(L(0.5, 9.5), L(4.5, 7.5)));
    head.setAttribute("d", poly(circle(L, 0.8, 12, 2, 12)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(h, over) {
    sp.t = h;
    wheels.forEach((el) => el.classList.toggle("hi", true));
    read.textContent = over ? (h / 6).toFixed(1) + " m" : "rest";
    B.wake();
  }
  const yTop = P(-R * S2, -R * S2, H)[1], yBot = P(R * S2, R * S2, 0)[1], xL = P(-R * S2, R * S2, 0)[0], xR = P(R * S2, -R * S2, 0)[0];
  bag.add(pointer(stage, {
    move: (p) => {
      const over = p[0] > xL - 10 && p[0] < xR + 10 && p[1] > yTop - 20 && p[1] < yBot + 10;
      set(over ? LO + (HI - LO) * clamp((yBot - 20 - p[1]) / (yBot - 20 - yTop - 10), 0, 1) : REST, over);
    },
    leave: () => set(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  set(REST, false);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "wallofdeath",
  means: "A wall-of-death drum: the higher the pointer on the drum, the higher the motorcycle rides round the inside wall.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 95], [200, 240], [200, 160], null],
  mount,
});
