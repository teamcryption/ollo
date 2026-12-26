// The website's footer: landing page and legal pages. Phones get the shorter one (Figma 424:16205).
import { usePhone } from '@/lib/hooks';
import { LEGAL_INFO } from '@/lib/legal-info';
import { Logo } from './Logo';
import { SOCIAL } from './social-marks';

type Col = [title: string, links: [label: string, href: string][]];
const PRODUCT: Col = ['PRODUCT', [['Icons', '/icons'], ['Illustrations', '/illustrations'], ['Figma plugin', '/connect-figma'], ['Pricing', '/pricing']]];
const COMPANY: Col = ['COMPANY', [['About', '/#faq'], ['Contact', LEGAL_INFO.supportEmail ? `mailto:${LEGAL_INFO.supportEmail}` : '/#faq']]];
const LEGAL: Col = ['LEGAL', [['Terms', '/terms'], ['Privacy', '/privacy'], ['Refund policy', '/refunds'], ['Licence', '/licence']]];

const Cols = ({ cols }: { cols: Col[] }) =>
  cols.map(([title, links]) => (
    <div key={title} className="lp-footer-col">
      <span>{title}</span>
      {links.map(([l, href]) => (
        <a key={l} href={href}>
          {l}
        </a>
      ))}
    </div>
  ));

export function SiteFooter() {
  const copy = `© ${new Date().getFullYear()} ollo. Every asset drawn from scratch.`;
  if (usePhone())
    return (
      <footer className="lp-footer lp-pfooter">
        <Logo />
        <p>Hand-drawn icons and isometric illustrations for Figma, code and every screen in between.</p>
        <div className="lp-pfooter-cols">
          <Cols cols={[PRODUCT, ['COMPANY', [...COMPANY[1], ...LEGAL[1]]]]} />
        </div>
        <span className="lp-pfooter-copy">{copy}</span>
      </footer>
    );
  return (
    <footer className="lp-footer">
      <div className="lp-footer-cols">
        <div className="lp-footer-brand">
          <Logo />
          <p>Hand-drawn icons and isometric illustrations, still, animated and live. For Figma, code and every screen in between.</p>
        </div>
        <Cols cols={[PRODUCT, ['DEVELOPERS', [['Docs', '/#anywhere'], ['React', '/#anywhere'], ['SVG and CDN', '/icons']]], COMPANY, LEGAL]} />
      </div>
      <div className="lp-footer-bottom">
        <span>{copy}</span>
        <span className="lp-social" aria-hidden="true">
          {SOCIAL.map(([n, svg]) => (
            <span key={n} title={n} dangerouslySetInnerHTML={{ __html: svg }} />
          ))}
        </span>
      </div>
    </footer>
  );
}
