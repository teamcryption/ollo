/**
 * Gallows telephone: Bell's first instrument, a wooden gallows (post and
 * beam) on a base, an electromagnet hanging from the beam over a drum whose
 * top is a stretched membrane, and a mouthpiece tube on the drum's side. The
 * pointer is the voice: along the base it sets the pitch, and the membrane's
 * rings rise and dip in the pattern of that tone. At rest the mouthpiece is
 * bright and the membrane sags a little. The slider is the loudness.
 *
 * The pattern: a continuous input (spring per ring) on the base's plane,
 * which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BASE = 8, DX = 6, DR = 18, DZ = 24, CZ0 = 42, CZ1 = 62, BEAM = 64, RR = [4, 8, 12, 15.5];
const REST = [-1.4, -1, -0.6, -0.2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let AMP = value * 4, over = null;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-40, -30, 0], [46, 30, 0], [46, -30, 0], [-40, 30, 0], [-36, 0, BEAM + 6], [14, 0, BEAM + 6], [48, 0, 24]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const at = (R, n, x, y) => circ(R, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const ringX = (x, cz, R, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, R * Math.cos(t), cz + R * Math.sin(t)); });

  block(-40, -30, 40, 30, 4, 1.6, 0, BASE);
  block(-36, -5, -27, 5, 2, 1, BASE, BEAM + 6);
  const drum = solid(g);
  put(drum, prism(P, front, at(DR, 48, DX, 0), at(DR - 1.4, 48, DX, 0), BASE, DZ));
  const rEl = RR.map(() => mk("path", { class: "nf lo" }, g));
  const stem = mk("path", { class: "nf lo" }, g);
  // the mouthpiece: a tube out of the drum's side, flaring at its mouth
  const mouth = solid(g);
  mouth.sil.setAttribute("d", poly(hull(ringX(DX + DR - 2, 16, 4.5).concat(ringX(42, 16, 4.5), ringX(46, 16, 7)))));
  mouth.cr.setAttribute("d", poly(ringX(46, 16, 5.8)));
  // the electromagnet hanging from the beam, its coil wound between two cheeks
  put(solid(g), prism(P, front, at(8, 32, DX, 0), at(7, 32, DX, 0), CZ0, CZ0 + 2));
  put(solid(g), prism(P, front, at(6.5, 32, DX, 0), at(5.5, 32, DX, 0), CZ0 + 2, CZ1 - 2));
  for (let z = CZ0 + 5; z < CZ1 - 3; z += 3.5) {
    const pts = ringAt(P, at(6.5, 32, DX, 0), z), keep = circ(1, 32).map((q) => front(q));
    mk("path", { class: "nf lo", d: pts.filter((_, i) => keep[i]).reduce((s, q, i) => s + (i ? "L" : "M") + q[0].toFixed(2) + "," + q[1].toFixed(2), "") }, g);
  }
  put(solid(g), prism(P, front, at(8, 32, DX, 0), at(7, 32, DX, 0), CZ1 - 2, CZ1));
  block(-36, -5, DX + 9, 5, 2, 1, BEAM, BEAM + 6);
  const sp = REST.map((r) => spring(r, { eps: 0.01 }));
  let drawn = "";

  function draw() {
    const key = sp.map((s) => s.x.toFixed(2)).join();
    if (key === drawn) return;
    drawn = key;
    RR.forEach((r, i) => rEl[i].setAttribute("d", poly(ringAt(P, at(r, 40, DX, 0), DZ + clamp(sp[i].x, -4, 4)))));
    stem.setAttribute("d", seg(P(DX, 0, DZ + clamp(sp[0].x, -4, 4)), P(DX, 0, CZ0)));
  }
  const B = register(stage, (dt) => { let m = false; for (const s of sp) if (stepS(s, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const hz = over == null ? 0 : Math.round(lerp2(120, 1200, (over + 40) / 80) / 10) * 10;
    const k = over == null ? 0 : 0.6 + ((over + 40) / 80) * 2.4;
    sp.forEach((s, i) => { s.t = over == null ? REST[i] : AMP * Math.cos((i + 0.5) * k) * (1 - i * 0.18); });
    drum.sil.classList.toggle("hi", over != null);
    mouth.sil.classList.toggle("hi", over == null);
    read.textContent = over == null ? "rest" : `${hz} Hz`;
    B.wake();
  }
  const lerp2 = (a, b, t) => a + (b - a) * clamp(t, 0, 1);

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BASE);
      over = x > -46 && x < 52 && y > -34 && y < 38 ? clamp(x, -40, 40) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { AMP = v * 4; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "gallowsphone",
  means: "Bell's gallows telephone: the membrane under the magnet ripples in the pattern of the tone the pointer sets.",
  rules: [1, 3, 4, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[160, 212], [224, 213], [270, 228], null],
  mount,
});
