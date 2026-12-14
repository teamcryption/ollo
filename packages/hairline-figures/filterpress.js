/**
 * Filter press: a row of square filter plates, each with a raised rim and a
 * feed port, hanging between two side rails from a fixed head at the back to
 * a ram stand at the front, whose rod pushes the follower plate. The pointer's
 * place along the rails is where the follower goes: the ram runs out and the
 * plates close up behind it, the pressure rising as they pack. At rest the
 * pack is half open, the follower bright. The slider is the ram's stiffness.
 *
 * The pattern: a continuous value on a spring, read from a fixed plane
 * through the plates' middle.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, XH = -58, TH = 3, W = 20, Z0 = 10, Z1 = 50, OPEN = 11.5, SHUT = 4, XS = 50, REST = 0.45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[XH - 12, -28, 0], [XS + 12, 28, 0], [XS + 12, -28, 58], [XH - 12, 28, 58], [XH - 12, -28, 58]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const yz = (x, ring) => ring.map((q) => P(x, q.u, q.v));
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const rail = (y) => box(XH, y - 2.5, XS, y + 2.5, Z1 - 8, Z1 - 3, 1.5, 0.6);

  box(XH - 12, -28, XH, 28, 0, 58, 4, 1.5);
  rail(-23);
  const plate = rrect(-W, Z0, W, Z1, 4, 6), rim = rrect(-W + 3, Z0 + 3, W - 3, Z1 - 3, 2.5, 6);
  const port = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return { u: 3.2 * Math.cos(a), v: Z1 - 9 + 3.2 * Math.sin(a) }; });
  const plates = [];
  for (let k = 0; k <= N; k++) {
    const grp = mk("g", {}, g);
    plates.push({ k, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp) });
  }
  const rod = mk("path", { class: "sil" }, g);
  rail(23);
  box(XS, -28, XS + 12, 28, 0, 58, 4, 1.5);
  const t = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const v = Math.round(t.x * 500) / 500;
    if (v === last) return;
    last = v;
    const pitch = lerp(OPEN, SHUT, v);
    plates.forEach((p, k) => {
      const x = XH + 0.5 + k * pitch, th = k === N ? TH + 3 : TH;
      p.sil.setAttribute("d", poly(hull(yz(x, plate).concat(yz(x + th, plate)))));
      p.cr.setAttribute("d", poly(yz(x + th, rim)) + poly(yz(x + th, port)));
      p.x = x + th;
    });
    const xr = plates[N].x, ring = (x) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return P(x, 4.5 * Math.cos(a), 30 + 4.5 * Math.sin(a)); });
    rod.setAttribute("d", poly(hull(ring(xr).concat(ring(XS)))));
  }

  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  const xOpen = XH + N * OPEN, xShut = XH + N * SHUT;
  function aim(v) {
    t.t = v ?? REST;
    plates.forEach((p, k) => p.sil.classList.toggle("hi", k === N));
    read.textContent = v == null ? "rest" : Math.round(lerp(1, 16, v)) + " bar";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 30);
      if (x < XH - 14 || x > XS + 14 || Math.abs(y) > 40) aim(null);
      else aim(Math.round(clamp((xOpen - x) / (xOpen - xShut), 0, 1) * 30) / 30);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { t.k = 100 * v; t.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "filterpress",
  means: "A filter press: the ram runs out to the pointer and the filter plates close up behind it, the pressure rising.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[170, 120], [206, 133], [250, 160], null],
  mount,
});
