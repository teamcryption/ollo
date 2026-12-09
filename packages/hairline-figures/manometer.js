/**
 * Manometer: a U-tube of glass mounted on an upright board, a scale of ticks
 * beside the right arm, the board standing in a low foot. The liquid runs
 * down one arm, round the bend and up the other. The pointer's place left or
 * right of the board is the pressure: the column climbs one arm and falls in
 * the other, on a spring. At rest the right arm stands a little higher,
 * bright. The slider is the reach of the column.
 *
 * The pattern: a continuous read (spring on a level); the hit is the
 * pointer's screen x against the board's rest centre, which never moves.
 */
const {
  Cam, clamp, fit, hull, poly, open, prism, proj, rings, rrect, seg, facing,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const ZF = 8, TOP = 108, AX = 13, TW = 3.5, ZB = 30, ZT = 100, H0 = 60, YT = 2, REST = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, f = null;
  const C = Cam(45, 0.5, 2.05);
  const box = [[-38, -14, 0], [38, 14, 0], [38, -14, 0], [-38, 14, 0], [-30, -3, TOP], [30, 0, TOP]];
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-38, -14, 38, 14, 6, 2);
  put(solid(g), prism(P, front, fr, fi, 0, ZF));
  // the board: a rounded slab standing in x-z
  const board = rrect(-30, ZF, 30, TOP, 8, 6);
  const at = (y) => board.map((q) => P(q.u, y, q.v));
  const bs = solid(g);
  put(bs, { sil: poly(hull(at(-3).concat(at(0)))), crease: poly(at(0)) });
  bs.cr.classList.add("nf");
  let ticks = "";
  for (let z = 36; z <= 94; z += 6) ticks += seg(P(20, 0.2, z), P(z % 18 === 0 ? 26 : 24, 0.2, z));
  mk("path", { d: ticks, class: "nf lo" }, g);
  // the U-tube: outer wall down, round the bend, up; inner wall back
  const U = (r, sgn) => {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const t = Math.PI * (i / 12); pts.push([-r * Math.cos(t), ZB - r * Math.sin(t)]); }
    return sgn > 0 ? pts : pts.reverse();
  };
  const outer = [[-AX - TW, ZT], ...U(AX + TW, 1), [AX + TW, ZT]];
  const inner = [[AX - TW, ZT], ...U(AX - TW, -1), [-AX + TW, ZT]];
  mk("path", { d: poly(outer.concat(inner).map(([x, z]) => P(x, YT, z))), class: "sil" }, g);
  const liquid = mk("path", { class: "nf hi" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const hl = H0 - sp.x, hr = H0 + sp.x, line = [[-AX, hl], ...U(AX, 1), [AX, hr]].map(([x, z]) => P(x, YT, z));
    liquid.setAttribute("d", open(line) + seg(P(-AX - TW, YT, hl), P(-AX + TW, YT, hl)) + seg(P(AX - TW, YT, hr), P(AX + TW, YT, hr)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const cx = P(0, 0, H0)[0], sc = box.map((q) => P(...q));
  const x0 = Math.min(...sc.map((q) => q[0])) - 30, x1 = Math.max(...sc.map((q) => q[0])) + 30;
  const y0 = Math.min(...sc.map((q) => q[1])) - 20, y1 = Math.max(...sc.map((q) => q[1])) + 20;
  function retarget() {
    sp.t = f === null ? REST : clamp(f * reach, -28, 28);
    read.textContent = f === null ? "rest" : `${Math.round(f * reach * 4)} mm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      f = sx < x0 || sx > x1 || sy < y0 || sy > y1 ? null : clamp((sx - cx) / 70, -1, 1);
      retarget();
    },
    leave: () => { f = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "manometer",
  means: "A U-tube manometer on a board: the liquid column climbs one arm and falls in the other toward the pointer's side.",
  rules: [1, 3, 5, 8],
  range: [14, 22, 28],
  tour: [[216, 147], [160, 200], [250, 230], null],
  mount,
});
