import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const detailFields = {
 addressLabel: 'Billing/Shipping Address', addressProvince: 'Province', addressDistrict: 'District',
 addressCommune: 'Commune', addressVillage: 'Village', addressHouse: 'House No',
 addressStreetNo: 'Street No', addressStreetName: 'Street Name',
};
const profileFields = { phone: 'Phone1', ownerEnglish: 'Owner Name', ownerKhmer: 'Owner Name (KH)' };
const pointText = point => point ? `${point.lat}, ${point.lng}` : '';
function toCrmCustomer(customer) {
 const fields = { ...(customer.shippingAddresses?.[0]?.sourceFields || customer.billingAddresses?.[0]?.sourceFields),
  'Customer Code': customer.code, 'Business Name': customer.name, 'Business Name (KH)': customer.khmerName || '',
  'Phone1': customer.phone || '', 'Owner Name': customer.ownerEnglish || '', 'Owner Name (KH)': customer.ownerKhmer || '',
  'Contact Name': customer.contactEnglish || '', 'Main Channel': customer.channel || '', 'Sub Channel': customer.subChannel || '',
  'Salesperson Code': customer.salespersonCode || '', 'Salesperson Name': customer.salespersonName || '',
 };
 const addresses = ['billingAddresses', 'shippingAddresses'].flatMap(group => (customer[group] || []).map(address => ({
  ...address.sourceFields, Account: group === 'billingAddresses' ? 'Billing' : 'Shipping',
  'Billing/Shipping Address': address.label || '', 'Full address': address.address || '',
  'Mapping Coordinate': pointText(address.coordinates), 'SE Address ID': address.id,
 })));
 return { id: customer.code, name: customer.name || customer.code, alternate: customer.khmerName || '',
  type: customer.type || '', region: customer.region || '', salesperson: customer.salespersonName || '',
  channel: customer.channel || '', outlet: customer.outletType || '', status: customer.status || 'Active', fields, addresses };
}

/** Project only approved corrections; never modify either project's saved customer data. */
export function mergeSeCustomers(baseCustomers, database = {}) {
 const rows = new Map(baseCustomers.map(customer => [customer.id, structuredClone(customer)]));
 const masters = new Map((database.masterCustomers || []).filter(c => c.code).map(c => [c.code, c]));
 for (const customer of masters.values()) if (!rows.has(customer.code)) rows.set(customer.code, toCrmCustomer(customer));
 const requests = (database.profileUpdates || []).filter(r => r.status === 'approved')
  .sort((a, b) => String(a.reviewedAt).localeCompare(String(b.reviewedAt)) || String(a.createdAt).localeCompare(String(b.createdAt)));
 for (const request of requests) {
  const master = masters.get(request.customerCode), customer = rows.get(request.customerCode);
  if (!master || !customer || master.id !== request.customerId) continue;
  const changes = request.appliedChanges || request.changes;
  for (const [key, field] of Object.entries(profileFields)) if (key in changes) customer.fields[field] = changes[key];
  const masterAddress = [...(master.billingAddresses || []), ...(master.shippingAddresses || [])].find(a => a.id === request.shippingAddressId);
  const hasAddressChanges = ['address', 'latitude', 'longitude', ...Object.keys(detailFields)].some(key => key in changes);
  if (hasAddressChanges && masterAddress) {
   const group = (master.billingAddresses || []).some(a => a.id === masterAddress.id) ? 'Billing' : 'Shipping';
   const labels = new Set([masterAddress.sourceFields?.['Billing/Shipping Address'], masterAddress.label, request.shippingAddressLabel,
    ...requests.filter(r => r.customerCode === request.customerCode && r.shippingAddressId === request.shippingAddressId).flatMap(r => [r.previous?.addressLabel, r.changes?.addressLabel, r.appliedChanges?.addressLabel])].filter(Boolean));
   const exact = customer.addresses.filter(a => a['SE Address ID'] === masterAddress.id);
   const matches = exact.length ? exact : customer.addresses.filter(a => a.Account === group && labels.has(a['Billing/Shipping Address']));
   // Never guess by array position or overwrite another shipping site.
   if (matches.length === 1) {
    const address = matches[0]; address['SE Address ID'] = masterAddress.id;
    for (const [key, field] of Object.entries(detailFields)) if (key in changes) address[field] = changes[key];
    if ('address' in changes) address['Full address'] = changes.address;
    if ('latitude' in changes && 'longitude' in changes) address['Mapping Coordinate'] = `${changes.latitude}, ${changes.longitude}`;
   }
  }
  const photos = [];
  if ('image' in changes) photos.push({ id: `se-profile-${master.id}`, name: 'Shop profile photo', url: changes.image });
  for (const [key, url] of Object.entries(changes)) if (key.startsWith('addressPhoto:')) {
   const addressId = key.slice('addressPhoto:'.length);
   const address = [...(master.billingAddresses || []), ...(master.shippingAddresses || [])].find(a => a.id === addressId);
   if (address) photos.push({ id: `se-address-${addressId}`, name: `${address.label || 'Address'} photo`, url });
  }
  for (const photo of photos) {
   customer.photos = [...(customer.photos || []).filter(p => p.id !== photo.id), { ...photo, uploadedAt: request.reviewedAt }];
  }
  const entry = { seRequestId: request.id, action: 'SE customer update approved', at: request.reviewedAt, by: request.reviewedBy || 'Admin',
   description: `${request.reference || 'SE update'}: ${request.reason || 'Customer correction'}` };
  customer.activity = [...(customer.activity || []).filter(e => e.seRequestId !== request.id), entry];
 }
 return [...rows.values()];
}

export async function readSeCustomers(root) {
 const readJson = async (path, fallback) => {
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return fallback; throw error; }
 };
 const sePath = process.env.SFA_CUSTOMER_DATA_PATH || resolve(root, '../SFA WEB/sfa-mobile/.local-data/registrations.json');
 const [seed, local, database] = await Promise.all([
  readJson(resolve(root, 'src/data/customers.json'), []),
  readJson(resolve(root, '.local-data/customer-master.json'), []),
  readJson(sePath, {}),
 ]);
 const base = new Map(seed.map(row => [row.id, row]));
 for (const row of local) base.set(row.id, row);
 return mergeSeCustomers([...base.values()], database);
}
