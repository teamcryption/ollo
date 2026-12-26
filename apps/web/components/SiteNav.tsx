// The website's top menu: landing page and legal pages. Phones get a Browse button and a menu.
import { useState } from 'react';
import { initials, useAccount } from '@/lib/account';
import { usePhone } from '@/lib/hooks';
import { Roll } from '@/lib/motion';
import { Logo } from './Logo';
import { UiIcon } from './ui-icons';

/** `onSection`: scrolls to a "/#section" link instead of loading it, for the page that has the sections. */
export function SiteNav({ links, onSection }: { links: [label: string, href: string][]; onSection?: (id: string) => void }) {
  const a = useAccount();
  const phone = usePhone();
  const [menu, setMenu] = useState(false);
  const section = (href: string) => (onSection && href.startsWith('/#') ? href.slice(2) : null);
  return (
    <>
      <nav className="lp-nav" aria-label="Main">
        <a href="/" className="logo-link" aria-label="ollo home">
          <Logo />
        </a>
        <div className="lp-links only-desktop">
          {links.map(([l, href]) => (
            <a
              key={l}
              className="btn btn-ghost btn-sm"
              href={href}
              onClick={(e) => {
                const id = section(href);
                if (id) e.preventDefault(), onSection!(id);
              }}
            >
              <Roll text={l} />
            </a>
          ))}
        </div>
        {phone ? (
          <div className="lp-actions">
            <a className="btn btn-primary btn-sm" href="/icons">
              Browse
            </a>
            <button className="icon-btn" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              <UiIcon name={menu ? 'close' : 'menu'} size={20} />
            </button>
          </div>
        ) : (
          <div className="lp-actions">
            {a ? (
              <a className="avatar header-avatar" href="/account" aria-label={`Account: ${a.name}`}>
                {initials(a.name)}
              </a>
            ) : (
              <a className="btn btn-ghost btn-md only-wide" href="/signin">
                Sign in
              </a>
            )}
            <a className="btn btn-primary btn-md" href="/icons">
              <UiIcon name="arrow-up-right" size={18} />
              <span className="only-wide">
                <Roll text="Browse library" />
              </span>
              <span className="only-phone">Browse</span>
            </a>
          </div>
        )}
      </nav>
      {phone && menu && (
        <div className="lp-menu">
          {links.map(([l, href]) => (
            <a
              key={l}
              href={href}
              onClick={(e) => {
                setMenu(false);
                const id = section(href);
                if (id) e.preventDefault(), requestAnimationFrame(() => requestAnimationFrame(() => onSection!(id)));
              }}
            >
              {l}
              <UiIcon name="chevron-right" size={16} />
            </a>
          ))}
          <div className="lp-menu-foot">
            <a className="btn btn-primary btn-md" href={a ? '/account' : '/signin'}>
              {a ? 'Account' : 'Sign in'}
            </a>
          </div>
        </div>
      )}
    </>
  );
}
