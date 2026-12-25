/**
 * Tooth fairy: a bed with a rounded headboard, mattress, folded blanket and
 * a plump pillow, a small tooth peeking from under its edge. Pointing at the
 * pillow lifts it off the mattress, and as it rises the tooth shrinks away
 * and a coin grows in its place. At rest the tooth is bright; lifted, the
 * coin is. The slider is how high the pillow lifts.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MZ = 22, TX = 42, TY = 32;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[0, 0, 0], [96, 56, 0], [96, 0, 0], [0, 56, 0], [0, 28, 46], [4, 28, MZ + 9 + 28]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // headboard: a plate in the y–z plane with a rounded top
  const prof = fillet([[0, 0], [56, 0], [56, 38], [44, 46], [12, 46], [0, 38]], [0.5, 0.5, 6, 8, 8, 6], 4);
  const hb = solid(g), near = prof.map(([y, z]) => P(4, y, z));
  put(hb, { sil: poly(hull(prof.map(([y, z]) => P(0, y, z)).concat(near))), crease: open(prof.filter(([, z]) => z > 30).map(([y, z]) => P(4, y - 0.5, z - 1))) });
  for (const [x, y] of [[92, 2], [92, 54]]) box(x - 2, y - 2, x + 2, y + 2, 0, 8, 1, 0.6);
  box(2, 0, 96, 56, 6, 14, 3, 1.2);
  box(3, 1, 95, 55, 14, MZ, 5, 1.6);

  // under the pillow: the tooth, then the coin that replaces it
  const tooth = solid(g), roots = mk("path", { class: "nf" }, g), coin = solid(g);
  const pg = mk("g", {}, g), pil = solid(pg);
  const blanket = box(55, -1, 97, 57, 16, MZ + 3, 4, 1.4);
  mk("path", { class: "nf lo", d: open([P(62, 0, MZ + 3), P(62, 56, MZ + 3)]) }, blanket.g);

  const ft = rrect(9, 9, 35, 47, 9, 8), md = rrect(7, 7, 37, 49, 11, 8), tp = rrect(11, 11, 33, 45, 7, 8), ti = rrect(13, 13, 31, 43, 5, 8);
  const tw = tween(0);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const L = t * (10 + 18 * lift), bx = -4 * t;
    const sh = (ring, z) => ringAt(P, ring.map((q) => ({ ...q, u: q.u + bx })), z + L);
    put(pil, { sil: poly(hull(sh(ft, MZ).concat(sh(md, MZ + 5), sh(tp, MZ + 9)))), crease: open(sh(run(ti, front), MZ + 9)) });
    const s = clamp(1 - t * 1.6, 0, 1), c = clamp(t * 1.6 - 0.6, 0, 1);
    if (s > 0.05) {
      const [o, i] = rings(TX - 3 * s, TY - 2.5 * s, TX + 3 * s, TY + 2.5 * s, 2 * s, 0.6 * s);
      put(tooth, prism(P, front, o, i, MZ + 2.5 * s, MZ + 6.5 * s));
      roots.setAttribute("d", [-1.6, 1.6].map((dx) => poly(hull(ringAt(P, disc(TX + dx * s, TY, 1.1 * s, 10), MZ).concat(ringAt(P, disc(TX + dx * s, TY, 1.3 * s, 10), MZ + 2.6 * s))))).join(""));
    } else { tooth.sil.setAttribute("d", ""); tooth.cr.setAttribute("d", ""); roots.setAttribute("d", ""); }
    if (c > 0.05) put(coin, prism(P, front, disc(TX - 1, TY, 6 * c), disc(TX - 1, TY, 4.4 * c), MZ, MZ + 1.6 * c));
    else { coin.sil.setAttribute("d", ""); coin.cr.setAttribute("d", ""); }
  }

  const B = register(stage, (_dt, now) => { draw(tval(tw, now)); return !tdone(tw, now); });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, MZ + 5);
    return x > 2 && x < 50 && y > 2 && y < 54;
  }
  let act;
  function setActive(a) {
    if (a === act) return;
    act = a;
    tset(tw, a ? 1 : 0, performance.now(), 0);
    tooth.sil.classList.toggle("hi", !a);
    coin.sil.classList.toggle("hi", a);
    read.textContent = a ? "coin 1" : "rest";
    B.wake();
  }
  setActive(false);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "toothfairy",
  means: "A bed with a pillow over a lost tooth: pointing at the pillow lifts it, and the tooth under it turns into a coin.",
  rules: [1, 4, 5, 8],
  range: [0, 0.7, 1],
  tour: [[158, 129], [176, 140], [140, 118], null],
  mount,
});
