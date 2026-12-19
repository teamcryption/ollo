/**
 * Kora: a half-gourd resonator with its skin facing the player, a long neck
 * rising behind it, and eleven strings fanning from tuning points up the neck
 * down to a wide notched bridge standing on the skin. The pointer plucks: the
 * string nearest it bows toward it, its neighbours less the farther they are,
 * each on its own spring. At rest the middle string is bright. The slider is
 * the reach of the pluck, in strings.
 *
 * The pattern: a single row picked by each string's rest centre on screen;
 * one spring per string.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RG = 24, NS = 11, ZB = RG + 8, NECK = 104, FAV = 5;
const XB = Array.from({ length: NS }, (_, i) => -12 + i * 2.4);
const ZT = XB.map((x) => 2 * RG + 4 + Math.abs(x) * 3.6);
const HZ = XB.map((x) => Math.round(87 * Math.pow(2, (12 - Math.abs(x)) / 6)));
const H = Math.SQRT1_2, W = (a, b, c) => [(a + b) * H, (b - a) * H, c];
const rot = (ring) => ring.map((q) => ({ u: (q.u + q.v) * H, v: (q.v - q.u) * H, nu: (q.nu + q.nv) * H, nv: (q.nv - q.nu) * H }));
const disc = (a, b, r, n = 24) => { const [x, y] = W(a, b, 0); return circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y })); };
const falloff = (u) => (u <= 0 ? 1 : u <= 0.45 ? 1 - (u / 0.45) * 0.62 : u <= 1 ? 0.38 - ((u - 0.45) / 0.55) * 0.29 : 0.09);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let RAD = value * 2.4 * 3, over = null;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [W(-RG, 0, 0), W(RG, 0, 0), W(-RG, 0, 2 * RG), W(RG, 0, 2 * RG), W(0, -4, NECK + 3), W(0, 9, 0)], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the neck, behind; then the gourd: a half sphere behind the skin, the skin's rim as its crease
  put(solid(g), prism(P, front, disc(0, -4, 2.4), disc(0, -4, 1.6), 2 * RG - 6, NECK));
  put(solid(g), prism(P, front, disc(0, -4, 3.4), null, NECK, NECK + 3));
  const sk = (r, n = 64) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...W(r * Math.cos(t), 0, RG + r * Math.sin(t))); });
  const back = [];
  for (let a = 0; a <= 8; a++) for (let b = 0; b < 24; b++) {
    const ph = (a / 8) * (Math.PI / 2), th = (b / 24) * Math.PI * 2, r = RG * Math.cos(ph);
    back.push(P(...W(r * Math.cos(th), -RG * Math.sin(ph), RG + r * Math.sin(th))));
  }
  const gourd = solid(g);
  gourd.sil.setAttribute("d", poly(hull(back.concat(sk(RG)))));
  gourd.cr.setAttribute("d", poly(sk(RG - 1.8)));
  // the bridge standing out from the skin, its notches, and the tail strings to the anchor ring
  const br = rot(rrect(-13.5, 0, 13.5, 3, 1.2, 4)), bi = rot(rrect(-12.9, 0.6, 12.9, 2.4, 0.6, 4));
  put(solid(g), prism(P, front, br, bi, ZB - 3, ZB));
  mk("path", { class: "nf lo", d: XB.map((x) => seg(P(...W(x, 3, ZB)), P(...W(0, 9, 4)))).join("") }, g);
  put(solid(g), prism(P, front, disc(0, 9, 2.6), disc(0, 9, 1.8), 2, 5));

  const strings = XB.map((x, i) => ({
    i, x, el: mk("path", { class: "nf lo" }, g), sp: spring(0, { eps: 0.01 }), drawn: NaN,
    a: W(0, -3, ZT[i]), b: W(x, 1.5, ZB), u: W(1, 0, 0),
  }));
  for (const s of strings) s.mid = P((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, (s.a[2] + s.b[2]) / 2);
  for (const s of strings) { s.dot = mk("ellipse", { rx: 1.2, ry: 1.2, class: "dot off" }, g); const q = P(...s.a); s.dot.setAttribute("cx", q[0]); s.dot.setAttribute("cy", q[1]); }

  function draw(s) {
    const d = clamp(s.sp.x, -3.5, 3.5);
    if (d === s.drawn) return;
    s.drawn = d;
    const m = [0, 1, 2].map((j) => (s.a[j] + s.b[j]) / 2 + d * s.u[j]);
    s.el.setAttribute("d", open([P(...s.a), P(...m), P(...s.b)]));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of strings) { if (stepS(s.sp, dt)) m = true; draw(s); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    let hit = null, bd = Infinity;
    if (over) for (const s of strings) { const d = Math.abs(s.mid[0] - over[0]); if (d < bd) { bd = d; hit = s; } }
    for (const s of strings) {
      const dir = over ? clamp((over[0] - s.mid[0]) / 4, -1, 1) : 0;
      s.sp.t = hit ? (s === hit ? 3 * (dir || 1) : 3 * dir * falloff(Math.abs(s.i - hit.i) * 2.4 / RAD)) : 0;
      const on = hit ? s === hit : s.i === FAV;
      s.el.classList.toggle("hi", on);
      s.el.classList.toggle("lo", !on);
    }
    read.textContent = hit ? HZ[hit.i] + " Hz" : "rest";
    B.wake();
  }

  const top = P(...W(0, -3, NECK))[1], bot = P(...W(0, 9, 4))[1];
  bag.add(pointer(stage, {
    move: (p) => {
      const l = strings[0].mid[0] - 14, r = strings[NS - 1].mid[0] + 14;
      over = p[0] > l && p[0] < r && p[1] > top && p[1] < bot ? p : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { RAD = v * 2.4 * 3; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "kora",
  means: "A kora, gourd and neck with a fan of strings to a notched bridge: the string nearest the pointer bows toward it.",
  rules: [1, 2, 3, 5],
  range: [0.5, 1, 2],
  tour: [[186, 140], [200, 184], [214, 140], null],
  mount,
});
