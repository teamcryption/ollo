/**
 * Drone delivery: a quadcopter holding over a round landing pad, a parcel
 * slung under it on a tether. The pointer's height in the drawing is the
 * parcel's height over the pad: low, and the winch pays out until it touches
 * down; high, and it comes up under the belly. Side to side leans the drone
 * over. At rest the parcel hangs part way, bright. The slider is how far the
 * drone drifts.
 *
 * The pattern: two continuous numbers on springs; the hit is the pointer's
 * own place in the frame, which nothing moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 50, FLY = 92, BOX = 13, HB = 19, TOPZ = FLY - 14 - HB, REST = [0.72, -0.25], ARM = 33, ROT = 17;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let drift = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-36, -36, -8], [36, 36, -8], [-ARM, -ARM, FLY + 18], [ARM, -ARM, FLY], [-ARM, ARM, FLY]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, parent = g, cls = "nf lo") => mk("path", { class: cls, d }, parent);
  const disc = (x, y, z, r, n = 48) => poly(circ(r, n).map((q) => P(x + q.u, y + q.v, z)));

  // the pad: a round deck on a wider foot, its rings, and lamps round the rim
  put(solid(g), prism(P, front, circ(R + 5, 72), circ(R + 3.4, 72), -8, -4));
  put(solid(g), prism(P, front, circ(R, 72), circ(R - 1.6, 72), -4, 0));
  line(disc(0, 0, 0, 36, 64), g, "nf");
  line(disc(0, 0, 0, 30, 64));
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2, [cx, cy] = P(43 * Math.cos(a), 43 * Math.sin(a), 0); mk("ellipse", { class: "dot m", cx, cy, rx: 2.6, ry: 1.3 }, g); }
  const mark = line("", g, "dash nf"), rope = line("", g, "nf"), crate = solid(g), tape = line("", crate.g), sling = line("", g, "nf");

  // the drone, far to near: legs, rotors on their arms, then the body
  const fly = mk("g", {}, g), legs = line("", fly, "nf sil");
  const ARMS = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => ({
    sx, sy, beam: line("", fly, "sil"), pod: solid(fly), disc: line("", fly, "sil"), rim: line("", fly), blade: line("", fly, "nf"),
  }));
  const body = solid(fly), dome = solid(fly), eye = line("", fly, "nf"), ring = line("", fly);
  ARMS.slice(0, 3).forEach((a) => [a.beam, a.pod.g, a.disc, a.rim, a.blade].forEach((e) => body.g.before(e)));
  ARMS.slice(3).forEach((a) => fly.append(a.beam, a.pod.g, a.disc, a.rim, a.blade));

  const low = spring(REST[0]), side = spring(REST[1]);
  let key = "";
  function draw() {
    const k = low.x.toFixed(3) + side.x.toFixed(3) + drift;
    if (k === key) return;
    key = k;
    const s = side.x * drift, ox = s * 13, oy = -s * 13, tilt = s * 0.13;
    const z = (x, y) => FLY - tilt * (x - y) * 0.7;                 // the drone banks into its drift
    const D = (x, y, dz) => P(ox + x, oy + y, z(x, y) + dz);
    const ringD = (x, y, r, dz, n = 40) => circ(r, n).map((q) => D(x + q.u, y + q.v, dz));
    const block = (sol, ro, ri, z0, z1) => {
      put(sol, {
        sil: poly(hull(ro.map((q) => D(q.u, q.v, z0)).concat(ro.map((q) => D(q.u, q.v, z1))))),
        crease: open(HL.run(ri, front).map((q) => D(q.u, q.v, z1))),
      });
    };
    for (const a of ARMS) {
      const X = a.sx * ARM, Y = a.sy * ARM, n = 2.2;
      a.beam.setAttribute("d", poly(hull([[n, -n], [-n, n]].flatMap(([u, v]) => [a.sx * 8, X].flatMap((x) => [-1, 2].map((dz) => D(x + u * (a.sx === a.sy ? 1 : 1), (x * a.sy) / a.sx + v * (a.sx === a.sy ? 1 : -1), dz)))))));
      put(a.pod, { sil: poly(hull(ringD(X, Y, 4.2, -4).concat(ringD(X, Y, 4.2, 6)))), crease: "" });
      a.disc.setAttribute("d", poly(hull(ringD(X, Y, ROT, 6).concat(ringD(X, Y, ROT, 8.5)))));
      a.rim.setAttribute("d", poly(ringD(X, Y, ROT - 2, 8.5)));
      a.blade.setAttribute("d", seg(D(X - 13, Y + 5, 8.5), D(X + 13, Y - 5, 8.5)) + poly(ringD(X, Y, 2.4, 8.5, 20)));
    }
    const [bo, bi] = rings(-15, -12, 15, 12, 7, 1.4), [to, ti] = rings(-9, -7.5, 9, 7.5, 5, 1.2);
    block(body, bo, bi, -6, 6);
    block(dome, to, ti, 6, 10);
    const cam = (r) => circ(r, 24).map((q) => D(q.u, 12, -0.5 + q.v));
    eye.setAttribute("d", poly(cam(3.6)));
    ring.setAttribute("d", poly(cam(1.5)));
    legs.setAttribute("d", [-1, 1].map((q) => open([D(q * 11, -9, -5), D(q * 15, -13, -17)]) + open([D(q * 11, 9, -5), D(q * 15, 13, -17)]) + seg(D(q * 15, -18, -17), D(q * 15, 18, -17))).join(""));

    // the parcel: straight under the drone, as far down as the winch has paid out
    const z0 = lerp(TOPZ - 8, 0, clamp(low.x, 0, 1)), z1 = z0 + HB;
    const [r, i] = rings(ox - BOX, oy - BOX, ox + BOX, oy + BOX, 1.6, 1.3);
    put(crate, prism(P, front, r, i, z0, z1));
    tape.setAttribute("d", [-2.6, 2.6].map((c) => open([P(ox + c, oy - BOX, z1), P(ox + c, oy + BOX, z1), P(ox + c, oy + BOX, z1 - 7)])).join(""));
    const knot = P(ox, oy, z1 + 7);
    sling.setAttribute("d", [[-9, 0], [9, 0], [0, 9], [0, -9]].map(([x, y]) => seg(P(ox + x, oy + y, z1), knot)).join(""));
    rope.setAttribute("d", seg(knot, D(0, 0, -6)));
    mark.setAttribute("d", poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => P(ox + x * (BOX + 3), oy + y * (BOX + 3), 0))));
  }
  const B = register(stage, (dt) => { const a = stepS(low, dt), b = stepS(side, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(p) {
    low.t = p ? clamp((p[1] - 120) / 130, 0, 1) : REST[0];
    side.t = p ? clamp((p[0] - 200) / 110, -1, 1) : REST[1];
    read.textContent = p ? ((1 - low.t) * 9).toFixed(1) + " m" : "rest";
    B.wake();
  }
  crate.sil.classList.add("hi");
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { drift = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "dronedelivery",
  means: "A delivery drone over its landing pad: the pointer's height winches the parcel down its tether until it touches the pad.",
  rules: [1, 3, 5, 8],
  range: [0, 0.6, 1],
  tour: [[160, 150], [200, 200], [250, 250], null],
  mount,
});
