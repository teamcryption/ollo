/**
 * Shipyard: a ship on a sloping slipway, built of six hull blocks, with
 * staging along its side and a gantry crane straddling it on rails. The crane
 * rolls to the block under the pointer and lifts it clear, and the blocks on
 * either side draw back from it, staggered. At rest the crane holds the
 * fifth block a little off the hull, bright. The slider is the lift.
 *
 * The pattern: one of many in a single row (riffle), picked by resting screen x.
 */
const {
  Cam, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, BL = 26, X0 = 8, CY = 46, DEP = 27, TOP = 94, FAV = 4;
// half breadth at the deck and at the bilge, at each block joint
const DK = [13, 17, 18, 18, 18, 14, 1.2], BG = [6, 12, 14, 14, 13, 7, 0.8];
const ramp = (x) => 15 - x * 0.062;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-4, 0, -5], [180, 0, -5], [180, 92, -5], [-4, 92, -5], [X0, 4, TOP + 8]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const shift = (el, x, z) => { const p = P(x, 0, z); el.setAttribute("transform", `translate(${(p[0] - O[0]).toFixed(2)} ${(p[1] - O[1]).toFixed(2)})`); };

  box(g, -4, 0, 180, 92, -5, 0, 4, 1.6);
  for (const y of [8, 83]) box(g, 0, y - 1, 176, y + 1, 0, 1.6, 0.8, 0.5);
  const far = mk("g", {}, g);
  // the slip: a wedge falling to the bow, and its keel blocks
  line(g, poly(hull([[1, 25], [1, 67], [175, 67], [175, 25]].flatMap(([x, y]) => [P(x, y, 0), P(x, y, ramp(x) - 4)]))), "sil");
  line(g, open([P(2, 66, ramp(2) - 4), P(174, 66, ramp(174) - 4), P(174, 26, ramp(174) - 4)]) + [38, 54].map((y) => seg(P(2, y, ramp(2) - 4), P(174, y, ramp(174) - 4))).join(""));
  for (let x = 16; x < 160; x += 13) box(g, x - 2.5, CY - 9, x + 2.5, CY + 9, ramp(x) - 4.4, ramp(x), 0.8, 0.5);

  // the hull's section at joint j, moved by dx and dz; the stem rakes forward
  const section = (j, dx, dz, inset = 0) => {
    const x = X0 + j * BL + dx, e = DK[j] - inset, b = Math.max(0.4, BG[j] - inset), z = ramp(x - dx) + dz, up = DEP + (j === N ? 5 : j === N - 1 ? 1.5 : 0) - inset;
    const q = (y, h, k) => P(x + (j === N ? 14 * k - 8 : 0), CY + y, z + h);
    return [q(-e, up, 1), q(-e * 0.98, DEP * 0.45, 0.4), q(-b, inset, 0), q(b, inset, 0), q(e * 0.98, DEP * 0.45, 0.4), q(e, up, 1)];
  };
  const mix = (s, t) => [s[4][0] + (s[5][0] - s[4][0]) * t, s[4][1] + (s[5][1] - s[4][1]) * t];
  const blocks = Array.from({ length: N }, (_, k) => {
    const grp = mk("g", {}, g), el = line(grp, "", "sil"), deck = line(grp, "", "nf"), face = line(grp, "", "nf"), trim = line(grp, "");
    const top = mk("g", {}, grp), x = X0 + k * BL, z = ramp(x) + DEP - 1;
    if (k === 1) { // the wheelhouse and funnel, standing aft
      box(top, x + 3, CY - 13, x + 23, CY + 13, z, z + 11, 2, 1.1);
      box(top, x + 5, CY - 11, x + 20, CY + 11, z + 11, z + 21, 2, 1.1);
      line(top, [-8, -2, 4].map((o) => poly(fillet([P(x + 20, CY + o, z + 14), P(x + 20, CY + o + 4, z + 14), P(x + 20, CY + o + 4, z + 18), P(x + 20, CY + o, z + 18)], [1, 1, 1, 1], 2))).join(""));
      box(top, x + 8, CY - 4, x + 15, CY + 4, z + 21, z + 30, 3, 1.2);
    } else if (k > 1 && k < 5) { // a cargo hatch
      box(top, x + 4, CY - 10, x + 22, CY + 10, z, z + 3.5, 1.6, 1);
      line(top, seg(P(x + 13, CY - 9, z + 3.5), P(x + 13, CY + 9, z + 3.5)));
    }
    return { k, el, deck, face, trim, top, sx: P(x + BL / 2, CY, ramp(x) + 18)[0], lift: tween(k === FAV ? 9 : 0), gap: tween(0), last: "" };
  });
  function drawBlock(b, dx, dz) {
    const key = dx.toFixed(2) + "," + dz.toFixed(2);
    if (key === b.last) return;
    b.last = key;
    const bow = b.k === N - 1, a = section(b.k, dx + 0.3, dz), c = section(b.k + 1, dx - 0.3, dz);
    b.el.setAttribute("d", poly(hull([...a, ...c])));
    b.deck.setAttribute("d", open(bow ? [a[5], c[5], c[0], a[0]] : [a[5], c[5]]));
    b.face.setAttribute("d", bow ? "" : poly(fillet(c, [1, 4, 5, 5, 4, 1], 4)));
    b.trim.setAttribute("d", (bow ? "" : poly(fillet(section(b.k + 1, dx - 0.3, dz, 3), [1, 3, 4, 4, 3, 1], 4))) + seg(mix(a, 0), mix(c, 0)) + seg(mix(a, 0.75), mix(c, 0.75)));
    shift(b.top, dx, dz);
  }
  // staging along the near side: two walkways on posts and braces
  for (const z of [0, 15]) {
    line(g, [13, 39, 65, 91].map((x) => seg(P(x, 76.5, z), P(x, 76.5, z + 13.4))).join("") + seg(P(13, 76.5, z), P(39, 76.5, z + 13.4)) + seg(P(65, 76.5, z + 13.4), P(91, 76.5, z)), "nf");
    box(g, 11, 71, 93, 77, z + 13.4, z + 15, 1, 0.6);
  }
  // the gantry: a far leg behind the hull, cables, the near leg and the bridge before it
  const leg = (p, y) => { box(p, -9, y - 2.5, 9, y + 2.5, 1.6, 6, 1.4, 0.8); for (const x of [-6, 6]) box(p, x - 1.6, y - 1.6, x + 1.6, y + 1.6, 6, TOP, 1, 0.5); };
  leg(far, 8);
  const cable = line(g, "", "nf"), near = mk("g", {}, g);
  leg(near, 83);
  line(near, seg(P(-4.4, 84.6, 8), P(4.4, 84.6, 36)) + seg(P(4.4, 84.6, 36), P(-4.4, 84.6, 64)) + seg(P(-4.4, 84.6, 64), P(4.4, 84.6, 92)), "nf");
  box(near, -8, 3, 8, 88, TOP, TOP + 8, 1.8, 1.1);
  box(near, -10, CY - 8, 10, CY + 8, TOP + 8, TOP + 14, 1.8, 1);

  const cx = spring(X0 + (FAV + 0.5) * BL);
  let held = FAV, cd = "";
  const B = register(stage, (dt, now) => {
    let m = stepS(cx, dt);
    for (const b of blocks) {
      drawBlock(b, tval(b.gap, now), tval(b.lift, now));
      if (!tdone(b.lift, now) || !tdone(b.gap, now)) m = true;
    }
    const z = tval(blocks[held].lift, now), key = cx.x.toFixed(2) + "," + z.toFixed(2);
    if (key !== cd) {
      cd = key;
      shift(far, cx.x, 0); shift(near, cx.x, 0);
      const x = X0 + (held + 0.5) * BL, h = ramp(x) + DEP + z + (held === 1 ? 10 : held > 1 && held < 5 ? 2.5 : 0);
      cable.setAttribute("d", [-9, 9].flatMap((y) => [-8, 8].map((u) => seg(P(cx.x, CY + y * 0.6, TOP), P(x + u, CY + y * (held === 5 ? 0.5 : 1), h)))).join(""));
    }
    return m;
  });
  bag.add(B.unregister);
  let act = -1;
  function choose(a) {
    const now = performance.now();
    act = a; held = a < 0 ? FAV : a;
    cx.t = X0 + (held + 0.5) * BL;
    blocks.forEach((b, i) => {
      const e = i - held;
      tset(b.lift, e ? 0 : a < 0 ? 9 : most, now, 0);
      tset(b.gap, a < 0 ? 0 : Math.sign(e) * 5, now, Math.abs(e) * 40);
      b.el.classList.toggle("hi", !e); b.face.classList.toggle("hi", !e);
    });
    read.textContent = a < 0 ? "rest" : "block " + (a + 1);
    B.wake();
  }
  choose(-1);
  bag.add(pointer(stage, { move: (p) => choose(blocks.reduce((q, b, i) => (Math.abs(p[0] - b.sx) < Math.abs(p[0] - blocks[q].sx) ? i : q), 0)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; if (act >= 0) choose(act); }, destroy: bag.dispose };
}

hairline({
  name: "shipyardslip",
  means: "A ship on its slipway: the gantry crane rolls to the hull block under the pointer and lifts it clear.",
  rules: [1, 2, 4, 5],
  range: [14, 24, 28],
  tour: [[130, 170], [205, 200], [270, 235], null],
  mount,
});
