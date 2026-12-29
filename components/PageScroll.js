import React, { createContext, useContext, useRef } from 'react';
import { Keyboard, ScrollView } from 'react-native';

export const PageHeading = createContext(null);
export const ScrollPositions = createContext(null);
export const FormFocus = createContext(null);

export function FocusScope({ children }) {
  const fields = useRef(new Set());
  const handlers = useRef({
    register(ref) {
      fields.current.add(ref);
      return () => fields.current.delete(ref);
    },
    next(ref, last) {
      const fallback = [...fields.current].filter(item => item.current);
      const finish = next => {
        if (!ref.current) return;
        if (next?.current) next.current.focus();
        else Keyboard.dismiss();
      };
      if (last || !ref.current?.measureInWindow) {
        finish(last ? null : fallback[fallback.indexOf(ref) + 1]);
        return;
      }
      const coordinates = [];
      let pending = fallback.length;
      let done = false;
      const complete = useLayout => {
        if (done) return;
        done = true;
        const ordered = useLayout && coordinates.some(item => item.ref === ref)
          ? coordinates.sort((a, b) => Math.abs(a.y - b.y) < 12 ? a.x - b.x : a.y - b.y).map(item => item.ref)
          : fallback;
        finish(ordered[ordered.indexOf(ref) + 1]);
      };
      for (const item of fallback) item.current.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) coordinates.push({ ref: item, x, y });
        if (!--pending) complete(true);
      });
      setTimeout(() => complete(false), 80);
    },
  }).current;
  return <FormFocus.Provider value={handlers}>{children}</FormFocus.Provider>;
}

export default function PageScroll({ children, header = true, scrollId = 'main', onScroll, scrollRef, ...props }) {
  const heading = useContext(PageHeading);
  const positions = useContext(ScrollPositions);
  const initial = useRef(positions?.[scrollId]);
  return <FocusScope><ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" scrollEventThrottle={32} contentOffset={initial.current}
    onScroll={event => {
      if (positions && event.nativeEvent.contentOffset) positions[scrollId] = event.nativeEvent.contentOffset;
      onScroll?.(event);
    }} {...props}>
    {header && heading}
    {children}
  </ScrollView></FocusScope>;
}
