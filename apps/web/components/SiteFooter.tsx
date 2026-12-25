// The site's footer: landing page and legal pages.
import { Logo } from './Logo';
import { SOCIAL } from './social-marks';

export function SiteFooter() {
  return (
    <footer className="lp-footer">
      <div className="lp-footer-cols">
        <div className="lp-footer-brand">
          <Logo />
          <p>Hand-drawn icons and isometric illustrations, still, animated and live. For Figma, code and every screen in between.</p>
        </div>
        {[
          ['PRODUCT', [['Icons', '/icons'], ['Illustrations', '/illustrations'], ['Figma plugin', '/connect-figma'], ['Pricing', '/pricing']]],
          ['DEVELOPERS', [['Docs', '/#anywhere'], ['React', '/#anywhere'], ['SVG and CDN', '/icons']]],
          ['COMPANY', [['About', '/#faq'], ['Contact', '/#faq']]],
          ['LEGAL', [['Terms', '/terms'], ['Privacy', '/privacy'], ['Refund policy', '/refunds'], ['Licence', '/licence']]],
        ].map(([h, items]) => (
          <div key={h as string} className="lp-footer-col">
            <span>{h as string}</span>
            {(items as string[][]).map(([l, href]) => (
              <a key={l} href={href}>
                {l}
              </a>
            ))}
          </div>
        ))}
      </div>
      <div className="lp-footer-bottom">
        <span>© {new Date().getFullYear()} ollo. Every asset drawn from scratch.</span>
        <span className="lp-social" aria-hidden="true">
          {SOCIAL.map(([n, svg]) => (
            <span key={n} title={n} dangerouslySetInnerHTML={{ __html: svg }} />
          ))}
        </span>
      </div>
    </footer>
  );
}
