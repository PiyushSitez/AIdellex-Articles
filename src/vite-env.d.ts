/// <reference types="vite/client" />

declare module 'pdfjs-dist/build/pdf.worker.min.mjs?url' {
  const src: string;
  export default src;
}

declare module 'page-flip/dist/js/page-flip.module.js' {
  export interface PageFlipSettings {
    startPage?: number;
    size?: 'fixed' | 'stretch';
    width: number;
    height: number;
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
    drawShadow?: boolean;
    flippingTime?: number;
    usePortrait?: boolean;
    startZIndex?: number;
    autoSize?: boolean;
    maxShadowOpacity?: number;
    showCover?: boolean;
    mobileScrollSupport?: boolean;
    clickEventForward?: boolean;
    useMouseEvents?: boolean;
    swipeDistance?: number;
    showPageCorners?: boolean;
    disableFlipByClick?: boolean;
  }

  export interface PageFlipEvent {
    data: number | string | { page: number; mode: 'portrait' | 'landscape' };
    object: PageFlip;
  }

  export class PageFlip {
    constructor(element: HTMLElement, settings: PageFlipSettings);
    loadFromHTML(items: NodeListOf<HTMLElement> | HTMLElement[]): void;
    loadFromImages(imagesHref: string[]): void;
    updateFromHtml(items: NodeListOf<HTMLElement> | HTMLElement[]): void;
    update(): void;
    destroy(): void;
    flipNext(corner?: 'top' | 'bottom'): void;
    flipPrev(corner?: 'top' | 'bottom'): void;
    flip(page: number, corner?: 'top' | 'bottom'): void;
    turnToPage(page: number): void;
    turnToNextPage(): void;
    turnToPrevPage(): void;
    getPageCount(): number;
    getCurrentPageIndex(): number;
    getOrientation(): 'portrait' | 'landscape';
    getState(): 'user_fold' | 'fold_corner' | 'flipping' | 'read';
    startUserTouch(pos: { x: number; y: number }): void;
    userMove(pos: { x: number; y: number }, isTouch: boolean): void;
    userStop(pos: { x: number; y: number }, isSwipe?: boolean): void;
    getRender(): {
      finishAnimation?: () => void;
      setBottomPage?: (page: unknown) => void;
      setFlippingPage?: (page: unknown) => void;
      clearShadow?: () => void;
      clear?: () => void;
    };
    getBoundsRect(): {
      left: number;
      top: number;
      width: number;
      height: number;
      pageWidth: number;
    };
    getFlipController(): {
      reset?: () => void;
      setState?: (state: 'user_fold' | 'fold_corner' | 'flipping' | 'read') => void;
      getCalculation?: () => {
        getPosition: () => { x: number; y: number };
        getCorner: () => 'top' | 'bottom';
      } | null;
      animateFlippingTo?: (
        start: { x: number; y: number },
        dest: { x: number; y: number },
        isTurned: boolean,
        needReset?: boolean
      ) => void;
    };
    on(
      eventName: 'flip' | 'changeState' | 'changeOrientation' | 'init' | 'update',
      handler: (event: PageFlipEvent) => void
    ): void;
    off(eventName: string): void;
  }
}

