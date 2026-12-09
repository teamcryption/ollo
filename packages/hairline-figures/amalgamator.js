/**
 * Dental amalgamator: a squat mixing unit with a hinged lid, and inside, on
 * a short arm over the chamber, a capsule that shakes. The nearer the pointer
 * comes, the further the lid lifts and the wider the capsule throws (its far
 * swing a dashed ghost), so the faster it reads. At rest the lid is ajar.
 * The slider is the top speed, in thousands of rpm.
 *
 * The pattern: a continuous level on a spring, picked by screen distance to
 * the chamber, which never moves; the lid repaints behind the capsule once it
 * stands past upright to the viewer.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, seg, lerp, open, poly, prism, proj, rad, rings, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 30, D = 22, H = 26, T = 3, CZ = 32, CR = 3.8, CL = 9, REST = 0.08;
const [lr, li] = rings(-W, 0, W, 2 * D, 6, 2);
// the lid's ring at thickness w, hinged on the back top edge and opened by a
const lid = (P, ring, a, w) => ring.map((q) => P(q.u, -D + q.v * Math.cos(a) - w * Math.sin(a), H + q.v * Math.sin(a) + w * Math.cos(a)));
const ringX = (P, x, r, n = 22) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), CZ + r * Math.sin(t)); });
const cap = (P, dx) => poly(hull(ringX(P, dx - CL, CR).concat(ringX(P, dx + CL, CR))));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 3.0);
  const A1 = rad(80);
  fit(C, [[-W, -D, 0], [W, D, 0], [W, -D, 0], [-W, D, 0], [-W, -D + 2 * D * Math.cos(A1), H + 2 * D * Math.sin(A1)], [W, -D + 2 * D * Math.cos(A1), H + 2 * D * Math.sin(A1)]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-W, -D, W, D, 7, 2);
  put(solid(g), prism(P, front, br, bi, 0, H));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-20, -13, 20, 13, 5, 4), H)) }, g);
  // a timer slot on the front face
  mk("path", { class: "nf lo", d: poly(fillet([[-16, 8], [16, 8], [16, 15], [-16, 15]].map(([x, z]) => P(x, D, z)), [2, 2, 2, 2])) }, g);
  const lidBack = mk("g", {}, g);
  const ghost = mk("path", { class: "nf dash" }, g);
  mk("path", { class: "nf", d: seg(P(0, 0, H), P(0, 0, CZ)) }, g);
  const capEl = mk("path", { class: "sil" }, g);
  const lidG = mk("g", {}, g), lidSil = mk("path", { class: "sil hi" }, lidG), lidCr = mk("path", { class: "nf lo" }, lidG);

  const lv = spring(REST);
  let last = NaN, behind = false;
  function draw() {
    const v = clamp(lv.x, 0, 1);
    if (Math.abs(v - last) < 0.002) return;
    last = v;
    const a = rad(lerp(16, 80, v)), amp = lerp(0, 7, v);
    lidSil.setAttribute("d", poly(hull(lid(P, lr, a, 0).concat(lid(P, lr, a, T)))));
    const w = a < rad(39) ? T : 0, ring = lid(P, li, a, w);
    lidCr.setAttribute("d", open(run(li, front).map((q) => ring[li.indexOf(q)])));
    capEl.setAttribute("d", cap(P, amp));
    ghost.setAttribute("d", amp > 0.6 ? cap(P, -amp) : "");
    const b = a > rad(58);
    if (b !== behind) { behind = b; (b ? lidBack : g).appendChild(lidG); }
  }
  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(); return m; });
  bag.add(B.unregister);

  const mid = P(0, 0, H);
  function aim(p) {
    const d = p ? Math.hypot(p[0] - mid[0], p[1] - mid[1]) : Infinity, over = d < 150;
    lv.t = over ? clamp(1.15 - d / 120, 0.15, 1) : REST;
    lidSil.classList.toggle("hi", !over);
    capEl.classList.toggle("hi", over);
    read.textContent = over ? Math.round(lv.t * top * 10) * 100 + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "amalgamator",
  means: "A dental amalgamator: the nearer the pointer comes, the further its lid lifts and the faster the capsule inside shakes.",
  rules: [1, 3, 5, 8],
  range: [3, 4.4, 5],
  tour: [[310, 250], [245, 205], [200, 175], null],
  mount,
});
