/**
 * Masenqo: the Ethiopian one-string fiddle, a diamond box covered in skin, a
 * long neck through it with a big tuning peg, one string over a bridge, and
 * its arched bow resting on the string. The pointer is where the hand draws
 * the bow: the bow slides along its length until that point, the hair always
 * on the string. At rest the bow sits drawn a little to the right and the
 * string is bright. The slider is how quickly the bow follows.
 *
 * The pattern: a continuous slide (a spring on one offset); the hit is the
 * ground-parallel plane through the bow's hair, which never moves.
 */
const { Cam, clamp, fillet, fit, hull, poly, open, proj, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function ring(c, ax, r, n = 24) {
  const a = norm(ax), u = norm(cross(a, Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cross(a, u);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, c1 = Math.cos(t) * r, s1 = Math.sin(t) * r; return [0, 1, 2].map((j) => c[j] + c1 * u[j] + s1 * v[j]); });
}
const DIA = [[0, 58], [20, 26], [0, 3], [-20, 26]], TH = 5, HZ = 66, HL2 = 38, OREST = 14, OMAX = 28;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[0, 0, -6], [0, 0, 138], [-OMAX - HL2, 6, HZ], [OMAX + HL2, 6, HZ + 14], [-20, -5, 26], [20, 5, 26], [0, 16, 118]], 200, 166);
  const P = proj(C), pr = (pts) => pts.map((p) => P(p[0], p[1], p[2]));
  const tube = (a, b, r, n) => poly(hull(pr(ring(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], r, n)).concat(pr(ring(b, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], r, n)))));
  const g = mk("g", {}, svg);
  // the peg's far half, the neck, the near half and its grip
  mk("path", { class: "sil", d: tube([0, -9, 118], [0, 0, 118], 2, 16) }, g);
  put(solid(g), { sil: tube([0, 0, -6], [0, 0, 134], 2.3, 20), crease: "" });
  put(solid(g), { sil: tube([0, 0, 133], [0, 0, 138], 3.2, 20), crease: poly(pr(ring([0, 0, 138], [0, 0, 1], 2.2, 20))) });
  mk("path", { class: "sil", d: tube([0, 0, 118], [0, 10, 118], 2, 16) }, g);
  put(solid(g), { sil: tube([0, 10, 118], [0, 16, 118], 4.4, 20), crease: poly(pr(ring([0, 16, 118], [0, 1, 0], 3.3, 20))) });
  // the diamond box: its two faces hulled, the near face as the crease
  const face = fillet(DIA, [4, 4, 4, 4]);
  const at = (y, k) => face.map(([u, w]) => P(u * k, y, 26 + (w - 26) * k));
  put(solid(g), { sil: poly(hull(at(-TH, 1).concat(at(TH, 1)))), crease: poly(at(TH, 0.92)) });
  put(solid(g), { sil: tube([-5, 7, 18], [5, 7, 18], 1.8, 12), crease: "" });
  const str = mk("path", { class: "nf", d: open(pr([[0, TH + 0.5, 6], [0, 8.8, 18], [0, 2.6, 116]])) }, g);
  const bow = { stick: mk("path", { class: "sil" }, g), hair: mk("path", { class: "nf" }, g), tip: mk("path", { class: "sil" }, g) };
  const sp = spring(OREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function band(pts, w) {
    const L = [], R = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const n = Math.hypot(nx, ny) || 1; nx /= n; ny /= n;
      L.push([p[0] + nx * w, p[1] + ny * w]); R.unshift([p[0] - nx * w, p[1] - ny * w]);
    });
    const pl = L.concat(R);
    return poly(fillet(pl, pl.map(() => w * 0.8)));
  }

  function draw() {
    const o = sp.x;
    if (Math.abs(o - last) < 0.01) return;
    last = o;
    const y = 5.9, tilt = (u) => 0.12 * u;
    const a = [o - HL2, y, HZ + tilt(o - HL2)], b = [o + HL2, y, HZ + tilt(o + HL2)];
    const pts = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, u = o - HL2 - 2 + (2 * HL2 + 4) * t; pts.push(P(u, y, HZ + tilt(u) + 1.5 + 13 * Math.sin(Math.PI * t))); }
    bow.stick.setAttribute("d", band(pts, 1.7));
    bow.hair.setAttribute("d", open(pr([a, b])));
    bow.tip.setAttribute("d", tube([o - HL2 - 1, y, HZ + tilt(o - HL2) - 1], [o - HL2 + 7, y, HZ + tilt(o - HL2) + 2], 2.4, 14));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? OREST : over;
    str.classList.toggle("hi", over === null);
    for (const k of ["stick", "hair", "tip"]) bow[k].classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round((HL2 - over) * 0.9 + 6) + " cm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], HZ);
      over = Math.abs(y - 6) > 50 || Math.abs(x) > 90 ? null : clamp(x, -OMAX, OMAX);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "masenqo",
  means: "A masenqo, the Ethiopian one-string fiddle: its arched bow slides across the string to where the pointer draws it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[185, 159], [110, 125], [290, 190], null],
  mount,
});
