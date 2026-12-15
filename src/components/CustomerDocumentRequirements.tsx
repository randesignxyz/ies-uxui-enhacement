import { useRef, useState } from 'react';
import { Button, Table, Tag, message } from 'antd';
import { PaperClipOutlined, UploadOutlined } from '@ant-design/icons';
import type { Customer } from '../Customers';
import { RecordInformationCard } from './RecordDetail';
import AttachmentPreview from './AttachmentPreview';
import type { CustomerAttachment } from './CustomerAttachments';
import { acceptedExtensions, readCustomerAttachments } from './CustomerAttachments';

const personal = ['National ID Card', 'Passport', 'Driver’s License', 'Any document with photo issued by government authorities'];
const corporate = [
 ['Personal Document', 'Not-for-profit Organization', 'Optional'],
 ['Patent', 'For-profit Organization', 'Required'],
 ['Value Added Tax (VAT) Certificate C83', 'For-profit Organization', 'Required'],
 ['Registration Certificate from the Ministry of Commerce (MoC), if any', 'For-profit Organization', 'Optional'],
 ['Memorandum and Articles of Association by MoC, if any', 'For-profit Organization', 'Optional'],
 ['License/MOU from relevant government ministries, if any', 'Not-for-profit Organization', 'Optional'],
];
type Requirement = { id: string; name: string; type: string; requirement: string; provided?: boolean };

export default function CustomerDocumentRequirements({ customer, onSave }: { customer: Customer; onSave: (customer: Customer) => void }) {
 const input = useRef<HTMLInputElement>(null);
 const [previewFile, setPreviewFile] = useState<CustomerAttachment>();
 const selected = useRef<string>();
 const latest = useRef(customer);
 latest.current = customer;
 const [uploading, setUploading] = useState<string>();
 const [messageApi, context] = message.useMessage();
 const known = customer.fields['Personal ID Provided'] === 'Yes' || customer.fields['Source Form No'] === 'RC-002505';
 const attach = async (files: File[], requirementId: string) => {
  if (!files.length) return;
  setUploading(requirementId);
  try {
   const { added, errors } = await readCustomerAttachments(files, requirementId);
   errors.forEach(error => messageApi.error(error));
   if (added.length) {
    const current = latest.current;
    onSave({ ...current, attachments: [...(current.attachments || []), ...added], activity: [
     ...(current.activity || []),
     { action: 'Customer attachments added', at: new Date().toISOString(), by: 'Admin Admin', description: `Attached ${added.map(file => file.name).join(', ')} to ${requirementId.split(':').slice(1).join(':')}.` },
    ] });
    messageApi.success('Files attached');
   }
  } finally { setUploading(undefined); }
 };
 const documents = (rows: Requirement[]) => <Table rowKey="id" size="small" pagination={false} scroll={{ x: 990 }} dataSource={rows} columns={[
  { title: 'Document', dataIndex: 'name', width: 300 },
  { title: 'Type', dataIndex: 'type', width: 150 },
  { title: 'Requirement', dataIndex: 'requirement', width: 110 },
  { title: 'Checklist', key: 'provided', width: 130, render: (_, row) => {
   const provided = (customer.attachments || []).some(file => file.requirementId === row.id) || row.provided;
   return provided === undefined ? '—' : <Tag color={provided ? 'success' : 'default'}>{provided ? 'Provided' : 'Not provided'}</Tag>;
  } },
  { title: 'Attachment', key: 'attachment', width: 300, render: (_, row) => {
   const files = (customer.attachments || []).filter(file => file.requirementId === row.id);
   return <div className="customer-requirement-files">
    {files.length > 0 && <div className="customer-requirement-file-links">{files.map(file => <a key={file.id} href={file.url} title={file.name} onClick={event => { event.preventDefault(); setPreviewFile(file); }}><PaperClipOutlined/> {file.name}</a>)}</div>}
    <Button size="small" className="no-print" icon={<UploadOutlined/>} loading={uploading === row.id} disabled={!!uploading} aria-label={`Attach files for ${row.name}`} onClick={() => { selected.current = row.id; input.current?.click(); }}>Attach</Button>
   </div>;
  } },
 ]}/>;
 return <RecordInformationCard title="Document requirements">
  {context}
  <AttachmentPreview file={previewFile} onClose={() => setPreviewFile(undefined)}/>
  <input ref={input} hidden type="file" multiple accept={acceptedExtensions.join(',')} aria-label="Attach requirement documents" onChange={event => {
   const files = Array.from(event.target.files || []);
   event.target.value = '';
   if (selected.current) void attach(files, selected.current);
  }}/>
  <div className="customer-request-documents">
   <h3>Personal identification documents (one of the following)</h3>
   {documents(personal.map((name, index) => ({ id: `personal:${name}`, name, type: 'Personal', requirement: 'Required', provided: known ? index === 0 : undefined })))}
   <h3>Corporate documents</h3>
   {documents(corporate.map(([name, type, requirement]) => ({ id: `corporate:${name}`, name, type, requirement, provided: known ? false : undefined })))}
  </div>
 </RecordInformationCard>;
}
