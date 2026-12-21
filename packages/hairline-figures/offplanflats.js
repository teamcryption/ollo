/**
 * Off-plan flats: a seven-storey block on its site, beside a tower crane
 * holding a slab. The lower floors are built; the planned ones above stand
 * as a dashed outline. The pointer's height on the block sets how many are
 * built: floors firm up, each dropping into its slot, spreading from the
 * one pointed at. At rest three are built and the top built floor is bright.
 * The slider is how far a floor drops in from.
 *
 * The pattern: one tween a floor, its target read from the rest bands.
 */
const {
  Cam, facing, fillet, fit, open, poly, prism, proj, rings, seg, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 40, D = 28, FH = 10, N = 7, Z = 2, REST = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let drop = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-36, -12, 0], [64, 42, 0], [-36, 4, 92], [62, 6, 91], [0, 0, Z + N * FH + 16]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.7) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const face = (p, pts, cls = "") => mk("path", { class: cls, d: poly(fillet(pts.map((q) => P(...q)), pts.map(() => 0.5), 2)) }, p);
  const line = (p, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, p);

  box(g, -36, -12, 64, 42, 0, Z, 3, 1.4);
  // the crane's mast, behind the block, with its lattice
  box(g, -14, 4, -10, 8, Z, 84, 0.4, 0.4);
  const zz = []; for (let z = Z, k = 0; z <= 84; z += 4, k++) zz.push([k % 2 ? -10 : -14, 8, z]);
  line(g, zz);
  // planned floors: a dashed outline, painted behind the built ones
  for (let i = 0; i < N; i++) {
    const z0 = Z + i * FH, z1 = z0 + FH;
    mk("path", { class: "nf dash", d: poly([P(0, 0, z1), P(W, 0, z1), P(W, D, z1), P(0, D, z1)]) + seg(P(0, D, z0), P(0, D, z1)) + seg(P(W, D, z0), P(W, D, z1)) + seg(P(W, 0, z0), P(W, 0, z1)) }, g);
  }
  // built floors: a slab of wall with windows on both street faces
  const floors = [];
  for (let i = 0; i < N; i++) {
    const z0 = Z + i * FH, z1 = z0 + FH, fg = mk("g", {}, g);
    const s = box(fg, 0, 0, W, D, z0, z1, 1.2, 1);
    for (const x of [4, 16, 28]) {
      if (i === 0 && x === 16) continue;
      face(fg, [[x, D, z0 + 3], [x + 8, D, z0 + 3], [x + 8, D, z0 + 8], [x, D, z0 + 8]]);
      line(fg, [[x + 4, D, z0 + 3], [x + 4, D, z0 + 8]]);
    }
    for (const y of [4, 16]) {
      face(fg, [[W, y, z0 + 3], [W, y + 8, z0 + 3], [W, y + 8, z0 + 8], [W, y, z0 + 8]]);
      line(fg, [[W, y + 4, z0 + 3], [W, y + 4, z0 + 8]]);
    }
    if (i === 0) {
      face(fg, [[15, D, Z], [25, D, Z], [25, D, Z + 7.5], [15, D, Z + 7.5]]);
      line(fg, [[20, D, Z], [20, D, Z + 7.5]]);
      box(fg, 13, D, 27, D + 4, Z + 8, Z + 9.2, 0.5, 0.5);
    }
    floors.push({ g: fg, sil: s.sil, b: tween(i < REST ? 1 : 0), last: NaN, mid: z0 + FH / 2 });
  }
  // the jib, the cab, the counterweight and the slab on the hook
  box(g, -32, 3, -24, 9, 80, 86, 0.6, 0.5);
  box(g, -17, 2, -7, 10, 82, 88, 1, 0.7);
  box(g, -34, 5, 60, 7, 88, 91, 0.4, 0.4);
  mk("path", { class: "nf", d: seg(P(52, 6, 88), P(52, 6, 66)) }, g);
  box(g, 44, 0, 60, 12, 62, 64, 0.6, 0.5);

  const KZ = P(0, 0, 1)[1] - P(0, 0, 0)[1];
  const xs = [P(0, D, 0)[0] - 6, P(W, 0, 0)[0] + 6];
  function hit(p) {
    if (!p || p[0] < xs[0] || p[0] > xs[1]) return -1;
    let best = -1, bd = FH * -KZ * 0.9;
    floors.forEach((f, i) => { const d = Math.abs(P(W / 2, D / 2, f.mid)[1] - p[1]); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  const B = register(stage, (dt, now) => {
    let m = false;
    for (const f of floors) {
      const v = tval(f.b, now);
      if (!tdone(f.b, now)) m = true;
      if (v === f.last) continue;
      f.last = v;
      f.g.setAttribute("visibility", v < 0.02 ? "hidden" : "visible");
      f.g.setAttribute("transform", `translate(0 ${((1 - v) * drop * KZ).toFixed(2)})`);
    }
    return m;
  });
  bag.add(B.unregister);
  let act = -2;
  function choose(a) {
    if (a === act) return;
    const now = performance.now(), from = a < 0 ? REST - 1 : a;
    act = a;
    const n = a < 0 ? REST : a + 1;
    floors.forEach((f, i) => {
      tset(f.b, i < n ? 1 : 0, now, Math.abs(i - from) * 45);
      f.sil.classList.toggle("hi", i === n - 1);
    });
    read.textContent = a < 0 ? "rest" : n + "/" + N;
    B.wake();
  }
  choose(-1);
  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { drop = v; }, destroy: bag.dispose };
}

hairline({
  name: "offplanflats",
  means: "Off-plan flats: a block half built, half dashed outline; floors up to the pointer firm up and drop into place.",
  rules: [1, 2, 5, 6],
  range: [4, 10, 16],
  tour: [[198, 190], [198, 163], [198, 132], null],
  mount,
});
