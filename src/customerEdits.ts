import type { Customer } from './Customers';

export type CustomerEdits = Partial<Customer>;

/** Store only session changes so fresh source values can flow through. */
export function getCustomerEdits(source: Customer, updated: Customer): CustomerEdits {
 const edits: CustomerEdits = {};
 for (const key of Object.keys(updated) as (keyof Customer)[]) {
  if (key === 'fields') continue;
  if (JSON.stringify(source[key]) !== JSON.stringify(updated[key])) {
   Object.assign(edits, { [key]: updated[key] });
  }
 }
 const fields = Object.fromEntries(Object.entries(updated.fields).filter(([key, value]) => source.fields[key] !== value));
 if (Object.keys(fields).length) edits.fields = fields;
 return edits;
}

export function applyCustomerEdits(source: Customer, edits?: CustomerEdits): Customer {
 return edits ? { ...source, ...edits, fields: { ...source.fields, ...edits.fields } } : source;
}
