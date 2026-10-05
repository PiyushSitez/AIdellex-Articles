// Google Analytics 4 (GA4) Global Helper Module

declare global {
  interface Window {
    dataLayer?: any[];
    gtag?: (...args: any[]) => void;
  }
}

export const GA_MEASUREMENT_ID = 'G-C9M6K76Z3Q';

let lastTrackedKey = '';

// Derive clean page title from path for accurate GA4 reporting
export const getPageTitleForPath = (path: string, articleTitle?: string): string => {
  if (articleTitle) return `${articleTitle} - Aidellex`;
  
  const cleanPath = (path || '').toLowerCase().trim();
  if (cleanPath === '/' || cleanPath === '') return 'Aidellex - Premium Digital Intelligence Briefings';
  if (cleanPath === '/about') return 'About Us - Aidellex';
  if (cleanPath === '/contact') return 'Contact Us - Aidellex';
  if (cleanPath === '/privacy' || cleanPath === '/privacy-policy') return 'Privacy Policy - Aidellex';
  if (cleanPath === '/terms' || cleanPath === '/terms-and-conditions' || cleanPath === '/terms-of-service') return 'Terms & Conditions - Aidellex';
  if (cleanPath === '/trending') return 'Trending Articles - Aidellex';
  if (cleanPath === '/latest') return 'Latest Articles - Aidellex';
  if (cleanPath === '/smart-phones' || cleanPath === '/category/smart-phones') return 'Smartphones - Aidellex';
  if (cleanPath === '/student-arena' || cleanPath === '/category/student-arena') return 'Student Arena - Aidellex';
  if (cleanPath === '/ai' || cleanPath === '/category/ai' || cleanPath === '/category/ai-intelligence') return 'AI Intelligence - Aidellex';
  if (cleanPath === '/earning' || cleanPath === '/category/earning' || cleanPath === '/category/digital-earning') return 'Digital Earning - Aidellex';
  if (cleanPath === '/tech' || cleanPath === '/category/tech' || cleanPath === '/category/future-tech') return 'Future Tech - Aidellex';
  
  if (cleanPath.startsWith('/category/')) {
    const rawCategory = path.substring('/category/'.length).replace(/[-_]/g, ' ');
    const formatted = rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1);
    return `${formatted} - Aidellex`;
  }

  if (cleanPath.startsWith('/article/')) {
    const rawSlug = path.substring('/article/'.length).replace(/[-_]/g, ' ');
    const formatted = rawSlug.charAt(0).toUpperCase() + rawSlug.slice(1);
    return `${formatted} - Aidellex`;
  }

  return typeof document !== 'undefined' ? document.title : 'Aidellex';
};

/**
 * Dispatches a page_view event to Google Analytics 4 for SPA route transitions.
 * Preserves complete location.href (with query parameters and UTM campaign tags)
 * to ensure traffic source attribution works seamlessly.
 */
export const trackGAPageView = (customPath?: string, customTitle?: string) => {
  if (typeof window === 'undefined') return;

  const pagePath = customPath || (window.location.pathname + window.location.search);
  const pageLocation = window.location.href;
  const pageTitle = customTitle || getPageTitleForPath(pagePath);

  // Prevent immediate duplicate tracking hits on identical path and title
  const currentKey = `${pagePath}|${pageTitle}`;
  if (lastTrackedKey === currentKey) {
    return;
  }
  lastTrackedKey = currentKey;

  // Initialize dataLayer queue if gtag has not loaded yet
  window.dataLayer = window.dataLayer || [];

  if (typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_title: pageTitle,
      page_location: pageLocation,
      page_path: pagePath,
      send_to: GA_MEASUREMENT_ID,
    });
  } else {
    window.dataLayer.push({
      event: 'page_view',
      page_title: pageTitle,
      page_location: pageLocation,
      page_path: pagePath,
      send_to: GA_MEASUREMENT_ID,
    });
  }
};

/**
 * Dispatches custom events to Google Analytics 4 (e.g. search, category select, interactions)
 */
export const trackGAEvent = (eventName: string, params?: Record<string, any>) => {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];

  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, {
      ...params,
      send_to: GA_MEASUREMENT_ID,
    });
  } else {
    window.dataLayer.push({
      event: eventName,
      ...params,
      send_to: GA_MEASUREMENT_ID,
    });
  }
};
