/**
 * Refraction stand: an eye clinic's instrument stand, a column on a round
 * base with a collar, and a swinging arm that holds the refractor head, a
 * wide body with two eye windows facing out. The arm swings about the column
 * to face the pointer, within its stops. At rest it stands angled out to the
 * right, the head bright. The slider is how quickly the arm follows.
 *
 * The pattern: a continuous aim (a spring on an angle, as spotlights); the
 * hit is on a fixed plane at the head's height, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 40, ZA = 64, ZH = 48, HW = 17, A0 = -20, A1 = 110, REST = 30;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  const ext = [A0, 45, A1].flatMap((a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return [-1, 1].map((k) => [L * c - k * HW * s, L * s + k * HW * c, ZH - 11]); });
  fit(C, [[-20, -20, 0], [20, 20, 0], [20, -20, 0], [-20, 20, 0], [0, 0, 89], ...ext], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(20, 48), circ(18.4, 48), 0, 4));
  put(solid(g), prism(P, front, circ(3.6, 24), circ(2.8, 24), 4, 85));
  put(solid(g), prism(P, front, circ(5.5, 24), circ(4.5, 24), 85, 89));
  put(solid(g), prism(P, front, circ(6.5, 24), circ(5.4, 24), ZA - 3, ZA + 6));
  const arm = solid(g), stem = solid(g), head = solid(g);
  head.sil.classList.add("hi");
  const eyes = mk("path", { class: "nf" }, head.g), knobs = mk("path", { class: "nf lo" }, head.g);
  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    if (th.x === last) return;
    last = th.x;
    const a = th.x * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const rot = (ring, ox) => ring.map((q) => ({ u: (q.u + ox) * c - q.v * s, v: (q.u + ox) * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    put(arm, prism(P, front, rot(rrect(3, -2.6, L + 2, 2.6, 2.2, 4), 0), rot(rrect(3.8, -1.8, L + 1.2, 1.8, 1.4, 4), 0), ZA, ZA + 4));
    put(stem, prism(P, front, rot(circ(1.8, 12), L), null, ZH + 10, ZA));
    put(head, prism(P, front, rot(rrect(-4, -HW, 4, HW, 4, 6), L), rot(rrect(-3, -HW + 1, 3, HW - 1, 3, 6), L), ZH - 11, ZH + 10));
    const face = (v, z) => P((L + 4.1) * c - v * s, (L + 4.1) * s + v * c, z);
    const disc = (v0, r) => poly(circ(r, 24).map((q) => face(v0 + q.u, ZH + q.v)));
    eyes.setAttribute("d", disc(-8, 5) + disc(8, 5));
    knobs.setAttribute("d", disc(-8, 2.6) + disc(8, 2.6) + disc(0, 1.6));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], ZH), r = Math.hypot(x, y);
      over = r > 6 && r < 95;
      if (over) th.t = clamp(Math.atan2(y, x) * 180 / Math.PI, A0, A1);
    }
    if (!over) th.t = REST;
    read.textContent = over ? `${Math.round(th.t)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "refractionstand",
  means: "An eye clinic's refraction stand: the arm swings about the column to bring the two-windowed refractor head toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[137, 183], [250, 170], [200, 240], null],
  mount,
});
