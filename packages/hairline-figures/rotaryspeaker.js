/**
 * Rotary speaker: a cabinet with louvres on its face and a vent on its side,
 * and on its top a horn rotor, two flared horns back to back on a hub. As the
 * pointer nears, the rotor spins up and turns further on a spring. At rest it
 * stands askew, its horns bright. The slider is the top speed.
 *
 * The pattern: one object answering how near the pointer is (spring); the
 * hit is the rest pose's screen centre, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, circ,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const ZC = 56, ZR = 70, REST = -0.55, L = 26;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-30, -26, 0], [30, 26, 0], [30, -26, 0], [-30, 26, 0], [L + 2, L + 2, ZR + 9], [-L - 2, -L - 2, ZR + 9], [0, 0, ZR + 12]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [cr, ci] = rings(-28, -24, 28, 24, 4, 1.4);
  put(solid(g), prism(P, front, cr, ci, 0, ZC));
  // louvres on the near +y face, a round vent on the +x face
  const lv = [];
  for (let k = 0; k < 5; k++) lv.push(seg(P(-18, 24, 22 + k * 6), P(18, 24, 22 + k * 6)));
  mk("path", { class: "nf lo", d: lv.join("") }, g);
  mk("path", { class: "nf lo", d: poly(Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(28, 6 * Math.cos(t), 18 + 7 * Math.sin(t)); })) }, g);
  // the rotor: shaft, then far horn, hub, near horn
  mk("path", { class: "nf sil", d: seg(P(0, 0, ZC), P(0, 0, ZR)) }, g);
  const hornA = mk("path", { class: "hi" }, g), mouthA = mk("path", { class: "nf lo" }, g);
  const hub = solid(g);
  put(hub, prism(P, front, circ(5, 24), circ(4, 24), ZR - 5, ZR + 5));
  const hornB = mk("path", { class: "hi" }, g), mouthB = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST);
  let last = NaN;
  function horn(a, s) {
    const d = [Math.cos(a) * s, Math.sin(a) * s], w = [-d[1], d[0]];
    const ring = (o, r) => Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2, c = r * Math.cos(t), z = r * Math.sin(t) * 0.8;
      return P(d[0] * o + w[0] * c, d[1] * o + w[1] * c, ZR + z);
    });
    const m = ring(L, 8);
    return [poly(hull(ring(4, 2.5).concat(ring(L - 8, 3.2), m))), poly(m)];
  }
  function draw() {
    const a = Math.round(sp.x * 1000) / 1000;
    if (a === last) return;
    last = a;
    const s = Math.cos(a) + Math.sin(a) > 0 ? 1 : -1;
    const far = horn(a, -s), near = horn(a, s);
    hornA.setAttribute("d", far[0]); mouthA.setAttribute("d", far[1]);
    hornB.setAttribute("d", near[0]); mouthB.setAttribute("d", near[1]);
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const Q = P(0, 0, 40);
  function aim(pt) {
    const d = pt ? Math.hypot(pt[0] - Q[0], pt[1] - Q[1]) : Infinity, on = d < 180;
    const f = on ? 1 - clamp((d - 20) / 150, 0, 1) : 0;
    sp.t = REST + f * Math.PI * 2.5;
    read.textContent = on ? Math.round(f * top) + " rpm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "rotaryspeaker",
  means: "A rotary speaker cabinet: as the pointer nears, the horn rotor on top spins up and turns further round.",
  rules: [1, 3, 5, 8],
  range: [200, 400, 700],
  tour: [[200, 86], [200, 169], [200, 211], null],
  mount,
});
