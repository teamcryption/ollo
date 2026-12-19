/**
 * Fruit picker: a telescopic pole held at a slant, three sections and a grip,
 * with a wire basket on its tip, a ring of fingers round the basket's mouth.
 * The pointer picks a reach along the pole's line: the sections slide out or
 * in, the tip first and the rest after it, and the basket rides the tip. At
 * rest the pole is half out, the basket bright. The slider is the stagger.
 *
 * The pattern: fixed stations along one line; the hit is on the stations'
 * rest points, which never move.
 */
const {
  Cam, circ, fit, hull, open, poly, proj, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, register,
} = HL;

const D = [0.46, -0.46, 0.76], N = 5, L0 = 62, LS = 17, REST = 2, RAD = [2.6, 2.1, 1.6];
const at = (s) => [D[0] * s, D[1] * s, D[2] * s];
const disc = (c, r, n = 16) => circ(r, n).map((q) => [c[0] + q.u, c[1] + q.v, c[2]]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const LMAX = L0 + (N - 1) * LS, T = at(LMAX);
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-4, 4, 0], [4, -4, 0], [T[0] + 10, T[1] - 10, T[2] + 18], [T[0] - 10, T[1] + 10, T[2] + 18]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const tube = (a, b, r) => poly(hull(disc(a, r).concat(disc(b, r)).map((p) => P(...p))));

  const els = [2, 1, 0].map(() => mk("path", { class: "sil" }, g)).reverse();
  const secs = RAD.map((r, k) => ({ k, r, el: els[k], e: tween(((k + 1) / 3) * (L0 + REST * LS)), last: NaN }));
  const grip = mk("path", { class: "sil" }, g);
  grip.setAttribute("d", tube(at(0), at(20), 3.4));
  mk("path", { class: "nf lo", d: seg(P(...at(6)), P(...at(6.01))) + open([P(...at(14)), P(...at(14.01))]) }, g);
  const bk = mk("g", {}, g);
  const cup = mk("path", { class: "sil" }, bk), mouth = mk("path", { class: "nf lo" }, bk), wires = mk("path", { class: "nf lo" }, bk);

  function drawSec(s, e, prev) {
    const start = s.k === 0 ? 0 : Math.max(0, Math.min(prev - 5, e - 12));
    if (e + start === s.last) return;
    s.last = e + start;
    s.el.setAttribute("d", tube(at(start), at(e), s.r));
  }
  let lastTip = NaN;
  function drawBasket(e) {
    if (e === lastTip) return;
    lastTip = e;
    const c = at(e), top = [c[0], c[1], c[2] + 12];
    cup.setAttribute("d", poly(hull(disc(c, 5, 24).concat(disc(top, 8.5, 24)).map((p) => P(...p)))));
    mouth.setAttribute("d", poly(disc([top[0], top[1], top[2] - 0.6], 7.4, 28).map((p) => P(...p))));
    let d = "";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      d += seg(P(top[0] + 8.5 * ca, top[1] + 8.5 * sa, top[2]), P(top[0] + 10.5 * ca, top[1] + 10.5 * sa, top[2] + 6));
      if (ca + sa > 0.3) d += seg(P(c[0] + 5 * ca, c[1] + 5 * sa, c[2]), P(top[0] + 8.5 * ca, top[1] + 8.5 * sa, top[2]));
    }
    wires.setAttribute("d", d);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of secs) { drawSec(s, tval(s.e, now), s.k ? tval(secs[s.k - 1].e, now) : 0); if (!tdone(s.e, now)) moving = true; }
    drawBasket(tval(secs[2].e, now));
    return moving;
  });
  bag.add(B.unregister);

  const stops = [];
  for (let k = 0; k < N; k++) stops.push(P(...at(L0 + k * LS)));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    stops.forEach((m, k) => { const dd = Math.hypot(m[0] - sx, m[1] - sy); if (dd < bd) { bd = dd; best = k; } });
    return bd < 34 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), k = a < 0 ? REST : a, L = L0 + k * LS;
    act = a;
    secs.forEach((s, i) => tset(s.e, ((i + 1) / 3) * L, now, (2 - i) * stag));
    cup.classList.toggle("hi", true);
    read.textContent = a < 0 ? "rest" : (L / 40).toFixed(1) + " m";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "fruitpicker",
  means: "A telescopic fruit picker: its sections slide out, tip first, and the wire basket reaches up the pole toward the pointer.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[185, 190], [238, 136], [292, 82], null],
  mount,
});
