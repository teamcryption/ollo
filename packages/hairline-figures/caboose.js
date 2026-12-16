/**
 * Caboose: the last car of a freight train, a long body with a cupola on its
 * roof, riding on two trucks, with an open platform at its rear end where a
 * brake wheel stands on its staff. The pointer is where the brakeman turns:
 * the wheel swivels on a spring to point its handle at it. At rest the
 * handle sits a third of the way round, the wheel's rim bright.
 *
 * The pattern: a continuous aim (a spring on an angle); the hit is on the
 * fixed plane of the wheel, which never moves.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS, rad,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const WX = 50, WY = -3, WZ = 38, WR = 10, REST = rad(120), RZ = 30;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function wheel(P, x, y, r) {
  const face = (o, rr) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(x + Math.cos(t) * rr, y + o, r + Math.sin(t) * rr); });
  const s = y > 0 ? 1 : -1;
  return { sil: poly(hull(face(s, r).concat(face(-s, r)))), crease: poly(face(s, r * 0.4)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-50, -14, 0], [58, 14, 0], [-50, 14, 0], [58, -14, 0], [-10, -12, 60], [12, 12, 60], [WX + WR, WY, WZ], [WX - WR, WY, WZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "nf dash", d: seg(P(-68, -12, 0), P(76, -12, 0)) + seg(P(-68, 12, 0), P(76, 12, 0)) }, g);
  const AX = [-38, -24, 24, 38];
  for (const x of AX) put(solid(g), wheel(P, x, -13, 7));
  put(solid(g), prism(P, front, ...rings(-44, -11, -18, 11, 3, 1), 4, 12));
  put(solid(g), prism(P, front, ...rings(18, -11, 44, 11, 3, 1), 4, 12));
  for (const x of AX) put(solid(g), wheel(P, x, 13, 7));
  put(solid(g), prism(P, front, ...rings(-48, -14, 58, 14, 2.5, 1), 12, 15));
  put(solid(g), prism(P, front, ...rings(-40, -12, 40, 12, 3, 1.2), 15, 44));
  const rect = (pts) => poly(pts.map((q) => P(...q)));
  mk("path", { class: "nf lo", d: rect([[-30, 12, 28], [-20, 12, 28], [-20, 12, 37], [-30, 12, 37]]) + rect([[20, 12, 28], [30, 12, 28], [30, 12, 37], [20, 12, 37]]) + rect([[40, -5, 16], [40, 5, 16], [40, 5, 37], [40, -5, 37]]) }, g);
  put(solid(g), prism(P, front, ...rings(-43, -14.5, 43, 14.5, 3, 1), 44, 46.5));
  put(solid(g), prism(P, front, ...rings(-10, -10, 10, 10, 2, 1), 46.5, 57));
  mk("path", { class: "nf lo", d: rect([[10, -6, 49], [10, 6, 49], [10, 6, 54], [10, -6, 54]]) }, g);
  put(solid(g), prism(P, front, ...rings(-12.5, -12.5, 12.5, 12.5, 2, 1), 57, 59));
  // the platform rail: its far side before the staff, its near sides after
  mk("path", { class: "nf sil", d: seg(P(41, -13, RZ), P(56, -13, RZ)) + seg(P(56, -13, 15), P(56, -13, RZ)) + seg(P(48, -13, 15), P(48, -13, RZ)) }, g);
  mk("path", { class: "nf sil", d: seg(P(WX, WY, 15), P(WX, WY, WZ)) }, g);
  const rim = mk("path", { class: "nf sil hi" }, g), spokes = mk("path", { class: "nf lo" }, g);
  const knob = flatDot(g, C, 1.3, "dot");
  mk("path", { class: "nf sil", d: seg(P(56, -13, RZ), P(56, 13, RZ)) + seg(P(56, 13, RZ), P(41, 13, RZ)) + seg(P(56, 13, 15), P(56, 13, RZ)) + seg(P(48, 13, 15), P(48, 13, RZ)) + seg(P(56, 0, 15), P(56, 0, RZ)) }, g);
  rim.setAttribute("d", poly(Array.from({ length: 32 }, (_, i) => { const t = (i / 32) * Math.PI * 2; return P(WX + WR * Math.cos(t), WY + WR * Math.sin(t), WZ); })));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    let d = "";
    for (let k = 0; k < 5; k++) { const b = a + (k / 5) * Math.PI * 2; d += seg(P(WX, WY, WZ), P(WX + WR * Math.cos(b), WY + WR * Math.sin(b), WZ)); }
    spokes.setAttribute("d", d);
    place(knob, P(WX + WR * Math.cos(a), WY + WR * Math.sin(a), WZ + 1.5));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(target) {
    sp.t = sp.t + wrap(target - sp.t);
    const turns = ((sp.t / (Math.PI * 2)) % 1 + 1) % 1;
    read.textContent = over ? turns.toFixed(2) + "t" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [gx, gy] = unproj(C, p[0], p[1], 0), [x, y] = unproj(C, p[0], p[1], WZ);
      over = Math.hypot(gx, gy) < 140;
      aim(!over ? REST : Math.hypot(x - WX, y - WY) < 2 ? sp.t : Math.atan2(y - WY, x - WX));
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(REST);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "caboose",
  means: "A caboose with a cupola and a rear platform: its brake wheel turns to point its handle at the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[292, 176], [250, 150], [306, 238], null],
  mount,
});
