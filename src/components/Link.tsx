import React from 'react';
import { getAdminSession } from '../data';

interface LinkProps {
  href: string;
  className?: string;
  id?: string;
  onClick?: () => void;
  children: React.ReactNode;
  key?: React.Key;
  title?: string;
  target?: string;
  rel?: string;
}

export function Link({ href, className = '', id, onClick, children }: LinkProps) {
  let targetHref = href;
  try {
    const session = getAdminSession();
    if (session && session.authenticated) {
      if (href.startsWith('/') && !href.toLowerCase().startsWith('/admin-financerevealex')) {
        const prefix = '/admin-financerevealex/piyushsharma';
        targetHref = href === '/' ? prefix : `${prefix}${href}`;
      }
    }
  } catch (e) {
    console.error('Session prefix error', e);
  }

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // If command/ctrl is pressed, let it open in a new tab
    if (e.metaKey || e.ctrlKey) return;
    
    e.preventDefault();
    if (onClick) onClick();
    
    const currentUrl = window.location.pathname + window.location.search + window.location.hash;
    if (currentUrl === targetHref) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    window.history.pushState(null, '', targetHref);
    // Dispatch event so state updates and page transition plays smoothly
    window.dispatchEvent(new Event('popstate'));
  };

  return (
    <a href={targetHref} id={id} onClick={handleClick} className={className}>
      {children}
    </a>
  );
}
