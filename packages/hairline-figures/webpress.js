/**
 * Rotary web press: one printing unit on a base, a tall frame carrying a
 * stack of four cylinders (plate, blanket, blanket, plate), a paper reel
 * feeding a web under a dancer roller and through the nip. The pointer is the
 * throttle: the further along the press it is, the faster it runs, so the
 * cylinders turn, the reel runs down, the printed marks run on and the dancer
 * rises as the web goes taut. At rest it idles, the dancer bright.
 * The slider is how quickly the press answers (a stiffer or softer spring).
 *
 * The pattern: a continuous value (terrain's spring) read from the floor's
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 22, CY = [[0, 66, 8, 1], [0, 49.5, 8.5, -1], [0, 32, 8.5, 1], [0, 15.5, 8, -1]];
const REEL = [-48, 22, 14], DX = -28, REST = 0.15, NIP = 41;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-64, -32, 0], [44, 30, 0], [44, -32, 0], [-64, 30, 0], [-34, -32, 82], [22, -32, 82], [0, 24, 74]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [ri, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ri, ii, z0, z1)); return s; };
  // a disc in the x–z plane at depth y, as projected points
  const ring = (x, z, r, y, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t)); });
  const cyl = (x, z, r, cls = "sil") => {
    const grp = mk("g", {}, g);
    mk("path", { class: cls, d: poly(hull(ring(x, z, r, -W - 2).concat(ring(x, z, r, W + 2)))) }, grp);
    mk("path", { class: "nf lo", d: poly(ring(x, z, r - 1.2, W + 2)) }, grp);
    return { x, z, r, grp, mark: mk("path", { class: "nf lo" }, grp), dot: mk("circle", { class: "dot off", r: 1.5 }, grp) };
  };

  box(-64, -30, 44, 30, 0, 6, 4, 1.6);
  const frame = box(-36, -34, 22, -30, 6, 82, 7, 1.4);
  mk("path", { class: "nf lo", d: seg(P(DX, -30, 10), P(DX, -30, 36)) }, frame.g);
  box(REEL[0] - 3, -34, REEL[0] + 3, -30, 6, REEL[1] + 3, 1.4, 0.6);
  const reel = cyl(REEL[0], REEL[1], REEL[2]);
  const core = reel.grp.children[0], face = reel.grp.children[1];
  const web = [0, 1, 2].map(() => ({ q: mk("path", { class: "sil" }, g), m: mk("path", { class: "nf lo" }, g) }));
  // paint order: reel, the two lower runs of web, the dancer, lower cylinders, the run out, upper cylinders
  const dancer = { grp: mk("g", {}, g) };
  dancer.body = mk("path", { class: "sil" }, dancer.grp);
  dancer.end = mk("path", { class: "nf lo" }, dancer.grp);
  const cyls = [3, 2].map((i) => ({ ...cyl(CY[i][0], CY[i][1], CY[i][2]), dir: CY[i][3] }));
  web[2].q.parentNode.appendChild(web[2].q); web[2].m.parentNode.appendChild(web[2].m);
  for (const i of [1, 0]) cyls.push({ ...cyl(CY[i][0], CY[i][1], CY[i][2]), dir: CY[i][3] });
  reel.dir = 1; cyls.push(reel);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const s = sp.x;
    if (Math.abs(s - drawn) < 1e-4) return;
    drawn = s;
    const th = s * Math.PI * 3.2, zd = lerp(9, 30, s), rr0 = lerp(15, 8, s);
    reel.r = rr0;
    core.setAttribute("d", poly(hull(ring(REEL[0], REEL[1], rr0, -W - 2).concat(ring(REEL[0], REEL[1], rr0, W + 2)))));
    face.setAttribute("d", poly(ring(REEL[0], REEL[1], rr0 - 1.2, W + 2)) + poly(ring(REEL[0], REEL[1], 4, W + 2, 16)));
    for (const c of cyls) {
      const a = th * c.dir * (12 / Math.max(c.r, 8)) + c.x * 0.1, rr = c.r - 2.4;
      const tip = P(c.x + rr * Math.cos(a), W + 2, c.z + rr * Math.sin(a));
      c.mark.setAttribute("d", seg(P(c.x, W + 2, c.z), tip));
      c.dot.setAttribute("cx", tip[0].toFixed(2)); c.dot.setAttribute("cy", tip[1].toFixed(2));
    }
    dancer.body.setAttribute("d", poly(hull(ring(DX, zd, 4, -W - 4, 16).concat(ring(DX, zd, 4, W + 2, 16)))));
    dancer.end.setAttribute("d", poly(ring(DX, zd, 2.6, W + 2, 16)));
    const pts = [[REEL[0], REEL[1] + rr0], [DX, zd - 4], [0, NIP], [44, NIP]];
    let s0 = 0;
    for (let k = 0; k < 3; k++) {
      const [a, b] = [pts[k], pts[k + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      web[k].q.setAttribute("d", poly([P(a[0], -W, a[1]), P(b[0], -W, b[1]), P(b[0], W, b[1]), P(a[0], W, a[1])]));
      const ms = [];
      for (let d = ((s * 70 - s0) % 9 + 9) % 9; d < L - 1; d += 9) {
        const t = d / L, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t);
        ms.push(seg(P(x, -W + 3, z), P(x, -W + 9, z)));
      }
      web[k].m.setAttribute("d", ms.join(""));
      s0 += L;
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over == null ? REST : over;
    dancer.body.classList.toggle("hi", over == null);
    for (const w of web) w.q.classList.toggle("hi", over != null);
    read.textContent = over == null ? "rest" : Math.round(over * 1200) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < -80 || x > 70 || Math.abs(y) > 60 ? null : Math.round(clamp((x + 70) / 115, 0.2, 1) * 20) / 20;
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
  name: "webpress",
  means: "A rotary web press: the further along it the pointer is, the faster it runs, and the dancer roller rises as the web goes taut.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 196], [200, 225], [254, 253], null],
  mount,
});
