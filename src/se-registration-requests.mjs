/** Adapt existing SE correction requests into the CRM registration list without creating customers. */
export function projectSeRequests(requests, masters) {
 return requests.map(request => {
  const master = masters.find(customer => customer.id === request.customerId);
  const reference = request.reference || `RC-SE-${request.id}`;
  const status = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' }[request.status] || 'Pending';
  return {
   id: request.customerCode, name: request.customerName || master?.name || request.customerCode,
   alternate: master?.khmerName || '', type: master?.type || 'C', region: master?.region || '',
   salesperson: master?.salespersonName || '', channel: master?.channel || '', outlet: master?.outletType || '', status: master?.status || 'Active',
   fields: { ...master?.crmFields,
    'Business Name': master?.name || request.customerName || '', 'Business Name (KH)': master?.khmerName || '',
    'Phone1': master?.phone || '', 'Owner Name': master?.ownerEnglish || '', 'Owner Name (KH)': master?.ownerKhmer || '',
    'Contact Name': master?.contactEnglish || '', 'Contact Name (KH)': master?.contactKhmer || '',
    'Source Form No': reference, 'SE Request ID': request.id, 'Customer Code': request.customerCode,
    'Purpose': 'Update customer', 'Requested By': 'SE Workspace', 'Requester Name': 'SE Workspace',
    'Requester Code': '', 'Requester Phone': '', 'Requester Email': '', 'Requester Job Title': '', 'Requester Department': '', 'Org Info': '',
    'Requested Date': request.createdAt, 'Process Status': status, 'Request Status': status,
    'Workflow Status': status, 'SAP Status': '', 'Remarks': request.reason || '',
   },
   addresses: ['billingAddresses', 'shippingAddresses'].flatMap(group => (master?.[group] || []).map(address => ({
    ...address.sourceFields, Account: group === 'billingAddresses' ? 'Billing' : 'Shipping',
    'Billing/Shipping Address': address.label || '', 'Full address': address.address || '',
    'Mapping Coordinate': address.coordinates ? `${address.coordinates.lat}, ${address.coordinates.lng}` : '',
   }))),
   activity: [{ action: 'Customer update requested', at: request.createdAt, by: 'SE Workspace', description: request.reason || 'Customer correction', relatedRecord: { module: 'customer-registration', id: reference } },
    ...(request.reviewedAt ? [{ action: `Customer update ${request.status}`, at: request.reviewedAt, by: request.reviewedBy || 'Admin', description: request.reviewReason || 'Reviewed customer correction' }] : [])],
  };
 });
}

/** Keep the original registration reference while showing approved updates on that customer's profile. */
export function mergeRegistrationUpdates(registrations, synced) {
 return registrations.map(registration => {
  const source = synced.find(customer => customer.id === registration.id);
  if (!source?.activity?.some(entry => entry.action === 'SE customer update approved')) return registration;
  const activity = [...(registration.activity || []), ...(source.activity || [])];
  const unique = new Map(activity.map(entry => [JSON.stringify(entry), entry]));
  return { ...registration, ...source, fields: { ...registration.fields, ...source.fields, 'Source Form No': registration.fields['Source Form No'] }, activity: [...unique.values()] };
 });
}
