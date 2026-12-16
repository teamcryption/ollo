/**
 * Pipa: a pear-shaped lute standing on its round end, its soundboard to the
 * reader, four raised wedge frets on the short neck and thin bamboo frets
 * running down onto the body, a bridge low on the board, four strings, and
 * the pegbox bent back with two pegs either side. The pointer beside it tilts
 * the whole lute toward it on a spring, and the strings shimmer with the
 * swing. At rest it leans a little and the body's outline is bright; the
 * string nearest the pointer takes the bright. The slider is the tilt's reach.
 *
 * The pattern: a continuous lean on a spring; the hit is the rest box.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, rad, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const H = Math.SQRT1_2, TOP = 112, REST = 5, MAX = 16, NS = 4;
const hw = (c) => (c < 26 ? Math.sqrt(Math.max(0, 26 * 26 - (26 - c) ** 2)) : 4.5 + 10.75 * (1 + Math.cos((Math.PI * (c - 26)) / 52)));
const CS = Array.from({ length: 13 }, (_, i) => 26 - 26 * Math.cos((i / 12) * (Math.PI / 2))).concat(Array.from({ length: 20 }, (_, i) => 26 + ((i + 1) / 20) * 52));
const outline = (k, b) => {
  const L = [], R = [];
  for (const c of CS) { L.push([-hw(c) * k, b, c * (0.03 + 0.97 * k) + (1 - k) * 4]); R.unshift([hw(c) * k, b, c * (0.03 + 0.97 * k) + (1 - k) * 4]); }
  return L.concat(R);
};
const SA = (i, c) => (i - 1.5) * (2.6 - (c / TOP) * 1.2);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, 2.5);
  const W = (a, b, c) => [(a + b) * H, (b - a) * H, c];
  const ext = []; for (const th of [-MAX * 1.4, MAX * 1.4]) for (const [a, c] of [[-26, 26], [26, 26], [0, TOP + 6], [-12, TOP], [12, TOP]]) { const t = rad(th); ext.push(W(a * Math.cos(t) + c * Math.sin(t), 0, -a * Math.sin(t) + c * Math.cos(t))); }
  fit(C, ext.concat([W(0, 0, 0)]), 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const depth = mk("path", { class: "sil" }, g), back = mk("path", { class: "sil" }, g), neck = mk("path", { class: "sil" }, g), pegs = mk("path", { class: "nf" }, g), box = mk("path", { class: "sil" }, g);
  const crease = mk("path", { class: "nf lo" }, g), frets = mk("path", { class: "nf lo" }, g), wedges = mk("path", { class: "nf" }, g);
  const bridge = mk("path", { class: "nf" }, g);
  const strs = Array.from({ length: NS }, () => mk("path", { class: "nf lo" }, g));
  const sp = spring(REST);
  let last = "";
  function draw() {
    const th = clamp(sp.x, -MAX * 1.4, MAX * 1.4), sh = clamp(sp.v * 0.04, -2.5, 2.5), key = th.toFixed(3) + sh.toFixed(3);
    if (key === last) return;
    last = key;
    const t = rad(th), cs = Math.cos(t), sn = Math.sin(t);
    const Q = ([a, b, c]) => P(...W(a * cs + c * sn, b, -a * sn + c * cs));
    const QS = (pts) => pts.map(Q);
    depth.setAttribute("d", poly(hull(QS(outline(0.97, -3).concat(outline(0.8, -9))))));
    back.setAttribute("d", poly(QS(outline(1, 0))));
    crease.setAttribute("d", poly(QS(outline(0.93, 0.5))));
    const nk = [[-4.5, 0, 74], [4.5, 0, 74], [3.5, 0, 102], [-3.5, 0, 102], [-4.5, -4, 74], [4.5, -4, 74], [3.5, -4, 102], [-3.5, -4, 102]];
    neck.setAttribute("d", poly(hull(QS(nk))));
    box.setAttribute("d", poly(hull(QS([[-3.5, 0, 101], [3.5, 0, 101], [-2.5, -9, TOP + 4], [2.5, -9, TOP + 4], [-3.5, -4, 101], [3.5, -4, 101], [-2.5, -12, TOP + 2], [2.5, -12, TOP + 2]]))));
    pegs.setAttribute("d", [104, 109].map((c) => seg(Q([-11, -6, c + 2]), Q([11, -6, c]))).join(""));
    let f = "";
    for (const c of [46, 52, 57, 62, 66, 70]) f += seg(Q([-hw(c) * 0.75, 0.6, c]), Q([hw(c) * 0.75, 0.6, c]));
    frets.setAttribute("d", f);
    wedges.setAttribute("d", [77, 83, 89, 95].map((c) => poly(QS([[-4, 0, c], [4, 0, c], [4, 2.2, c + 1], [-4, 2.2, c + 1]]))).join(""));
    bridge.setAttribute("d", poly(QS([[-9, 0, 15], [9, 0, 15], [9, 2.4, 16.5], [-9, 2.4, 16.5]])));
    strs.forEach((s, i) => { const d = sh * (i % 2 ? 1 : -1); s.setAttribute("d", open([Q([SA(i, 16), 2.4, 16]), Q([SA(i, 58) + d, 2.6, 58]), Q([SA(i, 101), 2.4, 101])])); });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const base = P(...W(0, 0, 0)), top = P(...W(0, 0, TOP + 6));
  const mids = strs.map((_, i) => P(...W(SA(i, 58), 2.6, 58))[0]);
  function retarget() {
    let pick = -1;
    if (over) { let bd = Infinity; mids.forEach((m, i) => { const d = Math.abs(m - over[0]); if (d < bd) { bd = d; pick = i; } }); }
    sp.t = over ? clamp((base[0] - over[0]) / 70, -1, 1) * MAX * reach : REST;
    back.classList.toggle("hi", pick < 0);
    strs.forEach((s, i) => { s.classList.toggle("hi", i === pick); s.classList.toggle("lo", i !== pick); });
    read.textContent = over ? Math.round(Math.abs(sp.t)) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = Math.abs(p[0] - base[0]) < 110 && p[1] > top[1] - 10 && p[1] < base[1] + 10 ? p : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "pipa",
  means: "A pipa standing on its round end: the whole lute tilts toward the pointer on a spring, and its four strings shimmer with the swing.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.4],
  tour: [[140, 170], [200, 110], [260, 170], null],
  mount,
});
