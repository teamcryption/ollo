/**
 * Lather machine: a chrome hot-lather canister on a base, with a push-button
 * on its cap and a spout that turns down over a small tray. The pointer is
 * the hand: the nearer it comes to the spout, the more the button sinks and
 * the taller the dollop of foam on the tray builds, leaning toward it. At
 * rest a small dollop sits on the tray and the button is bright. The slider
 * is how quickly the foam follows.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, run, spring, stepS, unproj, rings,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 14, BODY = 52, NZ = 42, TX = 32, TZ = 6, REST = 0.3;
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-R - 4, -R - 4, 0], [TX + 14, R + 4, 0], [TX + 14, -R - 4, 0], [-R - 4, R + 4, 0], [0, 0, BODY + 13], [TX + 8, 8, NZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-R - 4, -R - 4, TX + 14, R + 4, 8, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  put(solid(g), prism(P, front, disc(0, 0, R), disc(0, 0, R - 1.5), 4, BODY));
  put(solid(g), prism(P, front, disc(0, 0, R + 1.2), disc(0, 0, R - 0.6), BODY, BODY + 5));
  const button = solid(g);
  put(solid(g), prism(P, front, disc(TX, 0, 10), disc(TX, 0, 8.4), 4, TZ));
  const foam = solid(g), tiers = mk("path", { class: "nf lo" }, foam.g);
  // the spout: a bar out of the canister, turning down at its end
  const sp = solid(g), tip = solid(g);
  { const pts = []; for (const x of [R - 2, TX]) for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(P(x, 2.8 * Math.cos(t), NZ + 2.8 * Math.sin(t))); }
    sp.sil.setAttribute("d", poly(hull(pts))); }
  put(tip, prism(P, front, disc(TX, 0, 3), disc(TX, 0, 2), NZ - 9, NZ + 2.6));

  const vol = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) }), lx = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) }), ly = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  const prof = [[0, 1], [0.12, 1], [0.34, 0.86], [0.42, 0.74], [0.62, 0.6], [0.7, 0.46], [0.86, 0.3], [1, 0.08]];
  function draw() {
    const v = vol.x, key = [v, lx.x, ly.x].map((q) => q.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const rb = 4 + v * 4.5, h = 4 + v * 22, pts = [];
    const ringOf = (t, f) => disc(TX + lx.x * t, ly.x * t, rb * f, 24);
    for (const [t, f] of prof) pts.push(...ringOf(t, f).map((q) => P(q.u, q.v, TZ + h * t)));
    foam.sil.setAttribute("d", poly(hull(pts)));
    tiers.setAttribute("d", [[0.38, 0.8], [0.66, 0.53]].map(([t, f]) => open(run(ringOf(t, f), front).map((q) => P(q.u, q.v, TZ + h * t)))).join(""));
    put(button, prism(P, front, disc(0, 0, 4.5), disc(0, 0, 3.5), BODY + 5, BODY + 9 - v * 3));
  }
  const B = register(stage, (dt) => { const a = stepS(vol, dt), b = stepS(lx, dt), c = stepS(ly, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function aim(p) {
    let on = false;
    if (p) {
      const [wx, wy] = unproj(C, p[0], p[1], TZ), dx = wx - TX, dy = wy, r = Math.hypot(dx, dy);
      if (r < 70) {
        on = true;
        vol.t = clamp(1 - r / 70, 0.15, 1) * 0.85 + 0.15;
        const k = Math.min(1, 5 / (r || 1));
        lx.t = dx * k; ly.t = dy * k;
        read.textContent = Math.round(2 + vol.t * 28) + " ml";
      }
    }
    if (!on) { vol.t = REST; lx.t = 0; ly.t = 0; read.textContent = "rest"; }
    button.sil.classList.toggle("hi", !on);
    foam.sil.classList.toggle("hi", on);
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { for (const s of [vol, lx, ly]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "latherdispenser",
  means: "A hot-lather machine: as the pointer nears the spout the button sinks and a dollop of foam builds toward it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[233, 233], [200, 205], [174, 178], null],
  mount,
});
