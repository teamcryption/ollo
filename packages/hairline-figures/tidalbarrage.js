/**
 * Wave power: a breakwater with a pump house and a harbour light, and four
 * hinged arms reaching over a block of sea, each with a float on its end. The
 * pointer is where the swell peaks: the crest runs along to it and grows, and
 * each arm rides up or down with the water under its float. At rest a low
 * swell passes under the second float, bright. The slider is the height of
 * the swell.
 *
 * The pattern: a continuous field with a falloff (terrain); the hit is read on
 * the still water's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 156, Y0 = 28, Y1 = 104, DEEP = -17, DECK = 18, XS = [23, 58, 93, 128], REST = 60;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let height = value, over = false;
  const C = Cam(45, 0.5, 1.64);
  fit(C, [[0, Y1, DEEP], [W, 0, DEEP], [W, Y1, DEEP], [0, 0, DECK + 22], [W - 12, 13, DECK + 42]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", p = g) => mk("path", { class: cls, d }, p);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.9) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };

  // the breakwater, the pump house with its pitched roof, and the light at the end
  box(0, 0, W, Y0, DEEP, DECK, 2.5, 1.4);
  const hx = 36, hX = 72, hy = 3, hY = 17, ez = DECK + 11, rz = DECK + 19;
  box(hx, hy, hX, hY, DECK, ez, 0.8, 0.5);
  const ym = (hy + hY) / 2, roof = [P(hx - 2, hY + 2, ez - 1), P(hX + 2, hY + 2, ez - 1), P(hX + 2, ym, rz), P(hx - 2, ym, rz)];
  line(poly([P(hX + 0.2, hY + 1, ez - 1), P(hX + 0.2, ym, rz), P(hX + 0.2, hy - 1, ez - 1)]), "sil");
  line(poly(roof), "sil");
  line([0.25, 0.5, 0.75].map((t) => { const x = hx + (hX - hx) * t; return seg(P(x, hY + 2, ez - 1), P(x, ym, rz)); }).join(""));
  const lx = W - 13, ly = 13, tier = (r0, r1, z0, z1) => line(poly(hull([...ringAt(P, disc(lx, ly, r0), z0), ...ringAt(P, disc(lx, ly, r1), z1)])), "sil");
  tier(7.5, 5, DECK, DECK + 26); put(solid(g), prism(P, front, disc(lx, ly, 6.6), disc(lx, ly, 5.6), DECK + 26, DECK + 28)); tier(3.6, 3.6, DECK + 28, DECK + 35); tier(4.8, 0.8, DECK + 35, DECK + 40);

  const sea = line("", "sil"), rim = line("", "nf"), swells = line("");
  const arms = XS.map((x, k) => {
    box(x - 5, Y0 - 9, x + 5, Y0 + 1, DECK, DECK + 9, 1.5, 0.9);
    return { k, x, float: solid(g), post: line("", "sil"), arm: line("", "sil"), pin: line("") };
  });

  const at = spring(REST), amp = spring(0.5);
  const level = (x, c, a) => a * Math.cos((x - c) / 19) * Math.exp(-(((x - c) / 88) ** 2));
  let drawn = "";
  function draw() {
    const key = at.x.toFixed(2) + amp.x.toFixed(3) + height;
    if (key === drawn) return;
    drawn = key;
    const z = (x) => level(x, at.x, amp.x * height), XI = Array.from({ length: 53 }, (_, i) => (i * W) / 52), row = (y) => XI.map((x) => P(x, y, z(x)));
    const near = row(Y1);
    sea.setAttribute("d", poly([P(0, Y1, DEEP), P(W, Y1, DEEP), P(W, Y0, DEEP), ...row(Y0).reverse(), ...near.slice(0, 1)]));
    rim.setAttribute("d", open([...near, P(W, Y0, z(W))]));
    swells.setAttribute("d", [0.16, 0.33, 0.5, 0.67, 0.84].map((t) => open(row(Y0 + (Y1 - Y0) * t))).join(""));
    for (const r of arms) {
      const w = z(r.x), x = r.x, foot = rrect(x - 8, 62, x + 8, 86, 5), top = rrect(x - 11, 58, x + 11, 90, 6), inr = rrect(x - 9.4, 59.6, x + 9.4, 88.4, 4.6);
      put(r.float, { sil: poly(hull([...ringAt(P, foot, w - 1), ...ringAt(P, top, w + 8)])), crease: open(ringAt(P, run(inr, front), w + 8)) });
      r.post.setAttribute("d", poly(hull([...ringAt(P, disc(x, 74, 3.4, 20), w + 8), ...ringAt(P, disc(x, 74, 2.4, 20), w + 15)])));
      // the arm: one beam from the hinge to the float's post
      const hz = DECK + 5, ez2 = w + 14, yz = (t) => [Y0 - 4 + (80 - Y0) * t, hz + (ez2 - hz) * t];
      const beam = (t, d) => { const [y, q] = yz(t); return [P(x - 2, y, q + d), P(x + 2, y, q + d)]; };
      r.arm.setAttribute("d", poly(hull([...beam(0, 0), ...beam(0, 5), ...beam(1, 0), ...beam(1, 4)])));
      r.pin.setAttribute("d", open([P(x + 2, yz(0)[0], yz(0)[1] + 5), P(x + 2, yz(1)[0], yz(1)[1] + 4), P(x - 2, yz(1)[0], yz(1)[1] + 4)]));
    }
  }
  const B = register(stage, (dt) => { const a = stepS(at, dt), b = stepS(amp, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(p) {
    const x = p ? clamp(unproj(C, p[0], p[1], 0)[0], 6, W - 6) : REST;
    over = !!p;
    at.t = x;
    amp.t = p ? 1 : 0.5;
    const near = arms.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
    for (const r of arms) for (const el of [r.float.sil, r.arm]) el.classList.toggle("hi", r === near);
    read.textContent = over ? Math.round(arms.reduce((s, r) => s + Math.abs(level(r.x, x, height)) * 9, 0)) + " kW" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { height = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "tidalbarrage",
  means: "Wave power: hinged arms on a breakwater hold floats on the sea, and they ride the swell that peaks at the pointer.",
  rules: [1, 3, 5, 8],
  range: [7, 12, 16],
  tour: [[229, 222], [70, 161], [160, 190], null],
  mount,
});
