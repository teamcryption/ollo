/**
 * Pooper scooper: a long pole standing on its foot, a trigger grip at the top
 * and a hinged jaw at the foot, two curved scoops meeting on a hinge. The
 * pointer is what to pick up: the jaw turns on the foot to face it and opens
 * wider the closer it is, the front scoop swinging out, the back one a little.
 * At rest the jaw is turned aside and just ajar, its front scoop bright.
 * The slider is how quickly the jaw follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim and opening (officechairs' spring on angles);
 * the hit is on the ground's plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const HZ = 34, LEN = 32, W = 15, A0 = Math.PI / 4, SW = 1.2, REST = A0 + 0.55, TH0 = 30, TOP = [-62, 8, 122];
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const disc = (P, c, d, r, n = 16) => {
  const u = nrm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(u, d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...add(add(c, u, r * Math.cos(t)), v, r * Math.sin(t))); });
};
const tube = (P, a, b, ra, rb = ra) => { const d = nrm(add(b, a, -1)); return poly(hull(disc(P, a, d, ra).concat(disc(P, b, d, rb)))); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.9);
  const ext = [TOP, add(TOP, [0, 0, 6])];
  for (let k = 0; k <= 8; k++) { const a = A0 - SW + (k / 8) * 2 * SW; for (const s of [-1, 1]) ext.push([Math.cos(a) * 34 * s, Math.sin(a) * 34 * s, 0], [Math.cos(a) * 34, Math.sin(a) * 34, HZ + 4]); }
  fit(C, ext, 200, 166);
  const P = proj(C), H = [0, 0, HZ];
  const g = mk("g", {}, svg);
  const backS = mk("path", { class: "sil" }, g), backC = mk("path", { class: "nf lo" }, g);
  // the pole, the grip with its trigger, all standing still
  mk("path", { class: "sil", d: tube(P, add(H, [0, 0, 2]), TOP, 2.2) }, g);
  const dn = nrm(add(H, TOP, -1));
  mk("path", { class: "sil", d: tube(P, add(TOP, dn, 30), add(TOP, dn, -4), 4.4, 4.8) }, g);
  mk("path", { class: "sil", d: tube(P, add(TOP, dn, 18), add(add(TOP, dn, 22), [7, 7, 2]), 1.8) }, g);
  mk("path", { class: "sil", d: tube(P, add(H, [0, 0, -3]), add(H, [0, 0, 5]), 4) }, g);
  const frontS = mk("path", { class: "sil hi" }, g), frontC = mk("path", { class: "nf lo" }, g);
  const yaw = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) }), th = spring(TH0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let over = null, last = "";

  /** One scoop: a shell hanging from the hinge, swung out by ang (degrees) toward f·s. */
  function scoop(a, ang, s, sil, cr) {
    const f = [Math.cos(a) * s, Math.sin(a) * s, 0], h = [-Math.sin(a), Math.cos(a), 0], t = (ang * Math.PI) / 180;
    const e = add([0, 0, -Math.cos(t)], f, Math.sin(t)), n = nrm(cross(h, e)), out = n[0] * f[0] + n[1] * f[1] + n[2] * f[2] > 0 ? n : n.map((x) => -x);
    const pt = (w, l, b) => P(...add(add(add(H, h, w), e, l), out, b));
    const pts = [];
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 4; j++) {
      const w = -W + (2 * W * j) / 4, l = 3 + ((LEN - 3) * i) / 6, b = 6 * Math.sin((Math.PI * l) / (LEN + 2)) * (1 - (w / W) ** 2);
      pts.push(pt(w, l, b), pt(w * 0.9, l, -1.5));
    }
    sil.setAttribute("d", poly(hull(pts)));
    cr.setAttribute("d", open(Array.from({ length: 9 }, (_, i) => { const l = 4 + ((LEN - 6) * i) / 8; return pt(0, l, 8 * Math.sin((Math.PI * l) / (LEN + 2))); })));
  }

  function draw() {
    const key = yaw.x.toFixed(4) + th.x.toFixed(3);
    if (key === last) return;
    last = key;
    scoop(yaw.x, 6 + th.x * 0.25, -1, backS, backC);
    scoop(yaw.x, th.x, 1, frontS, frontC);
  }

  const B = register(stage, (dt) => { const m1 = stepS(yaw, dt), m2 = stepS(th, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      const [x, y] = over, r = Math.hypot(x, y);
      const aim = A0 + clamp(wrap(Math.atan2(y, x) - A0), -SW, SW);
      yaw.t = yaw.t + wrap(aim - yaw.t);
      th.t = 14 + 60 * clamp(1 - (r - 20) / 80, 0, 1);
      read.textContent = Math.round(th.t * 1.25 + 6) + "°";
    } else { yaw.t = REST; th.t = TH0; read.textContent = "rest"; }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.hypot(x, y) > 130 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return {
    set: (v) => { yaw.k = th.k = 100 * v; yaw.c = th.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pooperscooper",
  means: "A pooper scooper on its pole: the hinged jaw at the foot turns to face the pointer and opens wider as it comes close.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[228, 303], [320, 290], [120, 290], null],
  mount,
});
