/**
 * Prism bar: an ophthalmic prism bar, a stack of seven wedge prisms that grow
 * stronger toward the foot, with a grip on top, riding up and down a rail on
 * a stand. A tab on the rail marks eye level. The pointer's height is where
 * the bar slides to, on a spring, and the prism the tab points at is bright.
 * At rest the bar is parked mid-way, its middle prism bright. The slider is
 * the prism parked at the tab.
 *
 * The pattern: a single row picked by height; the hit reads the pointer's
 * screen y against the bar's fixed line, and the choice reads the target.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 7, H = 8, A = 8, ZE = 58, RT = 128, GRIP = 12, DS = [2, 4, 6, 8, 10, 12, 15];
const ZMIN = ZE - (N - 0.5) * H, ZMAX = ZE - 0.5 * H;
const wide = (k) => 11 + 2.2 * (N - 1 - k);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let park = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-36, -26, 0], [36, 26, 0], [36, -26, 0], [-36, 26, 0], [-11, 0, RT], [wide(0), 9, ZMAX + N * H + GRIP]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  let a, b;
  [a, b] = rings(-36, -26, 36, 26, 8, 2);
  put(solid(g), prism(P, front, a, b, 0, 5));
  [a, b] = rings(-15, -4, -8, 4, 2, 0.8);
  put(solid(g), prism(P, front, a, b, 5, RT));
  [a, b] = rings(-9, -2.2, -1.5, 2.2, 1, 0.5);
  put(solid(g), prism(P, front, a, b, ZE - 1.6, ZE + 1.6));
  const segs = [];
  for (let k = 0; k < N; k++) segs.push({ k, sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) });
  const grip = solid(g);

  const zFor = (k) => ZE - (k + 0.5) * H;
  const sp = spring(zFor(park));
  let last = NaN;
  function draw(zb) {
    zb = Math.round(zb * 10) / 10;
    if (zb === last) return;
    last = zb;
    for (const s of segs) {
      const z0 = zb + s.k * H, z1 = z0 + H, w = wide(s.k);
      const prof = fillet([[0, z0], [A, z0], [w, z1], [0, z1]], [0.8, 0.8, 0.8, 0.8], 3);
      const near = prof.map(([x, z]) => P(x, 9, z)), far = prof.map(([x, z]) => P(x, -9, z));
      s.sil.setAttribute("d", poly(hull(near.concat(far))));
      s.cr.setAttribute("d", open([P(A - 0.6, 8.4, z0 + 0.6), P(w - 0.8, 8.4, z1 - 0.4), P(0.6, 8.4, z1 - 0.4)]));
    }
    const top = zb + N * H, [r, i] = rings(1, -5, 10, 5, 2.5, 1);
    put(grip, prism(P, front, r, i, top, top + GRIP));
  }
  function mark() {
    const k = clamp(Math.floor((ZE - sp.t) / H), 0, N - 1);
    segs.forEach((s) => s.sil.classList.toggle("hi", s.k === k));
    return k;
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  draw(sp.x);

  // the hit: the pointer's screen y read as a height on the bar's line, which never moves
  const [bx, y0] = P(4, 0, 0), y100 = P(4, 0, 100)[1];
  function move([sx, sy]) {
    if (Math.abs(sx - bx) > 120) return leave();
    const zp = ((sy - y0) / (y100 - y0)) * 100;
    sp.t = clamp(zp - (N * H) / 2, ZMIN, ZMAX);
    read.textContent = DS[N - 1 - mark()] + "Δ";
    B.wake();
  }
  function leave() { sp.t = zFor(park); mark(); read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { park = Math.round(v); leave(); }, destroy: bag.dispose };
}

hairline({
  name: "prismbar",
  means: "A prism bar on its stand: the bar slides up or down to the pointer's height, and the prism at eye level is bright.",
  rules: [1, 3, 5, 8],
  range: [0, 3, 6],
  tour: [[205, 103], [205, 234], [205, 160], null],
  mount,
});
