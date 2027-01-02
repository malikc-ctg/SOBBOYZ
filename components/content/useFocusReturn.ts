'use client';

import { useRef } from 'react';

/**
 * Gives the keyboard focus back to where it was when a dialog opened. Dialogs
 * do that by themselves only for a button that is part of them. Give `home`
 * where that place is gone by then, such as an item of a menu.
 */
export function useFocusReturn(home?: () => HTMLElement | null) {
  const before = useRef<Element | null>(null);
  return {
    onOpenAutoFocus: () => {
      before.current = document.activeElement;
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      const place = home ? home() : before.current;
      if (place instanceof HTMLElement) place.focus();
    },
  };
}
