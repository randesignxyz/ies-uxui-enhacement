import { useEffect, useState } from 'react';
import { Alert, App, Badge, Button, Form, Input, Modal, Pagination, Select, Table, Tabs } from 'antd';
import type { BadgeProps } from 'antd';
import { ArrowLeftOutlined, ExportOutlined, FileSearchOutlined, PlusOutlined, ReloadOutlined, SearchOutlined, UnorderedListOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { formatCustomerType, type Customer } from './Customers';
import CustomerList2Detail from './CustomerList2Detail';
import CustomerRegistrationForm, { hasRegistrationDraftEntries } from './components/CustomerRegistrationForm';
import { useSeProfileRequests } from './useSeProfileRequests';
import SeProfileUpdateReview from './SeProfileUpdateReview';
import { useRegistrationCustomers } from './registrationRecords';
import { formatDate } from './components/ActivityLog';
import { useRecordTabOffset } from './components/useRecordTabOffset';

const requestId = (customer: Customer) => String(customer.fields['Source Form No'] || '');
const requestStatus = (customer: Customer) => String(customer.fields['Process Status'] || customer.fields['Request Status'] || '—');
const getRequestType = (customer: Customer) => (customer.fields['SE Request ID'] || customer.fields['Purpose'] === 'Update customer' ? 'Update' : 'Register');
const getCustomerType = (customer: Customer) => formatCustomerType(customer.type || customer.fields['Customer Type']);
const statusOrder = ['Draft', 'Pending', 'Submitted', 'Approved', 'Completed', 'Rejected', 'Canceled'];
const badgeTones: Record<string, BadgeProps['status']> = {
 Completed: 'success',
 Approved: 'success',
 Submitted: 'processing',
 Pending: 'warning',
 Rejected: 'error',
 Canceled: 'error',
};

export default function CustomerRegistration({ initialRequest, onBack, backLabel = 'Back to CRM' }: { initialRequest?: string; onBack: () => void; backLabel?: string }) {
 const workspace = useRecordTabOffset();
 const { customers: registrations, saveCustomer: save } = useRegistrationCustomers();
 const se = useSeProfileRequests();
 const { message } = App.useApp();
 const [created, setCreated] = useState<Customer[]>([]);
 const [creating, setCreating] = useState(false);
 const [formDirty, setFormDirty] = useState(false);
 const [form] = Form.useForm();
 const customers = [...created, ...se.customers, ...registrations];
 const initialRecord = customers.find(customer => requestId(customer) === initialRequest || ('RC-SE-' + customer.fields['SE Request ID']) === initialRequest);
 const initialRequestId = initialRecord ? requestId(initialRecord) : initialRequest;
 const initialExists = Boolean(initialRecord);
 const [decision, setDecision] = useState<'approved' | 'rejected' | null>(null);
 const [reason, setReason] = useState('');
 const [open, setOpen] = useState<string[]>([]);
 const [active, setActive] = useState('list');
 const [query, setQuery] = useState('');
 const [advanced, setAdvanced] = useState(false);
 const [requestedByFilter, setRequestedByFilter] = useState<string>();
 const [requestType, setRequestType] = useState<'All' | 'Register' | 'Update'>('All');
 const [customerType, setCustomerType] = useState<'All' | 'C' | 'L' | 'P'>('All');
 const [status, setStatus] = useState('All');
 const [sort, setSort] = useState<{ key?: string; order?: 'ascend' | 'descend' | null }>({ key: 'date', order: 'descend' });
 const [page, setPage] = useState(1);
 const [pageSize, setPageSize] = useState(20);
 const [missing, setMissing] = useState<string>();

 const startCreation = () => {
  if (!creating) {
   form.resetFields();
   setFormDirty(false);
  }
  setCreating(true);
  setActive('create');
 };

 const closeCreation = () => {
  const close = () => {
   setCreating(false);
   setFormDirty(false);
   form.resetFields();
   setActive('list');
  };
  if (!hasRegistrationDraftEntries(form, formDirty)) {
   close();
   return;
  }
  Modal.confirm({
   title: 'Discard unsaved changes?',
   content: 'You have unsaved entries in this form. Closing it will discard them.',
   okText: 'Discard changes',
   cancelText: 'Keep editing',
   okButtonProps: { danger: true },
   onOk: close,
  });
 };

 const handleCreate = (record: Customer) => {
  setCreated(rows => [record, ...rows]);
  setCreating(false);
  setFormDirty(false);
  form.resetFields();
  setQuery('');
  setRequestedByFilter(undefined);
  setRequestType('All');
  setCustomerType('All');
  setStatus('All');
  setSort({ key: 'date', order: 'descend' });
  setPage(1);
  setActive('list');
  message.success(`Registration ${requestId(record)} created.`);
 };

 const saveRecord = (updated: Customer) => {
  const id = requestId(updated);
  if (created.some(row => requestId(row) === id)) {
   setCreated(rows => rows.map(row => (requestId(row) === id ? updated : row)));
   return;
  }
  save(updated);
 };

 useEffect(() => {
  if (!initialRequestId) return;
  if (!initialExists) { setMissing(initialRequest); return; }
  setMissing(undefined);
  setOpen(ids => ids.includes(initialRequestId) ? ids : [...ids, initialRequestId]);
  setActive(initialRequestId);
 }, [initialRequestId, initialExists, initialRequest]);

 const review = (customer: Customer) => {
  const id = requestId(customer);
  setOpen(ids => ids.includes(id) ? ids : [...ids, id]);
  setActive(id);
 };

 const requesterName = (customer: Customer) => String(customer.fields['Requester Name'] || customer.fields['Requested By'] || '').trim();
 const term = query.trim().toLowerCase();
 const baseFiltered = customers.filter(customer =>
  (!requestedByFilter || requesterName(customer) === requestedByFilter) &&
  [requestId(customer), customer.id, customer.name, customer.alternate, requesterName(customer), getCustomerType(customer), getRequestType(customer)]
   .join(' ')
   .toLowerCase()
   .includes(term),
 );
 const byType = baseFiltered.filter(customer =>
  (requestType === 'All' || getRequestType(customer) === requestType) &&
  (customerType === 'All' || getCustomerType(customer).toLowerCase() === customerType.toLowerCase()),
 );
 const filtered = byType.filter(customer => status === 'All' || requestStatus(customer) === status);

 const compareText = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
 const compareValue = (a: unknown, b: unknown) => {
  const va = String(a || '').trim();
  const vb = String(b || '').trim();
  if (va !== vb) { if (!va) return 1; if (!vb) return -1; return compareText(va, vb); }
  return 0;
 };
 const compareDate = (a: unknown, b: unknown) => {
  const ta = Date.parse(String(a || ''));
  const tb = Date.parse(String(b || ''));
  if (Number.isFinite(ta) && Number.isFinite(tb)) return ta - tb;
  if (Number.isFinite(ta)) return -1;
  if (Number.isFinite(tb)) return 1;
  return 0;
 };
 const compareDefault = (a: Customer, b: Customer) =>
  compareDate(b.fields['Requested Date'], a.fields['Requested Date']) || compareText(requestId(b), requestId(a));

 const sorters: Record<string, (a: Customer, b: Customer) => number> = {
  request: (a, b) => compareText(requestId(a), requestId(b)),
  customer: (a, b) => compareValue(a.name, b.name) || compareText(requestId(a), requestId(b)),
  id: (a, b) => compareValue(a.id, b.id) || compareText(requestId(a), requestId(b)),
  type: (a, b) => compareText(getRequestType(a), getRequestType(b)) || compareText(requestId(a), requestId(b)),
  customerType: (a, b) => compareValue(getCustomerType(a), getCustomerType(b)) || compareText(requestId(a), requestId(b)),
  requester: (a, b) => compareValue(requesterName(a), requesterName(b)) || compareText(requestId(a), requestId(b)),
  date: (a, b) => compareDate(a.fields['Requested Date'], b.fields['Requested Date']) || compareText(requestId(a), requestId(b)),
  status: (a, b) => compareValue(requestStatus(a), requestStatus(b)) || compareText(requestId(a), requestId(b)),
 };

 const activeSorter = sort.key && sort.order ? sorters[sort.key] : undefined;
 const sorted = [...filtered].sort((a, b) => {
  if (!activeSorter) return compareDefault(a, b);
  return (sort.order === 'descend' ? -1 : 1) * activeSorter(a, b);
 });
 const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

 const current = customers.find(customer => requestId(customer) === active);
 const currentRequest = se.requests.find(request => request.id === current?.fields['SE Request ID']);
 const decide = async () => {
  if (!currentRequest || !decision || se.busy) return;
  try {
   await se.review(currentRequest, decision, reason);
   message.success(decision === 'approved' ? 'Customer update approved.' : 'Customer update rejected.');
  } catch (failure) {
   message.error(failure instanceof Error ? failure.message : 'Review failed.');
  } finally {
   setDecision(null);
   setReason('');
  }
 };

 const exportList = () => {
  const header = ['Request ID', 'Customer ID', 'Customer', 'Request Type', 'Customer Type', 'Requested By', 'Requested Date', 'Process Status'];
  const rows = sorted.map(customer => [
   requestId(customer),
   customer.id || '',
   customer.name || '',
   getRequestType(customer),
   getCustomerType(customer),
   requesterName(customer),
   String(customer.fields['Requested Date'] || ''),
   requestStatus(customer),
  ]);
  const csv = [header, ...rows].map(row => row.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'register-customers.csv';
  link.click();
  URL.revokeObjectURL(url);
 };

 const presentStatuses = [...new Set(customers.map(requestStatus))].sort((a, b) => {
  const ia = statusOrder.indexOf(a);
  const ib = statusOrder.indexOf(b);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  return compareText(a, b);
 });
 const statuses = ['All', ...presentStatuses];

 const columns: ColumnsType<Customer> = [
  { title: 'Request ID', key: 'request', width: 150, sortOrder: sort.key === 'request' ? sort.order : null, sorter: true, render: (_, customer) => <Button type="link" className="customer-reference" icon={<ExportOutlined/>} onClick={() => review(customer)}>{requestId(customer)}</Button> },
  { title: 'Customer', key: 'customer', dataIndex: 'name', width: 280, sortOrder: sort.key === 'customer' ? sort.order : null, sorter: true, render: value => value || '—' },
  { title: 'Customer ID', key: 'id', dataIndex: 'id', width: 130, sortOrder: sort.key === 'id' ? sort.order : null, sorter: true, render: value => value || '—' },
  { title: 'Request Type', key: 'type', width: 135, sortOrder: sort.key === 'type' ? sort.order : null, sorter: true, render: (_, customer) => getRequestType(customer) },
  { title: 'Customer Type', key: 'customerType', width: 140, sortOrder: sort.key === 'customerType' ? sort.order : null, sorter: true, render: (_, customer) => getCustomerType(customer) || '—' },
  { title: 'Requested By', key: 'requester', width: 210, sortOrder: sort.key === 'requester' ? sort.order : null, sorter: true, render: (_, customer) => requesterName(customer) || '—' },
  { title: 'Requested Date', key: 'date', width: 165, sortOrder: sort.key === 'date' ? sort.order : null, sorter: true, render: (_, customer) => formatDate(String(customer.fields['Requested Date'] || '')) },
  { title: 'Process Status', key: 'status', width: 140, sortOrder: sort.key === 'status' ? sort.order : null, sorter: true, render: (_, customer) => {
   const label = requestStatus(customer);
   return <Badge status={badgeTones[label] || 'default'} text={label}/>;
  } },
 ];

 const detailActions = currentRequest?.status === 'pending' ? (
  <>
   <Button danger disabled={se.busy} onClick={() => { setReason(''); setDecision('rejected'); }}>Reject</Button>
   <Button type="primary" disabled={se.busy} onClick={() => setDecision('approved')}>Approve update</Button>
  </>
 ) : undefined;

 return <div ref={workspace} className={`picking-page picking-workspace customer-workspace customer-registration-workspace${active === 'list' ? ' customer-list-active' : ''}`}>
  <div className="picking-list-heading no-print">
   <div className="picking-list-title"><Button icon={<ArrowLeftOutlined/>} aria-label={backLabel} onClick={onBack}/><h1>Register Customer</h1></div>
   <div className="picking-actions">
    <Button icon={<ExportOutlined/>} onClick={exportList}>Export</Button>
    <Button icon={<ReloadOutlined/>} aria-label="Reload registration requests" onClick={() => {
     setQuery(''); setRequestedByFilter(undefined); setRequestType('All'); setCustomerType('All'); setStatus('All'); setSort({ key: 'date', order: 'descend' }); setPage(1); void se.reload();
    }}>Reload</Button>
    <Button type="primary" icon={<PlusOutlined/>} disabled={creating} onClick={startCreation}>Create New</Button>
   </div>
  </div>
  {se.error && <Alert type="error" showIcon message={se.error} action={<Button onClick={() => void se.reload()}>Retry</Button>} style={{ marginBottom: 16 }}/>}
  {missing && <Alert type="warning" showIcon message={`Registration ${missing} was not found`} closable onClose={() => setMissing(undefined)} style={{ marginBottom: 16 }}/>}
  <Tabs className="picking-record-tabs no-print" type="editable-card" hideAdd activeKey={active} onChange={key => {
   if (key === 'new') { startCreation(); return; }
   setActive(key);
  }} onEdit={(key, action) => {
   if (action === 'remove') {
    if (key === 'create') { closeCreation(); return; }
    setOpen(ids => ids.filter(id => id !== key));
    if (active === key) setActive('list');
   }
  }} items={[
   { key: 'list', label: <><UnorderedListOutlined/> Register Customer List</>, closable: false },
   ...(!creating ? [{ key: 'new', label: <span aria-label="Create new customer registration" title="Create new customer registration"><PlusOutlined/></span>, closable: false }] : []),
   ...(creating ? [{ key: 'create', label: 'New Register', closable: true }] : []),
   ...open.map(id => {
    const customer = customers.find(row => requestId(row) === id);
    return { key: id, label: customer ? `${id} · ${customer.name}` : id, closable: true };
   }),
  ]}/>
  <div hidden={active !== 'list'} className="customer-list-view"><section className="picking-list-panel">
   <div className="picking-list-controls">
    <div className="customer-toolbar customer-registration-toolbar">
     <div className="customer-search">
      <Input aria-label="Search registration requests" placeholder="Request ID, customer or requester" allowClear suffix={<SearchOutlined/>} value={query} onChange={event => { setQuery(event.target.value); setPage(1); }}/>
      <Button icon={<FileSearchOutlined/>} aria-label="Toggle requester filter" aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}/>
     </div>
     <div className="picking-status-tabs customer-registration-group" role="group" aria-label="Request type">
      {(['All', 'Register', 'Update'] as const).map(value => (
       <Button key={value} className={requestType === value ? 'active' : ''} aria-pressed={requestType === value} onClick={() => { setRequestType(value); setPage(1); }}>
        {value}<span>{baseFiltered.filter(customer => (customerType === 'All' || getCustomerType(customer).toLowerCase() === customerType.toLowerCase()) && (value === 'All' || getRequestType(customer) === value)).length}</span>
       </Button>
      ))}
     </div>
     <div className="picking-status-tabs customer-registration-group" role="group" aria-label="Customer type">
      {(['All', 'C', 'L', 'P'] as const).map(value => (
       <Button key={value} className={customerType === value ? 'active' : ''} aria-pressed={customerType === value} onClick={() => { setCustomerType(value); setPage(1); }}>
        {value}<span>{baseFiltered.filter(customer => (requestType === 'All' || getRequestType(customer) === requestType) && (value === 'All' || getCustomerType(customer).toLowerCase() === value.toLowerCase())).length}</span>
       </Button>
      ))}
     </div>
    </div>
    {advanced && <Select className="customer-region" aria-label="Requested By" placeholder="All requesters" allowClear value={requestedByFilter} onChange={value => { setRequestedByFilter(value); setPage(1); }} options={[...new Set(customers.map(requesterName).filter(Boolean))].sort(compareText).map(value => ({ value, label: value }))}/>}
    <div className="customer-status-bar">
     <div className="picking-status-tabs" role="group" aria-label="Registration status">
      {statuses.map(value => (
       <Button key={value} className={status === value ? 'active' : ''} aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1); }}>
        {value}<span>{byType.filter(customer => value === 'All' || requestStatus(customer) === value).length}</span>
       </Button>
      ))}
     </div>
     <Pagination className="customer-top-pagination no-print" current={page} pageSize={pageSize} total={sorted.length} showSizeChanger pageSizeOptions={[10, 20, 50, 100]} showTotal={(total, range) => `${range[0]}-${range[1]} of ${total} items`} onChange={(next, size) => { setPage(next); setPageSize(size); }}/>
    </div>
   </div>
   <Table rowKey={requestId} size="small" columns={columns} dataSource={paged} scroll={{ x: 1360, y: '60vh' }} pagination={false} onChange={(_, __, sorter) => {
    const currentSorter = Array.isArray(sorter) ? sorter[0] : sorter;
    setSort(currentSorter?.order ? { key: String(currentSorter.columnKey || ''), order: currentSorter.order } : {});
   }}/>
  </section></div>
  {creating && active === 'create' && <CustomerRegistrationForm form={form} existing={customers} onDirtyChange={setFormDirty} onCancel={closeCreation} onCreate={handleCreate}/>}
  {current && <CustomerList2Detail key={requestId(current)} registrationMode customer={current} customers={customers} onSave={currentRequest ? () => {} : saveRecord} detailActions={detailActions} requestDetails={currentRequest ? <SeProfileUpdateReview request={currentRequest}/> : undefined}/>}
  <Modal title={decision === 'approved' ? 'Approve customer update?' : 'Reject customer update?'} open={Boolean(decision)} confirmLoading={se.busy} onOk={() => void decide()} onCancel={() => { if (!se.busy) setDecision(null); }} okText={decision === 'approved' ? 'Approve update' : 'Reject update'} okButtonProps={{ danger: decision === 'rejected', disabled: se.busy || (decision === 'rejected' && !reason.trim()) }}>
   {decision === 'rejected' ? <Input.TextArea aria-label="Rejection reason" placeholder="Reason for rejection" value={reason} maxLength={500} onChange={event => setReason(event.target.value)}/> : <p>The requested changes will be applied to the existing customer in CRM and SE Workspace.</p>}
  </Modal>
 </div>;
}
