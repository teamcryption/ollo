/**
 * Egg washer: a low housing with six spinning brush rollers across its
 * top, each with bristle spokes on its end, and three eggs riding in the
 * valleys between them. The pointer says where along the bed to go: the
 * eggs roll over the brushes toward it, bobbing over each roller while
 * the brushes turn with them, and the leading egg is bright. At rest the
 * eggs sit at the far end, the middle one bright. The slider is the reach.
 *
 * The pattern: one value along a line (spring), with the depth order of
 * eggs and rollers resorted as they pass.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = [-40, -24, -8, 8, 24, 40], R = 5, RZ = 21, YW = 12, GAP = 16, REST = -16, RM = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-52, -15, 0], [52, 15, 0], [52, -15, 0], [-52, 15, 0], [-40, 0, 42], [40, 0, 42]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [hr, hi] = rings(-52, -15, 52, 15, 5, 1.6);
  put(solid(g), prism(P, front, hr, hi, 0, 15));
  const [fr, fi] = rings(-50, -13, 50, 13, 4, 1);
  put(solid(g), prism(P, front, fr, fi, 15, 17));

  const circle = (x, y, z, r, n = 20) => { const o = []; for (let k = 0; k < n; k++) { const t = (k / n) * Math.PI * 2; o.push(P(x + r * Math.cos(t), y, z + r * Math.sin(t))); } return o; };
  const rollers = RX.map((x) => {
    const s = solid(g), sp = mk("path", { class: "nf lo" }, s.g);
    s.sil.setAttribute("d", poly(hull(circle(x, -YW, RZ, R).concat(circle(x, YW, RZ, R)))));
    s.cr.setAttribute("d", poly(circle(x, YW, RZ, R - 0.8)));
    return { key: x, x, grp: s.g, sp };
  });
  const eggs = [0, 1, 2].map((k) => { const grp = mk("g", {}, g); return { k, key: 0, grp, sil: mk("path", { class: "sil" }, grp) }; });

  function egg(e, base) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const th = (i / 10) * Math.PI, c = Math.cos(th), r = 5.4 * Math.sin(th), z = base + 6.5 + (c > 0 ? -6.5 * c : -8.8 * c);
      for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2; pts.push(P(e + r * Math.cos(a), r * Math.sin(a), z)); }
    }
    return poly(hull(pts));
  }

  const cx = spring(REST);
  let last = NaN;
  function draw(c) {
    if (c === last) return;
    last = c;
    const a = -c / R;
    for (const r of rollers) {
      let d = "";
      for (let k = 0; k < 6; k++) { const t = a + (k / 6) * Math.PI * 2; d += seg(P(r.x + 1.2 * Math.cos(t), YW, RZ + 1.2 * Math.sin(t)), P(r.x + (R - 1.4) * Math.cos(t), YW, RZ + (R - 1.4) * Math.sin(t))); }
      r.sp.setAttribute("d", d);
    }
    for (const e of eggs) {
      const x = c + (e.k - 1) * GAP;
      e.key = x;
      e.sil.setAttribute("d", egg(x, 22.5 + 3.5 * Math.abs(Math.sin((Math.PI * x) / GAP))));
    }
    rollers.concat(eggs).sort((p, q) => p.key - q.key).forEach((it) => g.appendChild(it.grp));
  }

  const B = register(stage, (dt) => { const m = stepS(cx, dt); draw(cx.x); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const t = over === null ? REST : clamp(over, -RM * reach, RM * reach);
    cx.t = t;
    const lead = over === null ? 1 : t > REST + 0.5 ? 2 : t < REST - 0.5 ? 0 : 1;
    eggs.forEach((e) => e.sil.classList.toggle("hi", e.k === lead));
    read.textContent = over === null ? "rest" : 40 + Math.round((t - REST) * 1.5) + " eggs";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = Math.abs(x - y) > 140 ? null : x - y; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "eggwasher",
  means: "An egg washer: three eggs roll over the spinning brush rollers toward the pointer, bobbing over each one.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[160, 110], [233, 146], [265, 160], null],
  mount,
});
