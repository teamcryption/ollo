/**
 * Refractometer: a hand refractometer lying on its side. At the far end the
 * prism block with its hinged daylight lid; along the barrel a knurled focus
 * ring; at the near end the eyepiece and its rubber cup. The pointer's place
 * along the barrel is the reading: toward the prism the lid lifts open on a
 * spring and the % Brix climbs, toward the eyepiece the lid settles shut. At
 * rest the lid stands a little open, bright. The slider is how far it opens.
 *
 * The pattern: a continuous input (spring) read from a fixed screen band.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 8, HX = -36, LID = 18, REST = 0.25;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let open = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-56, -10, 0], [48, 10, 0], [-56, 10, 0], [48, -10, 0], [HX - 6, 0, 16 + LID], [-56, 0, 18]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const yz = (x, r, n = 36) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(x, r * Math.cos(t), ZC + r * Math.sin(t));
  });
  const tube = (x0, x1, r, parent = g) => {
    mk("path", { d: poly(hull(yz(x0, r).concat(yz(x1, r)))), class: "sil" }, parent);
    mk("path", { d: poly(yz(x1, r - 1)), class: "nf lo" }, parent);
  };
  // the prism block and its sample well
  const [pr, pi] = rings(-54, -10, HX, 10, 3, 1.2);
  put(solid(g), prism(P, front, pr, pi, 0, 15));
  const well = rrect(-51, -6, HX - 3, 6, 2, 4).map((q) => P(q.u, q.v, 15));
  mk("path", { d: poly(well), class: "nf lo" }, g);
  // the lid, hinged at HX along y, opening up toward -x
  const lidG = mk("g", {}, g);
  const lidSil = mk("path", { class: "sil" }, lidG), lidTop = mk("path", { class: "nf lo" }, lidG);
  const lidRing = rrect(0, -9, LID, 9, 2, 4);
  // the barrel, the focus ring, the eyepiece and cup
  tube(HX, 22, 7);
  const knurl = [];
  for (let k = 0; k < 7; k++) knurl.push(10 + k * 1.6);
  tube(8, 22, 8.2);
  let kd = "";
  for (const x of knurl) kd += seg(P(x, 5.8, ZC + 5.8), P(x, 7.9, ZC + 1.6));
  mk("path", { d: kd, class: "nf lo" }, g);
  tube(22, 34, 6);
  tube(34, 44, 7.5);

  const al = spring(REST);
  let last = NaN, s = -1;
  function draw() {
    if (al.x === last) return;
    last = al.x;
    const a = al.x, e = [-Math.cos(a), 0, Math.sin(a)], n = [Math.sin(a), 0, Math.cos(a)];
    const at = (h) => lidRing.map((q) => P(HX + q.u * e[0] + h * n[0], q.v, 15 + q.u * e[2] + h * n[2]));
    lidSil.setAttribute("d", poly(hull(at(0).concat(at(2)))));
    lidTop.setAttribute("d", poly(at(2)));
  }
  const B = register(stage, (dt) => { const m = stepS(al, dt); draw(); return m; });
  bag.add(B.unregister);

  const L = P(-56, 10, 0)[0], Rr = P(48, -10, 0)[0], T = P(HX, 0, 16 + LID)[1] - 10, Bt = P(48, 10, 0)[1] + 12;
  function set(v) {
    s = v;
    al.t = v < 0 ? REST : lerp(0.02, rad(open), v);
    lidSil.classList.toggle("hi", true);
    read.textContent = v < 0 ? "rest" : (v * 32).toFixed(1) + " %Bx";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, {
    move: ([x, y]) => set(x < L - 10 || x > Rr + 10 || y < T || y > Bt ? -1 : clamp((Rr - x) / (Rr - L), 0, 1)),
    leave: () => set(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { open = v; if (s >= 0) set(s); }, destroy: bag.dispose };
}

hairline({
  name: "refractometer",
  means: "A hand refractometer: along its barrel toward the prism, the daylight lid lifts open and the % Brix reading climbs.",
  rules: [1, 3, 5, 8],
  range: [40, 70, 95],
  tour: [[100, 160], [208, 167], [300, 230], null],
  mount,
});
