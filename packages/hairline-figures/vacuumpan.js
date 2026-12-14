/**
 * Vacuum pan: a tall boiling vessel on a skirt, a conical bottom, a domed
 * top with a save-all and vapour stack, and a long sight glass down the front
 * of its body. The pointer's height is the strike: the massecuite level rises
 * in the sight glass toward it, its surface the bright line and the massecuite
 * shown by dim courses under it. At rest the pan is part-filled. The slider is
 * how quickly the level follows (a stiffer or softer spring).
 *
 * The pattern: a continuous value from the pointer's screen height against the
 * rest pose's fixed marks (spotlights' spring, on one number).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 30, Z0 = 24, Z1 = 92, G0 = 30, G1 = 86, REST = 0.22;
const A0 = Math.PI / 4, DA = 0.55;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [0, 0, Z1 + 46]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(17, 40), circ(15.5, 40), 0, 9));
  const cone = solid(g);
  put(cone, { sil: poly(hull(ringAt(P, circ(10, 40), 8).concat(ringAt(P, circ(R, 48), Z0)))), crease: "" });
  put(solid(g), prism(P, front, circ(R, 56), null, Z0, Z1));
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(R + 0.01, 56), front), Z0 + 4)) }, g);
  const pts = [];
  for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); pts.push(...ringAt(P, circ(R * Math.cos(t) + 0.01, 40), Z1 + 16 * Math.sin(t))); }
  mk("path", { class: "sil", d: poly(hull(pts)) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(R - 1, 56), front), Z1 + 1)) }, g);
  put(solid(g), prism(P, front, circ(6, 24), null, Z1 + 14, Z1 + 26));
  put(solid(g), prism(P, front, circ(12, 32), circ(10.5, 32), Z1 + 26, Z1 + 38));
  put(solid(g), prism(P, front, circ(4.5, 24), circ(3.2, 24), Z1 + 38, Z1 + 46));
  // the sight glass: a rounded slot on the front of the body
  const on = (a, z, r = R + 0.3) => P(r * Math.cos(a), r * Math.sin(a), z);
  const slot = [];
  for (let i = 0; i <= 8; i++) slot.push(on(A0 - DA + (2 * DA * i) / 8, G1 - 3 * Math.sin((Math.PI * i) / 8)));
  for (let i = 0; i <= 8; i++) slot.push(on(A0 + DA - (2 * DA * i) / 8, G0 + 3 * Math.sin((Math.PI * i) / 8)));
  mk("path", { d: poly(slot) }, g);
  const courses = mk("path", { class: "nf lo" }, g), level = mk("path", { class: "nf hi" }, g);
  const arc = (z, w, q = 0) => { const a = []; for (let i = 0; i <= 16; i++) a.push(on(A0 - DA * w + (2 * DA * w * i) / 16, z + q * (i % 2 ? 0.9 : -0.9))); return a; };

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw(v) {
    const r = Math.round(v * 1000) / 1000;
    if (r === last) return;
    last = r;
    const zl = G0 + 3 + (G1 - G0 - 6) * v;
    level.setAttribute("d", open(arc(zl, 0.86)));
    let d = "";
    for (let z = zl - 4; z > G0 + 2; z -= 2.6) d += open(arc(z, 0.8, 1));
    courses.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const y0 = P(0, 0, G0)[1], y1 = P(0, 0, G1)[1], xc = P(0, 0, 0)[0];
  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(over * 100) + "%";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = Math.abs(sx - xc) > 150 ? null : clamp((y0 - sy) / (y0 - y1), 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "vacuumpan",
  means: "A vacuum pan with a long sight glass: the massecuite level rises in the glass toward the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 144], [200, 240], [200, 80], null],
  mount,
});
