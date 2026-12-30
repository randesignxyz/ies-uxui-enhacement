import { addressPoint } from './components/CustomerAddresses';
import { formatCustomerType, type Customer } from './Customers';

export type ExternalCoordinates = { lat: number; lng: number };

export type ExternalAddress = {
  id: string;
  label: string;
  account: 'Billing' | 'Shipping';
  isDefault: boolean;
  address: string;
  province: string;
  area: string;
  commune: string;
  coordinates?: ExternalCoordinates;
  hotspot?: string;
  direction?: string;
};

export type ExternalSyncCustomer = {
  code: string;
  name: string;
  khmerName: string;
  phone: string;
  phone2: string;
  phone3: string;
  type: string;
  segment: 'customer' | 'prospect';
  status: string;
  outletType: string;
  channel: string;
  subChannel: string;
  paymentTerm: string;
  creditLimit: number;
  vat: string | null;
  sellingBrands: string;
  salesExecutive: { code: string; name: string };
  province: string;
  region: string;
  area: string;
  commune: string;
  address: string;
  coordinates?: ExternalCoordinates;
  image?: string;
  shippingAddresses: ExternalAddress[];
  billingAddresses: ExternalAddress[];
};

export type CustomerSyncResult = {
  ok: boolean;
  apiVersion?: string;
  mode?: string;
  syncedAt?: string;
  added?: number;
  updated?: number;
  removed?: number;
  unchanged?: number;
  totalCustomers?: number;
  syncedIdentifiers?: string[];
};

function toExternalType(customer: Customer): { type: string; segment: 'customer' | 'prospect' } {
  const normalized = formatCustomerType(customer.type || customer.fields['Customer Type']);
  if (normalized === 'L') return { type: 'Indirect', segment: 'customer' };
  if (normalized === 'P') return { type: 'Prospect', segment: 'prospect' };
  if (normalized === 'C') return { type: 'Direct', segment: 'customer' };
  return {
    type: String(customer.type || customer.fields['Customer Type'] || 'Direct').trim(),
    segment: 'customer',
  };
}

function formatAddressString(address: Record<string, string | number>): string {
  const explicit = String(address['Full address'] || '').trim();
  if (explicit) return explicit;
  return ['House No', 'Street No', 'Street Name', 'Village', 'Commune', 'District', 'Province']
    .map(key => String(address[key] || '').trim())
    .filter(Boolean)
    .join(', ');
}

function mapAddressGroup(
  customer: Customer,
  account: 'Billing' | 'Shipping',
): ExternalAddress[] {
  return customer.addresses
    .filter(address => address.Account === account)
    .map((address, index) => {
      const point = addressPoint(address);
      const direction = String(address.Direction || '').trim();
      const hotspot = String(address.Hotspot || '').trim();
      const entry: ExternalAddress = {
        id: String(address['SE Address ID'] || address['Address ID'] || `${customer.id}-${account.toLowerCase()}-${index + 1}`),
        label: String(address['Billing/Shipping Address'] || `${account} ${index + 1}`),
        account,
        isDefault: index === 0,
        address: formatAddressString(address),
        province: String(address.Province || customer.fields['Province'] || '').trim(),
        area: String(address.District || customer.fields['District'] || '').trim(),
        commune: String(address.Commune || customer.fields['Commune'] || '').trim(),
      };
      if (point) entry.coordinates = point;
      if (hotspot) entry.hotspot = hotspot;
      if (direction && direction !== '0') entry.direction = direction;
      return entry;
    });
}

/** Map an IES CRM customer record to the external /api/v1/customers sync schema. */
export function toExternalSyncCustomer(customer: Customer): ExternalSyncCustomer {
  const shippingAddresses = mapAddressGroup(customer, 'Shipping');
  const billingAddresses = mapAddressGroup(customer, 'Billing');
  const primary = shippingAddresses[0] || billingAddresses[0];
  const { type, segment } = toExternalType(customer);
  const rawVat = String(customer.fields['VAT'] || customer.fields['VAT Invoice'] || '').trim();
  const vat = !rawVat || rawVat === '0' || rawVat.toLowerCase() === 'no' ? null : rawVat;
  const rawCredit = customer.fields['Credit Limit'];
  const creditLimit = typeof rawCredit === 'number' ? rawCredit : Number(String(rawCredit || '').replace(/,/g, '')) || 0;
  const fallbackPoint = [...shippingAddresses, ...billingAddresses].find(entry => entry.coordinates)?.coordinates;

  return {
    code: customer.id.trim(),
    name: customer.name.trim(),
    khmerName: String(customer.alternate || customer.fields['Business Name (KH)'] || '').trim(),
    phone: String(customer.fields['Phone1'] || customer.fields['Owner Phone'] || '').trim(),
    phone2: String(customer.fields['Phone2'] || '').trim(),
    phone3: String(customer.fields['Phone3'] || '').trim(),
    type,
    segment,
    status: customer.status || 'Active',
    outletType: String(customer.outlet || customer.fields['Outlet Type'] || '').trim(),
    channel: String(customer.channel || customer.fields['Main Channel'] || '').trim(),
    subChannel: String(customer.fields['Sub Channel'] || '').trim(),
    paymentTerm: String(customer.fields['Payment Terms'] || customer.fields['Payment Term'] || '').trim(),
    creditLimit,
    vat,
    sellingBrands: String(customer.fields['Selling Brand'] || '').trim(),
    salesExecutive: {
      code: String(customer.fields['Salesperson Code'] || '').trim(),
      name: String(customer.fields['Salesperson Name'] || customer.salesperson || '').trim(),
    },
    province: primary?.province || String(customer.fields['Province'] || '').trim(),
    region: String(customer.region || customer.fields['Region'] || '').trim(),
    area: primary?.area || String(customer.fields['District'] || '').trim(),
    commune: primary?.commune || String(customer.fields['Commune'] || '').trim(),
    address: primary?.address || String(customer.fields['Default Address'] || '').trim(),
    ...(primary?.coordinates || fallbackPoint ? { coordinates: primary?.coordinates || fallbackPoint } : {}),
    ...(customer.photos?.[0]?.url ? { image: customer.photos[0].url } : {}),
    shippingAddresses,
    billingAddresses,
  };
}

/** Sync the customer list to the connected external app (/api/v1/customers/sync). */
export async function syncCustomersToExternal(customers: Customer[]): Promise<CustomerSyncResult> {
  const payload = {
    mode: 'upsert',
    customers: customers
      .filter(customer => Boolean(customer.id?.trim()))
      .map(toExternalSyncCustomer),
  };

  const base = String(import.meta.env.VITE_CRM_SYNC_BASE || '').replace(/\/+$/, '');
  const token = String(import.meta.env.VITE_CRM_SYNC_TOKEN || '').trim();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const candidates = [`${base}/api/v1/customers/sync`, `${base}/api/v1/customers`];
  let lastError = 'Unable to reach the sync server.';

  for (let index = 0; index < candidates.length; index++) {
    const endpoint = candidates[index];
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new Error('Could not connect to the target app (check that http://127.0.0.1:3000 is running).');
    }

    if ((response.status === 404 || response.status === 405) && index < candidates.length - 1) {
      continue;
    }

    let data: Record<string, unknown> = {};
    try {
      data = (await response.json()) as Record<string, unknown>;
    } catch {
      // Non-JSON response body.
    }

    if (!response.ok || data.ok === false) {
      lastError = String(data.error || data.message || `Sync failed with HTTP ${response.status}.`);
      throw new Error(lastError);
    }

    return data as CustomerSyncResult;
  }

  throw new Error(lastError);
}
