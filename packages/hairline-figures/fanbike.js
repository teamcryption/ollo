/**
 * Fan bike: an air bike, a big vaned fan wheel up front on its fork, two
 * long handle arms pivoting beside it, a saddle on its post and two foot
 * tubes on the floor. The pointer's place along the bike is how hard the
 * handles pump: the arms swing one forward, one back, and the fan turns
 * with them, geared up. At rest the arms stand slightly apart and the fan rim
 * is the bright mark. The slider is how quickly it follows.
 *
 * The pattern: a continuous pump (a spring on one angle) driving the fan's
 * angle; the hit is on the floor's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FX = 26, FZ = 26, RF = 20, FY = 7, PX = 11, PZ = 24, ARM = 34, REST = 7, GEAR = 9;
const ring = (cx, cz, R, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [cx + R * Math.cos(t), cz + R * Math.sin(t)]; });
const shrink = (pr, cx, cz, f) => pr.map(([x, z]) => [cx + (x - cx) * f, cz + (z - cz) * f]);
const slab = (P, pr, y0, y1, inner) => ({
  sil: poly(hull(pr.map(([x, z]) => P(x, y0, z)).concat(pr.map(([x, z]) => P(x, y1, z))))),
  crease: poly(inner.map(([x, z]) => P(x, y1, z))),
});

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  const ext = [[-41, -15, 0], [-41, 15, 0], [31, 15, 0], [FX + RF, 0, FZ], [FX, 0, FZ + RF], [-27, 0, 45]];
  for (const b of [-28, 30]) ext.push([PX - ARM * Math.sin(rad(b)), 10, PZ + ARM * Math.cos(rad(b))], [PX - ARM * Math.sin(rad(b)), -10, PZ + ARM * Math.cos(rad(b))]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const tube = (x0, x1) => { const [r, i] = rings(x0, -15, x1, 15, 2, 0.7); put(solid(g), prism(P, front, r, i, 0, 3)); };

  tube(-41, -34);
  const farArm = mk("path", { class: "nf sil" }, g);
  mk("path", { class: "nf sil", d: seg(P(FX, -FY - 1.5, 3), P(FX, -FY - 1.5, FZ)) }, g);
  mk("path", { class: "nf sil", d: seg(P(-37, 0, 3), P(-4, 0, 12)) + seg(P(-4, 0, 12), P(FX - 8, 0, FZ + 4)) + seg(P(-4, 0, 12), P(-19, 0, 41)) + seg(P(PX, 0, PZ), P(PX + 4, 0, PZ - 12)) }, g);
  { const [r, i] = rings(-27, -4, -12, 4, 2.5, 1); put(solid(g), prism(P, front, r, i, 41, 45)); }
  const pedals = mk("path", { class: "nf sil" }, g);
  tube(22, 30);
  // the fan: rim, inner rim and vanes on the near face
  const rim = ring(FX, FZ, RF), fan = solid(g);
  put(fan, slab(P, rim, -FY, FY, shrink(rim, FX, FZ, 0.88)));
  const vanes = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf lo", d: poly(ring(FX, FZ, 3, 16).map(([x, z]) => P(x, FY, z))) }, g);
  mk("path", { class: "nf sil", d: seg(P(FX, FY + 1.5, 3), P(FX, FY + 1.5, FZ)) }, g);
  const nearArm = mk("path", { class: "nf sil" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  const arm = (b, y) => {
    const s = Math.sin(rad(b)), c = Math.cos(rad(b)), tx = PX - ARM * s, tz = PZ + ARM * c;
    return seg(P(PX + 8 * s, y, PZ - 8 * c), P(tx, y, tz)) + seg(P(tx, y, tz), P(tx - 6 * c, y, tz - 6 * s - 2)) + seg(P(tx, y - 3, tz), P(tx, y + 3, tz));
  };

  function draw() {
    const b = sp.x;
    if (Math.abs(b - drawn) < 1e-3) return;
    drawn = b;
    farArm.setAttribute("d", arm(b, -10));
    nearArm.setAttribute("d", arm(-b, 10));
    const th = rad(b * GEAR);
    vanes.setAttribute("d", Array.from({ length: 10 }, (_, k) => {
      const a = th + (k / 10) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), c2 = Math.cos(a + 0.35), s2 = Math.sin(a + 0.35);
      return seg(P(FX + 3 * c, FY, FZ + 3 * s), P(FX + RF * 0.86 * c2, FY, FZ + RF * 0.86 * s2));
    }).join(""));
    const pa = th / 3, pc = 7 * Math.cos(pa), ps = 7 * Math.sin(pa);
    pedals.setAttribute("d", seg(P(-4, 4, 12), P(-4 + pc, 4, 12 + ps)) + seg(P(-4 + pc, 4, 12 + ps), P(-4 + pc, 8, 12 + ps)) + seg(P(-4, 4, 12), P(-4 - pc, 4, 12 - ps)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const t = over ? clamp(over[0] * 0.55, -26, 26) : REST;
    sp.t = t;
    fan.sil.classList.toggle("hi", !over);
    farArm.setAttribute("class", over ? "nf hi" : "nf sil");
    nearArm.setAttribute("class", over ? "nf hi" : "nf sil");
    read.textContent = over ? Math.round(60 + t * 2) + "rpm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < -70 || x > 75 || Math.abs(y) > 50 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "fanbike",
  means: "An air bike: the handle arms pump as the pointer moves along it, and the vaned fan turns with them; the read-out gives rpm.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 180], [230, 220], [280, 246], null],
  mount,
});
