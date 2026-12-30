import { Descriptions, Tag } from 'antd';
import type { Customer } from '../Customers';
import { RecordInformationCard, MissingValue } from './RecordDetail';
import { formatCustomerPhone } from './PhoneInput';
import { formatDate } from './ActivityLog';

export default function RegistrationRequestInformation({ customer }: { customer: Customer }) {
 const value = (field: string) => String(customer.fields[field] ?? '').trim();
 const raw = value('Requester Name') || value('Requested By');
 const legacy = raw.match(/^(\d+)\s+(.+?)\s+-\s+([^,]+),\s*(.+)$/);
 const phone = value('Requester Phone');
 const email = value('Requester Email');
 const status = value('Process Status') || value('Request Status');
 const colors: Record<string, string> = { completed: 'success', approved: 'success', submitted: 'processing', pending: 'warning', 'in progress': 'processing', rejected: 'error' };
 return <RecordInformationCard title="Registration request"><div className="customer-request-grid">
  <Descriptions layout="horizontal" column={1} items={[
   { key: 'requester', label: 'Requested By', children: legacy?.[2] || raw || <MissingValue/> },
   { key: 'id', label: 'ID', children: value('Requester Code') || legacy?.[1] || <MissingValue/> },
   { key: 'phone', label: 'Phone', children: phone ? <a href={`tel:${phone.replace(/[^+\d]/g, '')}`}>{formatCustomerPhone(phone)}</a> : <MissingValue/> },
   { key: 'email', label: 'Email', children: email ? <a href={`mailto:${email}`}>{email}</a> : <MissingValue/> },
  ]}/>
  <Descriptions layout="horizontal" column={1} items={[
   { key: 'position', label: 'Position', children: value('Requester Job Title') || legacy?.[3] || <MissingValue/> },
   { key: 'function', label: 'Function', children: value('Requester Department') || legacy?.[4] || <MissingValue/> },
   { key: 'organization', label: 'Org Info', children: value('Org Info') || <MissingValue/> },
  ]}/>
  <Descriptions layout="horizontal" column={1} items={[
   { key: 'request', label: 'Request ID', children: value('Source Form No') || <MissingValue/> },
   { key: 'customer', label: 'Customer ID', children: customer.id || <MissingValue/> },
   { key: 'date', label: 'Requested Date', children: value('Requested Date') ? formatDate(value('Requested Date')) : <MissingValue/> },
   { key: 'purpose', label: 'Purpose', children: value('Purpose') || <MissingValue/> },
   { key: 'status', label: 'Process Status', children: status ? <Tag color={colors[status.toLowerCase()] || 'default'}>{status}</Tag> : <MissingValue/> },
  ]}/>
 </div></RecordInformationCard>;
}
