/**
 * Ledger posting machine: a tall body at the back with a keyboard deck in
 * front of it, rows of keys on the deck, and on top the carriage: a platen
 * roller with a knob at each end and a ledger card standing in it. The
 * carriage slides along the body on its spring to the pointer's side, and the
 * read-out gives its travel. At rest the carriage is left a little off
 * centre, its platen bright. The slider is how quickly the carriage follows
 * (a stiffer or softer spring).
 *
 * The pattern: a continuous slide (terrain's spring, on one offset); the hit
 * is on the body's top plane, which never moves.
 */
const {
  Cam, facing, fillet, fit, hull, poly, prism, proj, rings, unproj, spring, stepS, clamp,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const BL = 92, BW = 30, BZ = 32, CY = 15, CZ = BZ + 8, RP = 6, X0 = 14, X1 = 78, SMAX = 26, REST = -9;
// a round lying along x: the points of its circle at x, in the y–z plane
const ringX = (P, x, r, n = 24) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, CY + r * Math.cos(t), CZ + r * Math.sin(t)); });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[0, 0, 0], [BL, 64, 0], [BL, 0, 0], [0, 64, 0], [X0 - SMAX - 6, CY, CZ + 28], [X1 + SMAX + 6, CY, CZ + 28], [X1 + SMAX + 6, CY, CZ - 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, BL, BW, 5, 2);
  put(solid(g), prism(P, front, br, bi, 0, BZ));
  // the rails the carriage runs on
  mk("path", { class: "nf lo", d: "M" + P(3, 6, BZ).join(",") + "L" + P(BL - 3, 6, BZ).join(",") + "M" + P(3, 24, BZ).join(",") + "L" + P(BL - 3, 24, BZ).join(",") }, g);
  const car = mk("g", {}, g);
  const [dr, di] = rings(8, BW - 2, BL - 8, 64, 5, 2);
  put(solid(g), prism(P, front, dr, di, 0, 12));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) place(flatDot(g, C, 1.6, "dot off"), P(20 + c * 8, 38 + r * 8, 12));
  const card = mk("path", { class: "" }, car), cardL = mk("path", { class: "nf lo" }, car);
  const knobL = mk("path", { class: "" }, car), platen = mk("path", { class: "sil" }, car);
  const end = mk("path", { class: "nf lo" }, car), knobR = mk("path", { class: "" }, car), knobE = mk("path", { class: "nf lo" }, car);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const s = sp.x;
    if (Math.abs(s - drawn) < 1e-3) return;
    drawn = s;
    const a = X0 + s, b = X1 + s;
    card.setAttribute("d", poly(fillet([P(a + 8, CY - 3, CZ), P(b - 8, CY - 3, CZ), P(b - 8, CY - 3, CZ + 26), P(a + 8, CY - 3, CZ + 26)], [2, 2, 2, 2])));
    let ln = "";
    for (let k = 0; k < 4; k++) ln += "M" + P(a + 13, CY - 3, CZ + 8 + k * 4.5).join(",") + "L" + P(b - 13, CY - 3, CZ + 8 + k * 4.5).join(",");
    cardL.setAttribute("d", ln);
    knobL.setAttribute("d", poly(hull(ringX(P, a - 5, 7.5).concat(ringX(P, a, 7.5)))));
    platen.setAttribute("d", poly(hull(ringX(P, a, RP).concat(ringX(P, b, RP)))));
    end.setAttribute("d", poly(ringX(P, b, RP - 1.2)));
    knobR.setAttribute("d", poly(hull(ringX(P, b, 7.5).concat(ringX(P, b + 5, 7.5)))));
    knobE.setAttribute("d", poly(ringX(P, b + 5, 6)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function slide(x) {
    sp.t = x == null ? REST : clamp(x - (X0 + X1) / 2, -SMAX, SMAX);
    platen.classList.toggle("hi", true);
    read.textContent = x == null ? "rest" : Math.round((sp.t + SMAX) / 2) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], BZ); slide(x > -40 && x < BL + 40 && y > -30 && y < 70 ? x : null); },
    leave: () => slide(null),
  }));
  bag.add(() => svg.replaceChildren());
  slide(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "postingmachine",
  means: "A ledger posting machine: its carriage slides along the body to the pointer's side, and the read-out gives the travel.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 160], [200, 165], [270, 169], null],
  mount,
});
