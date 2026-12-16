/**
 * Drum and shaft: a winding drum between two flanges on a shaft, the shaft
 * running in two bearing pedestals on a base plate, a line wound round the
 * drum in turns and leading off to the floor. The pointer's place along the
 * drum is the speed: the drum spins up on a spring, the cross on its flange
 * turns and the turns of line travel along the drum as they wind. At rest it
 * stands still, the line bright. The slider is the top speed.
 *
 * The pattern: a continuous aim along one axis; the hit maps the pointer's
 * screen x between two fixed ends, never the pose. It moves only while the
 * pointer asks for speed, and settles still when it leaves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AZ = 40, RD = 20, RF = 27, PITCH = 6, VX = 0.612, VZ = 0.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-4, -22, 0], [104, 22, 0], [104, -22, 0], [-4, 22, 0], [50, 0, AZ + RF], [40, 48, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ringX = (x, r, n = 40) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x, r * Math.cos(a), AZ + r * Math.sin(a)); });
  const cylX = (x0, x1, r, cls = "sil") => mk("path", { class: cls, d: poly(hull(ringX(x0, r).concat(ringX(x1, r)))) }, g);
  const [br, bi] = rings(-4, -22, 104, 22, 5, 2);
  put(solid(g), prism(P, front, br, bi, 0, 6));
  const pedestal = (x0) => {
    const [pr, pi] = rings(x0, -10, x0 + 10, 10, 3, 1.2);
    put(solid(g), prism(P, front, pr, pi, 6, AZ - 4));
    cylX(x0, x0 + 10, 9);
    mk("path", { class: "nf lo", d: poly(ringX(x0 + 10, 6.5)) }, g);
  };
  pedestal(2);
  cylX(2, 100, 4);
  cylX(16, 20, RF);
  cylX(20, 80, RD);
  const rope = mk("path", { class: "nf hi" }, g);
  // the lead: off the drum's front underside and down to the floor in front
  const la = -0.9, lead = [40, RD * Math.cos(la), AZ + RD * Math.sin(la)];
  mk("path", { class: "nf hi", d: seg(P(...lead), P(40, 48, 0)) }, g);
  cylX(80, 84, RF);
  mk("path", { class: "nf lo", d: poly(ringX(84, RF - 3)) }, g);
  const cross = mk("path", { class: "nf lo" }, g);
  pedestal(88);
  cylX(98, 101, 4);
  const rpm = spring(0);
  let phase = 0.35, last = NaN, over = false;

  function draw() {
    const ph = Math.round(phase * 200) / 200;
    if (ph === last) return;
    last = ph;
    // the turns: a helix of pitch PITCH, kept only where the drum faces the viewer
    let d = "", run = [];
    for (let x = 21; x <= 79; x += 0.5) {
      const a = ((x - 21) / PITCH) * Math.PI * 2 + ph * Math.PI * 2;
      if (VX * Math.cos(a) + VZ * Math.sin(a) > 0.05) run.push(P(x, (RD + 0.6) * Math.cos(a), AZ + (RD + 0.6) * Math.sin(a)));
      else if (run.length) { if (run.length > 1) d += open(run); run = []; }
    }
    if (run.length > 1) d += open(run);
    rope.setAttribute("d", d);
    const t = ph * Math.PI * 2;
    let c = "";
    for (const k of [0, 1]) {
      const a = t + k * Math.PI / 2, r = RF - 6;
      c += seg(P(84.2, r * Math.cos(a), AZ + r * Math.sin(a)), P(84.2, -r * Math.cos(a), AZ - r * Math.sin(a)));
    }
    cross.setAttribute("d", c);
  }

  const B = register(stage, (dt) => {
    const m = stepS(rpm, dt);
    phase = (phase + (rpm.x / 60) * dt * 0.5) % 1;
    draw();
    return m || Math.abs(rpm.x) > 0.01;
  });
  bag.add(B.unregister);

  const s0 = P(20, 0, AZ)[0], s1 = P(80, 0, AZ)[0];
  const box = [P(-4, 22, 0)[0] - 10, P(104, -22, 0)[0] + 10];
  function show() {
    read.textContent = over ? `${Math.round(rpm.t)} rpm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      over = p[0] > box[0] && p[0] < box[1];
      rpm.t = over ? Math.round(clamp((p[0] - s0) / (s1 - s0), 0, 1) * top) : 0;
      show();
    },
    leave: () => { over = false; rpm.t = 0; show(); },
  }));
  bag.add(() => svg.replaceChildren());
  show();
  return {
    set: (v) => { top = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "drumshaft",
  means: "A winding drum on its shaft: the pointer's place along the drum sets the speed, and the turns of line wind along it.",
  rules: [1, 3, 5, 7, 8],
  range: [30, 60, 120],
  tour: [[150, 150], [260, 190], [200, 170], null],
  mount,
});
