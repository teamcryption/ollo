/**
 * Puttu tube: a steel puttu tube lying in two saddles, ribbed at both ends,
 * a plunger rod with a round knob out of its back. The pointer's place along
 * the tube is where the puttu's tip goes: the plunger slides in and the
 * steamed puttu, banded with its coconut layers, pushes out of the mouth to
 * meet it, bright. At rest a short length stands out of the mouth. The
 * slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous value on a spring, read from a fixed plane
 * through the tube's axis.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XB = -40, XM = 30, CZ = 22, R = 13, RP = 10, E0 = 4, E1 = 44, REST = 13, BACK = 46;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.65);
  fit(C, [[XB - BACK - 4, 0, CZ + 8], [XM + E1, 0, CZ + RP], [XB, 12, 0], [XM, -12, CZ + R], [XM + E1, 0, CZ - RP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // a ring round the x axis; vis keeps the half that faces the camera
  const ringX = (x, r, n = 32) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { p: P(x, r * Math.cos(a), CZ + r * Math.sin(a)), f: 0.61 * Math.cos(a) + 0.5 * Math.sin(a) }; });
  const pts = (rg) => rg.map((q) => q.p);
  const half = (x, r) => { const rg = ringX(x, r, 48); const i0 = rg.findIndex((q, i) => q.f > 0 && rg[(i + 47) % 48].f <= 0); const out = []; for (let k = 0; k < 48; k++) { const q = rg[(i0 + k) % 48]; if (q.f > 0) out.push(q.p); else break; } return out; };

  // the plunger, behind everything: knob and rod
  const knob = mk("path", { class: "sil" }, g), knobFace = mk("path", { class: "nf lo" }, g), rod = mk("path", { class: "sil" }, g);
  for (const x of [XB + 12, XM - 12]) { const [a, b] = rings(x - 5, -11, x + 5, 11, 2, 0.8); put(solid(g), prism(P, front, a, b, 0, CZ - 6)); }
  const tube = mk("path", { class: "sil" }, g);
  tube.setAttribute("d", poly(hull(pts(ringX(XB, R)).concat(pts(ringX(XM, R))))));
  mk("path", { class: "nf lo", d: poly(pts(ringX(XM, R))) + open(half(XB + 5, R)) + open(half(XB + 8, R)) + open(half(XM - 5, R)) + open(half(XM - 8, R)) }, g);
  const putt = mk("path", { class: "hi" }, g), bands = mk("path", { class: "nf lo" }, g);
  const e = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const v = Math.round(e.x * 20) / 20;
    if (v === last) return;
    last = v;
    const tip = XM + v, xk = XB - (BACK - v);
    knob.setAttribute("d", poly(hull(pts(ringX(xk - 4, 8)).concat(pts(ringX(xk, 8))))));
    knobFace.setAttribute("d", poly(pts(ringX(xk, 6))));
    rod.setAttribute("d", poly(hull(pts(ringX(xk, 3)).concat(pts(ringX(XB, 3))))));
    putt.setAttribute("d", poly(hull(pts(ringX(XM, RP)).concat(pts(ringX(tip, RP))))));
    let d = poly(pts(ringX(tip, RP)));
    for (let x = tip - 7; x > XM + 1.5; x -= 7) d += open(half(x, RP));
    bands.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(e, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(v) {
    e.t = v ?? REST;
    read.textContent = v == null ? "rest" : Math.round(v / 3) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, CZ);
      if (x < XB - BACK || x > XM + E1 + 14 || Math.abs(y) > 34) aim(null);
      else aim(Math.round(clamp(x - XM, E0, E1)));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { e.k = 100 * v; e.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "puttu",
  means: "A puttu tube: the plunger slides in and the steamed puttu pushes out of the mouth to meet the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[250, 189], [300, 214], [346, 237], null],
  mount,
});
