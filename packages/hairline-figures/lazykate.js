/**
 * Lazy kate: a spinner's bobbin rack, a base and a back board with four
 * bobbins on rods, each a pair of flanges with yarn wound between, and every
 * yarn led up to the eyelet on the board's post. The pointer is where the yarn
 * is drawn from: the bobbins near it spin and give up the most yarn, falling
 * off with distance, so their windings thin. At rest the bobbins hold uneven
 * amounts, one bright. The slider is how quickly they follow (a spring).
 *
 * The pattern: a falloff along a row (terrain's spring per part); the hit is
 * on a fixed plane through the rods, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [-28.5, -9.5, 9.5, 28.5], RZ = 22, RF = 8, REST = [6.5, 7.4, 5.2, 6.9], FAV = 1, EYE = [0, -16, 54];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-40, -18, 0], [40, 16, 0], [40, -18, 0], [-40, 16, 0], [-40, -18, 40], [40, -18, 40], [0, -16, 58]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [ri, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ri, ii, z0, z1)); return s; };
  const ring = (x, z, r, y, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t)); });
  const drum = (x, z, r, y0, y1, n) => poly(hull(ring(x, z, r, y0, n).concat(ring(x, z, r, y1, n))));

  box(-40, -16, 40, 16, 0, 4, 3, 1.2);
  box(-40, -19, 40, -14, 4, 40, 8, 1.2);
  const post = mk("path", { class: "sil", d: poly(hull([P(-1.4, -16, 38), P(1.4, -16, 38), P(-1.4, -16, 52), P(1.4, -16, 52)])) }, g);
  mk("path", { class: "nf sil", d: poly(ring(EYE[0], EYE[2], 2.6, EYE[1], 16)) }, g);
  const threads = XS.map(() => mk("path", { class: "nf lo" }, g));
  const bobs = XS.map((x, k) => {
    const grp = mk("g", {}, g);
    mk("path", { class: "sil", d: drum(x, RZ, 1.4, -14, -12, 12) }, grp);
    mk("path", { class: "sil", d: drum(x, RZ, RF, -12, -10.4) }, grp);
    const yarn = mk("path", { class: "sil" }, grp);
    const wind = mk("path", { class: "nf lo" }, grp);
    mk("path", { class: "sil", d: drum(x, RZ, RF, 10.4, 12) }, grp);
    mk("path", { class: "nf lo", d: poly(ring(x, RZ, 2, 12, 12)) }, grp);
    const dot = mk("circle", { class: "dot off", r: 1.4 }, grp);
    return { x, k, yarn, wind, dot, sp: spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN };
  });
  void post;

  function draw(b) {
    const d = b.sp.x;
    if (Math.abs(d - b.drawn) < 1e-4) return;
    b.drawn = d;
    const ry = REST[b.k] - d * 4.4;
    b.yarn.setAttribute("d", drum(b.x, RZ, ry, -10.4, 10.4));
    const lines = [];
    for (let i = -3; i <= 3; i++) { const y = i * 3 + 0.8 * Math.sin(d * 9 + i); lines.push(seg(P(b.x - 0.6, y, RZ + ry), P(b.x + 0.6, y + 1.5, RZ + ry))); }
    b.wind.setAttribute("d", lines.join(""));
    threads[b.k].setAttribute("d", seg(P(b.x, 0, RZ + ry), P(EYE[0], EYE[1], EYE[2] - 2.6)));
    const a = b.k * 1.3 + d * 7, tip = P(b.x + 5.6 * Math.cos(a), 12, RZ + 5.6 * Math.sin(a));
    b.dot.setAttribute("cx", tip[0].toFixed(2)); b.dot.setAttribute("cy", tip[1].toFixed(2));
  }

  const B = register(stage, (dt) => { let m = false; for (const b of bobs) { if (stepS(b.sp, dt)) m = true; draw(b); } return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = FAV, bd = Infinity, tot = 0;
    for (const b of bobs) {
      const dd = over == null ? Infinity : Math.abs(over - b.x);
      if (dd < bd) { bd = dd; near = b.k; }
      b.sp.t = over == null ? 0 : clamp(1 - dd / 70, 0.2, 1);
      tot += b.sp.t;
    }
    bobs.forEach((b) => { b.yarn.classList.toggle("hi", b.k === near); threads[b.k].classList.toggle("hi", over != null && b.k === near); });
    read.textContent = over == null ? "rest" : "b" + (near + 1) + " · " + Math.round(tot * 10) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], RZ);
      over = Math.abs(x) > 60 || Math.abs(y) > 40 ? null : clamp(x, -32, 32);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const b of bobs) { b.sp.k = 100 * v; b.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "lazykate",
  means: "A lazy kate of four bobbins: those nearest the pointer spin and give up the most yarn, falling off with distance.",
  rules: [1, 2, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[143, 116], [205, 160], [270, 198], null],
  mount,
});
