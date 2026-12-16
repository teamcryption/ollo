/**
 * Site hoarding: a corner run of hoarding panels with a hazard band along the
 * top, round a half-built concrete frame, with a two-leaf gate in each run.
 * The pointer opens the gate on its side of the corner, wider the closer it
 * is, the other staying nearly shut. At rest one gate stands half open,
 * bright. The slider is how wide the gates swing.
 *
 * The pattern: two continuous springs; the hit is the pointer's screen x
 * against the gates' resting middles, which never move.
 */
const {
  Cam, clamp, facing, fit, open, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid, rad,
} = HL;

const FX = 98, FY = 98, H = 36, T = 2.4, LEAF = 27, GA = 25, REST = [48, 8], SHUT = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, over = null;
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[0, 0, -3], [126, 0, -3], [0, 126, -3], [126, 126, -3], [12, 12, 72]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const el = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, b ? i : null, z0, z1)); return el; };
  block(0, 0, 126, 126, 5, 1.6, -3, 0);

  // the half-built frame: two floors on columns, starter columns over them
  const cols = [[16, 16], [16, 42], [42, 16], [16, 68], [68, 16], [42, 42], [42, 68], [68, 42], [68, 68]];
  for (const [z0, z1] of [[0, 25], [28, 50]]) {
    for (const [x, y] of cols) block(x - 2.2, y - 2.2, x + 2.2, y + 2.2, 0.8, 0, z0, z1);
    block(10, 10, 74, 74, 2, 1.2, z1, z1 + 3);
  }
  for (const [x, y] of cols) if (x + y < 100) block(x - 2, y - 2, x + 2, y + 2, 0.8, 0, 53, 64);

  // hoarding marks on a face from a to b (floor points): a hazard band under the top edge
  const marks = (a, b) => {
    const q = (t, z) => P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z), n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
    let d = seg(q(0.04, H - 8), q(0.96, H - 8));
    for (let k = 0; k < n; k++) d += seg(q((k + 0.15) / n, H - 7.2), q((k + 0.85) / n, H - 1.6));
    return d;
  };
  // fixed panels and posts, far to near, in each run
  const run = (horiz) => {
    const bx = (a, b, e, z, r, c) => (horiz ? block(a, FY - e, b, FY + T + e, r, c, 0, z) : block(FX - e, a, FX + T + e, b, r, c, 0, z));
    const F = (t) => (horiz ? [t, FY + T] : [FX + T, t]);
    for (const [a, b] of [[6, GA], [GA + LEAF * 2, FX]]) {
      mk("path", { class: "nf lo", d: marks(F(a + 1), F(b - 1)) }, bx(a, b, 0, H, 0.6, 0).g);
      for (const t of horiz || b < FX ? [a, b] : [a]) bx(t - 1.8, t + 1.8, 0.8, H + 4, 0.9, 0.6);
    }
  };
  run(false); run(true);

  // four leaves, each turning on its post
  const gates = [true, false].map((horiz, k) => ({
    k, sp: spring(REST[k], { eps: 0.05 }), drawn: NaN,
    sx: (horiz ? P(GA + LEAF, FY, H / 2) : P(FX, GA + LEAF, H / 2))[0],
    leaves: [0, 1].map((far) => { const el = solid(g); return { far, el, m: mk("path", { class: "nf lo" }, el.g) }; }),
  }));
  const [LR, LI] = rings(1.4, 0, LEAF - 0.5, T, 0.6, 0.5);
  function draw(gt) {
    const deg = gt.sp.x;
    if (deg === gt.drawn) return;
    gt.drawn = deg;
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    for (const lf of gt.leaves) {
      // along the run (u) and out from it (v); the far leaf is the near one mirrored
      const map = (u, v) => {
        const a = u * c - v * s, o = u * s + v * c, al = lf.far ? GA + LEAF * 2 - a : GA + a;
        return gt.k === 0 ? [al, FY + o] : [FX + o, al];
      };
      const tr = (ring) => ring.map((q) => { const [x, y] = map(q.u, q.v), [x0, y0] = map(0, 0), [x1, y1] = map(q.nu, q.nv); return { u: x, v: y, nu: x1 - x0, nv: y1 - y0 }; });
      const out = map(0, 1), o0 = map(0, 0), vis = out[0] - o0[0] + out[1] - o0[1] > 0, v = vis ? T : 0;
      const paths = prism(P, front, tr(LR), null, 1.5, H);
      lf.el.sil.setAttribute("d", paths.sil);
      const q = (u, z) => P(...map(u, v), z);
      // outside: the hazard band; inside: the leaf's frame and brace
      lf.m.setAttribute("d", vis ? marks(map(2.4, v), map(LEAF - 1.5, v)) : open([q(3, 4), q(LEAF - 2, 4), q(LEAF - 2, H - 3), q(3, H - 3), q(3, 4), q(LEAF - 2, H - 3)]));
    }
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const gt of gates) { if (stepS(gt.sp, dt)) m = true; draw(gt); }
    return m;
  });
  bag.add(B.unregister);

  const mid = P(FX, FY, 0)[0];
  function retarget() {
    const on = over === null ? 0 : over < mid ? 0 : 1;
    for (const gt of gates) {
      const near = over === null ? 0 : clamp(1.25 - Math.abs(over - gt.sx) / 95, 0.2, 1);
      gt.sp.t = over === null ? REST[gt.k] : gt.k === on ? max * near : SHUT;
      for (const lf of gt.leaves) lf.el.sil.classList.toggle("hi", gt.k === on);
    }
    read.textContent = over === null ? "rest" : Math.round(gates[on].sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = p[0] > 30 && p[0] < 370 && p[1] > 20 && p[1] < 310 ? p[0] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "sitehoarding",
  means: "Hoarding round a half-built frame: the gate on the pointer's side swings open, wider the closer the pointer is.",
  rules: [1, 3, 5, 6],
  range: [60, 100, 110],
  tour: [[264, 211], [138, 209], [300, 190], null],
  mount,
});
