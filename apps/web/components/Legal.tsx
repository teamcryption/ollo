'use client';
// Licence, Terms, Privacy and Refunds (/licence, /terms, /privacy, /refunds).
// DRAFT text written from how the product works today. Have it reviewed before taking payments.
import type { ReactNode } from 'react';

import { LEGAL_TITLE, LEGAL_VIEWS, type LegalView } from '@/lib/views';
export { LEGAL_TITLE, LEGAL_VIEWS, isLegalView, type LegalView } from '@/lib/views';

const UPDATED = '6 December 2026';

const PAGES: Record<LegalView, { intro: string; sections: [string, ReactNode][] }> = {
  licence: {
    intro: 'What you may do with ollo icons and illustrations, by plan.',
    sections: [
      [
        'Free',
        <>
          Every icon in Light and Regular and the illustrations marked Free may be used in personal and commercial projects,
          with a credit to ollo (for example “Icons by ollo” in your app’s about page, site footer or credits).
        </>,
      ],
      [
        'Pro and Lifetime',
        <>
          Every style and illustration your plan includes may be used in unlimited personal and client projects, websites,
          apps, products, marketing and print, without credit. Lifetime covers up to 5 people in one team.
        </>,
      ],
      [
        'Not allowed on any plan',
        <ul>
          <li>Selling, sharing or giving away the assets themselves, alone or as a pack, set, kit, font or library.</li>
          <li>Uploading them to other icon, stock or asset marketplaces, or using them to build a competing library.</li>
          <li>Using them as your logo or trademark, or claiming them as your own work.</li>
          <li>Training or fine-tuning AI models on the assets.</li>
        </ul>,
      ],
      ['Ownership', <>ollo keeps the copyright in every asset. Your plan gives you a licence to use them as described here.</>],
    ],
  },
  terms: {
    intro: 'The rules for using the ollo website, Figma plugin and assets.',
    sections: [
      ['Accounts', <>You can copy and download free assets without an account. You need one to buy Pro or Lifetime, or to connect the Figma plugin. Keep your sign-in details private; you are responsible for what happens in your account.</>],
      ['Plans', <>Free is free. Pro is billed every year until you cancel; cancelling stops the next payment and Pro stays on until the paid year ends. Lifetime is a one-time purchase. What each includes is listed on the pricing page and in the Licence.</>],
      ['Fair use', <>Don’t scrape, bulk-download or resell the library, or try to get around the plan limits. We may suspend accounts that do.</>],
      ['Changes', <>We may update the service and these terms. If a change matters, we’ll tell you by email or on the site before it applies.</>],
      ['Liability', <>ollo is provided as it is. To the extent the law allows, we are not liable for indirect losses from using it.</>],
    ],
  },
  privacy: {
    intro: 'What ollo stores about you and why.',
    sections: [
      [
        'What we store',
        <ul>
          <li>Your name, email and a hashed password, or your Google profile if you sign in with Google.</li>
          <li>Your answers in onboarding (role, how you use ollo), favourites and plan.</li>
          <li>A session cookie that keeps you signed in. Your theme and recent icons stay in your own browser.</li>
        </ul>,
      ],
      ['What we don’t do', <>No ads, no selling or sharing your data, no third-party tracking.</>],
      ['Where it lives', <>On Cloudflare (hosting and database). Google only sees your sign-in if you choose Google. Stripe processes payments: it gets your name, email and card details, and its payment form loads on the checkout page; we never see your card.</>],
      ['Your choices', <>You can update your details on your account page, or ask us to delete your account and its data.</>],
    ],
  },
  refunds: {
    intro: 'If ollo isn’t right for you.',
    sections: [
      ['Pro and Lifetime', <>Ask within 14 days of buying for a full refund, as long as you haven’t downloaded Pro assets.</>],
      ['How', <>Contact us from the email on your account with your receipt. Refunds go back to the original payment method.</>],
    ],
  },
};

export function LegalPage({ view }: { view: LegalView }) {
  const p = PAGES[view];
  return (
    <main className="legal" id="main">
      <p className="legal-kicker">LEGAL</p>
      <h1>{LEGAL_TITLE[view]}</h1>
      <p className="legal-intro">{p.intro}</p>
      {p.sections.map(([h, body]) => (
        <section key={h}>
          <h2>{h}</h2>
          {typeof body === 'object' && (body as { type?: unknown }).type === 'ul' ? body : <p>{body}</p>}
        </section>
      ))}
      <p className="legal-updated">Last updated {UPDATED}</p>
      <nav className="legal-nav" aria-label="Legal">
        {LEGAL_VIEWS.map((v) => (
          <a key={v} href={`/${v}`} aria-current={v === view ? 'page' : undefined}>
            {LEGAL_TITLE[v]}
          </a>
        ))}
      </nav>
    </main>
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
