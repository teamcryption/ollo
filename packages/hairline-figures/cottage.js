/**
 * Thatched cottage: low walls with a plank door and small windows under a deep
 * rounded thatch, two eyebrow windows in its slope, a scalloped ridge and a
 * chimney, behind a picket fence. The higher the pointer, the higher the
 * thatch lifts off, showing the rafters it lay on. At rest it is down, bright.
 * The slider is how high it goes.
 *
 * The pattern: one continuous value on a spring, read from the pointer's
 * height in the frame, which nothing on screen moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 62, Y = 36, ZB = 2, H = 23, ZE = H - 3, YM = Y / 2, FX = X + 14, FY = Y + 18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, up = 0, hot = false;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-12, -8, 0], [FX + 4, -8, 0], [FX + 4, FY + 4, 0], [-12, FY + 4, 0], [44, YM, ZE + 36 + 18]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), kz = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const flat = (pts, r = 1) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  const onY = (x0, x1, z0, z1) => flat([[x0, Y, z0], [x1, Y, z0], [x1, Y, z1], [x0, Y, z1]]);

  box(g, -12, -8, FX + 4, FY + 4, 0, ZB, 6, 1.6);
  // the walls, open at the top, and the rafters the thatch lies on
  box(g, 0, 0, X, Y, ZB, H, 1.6, 0.8);
  const [, inn] = rings(0, 0, X, Y, 1.6, 3.4);
  mk("path", { class: "nf lo", d: poly(inn.map((q) => P(q.u, q.v, H))) }, g);
  const beam = (pts) => mk("path", { class: "nf", d: open(pts.map((p) => P(...p))) }, g);
  for (const x of [5, 18, 31, 44, 57]) {
    mk("path", { class: "nf lo", d: seg(P(x, 2, H), P(x, Y - 2, H)) }, g);
    beam([[x, 2, H], [x, YM, H + 16], [x, Y - 2, H]]);
  }
  beam([[5, YM, H + 16], [57, YM, H + 16]]);
  mk("path", { class: "nf lo", d: seg(P(5, 26, H + 8), P(57, 26, H + 8)) }, g);
  // door and windows
  mk("path", { d: onY(25, 35, ZB, 15) }, g);
  mk("path", { class: "nf lo", d: [28.3, 31.7].map((x) => seg(P(x, Y, ZB + 1), P(x, Y, 14))).join("") }, g);
  for (const x of [6, 44]) {
    mk("path", { d: onY(x, x + 12, 7, 14.5) }, g);
    mk("path", { class: "nf lo", d: seg(P(x + 6, Y, 7), P(x + 6, Y, 14.5)) + seg(P(x, Y, 10.8), P(x + 12, Y, 10.8)) }, g);
  }
  mk("path", { d: flat([[X, 12, 7], [X, 24, 7], [X, 24, 14.5], [X, 12, 14.5]]) }, g);
  mk("path", { class: "nf lo", d: seg(P(X, 18, 7), P(X, 18, 14.5)) + seg(P(X, 12, 10.8), P(X, 24, 10.8)) }, g);

  // the thatch, all of one piece
  const th = mk("g", {}, g), low = rrect(-7, -7, X + 7, Y + 7, 10, 8), eave = rrect(-6.4, -6.4, X + 6.4, Y + 6.4, 10, 8);
  // the slope swells outward from the eave, then closes on the ridge
  const inset = (z) => Math.pow(clamp((z - 5) / 20, 0, 1), 1.55);
  const slope = (z) => lerp(Y + 6.4, YM + 1.6, inset(z)), end = (z) => lerp(X + 6.4, X - 8, inset(z));
  const body = ringAt(P, low, ZE);
  for (let z = 5; z <= 25; z += 2) body.push(...ringAt(P, rrect(X - end(z), Y - slope(z), end(z), slope(z), lerp(10, 1.5, inset(z)), 8), ZE + z));
  mk("path", { class: "sil hi", d: poly(hull(body)) }, th);
  // the cut edge of the eave, and the scalloped ridge cap
  let d = open(ringAt(P, run(eave, front), ZE + 5));
  const cap = [], zc = 20.5;
  for (let i = 0; i <= 48; i++) { const z = zc - 2.4 * Math.abs(Math.sin((i / 48) * 6 * Math.PI)); cap.push(P(lerp(X - end(zc) + 1, end(zc) - 1, i / 48), slope(z), ZE + z)); }
  for (let i = 0; i <= 16; i++) { const z = zc - 2.4 * Math.abs(Math.sin((i / 16) * 2 * Math.PI)); cap.push(P(end(z), lerp(slope(zc) - 1, Y - slope(zc) + 1, i / 16), ZE + z)); }
  mk("path", { class: "nf lo", d: d + open(cap) }, th);
  for (const x of [13, 47]) {
    const y = slope(8), arch = (a, h, yy, z0) => Array.from({ length: 19 }, (_, i) => P(x + a * Math.cos((i / 18) * Math.PI), yy, ZE + z0 + h * Math.sin((i / 18) * Math.PI)));
    mk("path", { d: poly(hull([...arch(11, 8.2, y, 7), ...arch(8, 2, slope(14), 13)])) }, th);
    mk("path", { d: poly(arch(7, 6, y + 0.2, 7.4)) }, th);
    mk("path", { class: "nf lo", d: seg(P(x, y + 0.2, ZE + 7.4), P(x, y + 0.2, ZE + 13.2)) }, th);
  }
  box(th, 27, YM - 4.5, 36, YM + 4.5, ZE + 21.5, ZE + 33, 1, 1);
  box(th, 26, YM - 5.5, 37, YM + 5.5, ZE + 33, ZE + 35.4, 1, 1);

  // the path, then the fence in front of everything
  mk("path", { class: "nf lo", d: [[Y + 4, Y + 9], [Y + 11, Y + 16]].map(([a, b]) => flat([[25.5, a, ZB], [34.5, a, ZB], [34.5, b, ZB], [25.5, b, ZB]], 2)).join("") }, g);
  const picket = (f, a, h = 9) => flat([f(a, ZB), f(a + 3.4, ZB), f(a + 3.4, ZB + h), f(a + 1.7, ZB + h + 2.4), f(a, ZB + h)], 0.5);
  const side = (a, z) => [FX, a, z], face = (a, z) => [a, FY, z];
  const fence = (f, a, b, n) => {
    mk("path", { class: "nf lo", d: [3, 7].map((z) => seg(P(...f(a, ZB + z)), P(...f(b, ZB + z)))).join("") }, g);
    for (let i = 0; i < n; i++) mk("path", { d: picket(f, lerp(a, b - 3.4, i / (n - 1))) }, g);
  };
  fence(side, -4, FY - 3, 10);
  fence(face, -8, 22, 6);
  fence(face, 38, FX, 7);

  const sp = spring(0);
  let last = NaN;
  const B = register(stage, (dt) => {
    const moving = stepS(sp, dt);
    if (sp.x !== last) { last = sp.x; th.setAttribute("transform", `translate(0 ${(-last * kz).toFixed(2)})`); }
    return moving;
  });
  bag.add(B.unregister);
  function go() {
    sp.t = up * max;
    read.textContent = hot ? (sp.t / 10).toFixed(1) + " m" : "rest";
    B.wake();
  }
  function aim(p) { hot = !!p; up = p ? clamp((240 - p[1]) / 130, 0.08, 1) : 0; go(); }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; go(); }, destroy: bag.dispose };
}

hairline({
  name: "cottage",
  means: "A thatched cottage behind a picket fence: the higher the pointer, the higher the thatch lifts off its rafters.",
  rules: [1, 3, 5, 8],
  range: [12, 24, 28],
  tour: [[149, 200], [200, 160], [220, 124], null],
  mount,
});
