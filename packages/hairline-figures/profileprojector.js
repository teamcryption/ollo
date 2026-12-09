/**
 * Profile projector: a tall cabinet with a round screen on its face, and in
 * front of it a stage on a column, a small part on the table and a hand wheel
 * at its side. The pointer's place across the base turns the wheel, and the
 * part's bright shadow on the screen grows with it. At rest the shadow is at
 * a modest size. The slider is how quickly the projector follows.
 *
 * The pattern: a continuous input on a spring; the hit is a fixed screen band.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const YS = -14, ZS = 70, RS = 24, REST = 0.3;
const PROF = [[-11, 3], [-5, 3], [-5, 6.5], [4, 6.5], [4, 4.5], [11, 4.5]];
const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-40, -42, -5], [40, 34, -5], [40, -42, -5], [-40, 34, -5], [-32, -42, 100], [32, -42, 100], [30, 12, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const col = (cx, cy, r, b, z0, z1) => put(solid(g), prism(P, front, at(circ(r, 24), cx, cy), at(circ(r - b, 24), cx, cy), z0, z1));
  const onScreen = (u, w, dy = 0) => P(u, YS + 0.05 + dy, ZS + w);
  box(-40, -42, 40, 34, 4, 1.5, -5, 0);
  box(-32, -42, 32, YS, 4, 1.5, 0, 100);
  mk("path", { class: "nf", d: poly(circ(RS, 48).map((q) => onScreen(q.u, q.v))) }, g);
  mk("path", { class: "nf lo", d: seg(onScreen(-RS + 3, 0), onScreen(RS - 3, 0)) + seg(onScreen(0, -RS + 3), onScreen(0, RS - 3)) }, g);
  const shadow = mk("path", { class: "nf hi" }, g);
  col(0, 10, 5, 1.2, 0, 30);
  box(-18, -4, 18, 22, 2, 1, 30, 36);
  col(-2, 8, 3.2, 0.8, 36, 44);
  // the hand wheel: a disc on the table's +x side, axis along x
  const WY = 9, WZ = 33, WR = 9;
  const disc = (x, r, n = 32) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, WY + r * Math.cos(t), WZ + r * Math.sin(t)); });
  mk("path", { class: "sil", d: poly(hull(disc(18, WR).concat(disc(22, WR)))) }, g);
  mk("path", { class: "nf lo", d: poly(disc(22, WR - 1.6)) }, g);
  const spokes = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw(t) {
    const key = t.toFixed(3);
    if (key === last) return;
    last = key;
    const m = 0.8 + t * 1.1;
    const pts = PROF.map(([u, w]) => onScreen(u * m, w * m, 0.05)).concat(PROF.slice().reverse().map(([u, w]) => onScreen(u * m, -w * m, 0.05)));
    shadow.setAttribute("d", poly(pts));
    let d = "";
    for (let k = 0; k < 3; k++) {
      const a = t * 9 + (k * Math.PI * 2) / 3;
      d += seg(P(22.05, WY + 1.5 * Math.cos(a), WZ + 1.5 * Math.sin(a)), P(22.05, WY + (WR - 1.6) * Math.cos(a), WZ + (WR - 1.6) * Math.sin(a)));
    }
    spokes.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const mv = stepS(sp, dt); draw(sp.x); return mv; });
  bag.add(B.unregister);

  // a fixed band across the base, by screen x: it never moves under the pointer
  const xa = P(-40, 34, 0)[0], xb = P(40, -42, 0)[0];
  function set(t) {
    sp.t = t ?? REST;
    read.textContent = t == null ? "rest" : `${Math.round((0.8 + t * 1.1) * 10)}x`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(sx < xa - 10 || sx > xb + 10 || sy < 15 || sy > 305 ? null : clamp((sx - xa) / (xb - xa), 0, 1)),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw(REST);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "profileprojector",
  means: "A profile projector: moving across turns the stage wheel, and the part's shadow on the round screen grows.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[234, 262], [108, 238], [289, 242], null],
  mount,
});
