/**
 * Loanapproval: a desk pad holding a ruled loan form, a post with a hinged
 * stamp arm over the form, and a stack of coins beside it. The pointer's
 * place along the pad is the loan: the arm swings down toward the form on a
 * spring and the coin stack grows, its top coin bright. At rest the arm is
 * half raised over a short stack and the stamp's rubber block is bright.
 * The slider is how stiff the arm's spring is.
 *
 * The pattern: a continuous value from the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PV = [12, 36, 44], L = 58, NC = 11, CX = 108, CY = 22, REST = 0.2;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-2, 4, -4], [122, 70, -4], [122, 4, -4], [-2, 70, -4], [12, 36, 50], [68, 36, 66], [CX, CY, NC * 2.6 + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 2, b = 1, s = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  block(-2, 4, 122, 70, -4, 0, 4, 1.6);
  block(38, 12, 96, 62, 0, 1.2, 1, 0.6);
  let rule = "";
  for (let i = 0; i < 5; i++) rule += seg(P(46, 18 + i * 6, 1.3), P(88 - (i % 2) * 14, 18 + i * 6, 1.3));
  rule += poly([P(60, 48, 1.3), P(88, 48, 1.3), P(88, 57, 1.3), P(60, 57, 1.3)]);
  mk("path", { class: "nf lo", d: rule }, g);
  block(6, 31, 18, 41, 0, PV[2] + 4, 3, 1);
  const arm = mk("path", { class: "sil" }, g), armCr = mk("path", { class: "nf lo" }, g);
  const neck = solid(g), head = solid(g);
  const coins = Array.from({ length: NC }, () => solid(g));

  const t = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", on = false;
  function draw() {
    const key = t.x.toFixed(3) + on;
    if (key === last) return;
    last = key;
    const a = rad(lerp(20, -24, clamp(t.x, 0, 1))), d = [Math.cos(a), 0, Math.sin(a)], n = [-Math.sin(a), 0, Math.cos(a)];
    const at = (s, w, h) => P(PV[0] + s * d[0] + h * n[0], PV[1] + w, PV[2] + s * d[2] + h * n[2]);
    const pts = [];
    for (const s of [-5, L + 4]) for (const w of [-3, 3]) for (const h of [-2.5, 2.5]) pts.push(at(s, w, h));
    arm.setAttribute("d", poly(hull(pts)));
    armCr.setAttribute("d", seg(at(-3, 3, 2.5), at(L + 2, 3, 2.5)));
    const ex = PV[0] + L * d[0], ez = PV[2] + L * d[2];
    block(ex - 3, PV[1] - 3, ex + 3, PV[1] + 3, ez - 9, ez - 2, 2, 0.8, neck);
    block(ex - 9, PV[1] - 8, ex + 9, PV[1] + 8, ez - 16, ez - 9, 2, 1, head);
    const nc = 2 + Math.round(clamp(t.x, 0, 1) * (NC - 2));
    coins.forEach((s, i) => {
      if (i >= nc) { s.sil.setAttribute("d", ""); s.cr.setAttribute("d", ""); s.sil.classList.remove("hi"); return; }
      const ox = (i % 3) * 0.6 - 0.6;
      put(s, prism(P, front, disc(CX + ox, CY, 9), disc(CX + ox, CY, 7.6), i * 2.6, i * 2.6 + 2.2));
      s.sil.classList.toggle("hi", on && i === nc - 1);
    });
    head.sil.classList.toggle("hi", !on);
    read.textContent = on ? nc + " coins" : "rest";
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(v) { on = v !== null; t.t = on ? v : REST; last = ""; B.wake(); }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      set(x > -10 && x < 130 && y > -6 && y < 80 ? clamp((x - 20) / 90, 0, 1) : null);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { t.k = 100 * v; t.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "loanapproval",
  means: "A loan form under a hinged stamp: the pointer along the pad swings the stamp down and grows the coin stack beside it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 200], [220, 200], [280, 200], null],
  mount,
});
