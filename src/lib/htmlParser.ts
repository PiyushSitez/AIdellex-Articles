/**
 * Advanced High-Fidelity HTML Post-Processor and Custom Stylist
 * This is used to ensure modern blog articles, specification tables, comparisons,
 * grid boxes, borders, and complex layouts render flawlessly in both mobile and desktop.
 */
export function prepareHighFidelityHtml(html: string | undefined | null): string {
  if (!html) return '';

  // Return standard content if in clean testing/ssr environment where window/DOMParser is safe-guarded
  if (typeof window === 'undefined') {
    return html;
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // 1. Walk elements and ensure table wrap support
    const tables = doc.querySelectorAll('table');
    tables.forEach((table) => {
      const parent = table.parentElement;
      // Skip if already inside a responsive container
      if (
        parent &&
        (parent.classList.contains('table-responsive') ||
          parent.classList.contains('table-container') ||
          parent.style.overflowX === 'auto')
      ) {
        return;
      }

      // Create high fidelity horizontal-scroll wrap container
      const wrapper = doc.createElement('div');
      wrapper.className = 'table-responsive my-6 w-full max-w-full overflow-x-auto rounded-xl border border-white/10 bg-[#09090b] shadow-xl cyber-dropdown-scrollbar';
      wrapper.style.setProperty('-webkit-overflow-scrolling', 'touch');
      wrapper.style.position = 'relative';

      // Re-insert table within scrollable container
      table.parentNode?.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });

    // 2. Walk list items and ensure clean alignment for empty elements
    const lists = doc.querySelectorAll('ul, ol');
    lists.forEach((list) => {
      list.setAttribute('style', `${list.getAttribute('style') || ''}; padding-left: 1.5rem; margin-top: 0.5rem; margin-bottom: 0.75rem;`);
    });

    // 3. Ensure any responsive styled containers or blocks preserve full inline style rules
    const blocksWithStyles = doc.querySelectorAll('[style], [class]');
    blocksWithStyles.forEach((block) => {
      // Ensure that if it has display layout classes or column-building styles, it behaves responsive
      const classes = block.getAttribute('class') || '';
      if (classes.includes('grid-layout') || classes.includes('comparison-box') || classes.includes('spec-box')) {
        // Enforce block sizing
        block.setAttribute('style', `${block.getAttribute('style') || ''}; max-width: 100%;`);
      }
    });

    return doc.body.innerHTML;
  } catch (err) {
    console.warn('[HTML PARSER] Error applying post-processing effects:', err);
    return html;
  }
}
