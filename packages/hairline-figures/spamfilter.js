/**
 * Spam filter: a wide funnel with a sieve mesh across its mouth, seated in a
 * round bin, and five envelopes standing in the sieve. The pointer picks an
 * envelope by its row: it drops through the mesh toward the bin, and the
 * others rise a little, staggered from it. At rest one envelope is half
 * sunk, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on a fixed
 * plane through the envelopes' resting tops.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, run, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RIM = 56, YS = [-14, -7, 0, 7, 14], REST = [15, 11, 5, 17, 9], FAV = 2, DROP = 3, H = 22;
const SPAM = [12, 41, 88, 23, 67];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-30, -30, RIM], [30, 30, RIM], [-22, 22, 0], [22, -22, 0], [0, -14, RIM + H], [-22, 22, 0], [22, 22, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the bin, its back rim, then the funnel seated in it, then the bin's front wall over the spout
  const bin = circ(22, 40), binIn = circ(20.6, 40);
  put(solid(g), prism(P, front, bin, binIn, 0, 34));
  mk("path", { class: "nf lo", d: poly(ringAt(P, binIn, 34)) }, g);
  const top = circ(30, 48), topIn = circ(28.4, 48), spout = circ(7, 24);
  const fun = solid(g);
  fun.sil.setAttribute("d", poly(hull(ringAt(P, spout, 26).concat(ringAt(P, top, RIM)))));
  fun.cr.setAttribute("d", poly(ringAt(P, topIn, RIM)) + open(ringAt(P, run(circ(29, 48), front), RIM - 4)));
  let mesh = "";
  for (let v = -21; v <= 21; v += 7) {
    const h = Math.sqrt(28.4 * 28.4 - v * v);
    mesh += seg(P(v, -h, RIM), P(v, h, RIM)) + seg(P(-h, v, RIM), P(h, v, RIM));
  }
  mk("path", { class: "nf lo", d: mesh }, fun.g);
  const fr = run(bin, front);
  mk("path", { class: "sil", d: poly(ringAt(P, fr, 34).concat(ringAt(P, fr, 0).reverse())) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(binIn, front), 34)) }, g);

  // an envelope: a thin plate in the x–z plane, only the part above the mesh, flap crease on its near face
  const envs = YS.map((y, k) => {
    const grp = mk("g", {}, g);
    return { k, y, hw: Math.sqrt(900 - y * y) - 6, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), z: tween(REST[k]), last: NaN };
  });
  function draw(e, vis) {
    if (vis === e.last) return;
    e.last = vis;
    const tz = RIM + vis, r = Math.min(2, vis / 2.2);
    const out = (y) => fillet([[-e.hw, RIM], [e.hw, RIM], [e.hw, tz], [-e.hw, tz]], [0.01, 0.01, r, r], 3).map(([x, z]) => P(x, y, z));
    e.sil.setAttribute("d", poly(hull(out(e.y - 0.7).concat(out(e.y + 0.7)))));
    const yn = e.y + 0.7, vb = tz - 10;
    e.cr.setAttribute("d", vb > RIM + 1 ? open([P(-e.hw + 1.5, yn, tz - 1), P(0, yn, vb), P(e.hw - 1.5, yn, tz - 1)]) : "");
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    envs.forEach((e) => { draw(e, tval(e.z, now)); if (!tdone(e.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, RIM + 8);
    if (Math.abs(x) > 30 || y < -19 || y > 19) return -1;
    return clamp(Math.round((y + 14) / 7), 0, 4);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    envs.forEach((e, k) => {
      const z = a < 0 ? REST[k] : k === a ? DROP : clamp(H - 3 * Math.abs(k - a), 10, H);
      tset(e.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      e.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : SPAM[a] + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "spamfilter",
  means: "A funnel sieve over a bin with five envelopes: the one under the pointer drops through, the others rise after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[228, 79], [200, 92], [173, 106], null],
  mount,
});
