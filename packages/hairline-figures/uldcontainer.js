/**
 * ULD container: an air cargo container on its base pallet, the contoured
 * kind, square on one side and stepped out over a sloped lower panel on the
 * other so it fits the curve of a hold. Its front is a roll-up curtain door of
 * slats in a frame. The pointer along the container rolls the door up, more
 * the further it reaches. At rest the door is open a hand's width and its
 * latch is bright. The slider is how far the door can go.
 *
 * The pattern: a continuous input on a spring; the hit is the rest pose's
 * screen box, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, lerp, poly, open, proj, rings, prism, facing, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const D = 32, PROF = [[0, 2], [40, 2], [56, 18], [56, 42], [0, 42]], FX0 = 4, FX1 = 37, FZ0 = 4, FZ1 = 38, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-2, -2, 0], [58, D + 2, 0], [58, -2, 0], [-2, D + 2, 0], [0, 0, 42], [56, D, 42]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [bo, bi] = rings(-2, -2, 42, D + 2, 1.5, 0.6);
  put(solid(g), prism(P, front, bo, bi, 0, 2));

  // the body: the profile in x–z, extruded along y; the front outline and the two contour edges are the crease
  const prof = fillet(PROF, [1.5, 2.5, 3, 2.5, 2], 4);
  const body = solid(g);
  const at = (y) => prof.map(([x, z]) => P(x, y, z));
  body.sil.setAttribute("d", poly(hull(at(0).concat(at(D)))));
  const edge = (x, z) => "M" + P(x, 1.5, z).join(",") + "L" + P(x, D - 1.5, z).join(",");
  body.cr.setAttribute("d", poly(fillet(PROF.map(([x, z]) => P(x, D, z)), [1, 2, 2, 2, 1.5], 4)) + edge(54.5, 42) + edge(55.6, 19));

  // the door frame, then the curtain and its latch, redrawn as it rolls
  const F = (x, z) => P(x, D, z);
  mk("path", { class: "nf lo", d: poly(fillet([F(FX0 - 1.5, FZ0 - 1.5), F(FX1 + 1.5, FZ0 - 1.5), F(FX1 + 1.5, FZ1 + 1.5), F(FX0 - 1.5, FZ1 + 1.5)], [1, 1, 1, 1], 3)) }, g);
  mk("path", { class: "nf lo", d: open([F(FX0, FZ0 + 0.5), F(FX1, FZ0 + 0.5)]) }, g);
  const door = mk("path", { class: "sil" }, g), slats = mk("path", { class: "nf lo" }, g);
  const latch = mk("path", { class: "nf" }, g);

  const s = spring(REST);
  let last = NaN, on = false;
  function draw() {
    if (s.x === last) return;
    last = s.x;
    const bz = lerp(FZ0, FZ1 - 4, clamp(s.x * amp, 0, 1));
    door.setAttribute("d", poly(fillet([F(FX0, bz), F(FX1, bz), F(FX1, FZ1), F(FX0, FZ1)], [0.8, 0.8, 0.8, 0.8], 3)));
    let d = "";
    for (let z = FZ1 - 3.4; z > bz + 1; z -= 3.4) d += open([F(FX0 + 0.6, z), F(FX1 - 0.6, z)]);
    slats.setAttribute("d", d);
    const mx = (FX0 + FX1) / 2;
    latch.setAttribute("d", poly(fillet([F(mx - 4, bz + 1), F(mx + 4, bz + 1), F(mx + 4, bz + 2.6), F(mx - 4, bz + 2.6)], [0.6, 0.6, 0.6, 0.6], 2)));
  }

  const B = register(stage, (dt) => { const mv = stepS(s, dt); draw(); return mv; });
  bag.add(B.unregister);

  function set(u) {
    on = u >= 0;
    s.t = on ? u : REST;
    latch.classList.toggle("hi", !on);
    door.classList.toggle("hi", on);
    read.textContent = on ? Math.round(100 * clamp(u * amp, 0, 1)) + "%" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      // the rest pose's screen box, which never moves: across it, left to right, is how far the door rolls
      const xl = P(0, D, 20)[0], xr = P(56, 0, 20)[0], yt = P(0, 0, 42)[1], yb = P(40, D, 0)[1];
      set(sx < xl - 20 || sx > xr + 20 || sy < yt - 20 || sy > yb + 20 ? -1 : clamp((sx - xl) / (xr - xl), 0, 1));
    },
    leave: () => set(-1),
  }));
  set(-1);
  draw();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "uldcontainer",
  means: "A contoured air cargo container: its roll-up door slides open further the further along it the pointer reaches.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[130, 150], [218, 116], [280, 160], null],
  mount,
});
