import { useSyncExternalStore } from 'react';
import type { Customer } from './Customers';
import { customerList2Data } from './data/customerList2';
import { applyCustomerEdits, getCustomerEdits, type CustomerEdits } from './customerEdits';

let edits: Record<string, CustomerEdits> = {};
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const snapshot = () => edits;

export function saveRegistrationCustomer(updated: Customer) {
 const id = String(updated.fields['Source Form No'] || '');
 const source = customerList2Data.find(customer => customer.fields['Source Form No'] === id);
 if (!source) return;
 edits = { ...edits, [id]: getCustomerEdits(source, updated) };
 listeners.forEach(listener => listener());
}

/** Session edits are shared between the customer profile and its source request. */
export function useRegistrationCustomers() {
 const current = useSyncExternalStore(subscribe, snapshot, snapshot);
 return {
  customers: customerList2Data.map(customer => applyCustomerEdits(customer, current[String(customer.fields['Source Form No'] || '')])),
  saveCustomer: saveRegistrationCustomer,
 };
}
