/**
 * Loose coupler: a crystal-set tuner, a big wound primary coil held by an end
 * board, and a smaller secondary coil on two rails that slides in and out of
 * it, carried by its own board. The pointer pulls the secondary: along the
 * base it slides out of the primary, the coupling loosening. At rest it sits
 * a little way out and the primary's open mouth is bright. The slider is the
 * travel.
 *
 * The pattern: a continuous input (one spring) on the base's plane, which
 * never moves; only the secondary's part outside the primary is drawn.
 */
const {
  Cam, clamp, fit, hull, open, poly, prism, proj, facing, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BASE = 6, AZ = 28, R1 = 18, X0 = -46, X1 = 8, R2 = 12, LEN = 40, REST = -14, RY = 19, RZ = 11;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let TRAV = value * 30, over = null;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-60, -24, 0], [74, 24, 0], [74, -24, 0], [-60, 24, 0], [-56, 0, 50], [X0, 0, AZ + R1], [70, 0, 44]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const ringX = (x, R, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, R * Math.cos(t), AZ + R * Math.sin(t)); });
  const arcX = (x, R) => { const pts = []; for (let d = -48; d <= 126; d += 10) { const t = (d * Math.PI) / 180; pts.push(P(x, R * Math.cos(t), AZ + R * Math.sin(t))); } return open(pts); };

  block(-60, -24, 74, 24, 4, 1.6, 0, BASE);
  mk("path", { class: "nf lo", d: seg(P(X1, -RY, RZ), P(74, -RY, RZ)) }, g);
  block(-56, -22, X0, 22, 3, 1.2, BASE, 50);
  // the primary: a wound tube, open at its near end
  const prim = solid(g);
  prim.sil.setAttribute("d", poly(hull(ringX(X0, R1).concat(ringX(X1, R1)))));
  prim.cr.setAttribute("d", poly(ringX(X1, R1 - 2)));
  let wind = "";
  for (let x = X0 + 3; x < X1 - 1; x += 3) wind += arcX(x, R1);
  mk("path", { class: "nf lo", d: wind }, g);
  const mouth = mk("path", { class: "nf sil", d: poly(ringX(X1, R1)) }, g);
  // the slider bar along the primary's top, and its contact
  block(X0 + 2, -1.5, X1 - 4, 1.5, 1, 0.5, AZ + R1, AZ + R1 + 3);
  block(-22, -3, -16, 3, 1.5, 0.7, AZ + R1 + 3, AZ + R1 + 7);
  // the secondary, drawn from the primary's mouth out, then the near rail and its board
  const sec = solid(g), secW = mk("path", { class: "nf lo" }, g), rail = mk("path", { class: "nf lo" }, g), board = solid(g), rail2 = mk("path", { class: "nf lo" }, g);
  const knob = solid(g);
  const sp = spring(REST);
  let drawn = NaN;

  function draw() {
    const s = clamp(sp.x, -30, 30);
    if (s === drawn) return;
    drawn = s;
    const e = s + LEN, a = Math.max(X1, s);
    sec.sil.setAttribute("d", poly(hull(ringX(a, R2).concat(ringX(e, R2)))));
    sec.cr.setAttribute("d", poly(ringX(e, R2 - 1.4)));
    let w = "";
    for (let x = a + 2.5; x < e - 1; x += 2.5) w += arcX(x, R2);
    secW.setAttribute("d", w);
    rail.setAttribute("d", seg(P(X1, RY, RZ), P(e, RY, RZ)));
    const [o, i] = rings(e, -16, e + 4, 16, 1.5, 0.8);
    put(board, prism(P, front, o, i, BASE, AZ + 14));
    rail2.setAttribute("d", seg(P(e + 4, RY, RZ), P(74, RY, RZ)));
    const [ko, ki] = rings(e + 4, -3, e + 8, 3, 1.5, 0.7);
    put(knob, prism(P, front, ko, ki, AZ - 3, AZ + 3));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const f = over == null ? 0 : (over + 60) / 134;
    sp.t = over == null ? REST : -26 + f * TRAV;
    mouth.classList.toggle("hi", over == null);
    sec.sil.classList.toggle("hi", over != null);
    read.textContent = over == null ? "rest" : `${Math.round((sp.t + 26) * 0.25)} cm`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BASE);
      over = x > -64 && x < 78 && y > -28 && y < 34 ? clamp(x, -60, 74) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { TRAV = v * 30; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "loosecoupler",
  means: "A loose coupler tuner: the small secondary coil slides out of the big primary as the pointer moves along.",
  rules: [1, 3, 4, 5, 8],
  range: [0.5, 1, 1.25],
  tour: [[180, 185], [228, 200], [262, 216], null],
  mount,
});
