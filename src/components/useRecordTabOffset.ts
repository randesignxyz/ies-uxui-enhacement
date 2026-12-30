import { useLayoutEffect, useRef } from 'react';

/** Keep a sticky detail header below the responsive record-tab strip. */
export function useRecordTabOffset() {
 const workspace = useRef<HTMLDivElement>(null);
 useLayoutEffect(() => {
  const element = workspace.current;
  const tabs = element?.querySelector<HTMLElement>(':scope > .picking-record-tabs');
  if (!element || !tabs) return;
  const updateOffset = () => element.style.setProperty('--customer-tabs-height', `${tabs.getBoundingClientRect().height}px`);
  updateOffset();
  const observer = new ResizeObserver(updateOffset);
  observer.observe(tabs);
  return () => observer.disconnect();
 }, []);
 return workspace;
}
