/**
 * Morse key: a straight telegraph key on a wooden base, a brass lever on a
 * trunnion between two posts, a round knob at its front, a spring under its
 * tail, a contact anvil under its nose and two binding posts at the back. The
 * pointer is the operator's hand: as it moves down past the knob the lever
 * presses down on its spring, and when it meets the anvil a bright spark shows
 * at the contact; a short touch reads dot, a held one dash. At rest the lever
 * sits lifted by its spring, the knob bright. The slider is the spring.
 *
 * The pattern: a continuous press (one spring, on the lever's angle); the hit
 * is a fixed band of the screen under the knob's rest position.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = -12, PZ = 16, TH = 1.4, LW = 1.7, L0 = -15, L1 = 31, LK = 26, LC = 18, LS = -9;
const A0 = -2.5 * Math.PI / 180, A1 = 7 * Math.PI / 180, DASH = 320;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** The lever's centreline at distance l from the pivot, tipped by a (front down). */
const at = (l, a) => [PX + l * Math.cos(a), PZ - l * Math.sin(a)];
const ZC = at(LC, A1)[1] - TH;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.75);
  fit(C, [[-34, -15, 0], [34, 15, 0], [34, -15, 0], [-34, 15, 0], [at(LK, A0)[0], 0, at(LK, A0)[1] + 12], [at(L0, A1)[0], 0, at(L0, A1)[1] + 3]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const post = (x, y, r, z0, z1, cr = true) => put(solid(g), prism(P, front, disc(x, y, r), cr ? disc(x, y, r - 0.7) : null, z0, z1));
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // far to near: the base, the far binding post and trunnion, the spring, the anvil
  block(-34, -15, 34, 15, 4, 1.5, 0, 5);
  post(-27, -9, 2.6, 5, 10);
  block(PX - 2.5, -7.5, PX + 2.5, -4.2, 1, 0.5, 5, PZ + 3);
  const sx = at(LS, 0)[0];
  post(sx, 0, 1.6, 5, 8, false);
  const coil = mk("path", { class: "nf sil" }, g);
  post(at(LC, 0)[0], 0, 2.4, 5, ZC);
  // the lever, its knob on a stem, the spark, then the near trunnion and binding post
  const lever = mk("path", { class: "sil" }, g), stem = solid(g), knob = solid(g);
  const spark = mk("path", { class: "nf hi" }, g), sdot = mk("path", { class: "dot" }, g);
  block(PX - 2.5, 4.2, PX + 2.5, 7.5, 1, 0.5, 5, PZ + 3);
  mk("path", { class: "nf lo", d: seg(P(PX, -4.2, PZ), P(PX, 4.2, PZ)) }, g);
  post(-27, 9, 2.6, 5, 10);
  const XS = rrect(-LW, -TH, LW, TH, 0.9, 3);
  const sp = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false, contact = false, t0 = 0, dash = false;

  function draw(a) {
    if (Math.abs(a - drawn) < 1e-5) return;
    drawn = a;
    const n = [Math.sin(a), Math.cos(a)], end = (l) => { const [x, z] = at(l, a); return XS.map((q) => P(x + q.v * n[0], q.u, z + q.v * n[1])); };
    lever.setAttribute("d", poly(hull(end(L0).concat(end(L1)))));
    const [kx, kz] = at(LK, a);
    put(stem, prism(P, front, disc(kx, 0, 1.4, 16), null, kz + TH - 0.3, kz + TH + 4));
    put(knob, prism(P, front, disc(kx, 0, 6.5, 32), disc(kx, 0, 5.4, 32), kz + TH + 4, kz + TH + 8.5));
    const zt = at(LS, a)[1] - TH, pts = [];
    for (let i = 0; i <= 8; i++) pts.push(P(sx, i % 2 ? 1.6 : -1.6, lerp(8, zt, i / 8)));
    coil.setAttribute("d", open(pts));
  }

  function showSpark(on) {
    const [cx, cy] = P(at(LC, 0)[0], 0, ZC), r = 2.2;
    sdot.setAttribute("d", on ? `M${cx - r},${cy}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0` : "");
    spark.setAttribute("d", on ? [0, 1, 2, 3, 4, 5].map((i) => { const t = (i / 6) * Math.PI * 2 + 0.3, c = Math.cos(t), s = Math.sin(t); return seg([cx + c * 5, cy + s * 4], [cx + c * 10, cy + s * 8]); }).join("") : "");
  }

  const B = register(stage, (dt, now) => {
    const m = stepS(sp, dt);
    draw(lerp(A0, A1, clamp(sp.x, 0, 1)));
    const c = over && sp.t >= 1 && sp.x > 0.9;
    if (c !== contact) { contact = c; t0 = now; dash = false; showSpark(c); knob.sil.classList.toggle("hi", !c); }
    if (contact && !dash && now - t0 >= DASH) dash = true;
    read.textContent = !over ? "rest" : !contact ? "open" : dash ? "dash" : "dot";
    return m || (contact && !dash);
  });
  bag.add(B.unregister);

  const K = P(at(LK, A0)[0], 0, at(LK, A0)[1] + 12);
  bag.add(pointer(stage, {
    move: (p) => {
      over = Math.abs(p[0] - K[0]) < 100 && p[1] > K[1] - 40 && p[1] < K[1] + 120;
      sp.t = over ? clamp((p[1] - (K[1] - 25)) / 55, 0, 1) : 0;
      B.wake();
    },
    leave: () => { over = false; sp.t = 0; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  knob.sil.classList.add("hi");
  read.textContent = "rest";
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "morsekey",
  means: "A Morse key on its base: the lever presses down as the pointer moves down, and a spark shows when it meets the contact.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 111], [237, 130], [237, 160], null],
  mount,
});
