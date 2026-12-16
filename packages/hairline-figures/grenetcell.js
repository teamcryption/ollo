/**
 * Grenet cell: a round-bellied glass bottle on a wooden foot, a cap with two
 * binding posts, two carbon plates hanging inside, and between them a zinc
 * plate on a sliding rod with a knob. The glass is clear, so its insides
 * show. The pointer's height is how far the rod goes down: the zinc plate
 * lowers into the acid and the read-out gives the volts. At rest the zinc
 * hangs just above the acid, whose surface is bright. The slider is how
 * quickly the rod follows.
 *
 * The pattern: a continuous depth (a spring), read from the pointer's screen
 * height against the bottle's rest pose, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RS = 26, ZC = 26, RN = 9, ZN = 64, ACID = 34, UP = 36, DOWN = 10, ZH = 22, ROD = 40;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const U = [Math.SQRT1_2, -Math.SQRT1_2], D = [Math.SQRT1_2, Math.SQRT1_2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-32, -32, -5], [32, 32, -5], [32, -32, 0], [-32, 32, 0], [0, 0, UP + ZH + ROD + 3]], 200, 166);
  const P = proj(C), front = facing(C), S = C.S;
  const circle = (c, r, n = 40) => { const o = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; o.push([c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]); } return o; };
  const plate = (off, w, z0, z1) => {
    const q = (s, z) => P(U[0] * s + D[0] * off, U[1] * s + D[1] * off, z);
    return poly(fillet([q(-w / 2, z0), q(w / 2, z0), q(w / 2, z1), q(-w / 2, z1)], [1.2, 1.2, 1.2, 1.2].map((r) => r * S)));
  };
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, 30, 56), disc(0, 0, 28, 56), -5, 0));
  for (const off of [-4.5, 4.5]) mk("path", { class: "nf lo", d: plate(off, 13, 12, ZN - 3) }, g);
  const ra = Math.sqrt(RS * RS - (ACID - ZC) ** 2);
  const acid = mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, ra, 48), ACID)) }, g);
  const zg = mk("g", {}, g);
  const zinc = mk("path", { class: "nf" }, zg), rodLo = mk("path", { class: "nf" }, zg);
  mk("path", { class: "nf sil", d: poly(hull(circle(P(0, 0, ZC), RS * S, 64).concat(ringAt(P, disc(0, 0, RN, 32), ZN)))) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, RN, 32), ZN - 1.5)) }, g);
  put(solid(g), prism(P, front, disc(0, 0, RN + 2.5, 40), disc(0, 0, RN + 1.2, 40), ZN, ZN + 5));
  for (const s of [-6.5, 6.5]) {
    const x = U[0] * s, y = U[1] * s;
    put(solid(g), prism(P, front, disc(x, y, 1.3, 14), null, ZN + 5, ZN + 10));
    put(solid(g), prism(P, front, disc(x, y, 2.4, 18), disc(x, y, 1.6, 18), ZN + 9, ZN + 11.5));
  }
  const rg = mk("g", {}, g);
  const rodHi = mk("path", {}, rg), knob = mk("path", {}, rg);
  const sp = spring(ACID + 1.5, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const rod = (z0, z1) => poly(hull(ringAt(P, disc(0, 0, 1.1, 14), z0).concat(ringAt(P, disc(0, 0, 1.1, 14), z1))));

  function draw() {
    const zz = sp.x;
    if (Math.abs(zz - last) < 1e-3) return;
    last = zz;
    zinc.setAttribute("d", plate(0, 9, zz, zz + ZH));
    rodLo.setAttribute("d", rod(zz + ZH, ZN));
    rodHi.setAttribute("d", rod(ZN + 5, zz + ZH + ROD));
    knob.setAttribute("d", poly(circle(P(0, 0, zz + ZH + ROD + 1.5), 2.8 * S, 24)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const yTop = P(0, 0, ZN + 20)[1], yBot = P(0, 0, 6)[1], cx = P(0, 0, 0)[0];
  function set(t) {
    const on = t !== null;
    sp.t = on ? lerp(UP, DOWN, t) : ACID + 1.5;
    acid.classList.toggle("hi", !on);
    for (const el of [zinc, rodLo, rodHi, knob]) el.classList.toggle("hi", on);
    const v = on ? 2 * clamp((ACID - sp.t) / (ACID - DOWN), 0, 1) : 0;
    read.textContent = on ? v.toFixed(1) + " V" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => set(Math.abs(p[0] - cx) > 34 * S || p[1] < yTop - 30 || p[1] > yBot + 20 ? null : clamp((p[1] - yTop) / (yBot - yTop), 0, 1)),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "grenetcell",
  means: "A Grenet bottle battery: the zinc plate on its rod lowers into the acid as far as the pointer, and the volts rise.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 120], [200, 230], [200, 170], null],
  mount,
});
