import type { Customer } from './Customers';
export type SeProfileRequest = {
 id: string; reference?: string; customerId: string; customerCode: string; customerName: string;
 status: 'pending' | 'approved' | 'rejected'; createdAt: string; reviewedAt?: string; reviewedBy?: string; reviewReason?: string;
 reason: string; shippingAddressId?: string; shippingAddressLabel?: string;
 changes: Record<string, string>; previous: Record<string, string>; appliedChanges?: Record<string, string>;
};
export function projectSeRequests(requests: SeProfileRequest[], masters: Record<string, unknown>[]): Customer[];
export function mergeRegistrationUpdates(registrations: Customer[], synced: Customer[]): Customer[];
