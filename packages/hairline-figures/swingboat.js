/**
 * Swingboat: a fairground swingboat, a gondola with a raised prow at each end
 * and two seats across it, hung on bars from a beam carried by two A-frames.
 * The pointer pushes it: the further out to one side, the higher the boat
 * swings to and fro on its bars. At rest it hangs a little out of true,
 * bright. The slider is how quickly it answers (a stiffer or softer spring).
 *
 * The pattern: a continuous aim on one moving part; the hit is a fixed
 * screen band, and the boat is painted between the far frame and the near.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, proj, rad, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const H = 84, XF = 17, YL = 36, LR = 58, BX = 10, REST = 15, MAX = 48;
// the boat's side profile, s along it and h up: keel, then the prow tips
const PROF = [];
for (let s = -30; s <= 30; s += 6) PROF.push([s, -8 * (1 - (s / 33) ** 2)]);
PROF.push([-35, 13], [35, 13], [-24, 5], [24, 5]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  const at = (a, x, s, h) => { const ca = Math.cos(rad(a)), sa = Math.sin(rad(a)); return [x, LR * sa + s * ca - h * sa, H - LR * ca + s * sa + h * ca]; };
  const box = [[-XF - 3, -YL - 3, 0], [XF + 3, YL + 3, 0], [-XF - 3, YL + 3, 0], [XF + 3, -YL - 3, 0], [0, 0, H + 3]];
  for (const a of [-MAX, MAX]) for (const [s, h] of PROF) for (const x of [-BX, BX]) box.push(at(a, x, s, h));
  fit(C, box, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const tube = (A, B, r, n = 18) => {
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d), e = d.map((v) => v / l);
    let u = Math.abs(e[2]) < 0.9 ? [e[1], -e[0], 0] : [1, 0, 0];
    const ul = Math.hypot(...u); u = u.map((v) => v / ul);
    const w = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]], pts = [];
    for (const Q of [A, B]) for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; pts.push(P(Q[0] + c * u[0] + s * w[0], Q[1] + c * u[1] + s * w[1], Q[2] + c * u[2] + s * w[2])); }
    return poly(hull(pts));
  };
  const frame = (x) => {
    mk("path", { class: "sil", d: tube([x, -YL, 0], [x, 0, H], 1.9) }, g);
    mk("path", { class: "sil", d: tube([x, YL, 0], [x, 0, H], 1.9) }, g);
    mk("path", { class: "nf lo", d: seg(P(x, -YL * 0.62, H * 0.38), P(x, YL * 0.62, H * 0.38)) }, g);
  };

  frame(-XF);
  mk("path", { class: "sil", d: tube([-XF - 4, 0, H], [XF + 4, 0, H], 2.5, 22) }, g);
  const farBars = mk("path", { class: "nf sil" }, g);
  const boat = mk("path", { class: "sil hi" }, g), rim = mk("path", { class: "nf lo" }, g);
  const nearBars = mk("path", { class: "nf sil" }, g);
  frame(XF);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const a = sp.x, q = (x, s, h) => P(...at(a, x, s, h));
    const bars = (x) => seg(P(x, 0, H), q(x, -20, 5)) + seg(P(x, 0, H), q(x, 20, 5));
    farBars.setAttribute("d", bars(-BX + 1));
    nearBars.setAttribute("d", bars(BX - 1));
    const pts = [];
    for (const x of [-BX, BX]) for (const [s, h] of PROF) pts.push(q(x, s, h));
    const hl = hull(pts);
    boat.setAttribute("d", poly(fillet(hl, hl.map(() => 1.4))));
    const gun = [];
    for (let s = -32; s <= 32; s += 4) gun.push(q(BX - 1, s, 4 + 8 * (s / 33) ** 4));
    rim.setAttribute("d", open(gun) + seg(q(-BX + 1, -11, 3), q(BX - 1, -11, 3)) + seg(q(-BX + 1, 11, 3), q(BX - 1, 11, 3)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const pts = box.map((q) => P(...q)), bx0 = Math.min(...pts.map((p) => p[0])) - 12, bx1 = Math.max(...pts.map((p) => p[0])) + 12;
  const by0 = Math.min(...pts.map((p) => p[1])) - 12, by1 = Math.max(...pts.map((p) => p[1])) + 12, cx = P(0, 0, H)[0];
  function set(f) {
    const deg = f == null ? REST : Math.round(f * MAX);
    sp.t = deg;
    read.textContent = f == null ? "rest" : deg + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([x, y]) => (x < bx0 || x > bx1 || y < by0 || y > by1 ? set(null) : set(clamp((cx - x) / ((bx1 - bx0) / 2 - 20), -1, 1))),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "swingboat",
  means: "A fairground swingboat on its A-frames: the further the pointer reaches to one side, the higher the boat swings to and fro.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 200], [290, 190], [160, 200], null],
  mount,
});
