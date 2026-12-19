/**
 * Cheese trier: a T-handled trier standing in a wheel of cheese, its blade a
 * half tube that holds the core it cuts. As the pointer rises, the trier
 * twists and draws out of the wheel on a spring, the cheese plug riding up in
 * its blade. At rest the trier stands a little drawn, its blade bright. The
 * slider is how far it may draw.
 *
 * The pattern: one part following the pointer (aim); the blade turns as it
 * rises, so its paint order against the plug is moved, not redrawn.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RW = 38, HW = 22, CX = 4, CY = 4, RP = 5.6, RB = 7, REST = 12;
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const rot = (ring, t) => {
  const c = Math.cos(t), s = Math.sin(t);
  return ring.map((q) => ({ u: CX + q.u * c - q.v * s, v: CY + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxOut = value;
  const C = Cam(45, 0.5, 2.6);
  const zt = HW + 40 + 14;
  fit(C, [[-RW, -RW, 0], [RW, RW, 0], [RW, -RW, 0], [-RW, RW, 0], [CX - 17, CY - 17, zt], [CX + 17, CY + 17, zt]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the wheel, and the hole the trier went in by
  put(solid(g), prism(P, front, disc(0, 0, RW, 80), disc(0, 0, RW - 2.2, 80), 0, HW));
  mk("path", { d: poly(ringAt(P, disc(CX, CY, RB + 1, 24), HW)), class: "nf lo" }, g);
  // the plug and the blade, then the handle: a neck and a crossbar
  const plug = mk("path", { class: "sil" }, g), blade = mk("path", { class: "sil hi" }, g);
  const neck = solid(g), bar = solid(g);
  const barO = rrect(-17, -3.2, 17, 3.2, 3, 3), barI = rrect(-15.8, -2, 15.8, 2, 1.8, 3);
  const out = spring(REST);
  let last = NaN, lastFr = null;
  function draw(o) {
    if (o === last) return;
    last = o;
    const zh = HW + o + 4, th = 0.6 + o * 0.1;
    const half = (r, z) => Array.from({ length: 13 }, (_, i) => {
      const t = th + (Math.PI * i) / 12;
      return P(CX + r * Math.cos(t), CY + r * Math.sin(t), z);
    });
    blade.setAttribute("d", poly(hull(half(RB, HW).concat(half(RB, zh)))));
    const pr = disc(CX, CY, RP, 24);
    plug.setAttribute("d", poly(hull(ringAt(P, pr, HW).concat(ringAt(P, pr, zh - 3)))));
    const m = th + Math.PI / 2, fr = Math.cos(m) + Math.sin(m) > 0;
    if (fr !== lastFr) { lastFr = fr; if (fr) plug.after(blade); else blade.after(plug); }
    put(neck, prism(P, front, disc(CX, CY, 3.2, 16), disc(CX, CY, 2.2, 16), zh - 1, zh + 5));
    put(bar, prism(P, front, rot(barO, th), rot(barI, th), zh + 5, zh + 10));
  }
  const B = register(stage, (dt) => { const mv = stepS(out, dt); draw(out.x); return mv; });
  bag.add(B.unregister);

  const top = P(CX, CY, HW)[1];
  function move([, sy]) {
    const t = clamp((top - sy + 60) / 140, 0, 1);
    out.t = lerp(REST + 2, maxOut, t);
    read.textContent = Math.round(out.t / 4) + " cm";
    B.wake();
  }
  function leave() { out.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxOut = v; }, destroy: bag.dispose };
}

hairline({
  name: "cheesetrier",
  means: "A cheese trier in a wheel: as the pointer rises, the half-tube blade twists and draws out a core of cheese.",
  rules: [3, 5, 6, 8],
  range: [24, 34, 40],
  tour: [[200, 240], [200, 150], [200, 60], null],
  mount,
});
