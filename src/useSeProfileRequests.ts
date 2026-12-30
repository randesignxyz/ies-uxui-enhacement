import { useCallback, useEffect, useState } from 'react';
import { projectSeRequests, type SeProfileRequest } from './se-registration-requests.mjs';
import type { Customer } from './Customers';

async function adminRequest(path: string, method = 'GET', body?: unknown, retry = true): Promise<Record<string, unknown>> {
 const response = await fetch(`http://${window.location.hostname}:8787/api/admin/${path}`, {
  method, credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(10000),
  ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
 });
 const data = await response.json();
 if (response.status === 401 && retry) {
  await adminRequest('login', 'POST', {}, false);
  return adminRequest(path, method, body, false);
 }
 if (!response.ok) throw new Error(data.error || 'The request could not be completed.');
 return data;
}
export function useSeProfileRequests() {
 const [requests, setRequests] = useState<SeProfileRequest[]>([]);
 const [customers, setCustomers] = useState<Customer[]>([]);
 const [error, setError] = useState('');
 const [busy, setBusy] = useState(false);
 const reload = useCallback(async (signal?: AbortSignal) => {
  if (!import.meta.env.DEV) return;
  try {
   const data = await adminRequest('profile-updates');
   if (!Array.isArray(data.requests) || !Array.isArray(data.customers)) throw new Error('Invalid SE update requests.');
   if (!signal?.aborted) {
    setRequests(data.requests); setCustomers(projectSeRequests(data.requests, data.customers)); setError('');
   }
  } catch (failure) {
   if (!signal?.aborted) setError(failure instanceof Error ? failure.message : 'SE update requests could not be refreshed.');
  }
 }, []);
 useEffect(() => {
  const controller = new AbortController();
  const load = () => { void reload(controller.signal); };
  load(); const timer = window.setInterval(load, 5000); window.addEventListener('focus', load);
  return () => { controller.abort(); window.clearInterval(timer); window.removeEventListener('focus', load); };
 }, [reload]);
 const review = async (request: SeProfileRequest, status: 'approved' | 'rejected', reason: string) => {
  setBusy(true);
  try {
   await adminRequest(`profile-updates/${encodeURIComponent(request.id)}/review`, 'POST', { status, reason });
   window.dispatchEvent(new Event('se-customers-updated'));
  } finally { await reload(); setBusy(false); }
 };
 return { requests, customers, error, busy, reload, review };
}
