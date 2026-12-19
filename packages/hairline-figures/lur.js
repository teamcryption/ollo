/**
 * Bronze lur: a long bronze horn rising from its mouthpiece on the ground in
 * a slow S, its tube ringed with cast bands, ending high in a flat round
 * disc studded with bosses. The pointer is where the call should go: the disc
 * swings round on the tube's end to face it. At rest the disc is turned a
 * little away, its central boss bright. The slider is how far it may swing.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is the pointer's screen x against the disc's fixed centre.
 */
const { Cam, clamp, fit, hull, open, poly, proj, rad, spring, stepS, disposer, mk, pointer, register } = HL;

const V = [0.612, 0.612, 0.5], RD = 28, REST = 12;
const H = [Math.cos(rad(-20)), Math.sin(rad(-20))];
// the tube's centre line in its own plane: [along, up, radius]
const KEY = [[0, 3, 2.6], [-18, 30, 2.4], [-22, 62, 3.2], [-6, 92, 4], [24, 110, 5], [56, 114, 5.8]];
const LINE = [];
for (let i = 0; i < KEY.length - 1; i++) for (let j = 0; j < 8; j++) {
  const t = j / 8, p0 = KEY[Math.max(0, i - 1)], a = KEY[i], b = KEY[i + 1], p3 = KEY[Math.min(KEY.length - 1, i + 2)];
  LINE.push([0, 1, 2].map((k) => 0.5 * (2 * a[k] + (b[k] - p0[k]) * t + (2 * p0[k] - 5 * a[k] + 4 * b[k] - p3[k]) * t * t + (3 * a[k] - p0[k] - 3 * b[k] + p3[k]) * t * t * t)));
}
LINE.push(KEY[KEY.length - 1]);
const D = [H[0] * 58, H[1] * 58, 114];
function disc(P, a, off, r, n = 48) {
  const nn = [Math.cos(rad(a)), Math.sin(rad(a)), 0], u = [-nn[1], nn[0], 0];
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI, q = (j) => D[j] + nn[j] * off + r * (Math.cos(t) * u[j] + (j === 2 ? Math.sin(t) : 0));
    return P(q(0), q(1), q(2));
  });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let span = 30 + 40 * value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, 0], [H[0] * -26, H[1] * -26, 60], [D[0], D[1], D[2] + RD], [D[0], D[1], D[2] - RD], [D[0] + RD * 0.7, D[1] - RD * 0.7, D[2]], [D[0] - RD * 0.7, D[1] + RD * 0.7, D[2]]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  const scr = LINE.map(([h, z]) => P(H[0] * h, H[1] * h, z)), L = [], R = [];
  scr.forEach((p, i) => {
    const a = scr[Math.max(0, i - 1)], b = scr[Math.min(scr.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy), r = LINE[i][2] * C.S;
    L.push([p[0] - (dy / n) * r, p[1] + (dx / n) * r]); R.push([p[0] + (dy / n) * r, p[1] - (dx / n) * r]);
  });
  mk("path", { d: poly(L.concat(R.slice().reverse())), class: "sil" }, g);
  let bands = "";
  for (const i of [2, 4, 6, 26, 28, 30, 32]) bands += open([L[i], R[i]]);
  mk("path", { d: bands, class: "nf lo" }, g);
  const m0 = P(0, 0, 0.5);
  mk("ellipse", { cx: m0[0], cy: m0[1], rx: 4.4 * C.S, ry: 2.2 * C.S }, g);
  const body = mk("path", { class: "sil" }, g), face = mk("path", { class: "nf" }, g);
  const ring2 = mk("path", { class: "nf lo" }, g), boss = mk("path", { class: "nf" }, g), studs = mk("path", { class: "nf lo" }, g);
  const ang = spring(REST);
  let last = "";
  function draw() {
    const key = ang.x.toFixed(2);
    if (key === last) return;
    last = key;
    const a = ang.x, f = Math.cos(rad(a)) * V[0] + Math.sin(rad(a)) * V[1] > 0 ? 1 : -1;
    body.setAttribute("d", poly(hull(disc(P, a, 1.6, RD).concat(disc(P, a, -1.6, RD)))));
    face.setAttribute("d", poly(disc(P, a, 1.6 * f, RD)));
    ring2.setAttribute("d", poly(disc(P, a, 1.7 * f, RD - 4)));
    boss.setAttribute("d", poly(disc(P, a, 2.4 * f, 5, 24)));
    let s = "";
    for (let k = 0; k < 8; k++) {
      const t = (k / 8) * 2 * Math.PI, nn = [Math.cos(rad(a)), Math.sin(rad(a))];
      const c = [D[0] + nn[0] * 1.8 * f + 14 * Math.cos(t) * -nn[1], D[1] + nn[1] * 1.8 * f + 14 * Math.cos(t) * nn[0], D[2] + 14 * Math.sin(t)];
      const q = Array.from({ length: 10 }, (_, i) => { const w = (i / 10) * 2 * Math.PI; return P(c[0] - nn[1] * 1.8 * Math.cos(w), c[1] + nn[0] * 1.8 * Math.cos(w), c[2] + 1.8 * Math.sin(w)); });
      s += poly(q);
    }
    studs.setAttribute("d", s);
  }
  const Lp = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(Lp.unregister);
  const Dc = P(D[0], D[1], D[2]);
  let on = null;
  function aim(p) {
    const hit = !!p;
    ang.t = hit ? REST - clamp((p[0] - Dc[0]) / 110, -1, 1) * span : REST;
    if (hit !== on) { on = hit; boss.classList.toggle("hi", !hit); face.classList.toggle("hi", hit); }
    const v = Math.round(REST - ang.t);
    read.textContent = hit ? (v > 0 ? "+" : "") + v + "°" : "rest";
    Lp.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { span = 30 + 40 * v; }, destroy: bag.dispose };
}

hairline({
  name: "lur",
  means: "A bronze lur rising in a slow S from its mouthpiece: the studded disc at its top swings round to face the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.2, 0.8, 1],
  tour: [[340, 90], [60, 80], [250, 220], null],
  mount,
});
