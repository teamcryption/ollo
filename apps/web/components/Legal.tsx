'use client';
// Privacy, Refund, Terms and Licence pages (Figma 424:14877). The wording is the design's, corrected
// where the product differs: every plan is for one person, hosting is Cloudflare, payments are Stripe,
// illustration batches are monthly. Names and addresses come from lib/legal-info.ts.
// Not reviewed by a lawyer yet.
import { useEffect, useState, type ReactNode } from 'react';
import { LEGAL_TITLE, type LegalView } from '@/lib/views';
import { LEGAL_INFO as BIZ } from '@/lib/legal-info';
import { SiteFooter } from './SiteFooter';
import { SiteNav } from './SiteNav';
import { UiIcon } from './ui-icons';

export { LEGAL_TITLE, LEGAL_VIEWS, isLegalView, type LegalView } from '@/lib/views';

const UPDATED = '26 December 2026';
const TABS: [LegalView, string][] = [
  ['privacy', 'Privacy'],
  ['refunds', 'Refunds'],
  ['terms', 'Terms'],
  ['licence', 'Licence'],
];

/* ------------------------------------------------------------------ pieces */

// from the design (Figma 424:14877, "In short" cards)
const ICONS = {
  eye: 'M14.82 18C13.92 18.33 12.97 18.5 12 18.5C8.4 18.5 5.2 16.2 3 12C3.7 10.66 4.5 9.51 5.39 8.57M9.18 6C10.08 5.67 11.03 5.5 12 5.5C15.6 5.5 18.8 7.8 21 12C20.3 13.34 19.5 14.49 18.61 15.43M9.49 12.67C9.73 13.57 10.44 14.27 11.33 14.51M14.51 11.33C14.27 10.43 13.56 9.73 12.67 9.49M4.5 4.5L19.5 19.5',
  down: 'M4 15V17.5C4 18.88 5.12 20 6.5 20H11.56M12 4V13.28M9.17 11.17L11.43 13.43C11.53 13.53 11.64 13.61 11.75 13.66M14.8 11.2L14.83 11.17M13 17A4 4 0 1 0 21 17A4 4 0 1 0 13 17ZM15.2 17.1L16.2 18.03C16.4 18.21 16.59 18.2 16.78 18.01L18.8 15.9',
  shield: 'M12 3.4L18.5 5.8A1 1 0 0 1 19.1 6.7V11.5C19.1 15.8 16.2 19.1 12 20.6C7.8 19.1 4.9 15.8 4.9 11.5V6.7A1 1 0 0 1 5.5 5.8ZM10.3 11.5V10A1.7 1.7 0 0 1 13.7 10V11.5M10.1 11.5H13.9A.9 .9 0 0 1 14.8 12.4V15.1A.9 .9 0 0 1 13.9 16H10.1A.9 .9 0 0 1 9.2 15.1V12.4A.9 .9 0 0 1 10.1 11.5Z',
  undo: 'M5.5 9H14.5A5 5 0 0 1 14.5 19H9M7.83 6.17L5.57 8.43C5.19 8.81 5.19 9.19 5.57 9.57L7.83 11.83',
  calendar: 'M7 5.5H17C18.66 5.5 20 6.84 20 8.5V17C20 18.66 18.66 20 17 20H7C5.34 20 4 18.66 4 17V8.5C4 6.84 5.34 5.5 7 5.5ZM8.5 3.5V7M15.5 3.5V7M8 11H16M8 15H11',
  wallet: 'M5.5 6L14.8 3.4C15.24 3.28 15.72 3.37 16.09 3.64C16.46 3.91 16.69 4.34 16.7 4.8V6M11.12 19H6C4.62 19 3.5 17.88 3.5 16.5V8.5C3.5 7.12 4.62 6 6 6H18C19.38 6 20.5 7.12 20.5 8.5V11.85M13 17A4 4 0 1 0 21 17A4 4 0 1 0 13 17ZM15.2 17.1L16.2 18.03C16.4 18.21 16.59 18.2 16.78 18.01L18.8 15.9',
  mail: 'M6.5 5.5H17.5C19.16 5.5 20.5 6.84 20.5 8.5V15.5C20.5 17.16 19.16 18.5 17.5 18.5H6.5C4.84 18.5 3.5 17.16 3.5 15.5V8.5C3.5 6.84 4.84 5.5 6.5 5.5ZM7.5 9.5L10.8 11.9C11.5 12.4 12.5 12.4 13.2 11.9L16.5 9.5',
  card: 'M5.5 5.5H18.5A2.5 2.5 0 0 1 21 8V16A2.5 2.5 0 0 1 18.5 18.5H5.5A2.5 2.5 0 0 1 3 16V8A2.5 2.5 0 0 1 5.5 5.5ZM3.2 9.5H20.8M6.5 15H10',
  tag: 'M3.5 5.5V10.7C3.51 11.23 3.72 11.73 4.1 12.1L11.9 19.9A2 2 0 0 0 14.7 19.9L19.9 14.7A2 2 0 0 0 19.9 11.9L12.1 4.1C11.73 3.72 11.23 3.51 10.7 3.5H5.5A2 2 0 0 0 3.5 5.5ZM6.7 8A1.3 1.3 0 1 0 9.3 8A1.3 1.3 0 1 0 6.7 8Z',
  scale: 'M5 7H19M12 7V19.5M8.5 19.5H15.5M3.5 13.5L5.5 7.5L7.5 13.5M3.5 13.5A2 2 0 0 0 7.5 13.5ZM16.5 13.5L18.5 7.5L20.5 13.5M16.5 13.5A2 2 0 0 0 20.5 13.5ZM12 4H12.01',
  work: 'M11.32 19.5H6C4.62 19.5 3.5 18.38 3.5 17V10C3.5 8.62 4.62 7.5 6 7.5H18C19.38 7.5 20.5 8.62 20.5 10V11.85M9 7.5V6C9 5.17 9.67 4.5 10.5 4.5H13.5C14.33 4.5 15 5.17 15 6V7.5M3.7 12.5H12.66M13 17A4 4 0 1 0 21 17A4 4 0 1 0 13 17ZM15.2 17.1L16.2 18.03C16.4 18.21 16.59 18.2 16.78 18.01L18.8 15.9',
  quote: 'M5 14.5A2.5 2.5 0 1 0 10 14.5A2.5 2.5 0 1 0 5 14.5C5 11 6.5 8.5 9.5 7.5M13.5 14.5A2.5 2.5 0 1 0 18.5 14.5A2.5 2.5 0 1 0 13.5 14.5C13.5 11 15 8.5 18 7.5',
  user: 'M13.8 7.6A2.4 2.4 0 1 0 18.6 7.6A2.4 2.4 0 1 0 13.8 7.6ZM17.6 12.8A4.6 4.6 0 0 1 21 17.2M6.2 8.6A3 3 0 1 0 12.2 8.6A3 3 0 1 0 6.2 8.6ZM3.4 19.5A5.8 5.8 0 0 1 15 19.5Z',
  lock: 'M8.5 10.5V8A3.5 3.5 0 0 1 15.5 8V10.5M8.5 10.5H15.5A3 3 0 0 1 18.5 13.5V17A3 3 0 0 1 15.5 20H8.5A3 3 0 0 1 5.5 17V13.5A3 3 0 0 1 8.5 10.5ZM12 14.5V16',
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
/** `cols`: the design's column widths in %, the last one takes the rest. */
function Table({ head, rows, cols }: { head: string[]; rows: ReactNode[][]; cols: number[] }) {
  return (
    <div className={`lg-table${head.length === 2 ? ' is-pair' : ''}`} tabIndex={0} role="region" aria-label={head.filter(Boolean).join(', ')}>
      <table>
        <colgroup>
          {cols.map((w, i) => (
            <col key={i} style={{ width: `${w}%` }} />
          ))}
          <col />
        </colgroup>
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
      ['undo', '7-day refund', 'Don’t like a paid plan? Ask for your money back within 7 days.'],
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
            cols={[22.9, 43.3]}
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
            cols={[33.8]}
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
            cols={[33.8, 37.9]}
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
            <b>Don’t like it? You have 7 days.</b>
            <p>
              If Pro or Lifetime isn’t right for you, ask for a full refund within 7 days of paying, as long as you haven’t downloaded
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
    intro: 'If ollo isn’t right for you, ask for your money back within 7 days.',
    short: [
      ['calendar', '7 days to decide', 'Counted from the day you pay for Pro or Lifetime.'],
      ['wallet', 'A full refund', 'You get back everything you paid if you haven’t downloaded paid files.'],
      ['mail', BIZ.supportEmail ? 'One email is enough' : 'One message is enough', 'Write to us from the email on your ollo account.'],
      ['card', 'Back to the same place', 'Refunds go to the card or account you paid with.'],
    ],
    sections: [
      [
        'The 7-day refund',
        <>
          <p>
            Tried Pro or Lifetime and don’t like it? Ask us within <b>7 days of the day you paid</b> and we’ll refund you in full, as
            long as you haven’t downloaded any paid files. You don’t have to give a reason.
          </p>
          <div className="lg-days">
            <ol aria-hidden="true">
              {Array.from({ length: 7 }, (_, i) => (
                <li key={i}>
                  <small>Day</small>
                  {i + 1}
                </li>
              ))}
            </ol>
            <p>
              <span>
                <b>Days 1 to 7:</b> full refund if you haven’t downloaded paid files
              </span>
              <span>
                <b>From day 8:</b> normally no refund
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
            cols={[36]}
          rows={[
            ['Pro, first payment', 'Full refund within 7 days'],
            ['Pro, yearly renewal', 'Full refund within 7 days of the renewal, if you haven’t downloaded paid files since'],
            ['Lifetime', 'Full refund within 7 days'],
            ['Upgrade from Pro to Lifetime', 'The upgrade amount within 7 days. You go back to Pro until the year you paid for ends.'],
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
        'After 7 days',
        <>
          <p>Payments can’t normally be refunded after 7 days. We’ll still help if:</p>
          <List items={['you were charged twice or by mistake', 'a paid feature doesn’t work and we can’t fix it', 'the law in your country gives you more time']} />
          <p>You can cancel a yearly Pro plan at any time. It stays active until the end of the year you paid for and won’t renew.</p>
        </>,
      ],
      ['Fair use', <p key="p">The refund is there in case ollo turns out not to be right for you. We may refuse one if someone keeps buying and refunding.</p>],
      [
        'Your legal rights',
        <>
          <p>This policy adds to the rights the law gives you and never replaces them.</p>
          <List
            items={[
              <><b>Australia:</b> what you buy from us comes with guarantees that can’t be excluded under the Australian Consumer Law. If there’s a major problem with it, you can cancel and get a refund, even after 7 days.</>,
              <><b>EU and UK:</b> you usually have 14 days to cancel an online purchase, as long as you haven’t started downloading.</>,
              <><b>Elsewhere:</b> if the law where you live gives you more, you get that.</>,
            ]}
          />
        </>,
      ],
    ],
  },

  terms: {
    intro: 'The rules for using the ollo website, Figma plugin and assets.',
    short: [
      ['down', 'Free needs no account', 'You sign up only for a paid plan or to connect the Figma plugin.'],
      ['tag', 'Clear pricing', 'Pro is billed yearly. Lifetime is paid once.'],
      ['undo', '7-day refund', 'Don’t like it? Ask for your money back within 7 days.'],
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
            cols={[20.7, 36.8]}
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
          for a full refund within 7 days of paying, as long as you haven’t downloaded any paid files. See the{' '}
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
            cols={[27, 24, 24]}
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
                  <UiIcon name="check" size={20} />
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
                  <UiIcon name="close" size={20} />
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
  const [toc, setToc] = useState(false); // small screens: "On this page" is a drop-down
  // the section being read, for "On this page"
  useEffect(() => {
    setAt(0);
    setToc(false);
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
      <SiteNav
        links={[
          ['Icons', '/icons'],
          ['Illustrations', '/illustrations'],
          ['Figma plugin', '/connect-figma'],
          ['Docs', '/#anywhere'],
          ['Pricing', '/pricing'],
        ]}
      />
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
          <nav className="lg-toc" aria-label="On this page" data-open={toc || undefined}>
            <span>On this page</span>
            <button type="button" aria-expanded={toc} onClick={() => setToc((o) => !o)}>
              On this page
              <UiIcon name="chevron-down" size={20} />
            </button>
            {p.sections.map(([h], i) => (
              <a key={h} href={`#s${i + 1}`} onClick={() => setToc(false)} aria-current={i === at ? 'true' : undefined}>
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
