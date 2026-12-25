'use client';
// Privacy, Refund, Terms and Licence pages (Figma 424:14877). The wording is the design's, corrected
// where the product differs: every plan is for one person, hosting is Cloudflare, payments are Stripe,
// illustration batches are monthly. Names and addresses come from lib/legal-info.ts.
// Not reviewed by a lawyer yet.
import { useEffect, useState, type ReactNode } from 'react';
import { LEGAL_TITLE, type LegalView } from '@/lib/views';
import { LEGAL_INFO as BIZ } from '@/lib/legal-info';
import { SiteFooter } from './SiteFooter';
import { UiIcon } from './ui-icons';

export { LEGAL_TITLE, LEGAL_VIEWS, isLegalView, type LegalView } from '@/lib/views';

const UPDATED = '25 December 2026';
const TABS: [LegalView, string][] = [
  ['privacy', 'Privacy'],
  ['refunds', 'Refunds'],
  ['terms', 'Terms'],
  ['licence', 'Licence'],
];

/* ------------------------------------------------------------------ pieces */

const ICONS = {
  eye: 'M4 4L20 20M9.9 5.8A9.6 9.6 0 0 1 12 5.5C17 5.5 20.5 12 20.5 12A16 16 0 0 1 18 15.2M14.2 14.3A3 3 0 0 1 9.8 10M6.3 7.8A16.500 16.500 0 0 0 3.500 12S7 18.500 12 18.500A8.800 8.800 0 0 0 15.600 17.700',
  down: 'M12 4V15M7.500 11L12 15.500L16.500 11M5 19.500H19',
  shield: 'M12 3.500L19 6.200V11.500C19 16 16 19.200 12 20.500C8 19.200 5 16 5 11.500V6.200L12 3.500ZM9 12L11.200 14.200L15.200 10',
  undo: 'M8 5L4.500 8.500L8 12M4.500 8.500H14A5.250 5.250 0 0 1 14 19H9',
  calendar: 'M7 5.500H17A2.500 2.500 0 0 1 19.500 8V17A2.500 2.500 0 0 1 17 19.500H7A2.500 2.500 0 0 1 4.500 17V8A2.500 2.500 0 0 1 7 5.500ZM8.500 3.500V7M15.500 3.500V7M8 11H16M8 15H11.500',
  wallet: 'M18 8.500V7A2 2 0 0 0 16 5H6.500A2.500 2.500 0 0 0 4 7.500V17A2.500 2.500 0 0 0 6.500 19.500H17.500A2.500 2.500 0 0 0 20 17V11A2.500 2.500 0 0 0 17.500 8.500H7M16 14H16.500',
  mail: 'M6.500 5.500H17.500A2.500 2.500 0 0 1 20 8V16A2.500 2.500 0 0 1 17.500 18.500H6.500A2.500 2.500 0 0 1 4 16V8A2.500 2.500 0 0 1 6.500 5.500ZM8 9.500L12 12.500L16 9.500',
  card: 'M6.500 5.500H17.500A2.500 2.500 0 0 1 20 8V16A2.500 2.500 0 0 1 17.500 18.500H6.500A2.500 2.500 0 0 1 4 16V8A2.500 2.500 0 0 1 6.500 5.500ZM4 10H20M7.500 14.500H10',
  tag: 'M4.500 11V6A1.500 1.500 0 0 1 6 4.500H11L19 12.500A1.800 1.800 0 0 1 19 15L15 19A1.800 1.800 0 0 1 12.500 19L4.500 11ZM8.500 8.500H8.600',
  scale: 'M12 4V19.500M8 19.500H16M5 7H19M5 7L2.800 12.500A2.600 2.600 0 0 0 7.200 12.500L5 7ZM19 7L16.800 12.500A2.600 2.600 0 0 0 21.200 12.500L19 7Z',
  work: 'M6.500 8H17.500A2.500 2.500 0 0 1 20 10.500V16.500A2.500 2.500 0 0 1 17.500 19H6.500A2.500 2.500 0 0 1 4 16.500V10.500A2.500 2.500 0 0 1 6.500 8ZM9 8V6.500A1.500 1.500 0 0 1 10.500 5H13.500A1.500 1.500 0 0 1 15 6.500V8M4 13H20',
  quote: 'M10 8C7.500 8.500 6 10.500 6 13.500A2 2 0 1 0 8 11.500M18 8C15.500 8.500 14 10.500 14 13.500A2 2 0 1 0 16 11.500',
  user: 'M12 4.500A3.500 3.500 0 1 1 12 11.500A3.500 3.500 0 1 1 12 4.500ZM5 19.500C5 16.500 8 14.500 12 14.500S19 16.500 19 19.500',
  lock: 'M7.500 10.500H16.500A2 2 0 0 1 18.500 12.500V17.500A2 2 0 0 1 16.500 19.500H7.500A2 2 0 0 1 5.500 17.500V12.500A2 2 0 0 1 7.500 10.500ZM8.500 10.500V8A3.500 3.500 0 0 1 15.500 8V10.500M12 14V16',
};

/** "Write to help@…", or plain "Contact us" until there is an address. */
const Write = ({ lower = false }: { lower?: boolean }) =>
  BIZ.supportEmail ? (
    <>
      {lower ? 'write' : 'Write'} to <a href={`mailto:${BIZ.supportEmail}`}>{BIZ.supportEmail}</a>
    </>
  ) : (
    <>{lower ? 'contact' : 'Contact'} us</>
  );
const List = ({ items }: { items: ReactNode[] }) => (
  <ul>
    {items.map((t, i) => (
      <li key={i}>{t}</li>
    ))}
  </ul>
);
function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="lg-table" tabIndex={0} role="region" aria-label={head.filter(Boolean).join(', ')}>
      <table style={{ ['--cols' as string]: head.length }}>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col">
                {h || <span className="sr-only">What</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([first, ...rest], i) => (
            <tr key={i}>
              <th scope="row">{first}</th>
              {rest.map((c, j) => (
                <td key={j} data-label={head[j + 1]}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* -------------------------------------------------------------------- text */

type Doc = { intro: string; short: [keyof typeof ICONS, string, string][]; sections: [string, ReactNode][] };

const PAGES: Record<LegalView, Doc> = {
  privacy: {
    intro: 'What ollo collects, why we need it, and what you can ask us to do with it.',
    short: [
      ['eye', 'No ads, no tracking', 'We don’t sell your data or use advertising or analytics trackers.'],
      ['down', 'No account for free assets', 'Copy and download free icons and illustrations without signing up.'],
      ['shield', 'Your designs stay yours', 'The Figma plugin never sends us your file or what’s in it.'],
      ['undo', '14-day refund', 'Don’t like a paid plan? Ask for your money back within 14 days.'],
    ],
    sections: [
      [
        'Who we are',
        <>
          <p>
            {BIZ.businessName && `ollo is run by ${[BIZ.businessName, BIZ.businessAddress].filter(Boolean).join(', ')}. `}
            We decide how the personal data described on this page is used. This policy covers the ollo website, your ollo account and
            the ollo plugin for Figma.
          </p>
          <p>
            For anything about privacy, <Write lower />.
          </p>
        </>,
      ],
      [
        'What we collect and why',
        <>
          <p>
            You can browse, copy and download free assets without an account. We only collect more when you create an account, buy a
            plan or write to us.
          </p>
          <Table
            head={['What', 'Details', 'Why we need it']}
            rows={[
              ['Account', 'Your name, email and password. The password is stored only in scrambled (hashed) form. If you use Google, we get your name, email and profile picture.', 'To create your account and sign you in'],
              ['Preferences', 'Your role, how you plan to use ollo, and your favourites.', 'To set up your account and save your favourites'],
              ['Purchases', 'Your plan, date, amount and receipts. Card details go straight to our payment provider; we never see your full card number.', 'To give you your plan and handle refunds and tax'],
              ['Waitlist', 'Your email and the plan you’re waiting for.', 'To tell you when paid plans open'],
              ['Technical data', 'IP address, browser type and sign-in times.', 'To keep accounts secure and stop abuse'],
              ['Messages', 'What you write to our support.', 'To reply and help you'],
            ]}
          />
          <p>
            We use this data to provide the service you asked for, to meet our legal duties such as tax records, and for our legitimate
            interest in keeping ollo secure. We send news by email only if you say yes, and you can stop it at any time.
          </p>
        </>,
      ],
      [
        'The Figma plugin',
        <>
          <p>
            The plugin loads icons and illustrations from ollo and places them on your canvas. To reuse an icon you’ve already added, it
            looks at page and component names inside Figma. That check happens on your computer.
          </p>
          <List
            items={[
              'It doesn’t send us your file, its name, its contents or your Figma profile.',
              'If you connect it to your ollo account, it keeps a sign-in key so it knows your plan. Disconnect Figma on your account page to remove it.',
              'Its fonts load from Google Fonts, so Google receives your IP address.',
            ]}
          />
        </>,
      ],
      [
        'Who we share it with',
        <>
          <p>We never sell your data. These companies help us run ollo and only get what they need for that.</p>
          <Table
            head={['Company', 'What it does for ollo']}
            rows={[
              ['Cloudflare', 'Website hosting, database, file storage and security'],
              ['Google', 'Sign-in, if you choose Google, and fonts in the Figma plugin'],
              ['Stripe', 'Payments, receipts and refunds'],
            ]}
          />
          <p>
            Some of them may handle data outside your country. Where the law asks for it, we rely on approved safeguards such as standard
            contractual clauses. We may also share data when the law requires it.
          </p>
        </>,
      ],
      [
        'Cookies and browser storage',
        <>
          <p>
            We only use what ollo needs to work, so you won’t see a cookie banner. If we ever want to add analytics, we’ll ask you first
            where the law requires it.
          </p>
          <Table
            head={['What', 'What it does', 'How long']}
            rows={[
              ['Sign-in cookie', 'Keeps you signed in to your account', '30 days'],
              ['Theme', 'Remembers light or dark mode', 'Until you clear your browser'],
              ['Recent items and favourites', 'Shows what you used last on this device', 'Until you clear your browser'],
              ['Stripe cookies', 'Fraud checks, only on the checkout page', 'Set by Stripe'],
            ]}
          />
        </>,
      ],
      [
        'How long we keep it',
        <List
          key="l"
          items={[
            <><b>Account, preferences and favourites:</b> until you delete your account. We then remove them within 30 days.</>,
            <><b>Purchase records:</b> for as long as tax and accounting law requires.</>,
            <><b>Sign-in sessions:</b> up to 30 days after you last used ollo.</>,
            <><b>Support messages:</b> for as long as we need them to help you.</>,
          ]}
        />,
      ],
      [
        'Refunds',
        <>
          <div className="lg-callout">
            <b>Don’t like it? You have 14 days.</b>
            <p>
              If Pro or Lifetime isn’t right for you, ask for a full refund within 14 days of paying, as long as you haven’t downloaded
              any paid files. You don’t need to give a reason.
            </p>
          </div>
          <p>
            To handle a refund, we use your account email, your receipt and your payment record, and share what’s needed with our payment
            provider. Paid access ends when the refund is approved. The full rules are in the <a href="/refunds">Refund Policy</a>.
          </p>
        </>,
      ],
      [
        'Your rights',
        <>
          <p>Wherever you live, you can ask us to:</p>
          <List
            items={[
              'show you the data we hold about you, or send you a copy',
              'correct anything that’s wrong',
              'delete your account and its data',
              'stop or limit how we use your data, or withdraw a permission you gave',
            ]}
          />
          <p>
            <Write /> from the email on your account. We reply within 30 days. You can also complain to the data protection authority in
            your country.
          </p>
        </>,
      ],
      [
        'Security and children',
        <>
          <p>
            Connections to ollo are encrypted, passwords are hashed, and only people who need access to data have it. If a breach affects
            you, we’ll tell you as the law requires.
          </p>
          <p>
            ollo isn’t meant for children under 13, or under the higher age your country sets. If you think a child has given us data,
            tell us and we’ll delete it.
          </p>
        </>,
      ],
      ['Changes to this policy', <p key="p">If we change something important, we’ll tell you by email or on the site before it applies. The date at the top shows the latest version.</p>],
    ],
  },

  refunds: {
    intro: 'If ollo isn’t right for you, ask for your money back within 14 days.',
    short: [
      ['calendar', '14 days to decide', 'Counted from the day you pay for Pro or Lifetime.'],
      ['wallet', 'A full refund', 'You get back everything you paid if you haven’t downloaded paid files.'],
      ['mail', 'One message is enough', 'Write to us from the email on your ollo account.'],
      ['card', 'Back to the same place', 'Refunds go to the card or account you paid with.'],
    ],
    sections: [
      [
        'The 14-day refund',
        <>
          <p>
            Tried Pro or Lifetime and don’t like it? Ask us within <b>14 days of the day you paid</b> and we’ll refund you in full, as
            long as you haven’t downloaded any paid files. You don’t have to give a reason.
          </p>
          <div className="lg-days">
            <ol aria-hidden="true">
              {Array.from({ length: 14 }, (_, i) => (
                <li key={i}>
                  <small>Day</small>
                  {i + 1}
                </li>
              ))}
            </ol>
            <p>
              <span>
                <b>Days 1 to 14:</b> full refund if you haven’t downloaded paid files
              </span>
              <span>
                <b>From day 15:</b> normally no refund
              </span>
            </p>
          </div>
        </>,
      ],
      [
        'What’s covered',
        <Table
          key="t"
          head={['Payment', 'Your refund']}
          rows={[
            ['Pro, first payment', 'Full refund within 14 days'],
            ['Pro, yearly renewal', 'Full refund within 14 days of the renewal, if you haven’t downloaded paid files since'],
            ['Lifetime', 'Full refund within 14 days'],
            ['Upgrade from Pro to Lifetime', 'The upgrade amount within 14 days. You go back to Pro.'],
            ['Free', 'Nothing to pay, so nothing to refund'],
          ]}
        />,
      ],
      [
        'How to ask',
        <ol key="o" className="lg-steps">
          {(
            [
              [BIZ.supportEmail ? 'Email us' : 'Contact us', <><Write /> from the email on your ollo account.</>],
              ['Add your receipt', 'Or tell us the date you paid and the plan you bought.'],
              ['We confirm', 'We reply within 1 business day and start the refund.'],
              ['Your money comes back', 'It goes to the way you paid. Banks usually take 5 to 10 business days.'],
            ] as [string, ReactNode][]
          ).map(([t, d]) => (
            <li key={t}>
              <b>{t}</b>
              <p>{d}</p>
            </li>
          ))}
        </ol>,
      ],
      [
        'After your refund',
        <List
          key="l"
          items={[
            'Your paid plan ends and your account moves to Free. Your account and favourites stay.',
            'Your Pro or Lifetime licence ends, so please remove any paid assets from your projects.',
            'You can keep using Free assets with a credit to ollo.',
          ]}
        />,
      ],
      [
        'After 14 days',
        <>
          <p>Payments can’t normally be refunded after 14 days. We’ll still help if:</p>
          <List items={['you were charged twice or by mistake', 'a paid feature doesn’t work and we can’t fix it', 'the law in your country gives you more time']} />
          <p>You can cancel a yearly Pro plan at any time. It stays active until the end of the year you paid for and won’t renew.</p>
        </>,
      ],
      ['Fair use', <p key="p">The refund is there in case ollo turns out not to be right for you. We may refuse one if someone keeps buying and refunding.</p>],
      ['Your legal rights', <p key="p">Some countries, such as those in the EU and the UK, give you extra rights when you cancel an online purchase. This policy adds to those rights and never replaces them.</p>],
    ],
  },

  terms: {
    intro: 'The rules for using the ollo website, Figma plugin and assets.',
    short: [
      ['user', 'Free needs no account', 'You sign up only for a paid plan or to connect the Figma plugin.'],
      ['tag', 'Clear pricing', 'Pro is billed yearly. Lifetime is paid once.'],
      ['undo', '14-day refund', 'Don’t like it? Ask for your money back within 14 days.'],
      ['scale', 'Fair use', 'Use the assets in your work. Don’t resell or bulk-copy the library.'],
    ],
    sections: [
      ['About these terms', <p key="p">These terms are an agreement between you and {BIZ.businessName ? `${BIZ.businessName}, which runs ollo` : 'ollo'}. By using ollo you accept them. If you use ollo for a company, you accept them for that company.</p>],
      [
        'Your account',
        <List
          key="l"
          items={[
            'You can copy and download free assets without an account.',
            'You need an account to buy Pro or Lifetime, or to connect the Figma plugin.',
            'Give correct details and keep your password private. You’re responsible for what happens in your account.',
            'You must be old enough to agree to a contract in your country, or have a parent or guardian agree for you.',
          ]}
        />,
      ],
      [
        'Plans and payment',
        <>
          <Table
            head={['Plan', 'How you pay', 'What to know']}
            rows={[
              ['Free', 'Nothing', 'Use free assets with a credit to ollo'],
              ['Pro', 'Once a year', 'Renews every year until you cancel'],
              ['Lifetime', 'Once', 'No renewals. Includes every future batch.'],
            ]}
          />
          <p>
            Prices and what each plan includes are on the <a href="/pricing">Pricing page</a>. Taxes may be added at checkout. Each plan
            is for one person. If the price of your Pro plan changes, we’ll tell you before it renews.
          </p>
        </>,
      ],
      [
        'Cancelling and refunds',
        <p key="p">
          You can cancel Pro at any time and it stays active until the end of the year you paid for. If you don’t like a paid plan, ask
          for a full refund within 14 days of paying, as long as you haven’t downloaded any paid files. See the{' '}
          <a href="/refunds">Refund Policy</a>.
        </p>,
      ],
      ['Using the assets', <p key="p">The <a href="/licence">Licence</a> explains what you may do with ollo icons and illustrations on each plan. It’s part of these terms.</p>],
      [
        'Fair use',
        <>
          <p>Please don’t:</p>
          <List
            items={[
              'scrape or bulk-download the library with scripts or bots',
              'share one plan between several people',
              'try to get around plan limits or security',
              'resell ollo or use it to build a competing library',
              'use ollo for anything illegal',
            ]}
          />
        </>,
      ],
      ['The Figma plugin', <p key="p">The ollo plugin works inside Figma, so Figma’s own terms apply there too. ollo is a separate product and isn’t made or endorsed by Figma.</p>],
      ['Brand icons', <p key="p">Company logos in the library belong to their owners. Follow each owner’s brand rules when you use them. Having them in ollo doesn’t mean those companies support us, or us them.</p>],
      ['Changes and ending an account', <p key="p">We add to and improve ollo often, and may change or remove features. We may suspend an account that breaks these terms. Where we can, we’ll warn you first. You can stop using ollo or ask us to delete your account at any time.</p>],
      ['Our responsibility', <p key="p">ollo is provided as it is. As far as the law allows, we aren’t responsible for indirect losses, and our total responsibility is limited to what you paid us in the last 12 months. Nothing here removes rights that the law says can’t be removed.</p>],
      [
        'Law and changes to these terms',
        <p key="p">
          {BIZ.country
            ? `These terms follow the law of ${BIZ.country}. If you’re a consumer, you also keep the protection of the law where you live. `
            : 'If you’re a consumer, you always keep the protection of the law where you live. '}
          If we change something important, we’ll tell you by email or on the site before it applies.
        </p>,
      ],
    ],
  },

  licence: {
    intro: 'What you may do with ollo icons and illustrations on each plan.',
    short: [
      ['work', 'Use it in real work', 'Personal, commercial and client projects on every plan.'],
      ['quote', 'Credit on Free only', 'Pro and Lifetime need no credit.'],
      ['user', 'One plan per person', 'Each person who downloads paid assets has their own.'],
      ['lock', 'Don’t resell the assets', 'Use them in your work, not as a pack or library.'],
    ],
    sections: [
      [
        'What each plan allows',
        <Table
          key="t"
          head={['', 'Free', 'Pro', 'Lifetime']}
          rows={[
            ['Personal and commercial projects', 'Yes', 'Yes', 'Yes'],
            ['Client work', 'Yes', 'Yes', 'Yes'],
            ['Credit to ollo', 'Needed', 'Not needed', 'Not needed'],
            ['Icon styles', 'Light, Regular, Bold', 'All five', 'All five'],
            ['Animated icons', 'A free set', 'All', 'All'],
            ['Illustrations', 'Marked Free', 'All', 'All'],
            ['New monthly illustration batches', 'No', 'Next 12', 'Every batch'],
          ]}
        />,
      ],
      [
        'What you can and can’t do',
        <div key="d" className="lg-can">
          <section>
            <h3>You can</h3>
            <ul>
              {['Use the assets in websites, apps, products, marketing and print', 'Change the colour, size, stroke or shape', 'Hand finished work to your clients', 'Use them in as many projects as you like'].map((t) => (
                <li key={t}>
                  <UiIcon name="check" size={18} />
                  {t}
                </li>
              ))}
            </ul>
          </section>
          <section className="is-no">
            <h3>You can’t</h3>
            <ul>
              {['Sell, share or give away the assets on their own or as a pack, kit or font', 'Upload them to other icon, stock or asset sites', 'Use them as your logo or trademark', 'Use them to train AI models', 'Claim you made them'].map((t) => (
                <li key={t}>
                  <UiIcon name="close" size={18} />
                  {t}
                </li>
              ))}
            </ul>
          </section>
        </div>,
      ],
      [
        'How to give credit',
        <>
          <p>On Free, add a short credit where people can find it, such as your site footer, about page or app credits.</p>
          <p className="lg-credit">Icons by ollo</p>
          <p>Used illustrations as well? Write “Icons and illustrations by ollo”.</p>
        </>,
      ],
      ['Teams', <p key="p">Each person who downloads or inserts paid assets needs their own plan. People who only see or use the finished work, such as clients and visitors, don’t.</p>],
      ['Brand icons', <p key="p">Company logos belong to their owners and aren’t covered by this licence. Follow each owner’s brand rules.</p>],
      ['When a plan ends', <p key="p">If you stop renewing Pro, you can keep the paid assets already used in your projects, but can’t add them to new ones. If you get a refund, the paid licence ends and those assets need to be removed.</p>],
      ['Ownership', <p key="p">ollo keeps the copyright in every asset. Your plan gives you a licence to use them as described on this page. We may end the licence if these rules are broken.</p>],
    ],
  },
};

/* -------------------------------------------------------------------- page */

export function LegalPage({ view }: { view: LegalView }) {
  const p = PAGES[view];
  const [at, setAt] = useState(0);
  // the section being read, for "On this page"
  useEffect(() => {
    setAt(0);
    const find = () => {
      const all = [...document.querySelectorAll<HTMLElement>('.lg-section')];
      const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      const passed = all.filter((s) => s.getBoundingClientRect().top < 160).length - 1;
      setAt(end ? all.length - 1 : Math.max(0, passed));
    };
    addEventListener('scroll', find, { passive: true });
    return () => removeEventListener('scroll', find);
  }, [view]);
  return (
    <>
      <main className="lg" id="main">
        <div className="lg-hero">
          <div className="lg-intro">
            <p className="lg-kicker">LEGAL</p>
            <h1>{LEGAL_TITLE[view]}</h1>
            <p className="lg-sub">{p.intro}</p>
            <p className="lg-date">Last updated {UPDATED}</p>
            <nav aria-label="Legal pages">
              {TABS.map(([v, label]) => (
                <a key={v} href={`/${v}`} aria-current={v === view ? 'page' : undefined}>
                  {label}
                </a>
              ))}
            </nav>
          </div>
          <section className="lg-short">
            <h2>In short</h2>
            <ul>
              {p.short.map(([icon, t, d]) => (
                <li key={t}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={ICONS[icon]} />
                  </svg>
                  <span>
                    <b>{t}</b>
                    {d}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className="lg-body">
          <nav className="lg-toc" aria-label="On this page">
            <span>On this page</span>
            {p.sections.map(([h], i) => (
              <a key={h} href={`#s${i + 1}`} aria-current={i === at ? 'true' : undefined}>
                {i + 1}. {h}
              </a>
            ))}
          </nav>
          <div className="lg-content">
            {p.sections.map(([h, body], i) => (
              <section key={h} id={`s${i + 1}`} className="lg-section">
                <h2>
                  {i + 1}. {h}
                </h2>
                {body}
              </section>
            ))}
            {BIZ.supportEmail && (
              <aside className="lg-help">
                <span>
                  <b>Questions about this page?</b>
                  <span>
                    <Write /> and a real person will reply.
                  </span>
                </span>
                <a className="btn btn-outline btn-md" href={`mailto:${BIZ.supportEmail}`}>
                  Contact support
                </a>
              </aside>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

export function NotFound() {
  return (
    <main className="legal not-found" id="main">
      <p className="legal-kicker">404</p>
      <h1>This page doesn’t exist</h1>
      <p className="legal-intro">The link may be old or mistyped. Everything in ollo starts from the library.</p>
      <p>
        <a className="btn btn-primary btn-md" href="/icons">
          Browse icons
        </a>{' '}
        <a className="btn btn-outline btn-md" href="/illustrations">
          Browse illustrations
        </a>
      </p>
    </main>
  );
}
