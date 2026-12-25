/**
 * Egg farm: a hen house cut open, with two tiers of nest boxes, stepped
 * perches of hens and a belt that carries the eggs to a tray on the packing
 * table. The further along the pointer goes the more eggs have rolled on to
 * the tray, each hopping off the belt into its own hollow, while the lid of
 * the nest boxes swings up and the hens flutter, most near the pointer. At rest the tray is part full, the last egg bright.
 * The slider is how full the tray can get.
 *
 * The pattern: one count on a spring, every egg a place along it.
 */
const { Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const W = 152, D = 108, H = 58, REST = 7, STEP = 9, BX0 = 12, BX1 = 112, BY = 35, BZ = 10, SLOTS = 20;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[0, 0, H], [W, 0, H], [0, D, H], [W, D, -5], [W, 0, -5], [0, D, -5]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), W3 = (a) => a.map((q) => P(...q));
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  const face = (a, cls = "", p = g) => path(poly(W3(a)), cls, p);
  const lines = (ls, cls = "nf lo", p = g) => path(ls.map((l) => open(W3(l))).join(""), cls, p);
  const form = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };
  const box = (x0, y0, x1, y1, z0, z1, r, b, p = g) => { const e = solid(p); put(e, form(x0, y0, x1, y1, z0, z1, r, b)); return e; };
  const cyl = (x, y, r, z0, z1, p = g, b = 1) => { const e = solid(p); put(e, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return e; };
  box(-4, -4, W, D, -5, 0, 2, 1.2);
  // the two back walls, with their thickness along the top
  face([[0, 0, 0], [W, 0, 0], [W, 0, H], [0, 0, H]], "sil"); face([[0, 0, 0], [0, D, 0], [0, D, H], [0, 0, H]], "sil");
  face([[0, 0, H], [W, 0, H], [W, -4, H], [-4, -4, H], [-4, D, H], [0, D, H]], "sil");
  face([[0, D, 0], [0, D, H], [-4, D, H], [-4, D, 0]]); face([[W, 0, 0], [W, 0, H], [W, -4, H], [W, -4, 0]]);
  // two windows with hatches, and a fan
  for (const y of [34, 66]) { face([[0, y, 34], [0, y + 22, 34], [0, y + 22, 50], [0, y, 50]]); lines([[[0, y + 11, 34], [0, y + 11, 50]], [[0, y, 42], [0, y + 22, 42]]]); }
  const fan = (r, n, o = 0) => Array.from({ length: n }, (_, i) => P(133 + r * Math.cos((i / n) * 6.2832 + o), 0, 42 + r * Math.sin((i / n) * 6.2832 + o)));
  path(poly(fan(10, 40)), ""); path(poly(fan(8, 40)), "nf lo");
  path(fan(7.4, 4).map((q, i) => poly([fan(1.6, 4)[i], fan(6, 4, -0.35)[i], q, fan(6, 4, 0.35)[i]])).join(""), "nf"); path(poly(fan(1.8, 16)), "");

  // a hen, side on, facing right or left
  const hens = [];
  const hen = (x, y, z, s = 1, k = 1, sit = false, par = g) => {
    const e = mk("g", {}, par), [a, b] = P(x, y, z), q = (u, v) => `${(a + u * s * k).toFixed(1)} ${(b - v * k).toFixed(1)}`;
    if (!sit) path(`M${q(-1.5, 5)}L${q(-1.5, 0)}L${q(1, 0)}M${q(2, 5)}L${q(2, 0)}L${q(4.5, 0)}`, "nf", e);
    path(`M${q(5, 19.5)}q${0.4 * s} -4 ${2 * s} -1.4q${1 * s} -3 ${2 * s} 0.4q${2 * s} -1 ${1.4 * s} 2.4`, "", e);
    path(`M${q(-11, 17)}C${q(-9, 11.5)} ${q(-3, 12.5)} ${q(1.5, 13)}C${q(3.6, 14)} ${q(3, 20)} ${q(7, 20)}C${q(10.4, 20)} ${q(10.4, 16)} ${q(10, 14.5)}C${q(10, 8)} ${q(6, 4)} ${q(0.5, 4)}C${q(-6, 4)} ${q(-9.5, 9)} ${q(-11, 17)}Z`, "sil", e);
    path(`M${q(10, 17.6)}L${q(13, 16.2)}L${q(10.1, 15.2)}Z`, "", e);
    const w = path("", "", e), wing = (t) => w.setAttribute("d", `M${q(-4.5, 11)}C${q(-3 - 5 * t, 5.5 + 13 * t)} ${q(3 - 8 * t, 6 + 21 * t)} ${q(4.5 - 5 * t, 10.5 + 13 * t)}${t > 0.02 ? `C${q(1, 18)} ${q(4, 14)} ${q(4.5, 10.5)}` : ""}`);
    wing(0);
    const eye = P(x, y, z); mk("circle", { cx: eye[0] + 7.6 * s * k, cy: eye[1] - 17.2 * k, r: 0.9, class: "dot m" }, e);
    if (!sit) hens.push({ e, wing, mid: [a, b - 11 * k], z: spring(0), last: NaN });
  };

  // the nest boxes: two tiers, a pitched lid, an arched opening each
  box(8, 0, 112, 20, 8, 46, 1.2, 1);
  lines([28, 48, 68, 88].map((x) => [[x, 1, 46], [x, 19, 46]]).concat([[[9, 10, 46], [111, 10, 46]]]));
  face([[112, 0, 46], [112, 0, 53], [112, 20, 46]]);
  const lid = path("", "sil"), lip = path("", "");
  const drawLid = (t) => { const a = lerp(-0.38, 0.16, t), y = 24.6 * Math.cos(a), z = 54 + 24.6 * Math.sin(a); lid.setAttribute("d", poly(W3([[6, 0, 54], [114, 0, 54], [114, y, z], [6, y, z]]))); lip.setAttribute("d", poly(W3([[6, y, z], [114, y, z], [114, y, z - 2], [6, y, z - 2]]))); };
  const arch = (x0, x1, z0, z1) => { const m = (x0 + x1) / 2, r = (x1 - x0) / 2, a = [[x0, 20, z0]]; for (let i = 0; i <= 10; i++) { const t = Math.PI * (1 - i / 10); a.push([m + r * Math.cos(t), 20, z1 - r + r * Math.sin(t)]); } a.push([x1, 20, z0]); face(a); };
  for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) {
    const x0 = 12 + i * 20, z0 = 11 + j * 17;
    arch(x0, x0 + 16, z0, z0 + 14);
    lines([[[x0, 20, z0 + 3], [x0 + 16, 20, z0 + 3]]]);
    if (j && i % 2 === 0) hen(x0 + 8, 20, z0 - 1.5, i === 2 ? -1 : 1, 0.82, true);
  }
  // the belt on its legs, with its end drums
  for (const x of [20, 64, 106]) box(x - 1.5, BY + 4, x + 1.5, BY + 7, 0, BZ - 3, 0.6, 0.5);
  box(BX0 - 6, BY - 7, BX1, BY + 7, BZ - 4, BZ, 2.2, 1.4);
  lines(Array.from({ length: 12 }, (_, i) => [[BX0 + i * 8.6, BY - 5, BZ], [BX0 + i * 8.6, BY + 5, BZ]]));
  // the packing table and its tray of hollows
  const TX = 114, TZ = 8;
  for (const [x, y] of [[118, 60], [146, 60], [146, 14]]) box(x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0, TZ - 3, 0.6, 0.5);
  box(TX, 12, 149, 63, TZ - 3, TZ, 1.6, 1.2);
  box(TX + 2, 15, 147, 60, TZ, TZ + 3, 2, 1.2);
  const slot = Array.from({ length: SLOTS }, (_, i) => [120.5 + (i % 4) * 7.4, 20.5 + Math.floor(i / 4) * 8.6, TZ + 3]);
  path(slot.map((s) => poly(ringAt(P, disc(s[0], s[1], 2.8, 16), s[2]))).join(""), "nf lo");

  const eggs = Array.from({ length: SLOTS + 12 }, (_, i) => ({ i, e: path("", "") }));

  // the perches, stepped up to the wall, with hens along them
  for (const y of [42, 98]) lines([[[5, y, 30], [40, y, 0]]], "nf sil");
  const rail = (x, z) => { box(x - 1.3, 38, x + 1.3, 102, z, z + 2.4, 1, 0.6); };
  rail(9, 27); hen(9, 56, 29.4, 1); hen(9, 86, 29.4, -1);
  rail(23, 15); hen(23, 70, 17.4, -1); hen(23, 94, 17.4, 1);
  rail(37, 3);
  // a hopper feeder on the floor, and hens round it
  cyl(84, 78, 12, 0, 3.5, g, 1.4); cyl(84, 78, 6.5, 3.5, 18, g, 1); cyl(84, 78, 7.5, 18, 20.5, g, 1.2);
  hen(108, 82, 0, -1); hen(62, 94, 0, 1); hen(96, 104, 0, -1);

  const q = spring(REST, { eps: 0.01 });
  const egg = (x, y, z) => { const [a, b] = P(x, y, z); return `M${(a - 4).toFixed(2)} ${(b - 4).toFixed(2)}c0 -8.4 8 -8.4 8 0c0 5.4 -8 5.4 -8 0Z`; };
  let last = NaN;
  function drawEggs() {
    const v = q.x;
    if (v === last) return;
    last = v;
    drawLid(clamp((v - REST) / 11, 0, 1));
    for (const { i, e } of eggs) {
      const s = v - i; // 1 and over: in the tray; 0 to 1: the hop; under 0: on the belt
      let d = "";
      if (i < SLOTS && s >= 1) d = egg(...slot[i]);
      else if (i < SLOTS && s >= 0) { const t = s, a = [BX1 - 4, BY, BZ], b = slot[i]; d = egg(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) + 12 * Math.sin(Math.PI * t)); }
      else { const x = BX1 - 4 + s * STEP; if (x > BX0 - 2) d = egg(x, BY, BZ); }
      e.setAttribute("d", d);
    }
  }
  const B = register(stage, (dt) => {
    let m = stepS(q, dt);
    drawEggs();
    for (const h of hens) { m = stepS(h.z, dt) || m; if (h.z.x !== h.last) { h.last = h.z.x; h.e.setAttribute("transform", `translate(0 ${(-h.z.x).toFixed(2)})`); h.wing(clamp(h.z.x / 9, 0, 1)); } }
    return m;
  });
  bag.add(B.unregister);
  let at = null;
  const xa = P(BX0, BY, BZ)[0], xb = P(TX + 8, 36, TZ)[0];
  function aim(p) {
    at = p;
    const n = p ? Math.round(clamp((p[0] - xa) / (xb - xa), 0, 1) * full) : REST;
    q.t = n;
    for (const h of hens) { const d = p ? clamp(1 - Math.hypot(p[0] - h.mid[0], p[1] - h.mid[1]) / 110, 0, 1) : 0; h.z.t = 15 * Math.max(d * d, 0.8 * clamp((n - REST) / 11, 0, 1) * (0.7 + d)); }
    for (const { i, e } of eggs) { e.classList.add("sil"); e.classList.toggle("hi", i === Math.max(0, n - 1)); }
    read.textContent = p ? n + " eggs" : "rest";
    B.wake();
  }
  aim(null); drawEggs();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { full = v; aim(at); }, destroy: bag.dispose };
}

hairline({
  name: "eggfarm",
  means: "An egg farm: the further along the belt the pointer goes, the more eggs hop on to the tray, the nest lid lifts and the hens flutter.",
  rules: [1, 3, 5, 8],
  range: [12, 18, 20],
  tour: [[150, 165], [215, 190], [276, 209], null],
  mount,
});
