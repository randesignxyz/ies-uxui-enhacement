import { useEffect, useState } from 'react';
import type { Customer } from './Customers';
import { mergeRegistrationUpdates } from './se-registration-requests.mjs';

/** Read the local bridge; the existing interface keeps its source data in production. */
export function useSeCustomers(initialCustomers: Customer[]) {
 const [synced, setSynced] = useState<Customer[] | null>(null);
 const [error, setError] = useState('');
 useEffect(() => {
  if (!import.meta.env.DEV) return;
  const controller = new AbortController();
  let loading = false;
  const load = async () => {
   if (loading) return;
   loading = true;
   try {
    const response = await fetch('/__local/se-customers', { cache: 'no-store', signal: controller.signal });
    if (!response.ok) throw new Error('SE customer connection is unavailable.');
    const rows: unknown = await response.json();
    if (!Array.isArray(rows) || rows.some(row => !row || typeof row.id !== 'string' || !row.fields || !Array.isArray(row.addresses))) throw new Error('Invalid SE customer data.');
    if (!controller.signal.aborted) { setSynced(rows); setError(''); }
   } catch {
    if (!controller.signal.aborted) setError('Customer updates could not be refreshed. Showing the last available records.');
   } finally { loading = false; }
  };
  void load();
  const timer = window.setInterval(load, 5000);
  window.addEventListener('focus', load);
  window.addEventListener('se-customers-updated', load);
  return () => { controller.abort(); window.clearInterval(timer); window.removeEventListener('focus', load); window.removeEventListener('se-customers-updated', load); };
 }, []);
 if (!synced) return { customers: initialCustomers, error };
 const registrations = initialCustomers.filter(row => row.fields['Source Form No']);
 const registrationIds = new Set(registrations.map(row => row.id));
 const rows = new Map(initialCustomers.filter(row => !row.fields['Source Form No']).map(row => [row.id, row]));
 for (const row of synced) rows.set(row.id, row);
 return { customers: [...mergeRegistrationUpdates(registrations, synced), ...[...rows.values()].filter(row => !registrationIds.has(row.id))], error };
}
