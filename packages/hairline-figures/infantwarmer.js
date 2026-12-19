/**
 * Infant warmer: an open cot on a cabinet, a column standing behind it and a
 * wide heater canopy hung from an arm at the column's top. The pointer is
 * where the warmth should go: the arm swings round the column toward it on a
 * spring, and once the canopy is over the cot the mattress rim goes bright.
 * At rest the canopy is swung back, bright. The slider is the spring.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit is
 * on the plane of the cot's top, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rad, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = -40, CY = -28, TOP = 100, L = 48, A0 = -8, AMIN = -20, AMAX = 95, COT = 46;

function rot(ring, cx, cy, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
}
const headAt = (a) => [CX + (L - 4) * Math.cos(rad(a)), CY + (L - 4) * Math.sin(rad(a))];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.85);
  const ext = [AMIN, 35, AMAX].flatMap((a) => [[...headAt(a), TOP], [...headAt(a), 80]].map((p) => p));
  fit(C, [[-30, -20, 0], [30, 20, 0], [30, -20, 0], [-30, 20, 0], [CX - 10, CY - 10, 0], [CX, CY, TOP + 2], ...ext], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the column on its foot, behind the cot
  const [fr, fi] = rings(CX - 9, CY - 9, CX + 9, CY + 9, 7, 1.2);
  put(solid(g), prism(P, front, fr, fi, 0, 4));
  put(solid(g), prism(P, front, rot(circ(3, 24), CX, CY, 0), null, 4, TOP - 4));
  // the cabinet, the cot on it and the mattress's rim inside
  const [kr, ki] = rings(-26, -16, 26, 16, 6, 1.2);
  put(solid(g), prism(P, front, kr, ki, 0, 34));
  mk("path", { class: "nf lo", d: seg(P(-20, 16, 22), P(20, 16, 22)) + seg(P(-20, 16, 12), P(20, 16, 12)) }, g);
  const [tr, ti] = rings(-29, -19, 29, 19, 10, 2);
  put(solid(g), prism(P, front, tr, ti, 34, COT));
  const rim = mk("path", { class: "nf lo", d: poly(rrect(-25, -15, 25, 15, 8, 6).map((q) => P(q.u, q.v, COT))) }, g);
  // the arm, the hub on the column, and the heater canopy
  const arm = solid(g), hub = solid(g), head = solid(g);
  put(hub, prism(P, front, rot(circ(5, 24), CX, CY, 0), rot(circ(4, 24), CX, CY, 0), TOP - 5, TOP + 1));
  const grille = mk("path", { class: "nf lo" }, head.g);
  const [ar, ai] = rings(0, -2.5, L - 8, 2.5, 2, 0.6), [hr, hi] = rings(L - 22, -13, L + 12, 13, 6, 1.6);

  const ang = spring(A0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw() {
    const a = ang.x;
    if (a === last) return;
    last = a;
    const r = rad(a), [hx, hy] = headAt(a);
    put(arm, prism(P, front, rot(ar, CX, CY, r), rot(ai, CX, CY, r), TOP - 4, TOP));
    put(head, prism(P, front, rot(hr, CX, CY, r), rot(hi, CX, CY, r), TOP - 14, TOP - 6));
    const gr = [-9, 0, 9].map((o) => {
      const p0 = rot([{ u: L - 18, v: o, nu: 0, nv: 0 }, { u: L + 8, v: o, nu: 0, nv: 0 }], CX, CY, r);
      return "M" + p0.map((q) => P(q.u, q.v, TOP - 6).map((n) => n.toFixed(2)).join(",")).join("L");
    });
    grille.setAttribute("d", gr.join(""));
    const cover = clamp(1 - Math.hypot(hx, hy) / 36, 0, 1), warm = cover >= 0.6;
    rim.setAttribute("class", warm ? "nf hi" : "nf lo");
    head.sil.classList.toggle("hi", !warm);
    read.textContent = over ? (28 + 9 * cover).toFixed(1) + "°C" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    over = t !== null;
    ang.t = over ? t : A0;
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], COT), dx = x - CX, dy = y - CY, r = Math.hypot(dx, dy);
      if (r > L + 50 || dx + dy < 4) return aim(null);
      aim(clamp((Math.atan2(dy, dx) * 180) / Math.PI, AMIN, AMAX));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "infantwarmer",
  means: "A radiant infant warmer: the heater canopy swings round its column toward the pointer, and over the cot the mattress rim lights up.",
  rules: [1, 3, 4, 8],
  range: [0.5, 1, 1.6],
  tour: [[298, 145], [206, 178], [110, 172], null],
  mount,
});
