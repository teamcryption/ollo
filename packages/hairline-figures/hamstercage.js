/**
 * Hamster cage: a deep base tray with a wire cage over it, a running wheel on
 * its stand, a food bowl, a deck at one end and a tube climbing to the deck.
 * The pointer's place along the cage sets how fast the wheel is run: the
 * wheel spins up to it on a spring and settles. At rest the wheel stands
 * still, bright. The slider is how many turns a full sweep gives.
 */
const {
  Cam, circ, clamp, lerp, tdone, tset, tval, tween, facing, fit, hull, open, poly, prism, proj, ringAt, rrect, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 84, Y1 = 46, ZB = 9, ZT = 52, WX = 30, WY = 22, WZ = 29, WR = 17, WW = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let turns = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[0, 0, 0], [X1, Y1, 0], [X1, 0, 0], [0, Y1, 0], [0, 0, ZT], [X1, 0, ZT], [0, Y1, ZT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(0, 0, X1, Y1, 0, ZB, 6, 1.6);
  const bars = (pts) => pts.map(([a, b]) => seg(P(...a), P(...b))).join("");
  const far = [];
  for (let x = 8; x < X1 - 2; x += 7) far.push([[x, 2, ZB], [x, 2, ZT]]);
  for (let y = 8; y < Y1 - 2; y += 7) far.push([[2, y, ZB], [2, y, ZT]]);
  mk("path", { class: "nf lo", d: bars(far) }, g);
  // contents, far to near: deck and tube, bowl, wheel
  box(56, 4, X1 - 3, 30, ZB, 31, 1.5, 0.8).sil.setAttribute("class", "sil");
  box(56, 4, X1 - 3, 30, 31, 33.5, 1.5, 0.8);
  const tube = box(70, 31, 80, 41, ZB, 37, 5, 1.4);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(71.6, 32.6, 78.4, 39.4, 3.4, 4), 37)) }, tube.g);
  box(8, 32, 20, 42, ZB, 13, 6, 1.4);
  mk("path", { class: "nf", d: seg(P(WX, WY + WW + 1, ZB), P(WX, WY + WW + 1, WZ)) + seg(P(WX - 9, WY + WW + 1, ZB), P(WX, WY + WW + 1, WZ)) }, g);
  const wheel = solid(g), lines = mk("path", { class: "nf lo" }, wheel.g);
  wheel.sil.classList.add("hi");
  const ham = [solid(g), solid(g)], hamT = tween(0);
  let hamLast = NaN;
  const near = [];
  for (let x = 8; x < X1 - 2; x += 7) near.push([[x, Y1 - 2, ZB], [x, Y1 - 2, ZT]]);
  for (let y = 8; y < Y1 - 2; y += 7) near.push([[X1 - 2, y, ZB], [X1 - 2, y, ZT]]);
  mk("path", { class: "nf lo", d: bars(near) }, g);
  mk("path", { class: "nf", d: poly(ringAt(P, rrect(2, 2, X1 - 2, Y1 - 2, 4, 4), ZT)) }, g);

  const rim = (y, r, th) => Array.from({ length: 40 }, (_, i) => { const a = th + (i / 40) * Math.PI * 2; return P(WX + r * Math.cos(a), y, WZ + r * Math.sin(a)); });
  const ang = spring(0.3);
  let last = NaN;
  function draw(th) {
    if (Math.abs(th - last) < 0.0005) return;
    last = th;
    const a = rim(WY, WR, 0), b = rim(WY + WW, WR, 0);
    wheel.sil.setAttribute("d", poly(hull(a.concat(b))));
    let d = open(rim(WY + WW, WR - 2.5, 0).concat([rim(WY + WW, WR - 2.5, 0)[0]]));
    for (let i = 0; i < 6; i++) { const t = th + (i * Math.PI) / 3; d += seg(P(WX, WY + WW, WZ), P(WX + (WR - 2.5) * Math.cos(t), WY + WW, WZ + (WR - 2.5) * Math.sin(t))); }
    for (let i = 0; i < 16; i++) { const t = th + (i * Math.PI) / 8; if (Math.sin(t) > -0.2) d += seg(P(WX + WR * Math.cos(t), WY, WZ + WR * Math.sin(t)), P(WX + WR * Math.cos(t), WY + WW, WZ + WR * Math.sin(t))); }
    lines.setAttribute("d", d);
  }

  function drawHam(t) {
    if (t === hamLast) return;
    hamLast = t;
    const x = lerp(64, WX - 4, t), y = lerp(14, WY + 1.5, t), z = lerp(33.5, WZ - WR + 1.2, t);
    const [o, i] = rings(x, y, x + 8, y + 5, 2.4, 0.8), [ho, hi] = rings(x + 6, y + 0.8, x + 10.5, y + 4.2, 1.8, 0.6);
    put(ham[0], prism(P, front, o, i, z, z + 5)); put(ham[1], prism(P, front, ho, hi, z + 1.5, z + 6));
  }
  const B = register(stage, (dt, now) => { const m = stepS(ang, dt); draw(ang.x); drawHam(tval(hamT, now)); return m || !tdone(hamT, now); });
  bag.add(B.unregister);

  // the hit: the pointer on the tray floor, a plane that never moves; its place along x is the speed
  let shown = "";
  function aim(p) {
    let u = -1;
    if (p) { const [x, y] = unproj(C, p[0], p[1], ZB); if (x > -4 && x < X1 + 4 && y > -4 && y < Y1 + 4) u = clamp(x / X1, 0, 1); }
    if (u >= 0) ang.t = 0.3 + u * turns * Math.PI * 2;
    tset(hamT, u >= 0 ? 1 : 0, performance.now(), 0);
    const key = u < 0 ? "rest" : Math.round(u * 60) + " rpm";
    if (key !== shown) { shown = key; read.textContent = key; }
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { turns = v; }, destroy: bag.dispose };
}

hairline({
  name: "hamstercage",
  means: "A hamster cage with a wheel, a tube and a deck: the pointer's place along the cage sets the wheel's speed, and it spins up to it.",
  rules: [1, 3, 8, 9],
  range: [1, 2, 3],
  tour: [[150, 200], [202, 212], [262, 196], null],
  mount,
});
