/**
 * Chain stopper: a deck fitting for an anchor chain, a bolted base plate with
 * two cheeks either side of the chain's channel, and a heavy pawl bar hinged
 * on a pin between them, a T-handle at its free end. The pointer is where
 * the pawl should fall: it swings down about its pin toward it, into the
 * channel. At rest it is half raised, its pin bright. The slider is how high
 * it may lift.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is the pointer's angle from the pin, which never moves.
 */
const { Cam, clamp, fit, hull, open, poly, prism, proj, rad, rings, rrect, spring, stepS, facing, disposer, mk, pointer, put, register, solid } = HL;

const V = [0.612, 0.612, 0.5], PX = -26, PZ = 15, PL = 60, REST = 48;
const SLAB = rrect(-6, -7, PL, 7, 5, 4), SLABIN = rrect(-4.5, -5.5, PL - 1.5, 5.5, 3.5, 4);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = 20 + 55 * value;
  const C = Cam(45, 0.5, 2.45);
  const tipAt = (th, r = 0) => [PX + PL * Math.cos(rad(th)), r, PZ + PL * Math.sin(rad(th))];
  fit(C, [[-36, -18, 0], [36, 18, 0], [36, -18, 0], [-36, 18, 0], tipAt(75, -11), tipAt(75, 11), tipAt(-12, 11), [PX, 0, PZ + 8]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-36, -18, 36, 18, 5, 1.5), 0, 5));
  let bolts = "";
  for (const [x, y] of [[-31, -13], [31, -13], [-31, 13], [31, 13]]) bolts += poly(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return P(x + 2 * Math.cos(a), y + 2 * Math.sin(a), 5); }));
  mk("path", { d: bolts, class: "nf lo" }, g);
  mk("path", { d: open([P(-34, 0, 5.2), P(34, 0, 5.2)]), class: "dash nf" }, g);
  const cheek = (y0, y1) => put(solid(g), prism(P, front, ...rings(-34, y0, 24, y1, 3.5, 1.2), 5, 21));
  cheek(-16, -8.5);
  const slab = mk("path", { class: "sil" }, g), face = mk("path", { class: "nf lo" }, g);
  const grip = mk("path", { class: "sil" }, g);
  cheek(8.5, 16);
  const pin = mk("path", { d: poly(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * Math.PI; return P(PX + 3.5 * Math.cos(a), 16.2, PZ + 3.5 * Math.sin(a)); })), class: "nf" }, g);
  const ang = spring(REST);
  let last = "";
  function draw() {
    const key = ang.x.toFixed(2);
    if (key === last) return;
    last = key;
    const c = Math.cos(rad(ang.x)), s = Math.sin(rad(ang.x)), n = [-s, 0, c];
    const at = (q, w) => P(PX + q.u * c + w * n[0], q.v, PZ + q.u * s + w * n[2]);
    const sg = n[0] * V[0] + n[2] * V[2] > 0 ? 1 : -1;
    slab.setAttribute("d", poly(hull(SLAB.map((q) => at(q, 2.6)).concat(SLAB.map((q) => at(q, -2.6))))));
    face.setAttribute("d", poly(SLABIN.map((q) => at(q, 2.6 * sg))));
    const e = [PX + (PL - 2) * c, PZ + (PL - 2) * s], ring = (y) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * Math.PI; return P(e[0] + 3.6 * Math.cos(a), y, e[1] + 3.6 * Math.sin(a)); });
    grip.setAttribute("d", poly(hull(ring(-12).concat(ring(12)))));
  }
  const Lp = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(Lp.unregister);
  const O = P(PX, 0, PZ), sAng = (th) => { const t = tipAt(th), p = P(...t); return Math.atan2(p[1] - O[1], p[0] - O[0]); };
  let on = null;
  function aim(p) {
    let hit = false;
    if (p && p[0] > O[0] + 15) {
      const a = Math.atan2(p[1] - O[1], p[0] - O[0]);
      if (a > sAng(80) - 0.3 && a < sAng(-12) + 0.4) {
        let best = REST, bd = Infinity;
        for (let th = -12; th <= top; th += 0.5) { const d = Math.abs(sAng(th) - a); if (d < bd) { bd = d; best = th; } }
        ang.t = best; hit = true;
      }
    }
    if (!hit) ang.t = REST;
    if (hit !== on) { on = hit; pin.classList.toggle("hi", !hit); slab.classList.toggle("hi", hit); grip.classList.toggle("hi", hit); }
    read.textContent = hit ? Math.round(ang.t) + "°" : "rest";
    Lp.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = 20 + 55 * v; }, destroy: bag.dispose };
}

hairline({
  name: "chainstopper",
  means: "A chain stopper on its bolted base: the heavy pawl bar swings down about its pin, between the cheeks, toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.2, 0.8, 1],
  tour: [[260, 230], [190, 70], [300, 160], null],
  mount,
});
