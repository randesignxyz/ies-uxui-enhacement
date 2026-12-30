import { createContext, useContext } from 'react';
import { ExportOutlined } from '@ant-design/icons';

export const RegistrationNavigation = createContext<((requestId: string) => void) | null>(null);

export function RegistrationLink({ requestId, className = 'record-activity-reference' }: { requestId: string; className?: string }) {
 const navigate = useContext(RegistrationNavigation);
 const href = `?${new URLSearchParams({ view: 'customer-registration', request: requestId })}`;
 return <a className={className} href={href} aria-label={`Open customer registration ${requestId}`} onClick={event => {
  if (navigate && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
   event.preventDefault();
   navigate(requestId);
  }
 }}><ExportOutlined aria-hidden="true"/>{requestId}</a>;
}
