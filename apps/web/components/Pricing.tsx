'use client';
// Seat-based pricing from Figma (landing v3 › "Section · Pricing", Design System › "Price Card" and
// "Pricing Banner"): Free / Pro / Lifetime cards with a plan token (heart in Light, Bold, Fill),
// "was" + launch pills, and a Batch pass: one tiny ollo icon per weekly batch.
// Used by the landing page, the pricing page (#subscribe) and onboarding step 3.
import { useState, type ReactNode } from 'react';
import { BILLING, offPercent, perSeat, PRICE, PRO_BATCHES, SEAT_PRICE, SEATS, type PaidPlan, type Plan, type Seats, useCheckoutOpen } from '@/lib/account';
import { usePhone } from '@/lib/hooks';
import { LibIcon, useLibraryIcons } from '@/lib/libraryIcons';
import { UiIcon } from './ui-icons';
import { Roll } from '@/lib/motion';

const STRIP = ['home', 'bell', 'heart', 'folder', 'chat', 'calendar', 'mail', 'user', 'search', 'lock'];
const STRIP_SLOTS = 12;

/** Plan marks from Figma (Price Card › Plan token): crown for Pro, diamond for Lifetime, 22 px. */
const Crown = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="0.916667" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4.49167 8.06667L6.96667 10.2667C7.51667 10.7556 7.96583 10.6761 8.31417 10.0283L10.4775 6.01333C10.8258 5.36556 11.1742 5.36556 11.5225 6.01333L13.6858 10.0283C14.0342 10.6761 14.4833 10.7556 15.0333 10.2667L17.5083 8.06667C18.0583 7.57778 18.2814 7.69694 18.1775 8.42417L17.2058 15.4092C17.1019 16.1364 16.6833 16.5 15.95 16.5H6.05C5.31667 16.5 4.89806 16.1364 4.79417 15.4092L3.8225 8.42417C3.71861 7.69694 3.94167 7.57778 4.49167 8.06667Z" />
    <path d="M7.79167 13.75H14.2083" />
  </svg>
);
const Diamond = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="0.916667" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7.15 4.125H14.85C15.3389 4.125 15.7239 4.32667 16.005 4.73L18.37 8.1125C18.6511 8.50972 18.6389 8.89778 18.3333 9.27667L11.4583 17.765C11.1528 18.1439 10.8472 18.1439 10.5417 17.765L3.66667 9.27667C3.36111 8.89778 3.34889 8.50972 3.63 8.1125L5.995 4.73C6.27611 4.32667 6.66111 4.125 7.15 4.125Z" />
    <path d="M3.48333 8.70833H18.5167" />
    <path d="M8.25 8.70833L11 17.875L13.75 8.70833" />
  </svg>
);

type Card = {
  id: Plan;
  audience: string;
  token: [string, 'light' | 'bold' | 'fill'];
  price: string;
  unit: string;
  batches: { title: string; label: string; caption: string; lit: number; tone: 'none' | 'soft' | 'strong' };
  cta: string;
  points: [string, boolean][];
};

const CARDS: Card[] = [
  {
    id: 'free',
    audience: 'For trying ollo in a real project.',
    token: ['sprout', 'light'],
    price: '$0',
    unit: 'forever',
    batches: { title: 'Weekly batches', label: 'Not included', caption: 'Weekly batches come with Pro and Lifetime.', lit: 0, tone: 'none' },
    cta: 'Browse library',
    points: [
      ['Every icon in Light and Regular', true],
      ['Some Illustrations in Stroke, animations.', true],
      ['Copy SVG and JSX, SVG and PNG', true],
      ['Figma components with free variant (coming soon)', true],
      ['Commercial use with attribution', true],
    ],
  },
  {
    id: 'pro',
    audience: 'For designers, developers and freelancers.',
    token: ['rocket', 'bold'],
    price: `$${PRICE.pro.now}`,
    unit: '/year',
    batches: {
      title: 'Monthly batches',
      label: '3 batches · 3 months',
      caption: `The next ${PRO_BATCHES} weekly batches of new icons and illustrations, then the library stays yours.`,
      lit: 8,
      tone: 'soft',
    },
    cta: 'Get Pro',
    points: [
      ['Everything in Free', true],
      ['Bold, Fill and Duotone styles', true],
      ['Animated icons: Lottie, .lottie and GIF', true],
      ['Every illustration type, animated and live', true],
      ['Figma components with every variant (coming soon)', true],
      ['Unlimited client projects, no attribution', true],
      ['No new batches after month 3', false],
    ],
  },
  {
    id: 'lifetime',
    audience: 'For founders, studios and teams who build for years.',
    token: ['crown', 'fill'],
    price: `$${PRICE.lifetime.now}`,
    unit: '/once',
    batches: { title: 'Weekly batches', label: '∞  Forever', caption: 'Every weekly batch of new icons and illustrations, every year, at no extra cost.', lit: STRIP_SLOTS, tone: 'strong' },
    cta: 'Get Lifetime',
    points: [
      ['Everything in Pro', true],
      ['Every new icon and illustration, forever', true],
      ['Early access to new styles and packs', true],
      ['Priority icon requests', true],
    ],
  },
];

function useStripIcons() {
  return useLibraryIcons([...STRIP.map((n) => [n, 'regular'] as [string, 'regular']), ...CARDS.map((c) => c.token)]);
}

/** `current`: the visitor's plan ("Your plan"); `included`: a lower plan their plan already covers. */
export type PlanAction = { label?: string; onClick: (seats: Seats) => void; current?: boolean; included?: boolean };

type SeatPick = Seats | 'custom';
const money = (n: number) => '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2));
const seatLabel = (s: SeatPick) => (s === 'custom' ? 'Custom' : s === 1 ? '1 seat' : `${s} seats`);

export function PriceCards({ actions, only }: { actions: Record<Plan, PlanAction>; only?: Plan }) {
  const open = useCheckoutOpen() !== false;
  const svgs = useStripIcons();
  // Each paid card keeps its own seat choice (1, 5, 15 or Custom); the price, per-seat rate,
  // licence line and checkout follow it.
  const [pick, setPick] = useState<Record<PaidPlan, SeatPick>>({ pro: 1, lifetime: 1 });
  return (
    <div className={`price-cards${only ? ' is-single' : ''}`}>
      {CARDS.filter((c) => !only || c.id === only).map((c) => {
        const paid = c.id !== 'free';
        const life = c.id === 'lifetime';
        const a = actions[c.id];
        const s: SeatPick = paid ? pick[c.id as PaidPlan] : 1;
        const custom = s === 'custom';
        const sp = paid && !custom ? SEAT_PRICE[c.id as PaidPlan][s] : null;
        const points: [string, boolean][] = paid
          ? [c.points[0], [custom ? 'License for your whole team' : `License for ${seatLabel(s)}`, true], ...c.points.slice(1)]
          : c.points;
        return (
          <article key={c.id} className={`price-card plan-${c.id}${life ? ' force-dark' : ''}`} aria-label={`${c.id} plan`}>
            {life && <PriceField svgs={svgs} />}
            <header className="pc-top">
              <span className={`pc-token tone-${c.batches.tone}`} aria-hidden="true">
                {c.id === 'pro' ? <Crown /> : life ? <Diamond /> : <LibIcon svg={svgs[`${c.token[0]}:${c.token[1]}`]} />}
              </span>
              <h3>{c.id === 'free' ? 'Free' : c.id === 'pro' ? 'Pro' : 'Lifetime'}</h3>
              {life && <span className="badge-new pc-popular">MOST POPULAR</span>}
            </header>
            <p className="pc-aud">{c.audience}</p>
            <div className="pc-price">
              <span className="pc-amount">{custom ? 'Custom' : sp ? money(sp.now) : c.price}</span>
              {!custom && <span className="pc-unit">{c.unit}</span>}
            </div>
            <div className="pc-pills">
              {sp ? (
                <>
                  <span className="pc-was">was {money(sp.was)}</span>
                  <span className="pc-launch">Launch −{offPercent(c.id as PaidPlan, s as Seats)}%</span>
                  <span className="pc-save">Save {money(sp.was - sp.now)}</span>
                </>
              ) : custom ? (
                <span className="pc-save">For teams over 15 seats</span>
              ) : (
                <span className="pc-save">No card needed</span>
              )}
            </div>
            {paid && <p className="pc-per">
              {custom
                ? 'Volume pricing, invoices and one shared licence.'
                : paid
                  ? `${money(perSeat(c.id as PaidPlan, s as Seats))} per seat, ${BILLING[c.id as PaidPlan] === 'year' ? 'billed yearly' : 'pay once'}`
                  : ''}
            </p>}
            {paid ? (
              <div className="mode-switch seg-fill pc-seats" role="radiogroup" aria-label={`${c.id} seats`}>
                {([...SEATS, 'custom'] as SeatPick[]).map((v) => (
                  <button
                    key={v}
                    role="radio"
                    aria-checked={s === v}
                    aria-selected={s === v}
                    className="seg seg-sm"
                    onClick={() => setPick((p) => ({ ...p, [c.id]: v }))}
                  >
                    {seatLabel(v)}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mode-switch seg-fill pc-seats is-static">
                <span className="seg seg-sm" aria-selected="true">
                  Just you · 1 seat
                </span>
              </div>
            )}
            <BatchPass card={c} svgs={svgs} />
            <button
              className={`btn btn-lg btn-block ${c.id === 'free' ? 'btn-outline' : 'btn-primary'}`}
              onClick={() => (custom ? (location.hash = 'contact') : a.onClick(s as Seats))}
              disabled={(a.current || a.included) && !custom}
            >
              {(a.current || a.included) && !custom ? <UiIcon name="check" size={18} /> : <UiIcon name="arrow-up-right" size={18} />}
              {!custom && a.current ? 'Your plan' : !custom && a.included ? 'Included in your plan' : <Roll text={custom ? 'Talk to us' : (a.label ?? (open || !paid ? c.cta : `Join the ${c.id === 'pro' ? 'Pro' : 'Lifetime'} waitlist`))} />}
            </button>
            <ul className="pc-points">
              {points.map(([t, ok]) => (
                <li key={t} className={ok ? undefined : 'is-no'}>
                  <UiIcon name={ok ? 'check' : 'close'} size={18} />
                  {t}
                </li>
              ))}
            </ul>
          </article>
        );
      })}
    </div>
  );
}

function BatchPass({ card, svgs }: { card: Card; svgs: Record<string, string> }) {
  const life = card.id === 'lifetime';
  return (
    <div className="batch-pass">
      <div className="bp-head">
        <span>{card.batches.title}</span>
        <span className={`bp-pill tone-${card.batches.tone}`}>{card.batches.label}</span>
      </div>
      <div className="bp-strip" aria-hidden="true">
        {Array.from({ length: STRIP_SLOTS }, (_, i) =>
          life && i === STRIP_SLOTS - 1 ? (
            <span key={i} className="bp-slot is-inf">
              ∞
            </span>
          ) : i < card.batches.lit ? (
            <span key={i} className="bp-slot is-on">
              <LibIcon svg={svgs[`${STRIP[i % STRIP.length]}:regular`]} />
            </span>
          ) : (
            <span key={i} className="bp-slot">
            </span>
          ),
        )}
      </div>
      <p className="bp-cap">{card.batches.caption}</p>
    </div>
  );
}

/** Faint field of filled icons in the Lifetime card's corner. */
function PriceField({ svgs }: { svgs: Record<string, string> }) {
  return (
    <span className="pc-field" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => (
        <LibIcon key={i} svg={svgs[`${STRIP[i % STRIP.length]}:regular`]} />
      ))}
    </span>
  );
}

export function DropsCard() {
  const svgs = useLibraryIcons([
    ['folder', 'regular'],
    ['bell', 'bold'],
    ['heart', 'fill'],
  ]);
  return (
    <div className="drops-card">
      <span className="drops-stack" aria-hidden="true">
        <span>
          <LibIcon svg={svgs['folder:regular']} />
        </span>
        <span>
          <LibIcon svg={svgs['bell:bold']} />
        </span>
        <span className="is-brand">
          <LibIcon svg={svgs['heart:fill']} />
        </span>
      </span>
      <span className="drops-text">
        <b>New icons and illustrations every week</b>
        Pro includes the next {PRO_BATCHES} batches. Lifetime gets every batch, forever, at no extra cost.
      </span>
    </div>
  );
}

export function TrustRow() {
  const open = useCheckoutOpen() !== false;
  return (
  <ul className="trust-row" role="list">
    {['Commercial licence on every paid plan', open ? 'Secure checkout with Stripe' : 'Checkout opens soon · join the waitlist today', '14-day refund if you haven’t downloaded any files'].map((t) => (
      <li key={t}>
        <UiIcon name="check" size={16} strokeWidth={2} />
        {t}
      </li>
    ))}
  </ul>
  );
}

const ROWS: [string, ReactNode, ReactNode, ReactNode][] = [
  ['Icons', 'Light and Regular', 'All 5 styles', 'All 5 styles'],
  ['Animated icons (Lottie, .lottie, GIF)', null, true, true],
  ['Illustrations', 'Some, in Stroke', 'Every type', 'Every type'],
  ['Live and scroll illustrations', null, true, true],
  ['Figma plugin (coming soon)', 'Free styles', 'Every variant', 'Every variant'],
  ['Commercial use', 'With attribution', true, true],
  ['Client projects', null, 'Unlimited', 'Unlimited'],
  ['Seats', '1', '1, 5 or 15', '1, 5 or 15'],
  ['New weekly batches', null, 'Next 3 months', 'Forever'],
  ['Price (1 seat)', '$0', `$${PRICE.pro.now} per year`, `$${PRICE.lifetime.now} once`],
];

export function CompareTable() {
  const cell = (v: ReactNode) =>
    v === true ? (
      <span className="yes" aria-label="Included">
        <UiIcon name="check" size={18} strokeWidth={2} />
      </span>
    ) : v === null ? (
      <span className="no" aria-label="Not included">
        –
      </span>
    ) : (
      v
    );
  return (
    <div className="compare-v2">
      <h3>Compare plans</h3>
      <div className="compare-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Feature</th>
              <th scope="col">Free</th>
              <th scope="col">Pro</th>
              <th scope="col" className="is-life">
                Lifetime
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, f, p, l], i) => (
              <tr key={label} className={i === ROWS.length - 1 ? 'is-price' : undefined}>
                <th scope="row">{label}</th>
                <td>{cell(f)}</td>
                <td>{cell(p)}</td>
                <td className="is-life">{cell(l)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** The whole pricing block: heading, weekly-batches card, cards, trust row and compare table. */
export function PricingBlock({ actions, as = 'h2', id, compare = true, drops = true }: { actions: Record<Plan, PlanAction>; as?: 'h1' | 'h2'; id?: string; compare?: boolean; drops?: boolean }) {
  const H = as;
  // Phones (Figma 157:11642): left-aligned head, Free / Pro / Lifetime tabs over one card, trust line scrolls.
  const phone = usePhone();
  const [tab, setTab] = useState<Plan>('lifetime');
  return (
    <section className={`pricing-block${phone ? ' is-phone' : ''}`} id={id} aria-labelledby="pricing-h">
      <div className={`lp-head${phone ? '' : ' is-center'}`}>
        <span className="eyebrow">PRICING</span>
        <H id="pricing-h">{phone ? 'Pricing for any team size.' : 'Simple pricing for one person or a whole team.'}</H>
        <p>
          {phone
            ? 'Start free. Pro renews yearly, Lifetime is paid once. Pick 1, 5 or 15 seats.'
            : 'Start free. Pro renews yearly, Lifetime is paid once. Pick 1, 5 or 15 seats, or talk to us for more.'}
        </p>
      </div>
      {drops && <DropsCard />}
      {phone && (
        <div className="mode-switch plan-tabs" role="tablist" aria-label="Plan">
          {(['free', 'pro', 'lifetime'] as Plan[]).map((pl) => (
            <button key={pl} role="tab" aria-selected={tab === pl} className="seg seg-md" onClick={() => setTab(pl)}>
              {pl === 'free' ? 'Free' : pl === 'pro' ? 'Pro' : 'Lifetime'}
            </button>
          ))}
        </div>
      )}
      <PriceCards actions={actions} only={phone ? tab : undefined} />
      {phone ? (
        <div className="lp-marquee trust-marquee">
          <div className="lp-marquee-track">
            <TrustRow />
            <span aria-hidden="true">
              <TrustRow />
            </span>
          </div>
        </div>
      ) : (
        <TrustRow />
      )}
      {!phone && compare && <CompareTable />}
    </section>
  );
}
