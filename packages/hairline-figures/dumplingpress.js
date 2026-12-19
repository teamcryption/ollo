/**
 * Dumpling press: a round mould split down its hinge into two half-discs,
 * each with a long handle, a round of dough laid across both and a spoon of
 * filling on one side. The pointer is the hand: the nearer it comes, the
 * further the free half folds up and over on its hinge, carrying its half of
 * the dough shut onto the filling. At rest the mould stands partly open, its
 * handle bright. The slider is how far it closes.
 *
 * The pattern: one continuous value (a spring on the fold); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, fit, hull, poly, proj, unproj, spring, stepS, clamp,
  disposer, mk, pointer, register,
} = HL;

const D = Math.PI / 180, R = 26, RD = 21, PL = 2.4, HZ = 3.8, REST = 38, MAX = 168;
// a half-disc on the +u side, as [u, v] points: the arc, then the hinge edge
const half = (r, n = 20) => { const o = []; for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + (i / n) * Math.PI; o.push([r * Math.cos(t), r * Math.sin(t)]); } return o; };
const area = (q) => { let a = 0; q.forEach((p, i) => { const n = q[(i + 1) % q.length]; a += p[0] * n[1] - n[0] * p[1]; }); return a; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = MAX * value;
  const C = Cam(45, 0.5, 3.5);
  // the free half's points at a fold th: local [u, v, w], w measured from the hinge line at height HZ
  const fold = (pts, th) => { const c = Math.cos(th * D), s = Math.sin(th * D); return pts.map(([u, v, w]) => [w * s - u * c, v, HZ + u * s + w * c]); };
  const flat = (q, w) => q.map(([u, v]) => [u, v, w]);
  const plateB = flat(half(R), -HZ).concat(flat(half(R), PL - HZ)), topB = flat(half(R - 1.6), PL - HZ), botB = flat(half(R - 1.6), -HZ);
  const doughB = flat(half(RD), PL + 0.9 - HZ), handleB = [];
  for (const [u, v] of [[R - 2, -2.6], [R + 22, -2.4], [R + 22, 2.4], [R - 2, 2.6]]) handleB.push([u, v, -HZ + 0.6], [u, v, -HZ + 2.2]);
  const mir = (pts) => pts.map(([x, y, z]) => [x, y, z + HZ]);
  fit(C, mir(plateB).concat(plateB, fold(handleB, 0), fold(handleB, 90), mir(handleB)), 200, 168);
  const P = proj(C), pr = (pts) => pts.map((p) => P(p[0], p[1], p[2]));
  const sTop = Math.sign(area(pr(fold(topB, 0))));
  const g = mk("g", {}, svg);
  // the free half hinges from the far side (-x); the fixed half lies on the ground at +x, nearest
  const gb = mk("g", {}, g), ga = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(pr(mir(plateB)))) }, ga);
  mk("path", { class: "nf lo", d: poly(pr(mir(topB))) }, ga);
  mk("path", { d: poly(pr(mir(doughB))) }, ga);
  const fill = mk("path", { class: "nf" }, ga);
  mk("path", { class: "sil", d: poly(hull(pr(mir(handleB)))) }, ga);
  const plate = mk("path", { class: "sil" }, gb), crease = mk("path", { class: "nf lo" }, gb);
  const dough = mk("path", {}, gb), handle = mk("path", { class: "sil" }, gb);
  const sp = spring(REST);
  let last = NaN, state = "";
  // paint order: behind the fixed half until it passes upright; its dough only on the face we see
  function order(over, up) {
    const s = over + "" + up;
    if (s === state) return;
    state = s;
    if (over) ga.after(gb); else gb.after(ga);
    const seq = over ? [plate, crease, handle] : [handle, plate, crease];
    if (up) seq.push(dough); else seq.unshift(dough);
    for (const el of seq) gb.append(el);
  }

  function draw() {
    const th = sp.x;
    if (Math.abs(th - last) < 1e-3) return;
    last = th;
    const k = clamp(th / MAX, 0, 1), mound = [];
    for (const [r, z] of [[7, 0], [5.5, 2.2 * (1 - 0.5 * k)], [3, 3.4 * (1 - 0.5 * k)]]) for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; mound.push([8 + r * Math.cos(t), r * Math.sin(t), PL + 0.9 + z]); }
    fill.setAttribute("d", poly(hull(pr(mound))));
    plate.setAttribute("d", poly(hull(pr(fold(plateB, th)))));
    handle.setAttribute("d", poly(hull(pr(fold(handleB, th)))));
    const top = pr(fold(topB, th)), faceUp = Math.sign(area(top)) === sTop;
    crease.setAttribute("d", poly(faceUp ? top : pr(fold(botB, th))));
    dough.setAttribute("d", poly(pr(fold(doughB, th))));
    order(th > 90, faceUp);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(d) {
    const t = d == null ? REST : REST + (max - REST) * clamp(1 - (d - 12) / 55, 0, 1);
    sp.t = t;
    handle.classList.toggle("hi", d == null);
    plate.classList.toggle("hi", d != null);
    read.textContent = d == null ? "rest" : Math.round(t) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y); set(d > 80 ? null : d); },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { max = Math.min(176, MAX * v); }, destroy: bag.dispose };
}

hairline({
  name: "dumplingpress",
  means: "A hinged dumpling mould: the nearer the pointer, the further its free half folds shut over the dough round.",
  rules: [1, 3, 5, 6],
  range: [0.4, 1, 1.05],
  tour: [[130, 235], [180, 225], [212, 217], null],
  mount,
});
