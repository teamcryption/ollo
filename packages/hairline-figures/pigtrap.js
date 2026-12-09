/**
 * Pig launcher: a pipeline pig launcher, a barrel on two saddles reducing to
 * the line pipe at its far end, with a hinged quick-opening door at its near
 * end and a cupped pig inside. The pointer moving along the barrel is the
 * launch: the door swings open on its hinge, then the pig slides out. At rest
 * the door stands ajar and is bright; once the pig shows, it takes the
 * bright. The slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value along a line (a spring); the hit is on
 * the barrel axis's plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, poly, proj, rings, prism, facing, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 26, R = 12, XM = 34, HY = -14, DMAX = 105, T0 = 0.12;
const rad = (d) => (d * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-74, -8, ZC + 8], [-40, -14, 0], [30, 14, 0], [XM + 40, 9, ZC], [XM + 30, -16, ZC + 14], [-40, 0, ZC + 13], [XM + 4, 14, ZC + 15]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ringX = (x, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(x, r * Math.cos(t), ZC + r * Math.sin(t)); });
  const cyl = (parts, cls) => mk("path", { class: cls, d: poly(hull(parts.flatMap(([x, r]) => ringX(x, r)))) }, g);

  for (const x of [-26, 14]) { const [a, b] = rings(x - 4, -10, x + 4, 10, 2, 1); put(solid(g), prism(P, front, a, b, 0, ZC - 6)); }
  cyl([[-74, 6], [-54, 6]], "sil");
  cyl([[-54, 6], [-42, R]], "sil");
  cyl([[-42, R], [XM - 4, R]], "sil");
  cyl([[XM - 4, R + 3], [XM, R + 3]], "sil");
  const bore = mk("path", { class: "nf lo", d: poly(ringX(XM, R - 2)) }, g);
  mk("path", { class: "nf", d: poly(hull(Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return [P(XM + 1.6 * Math.cos(t), HY + 1.6 * Math.sin(t), ZC - 7), P(XM + 1.6 * Math.cos(t), HY + 1.6 * Math.sin(t), ZC + 7)]; }).flat())) }, g);
  const door = mk("path", { class: "sil" }, g), face = mk("path", { class: "nf lo" }, g);
  const pig = mk("path", { class: "sil" }, g), cup = mk("path", { class: "nf lo" }, g);

  const sp = spring(T0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;

  function draw(t) {
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const th = rad(8 + (DMAX - 8) * clamp(t / 0.5, 0, 1)), w = [Math.sin(th), Math.cos(th)], n = [Math.cos(th), -Math.sin(th)];
    // the door: a disc hung from the hinge, its centre R + 2 along w, 3 thick along n
    const dring = (off, r) => Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2, s = (R + 2) + r * Math.cos(a);
      return P(XM + w[0] * s + n[0] * off, HY + w[1] * s + n[1] * off, ZC + r * Math.sin(a));
    });
    door.setAttribute("d", poly(hull(dring(0, R + 2).concat(dring(3, R + 2)))));
    face.setAttribute("d", poly(dring(n[0] + n[1] > 0 ? 3 : 0, R - 1)));
    // the pig: 24 long, slides out once the door is past square; only what is past the mouth shows
    const nose = XM - 2 + 40 * clamp((t - 0.45) / 0.55, 0, 1), tail = Math.max(XM, nose - 24);
    if (nose - 1 > XM) {
      pig.setAttribute("d", poly(hull(ringX(tail, 9).concat(ringX(Math.max(tail, nose - 4), 9), ringX(nose, 5)))));
      cup.setAttribute("d", nose - 14 > XM ? poly(ringX(nose - 14, 9.6)) : "");
    } else { pig.setAttribute("d", ""); cup.setAttribute("d", ""); }
    const out = nose - 1 > XM;
    door.classList.toggle("hi", !out);
    pig.classList.toggle("hi", out);
    read.textContent = over ? "door " + Math.round((th * 180) / Math.PI) + "°" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZC);
      over = Math.abs(y) < 60 && x > -100 && x < 110;
      sp.t = over ? clamp((x + 60) / (XM + 40 + 60), 0, 1) : T0;
      drawn = NaN; B.wake();
    },
    leave: () => { over = false; sp.t = T0; drawn = NaN; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(sp.x);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pigtrap",
  means: "A pipeline pig launcher: moving along the barrel swings its end door open, and then the pig slides out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[133, 136], [223, 181], [296, 217], null],
  mount,
});
