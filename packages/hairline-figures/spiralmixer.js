/**
 * Spiral mixer: a floor-standing dough mixer, a heavy base with a column at
 * the back, a head cantilevered over a round bowl, a spiral hook hanging
 * from the head into a dome of dough. The pointer's height lifts the head:
 * it tilts up about its pivot on the column and draws the hook out of the
 * dough. At rest the head sits just off level and the dough is bright. The
 * slider is the head's furthest tilt.
 *
 * The pattern: one continuous value on a spring, read from the pointer's
 * screen height, never from the moving head.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rad, rings, ringAt,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const PX = 6, PZ = 87, BX = 42, BY = 25, BR = 17, BZ = 22, RIM = 50, DOME = 59, REST = 5;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const HEAD = fillet([[-2, 80], [66, 80], [66, 96], [-2, 98]], [3, 7, 7, 3], 4);
const HOOK = [[BX, BY, 80], [BX, BY, 66]];
for (let i = 0; i <= 48; i++) { const t = i / 48, a = t * Math.PI * 5; HOOK.push([BX + 4.5 * Math.cos(a), BY + 4.5 * Math.sin(a), 66 - t * 36]); }

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.95);
  const turn = (x, z, deg) => { const s = Math.sin(rad(deg)), c = Math.cos(rad(deg)), dx = x - PX, dz = z - PZ; return [PX + dx * c - dz * s, PZ + dx * s + dz * c]; };
  const lifted = HEAD.map(([x, z]) => { const [a, b] = turn(x, z, 60); return [a, 38, b]; });
  fit(C, [[-4, 2, 0], [66, 48, 0], [66, 2, 0], [-4, 48, 0], ...lifted, [-2, 12, 98]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the base, the column, the bowl and its dome of dough, back to front
  put(solid(g), prism(P, front, ...rings(-4, 2, 66, 48, 8, 2), 0, BZ));
  const [cr, ci] = rings(0, 12, 18, 38, 5, 1.4);
  const col = solid(g);
  put(col, prism(P, front, cr, ci, BZ, 84));
  mk("path", { class: "nf lo", d: seg2(P(18, 22, 70), P(18, 30, 70)) + seg2(P(18, 22, 62), P(18, 28, 62)) }, col.g);
  put(solid(g), prism(P, front, disc(BX, BY, BR), disc(BX, BY, BR - 1.6), BZ, RIM));
  const dough = mk("path", { class: "sil" }, g), dr = [];
  for (const [r, z] of [[BR - 2.5, RIM], [12.5, RIM + 4], [8.5, RIM + 7.5], [4, DOME]]) dr.push(...ringAt(P, disc(BX + 1, BY - 1, r, 28), z));
  dough.setAttribute("d", poly(hull(dr)));
  const hook = mk("path", { class: "nf" }, g);
  const head = solid(g);
  function seg2(a, b) { return "M" + a.join(",") + "L" + b.join(","); }

  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const near = [], far = [];
    for (const [x, z] of HEAD) { const [a, b] = turn(x, z, deg); near.push(P(a, 37, b)); far.push(P(a, 13, b)); }
    head.sil.setAttribute("d", poly(hull(near.concat(far))));
    head.cr.setAttribute("d", poly(near));
    // the hook turns with the head; what lies inside the bowl under the dough stays hidden
    let d = "", runPts = [];
    const flush = () => { if (runPts.length > 1) d += open(runPts); runPts = []; };
    for (const [x, y, z] of HOOK) {
      const [a, b] = turn(x, z, deg), inside = Math.hypot(a - BX, y - BY) < BR && b < DOME - 1;
      if (inside) flush(); else runPts.push(P(a, y, b));
    }
    flush();
    hook.setAttribute("d", d);
  }

  const tilt = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(tilt, dt); draw(tilt.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's screen height between the bowl's foot and above the head, inside the figure's width
  const yb = P(BX, BY, BZ)[1], yt = P(BX, BY, 140)[1], xl = P(-4, 48, 0)[0] - 10, xr = P(66, 2, 0)[0] + 10;
  let on = null;
  function aim(p) {
    const t = p && p[0] > xl && p[0] < xr ? clamp((yb - p[1]) / (yb - yt), 0, 1) : null;
    on = t;
    tilt.t = t === null ? REST : t * max;
    head.sil.classList.toggle("hi", t !== null);
    dough.classList.toggle("hi", t === null);
    read.textContent = t === null ? "rest" : "head " + Math.round(t * max) + "°";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; if (on !== null) { tilt.t = on * max; read.textContent = "head " + Math.round(on * max) + "°"; B.wake(); } }, destroy: bag.dispose };
}

hairline({
  name: "spiralmixer",
  means: "A spiral dough mixer: as the pointer rises the head tilts up off the bowl and lifts the hook out of the dough.",
  rules: [1, 3, 5, 8],
  range: [20, 40, 60],
  tour: [[215, 200], [212, 102], [215, 50], null],
  mount,
});
