/**
 * Percolator: a stovetop coffee pot, tapered body on a foot, a handle on one
 * side and a beak spout on the other, a lid with a glass knob on top. The
 * pointer is the heat: the nearer it comes, the higher the coffee bubbles up
 * inside the glass knob. At rest the knob holds a low level, and that level is
 * the bright mark. The slider is how far the heat reaches.
 *
 * The pattern: a continuous falloff (terrain's spring, on one level); the hit
 * is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, open, poly, prism, proj, ringAt, run, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const R = 22, H = 56, RK = 9, KZ = H + 4, KH = 16, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 110 * value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-R - 3, -R - 3, 0], [R + 3, R + 3, 0], [0, 0, KZ + KH + 1], [-R - 14, R + 14, H - 6], [R + 16, -R - 16, H - 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const s2 = Math.SQRT1_2;
  // the handle: a loop out to the left (-x +y), drawn before the body
  const hp = [];
  for (let i = 0; i <= 20; i++) { const th = Math.PI / 2 - (i / 20) * Math.PI; hp.push([R - 3 + 14 * Math.cos(th) + (1 - i / 20) * 1, 36 + 20 * Math.sin(th)]); }
  mk("path", { class: "nf sil", d: open(hp.map(([r, z]) => P(-r * s2, r * s2, z))) }, g);
  // the spout: a beak out to the right (+x -y)
  const sp = [[R - 3, H - 22], [R + 15, H - 2], [R - 3, H - 12]];
  mk("path", { class: "sil", d: poly(fillet(sp.map(([r, z]) => P(r * s2, -r * s2, z)), [2, 1.5, 2])) }, g);
  // foot and tapered body
  put(solid(g), prism(P, front, circ(R + 3, 56), circ(R + 1.6, 56), 0, 3));
  const body = solid(g);
  put(body, {
    sil: poly(hull(ringAt(P, circ(R + 1, 56), 3).concat(ringAt(P, circ(R - 4, 56), H)))),
    crease: open(ringAt(P, run(circ(R - 5.4, 56), front), H)),
  });
  // lid and the glass knob
  put(solid(g), prism(P, front, circ(R - 6, 48), circ(R - 7.2, 48), H, KZ));
  const knob = solid(g);
  put(knob, prism(P, front, circ(RK, 36), circ(RK - 1, 36), KZ, KZ + KH));
  const level = mk("path", { class: "nf hi" }, g);
  const bub = [0, 1, 2].map((i) => ({ el: mk("circle", { class: "dot m", r: 0.9 }, g), a: i * 2.1 + 0.4, r: 2.6 + i * 0.8 }));

  const lv = spring(REST);
  let drawn = NaN;
  function draw() {
    const v = lv.x;
    if (Math.abs(v - drawn) < 1e-4) return;
    drawn = v;
    const z = KZ + 0.8 + v * (KH - 1.6);
    level.setAttribute("d", poly(ringAt(P, circ(RK - 1.2, 36), z)));
    bub.forEach((b, i) => place(b.el, P(b.r * Math.cos(b.a), b.r * Math.sin(b.a), Math.min(KZ + KH - 1, z + 1.4 + i * v * 2.2))));
  }

  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    lv.t = over === null ? REST : clamp(REST + 0.65 * clamp(1 - over / reach, 0, 1), REST, 0.95);
    read.textContent = over === null ? "rest" : Math.round(lv.t * 100) + "%";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
      over = d > 150 ? null : d;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { reach = 110 * v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "percolator",
  means: "A stovetop percolator: as the pointer nears, coffee bubbles up higher inside the glass knob on its lid.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[197, 253], [150, 235], [250, 235], null],
  mount,
});
