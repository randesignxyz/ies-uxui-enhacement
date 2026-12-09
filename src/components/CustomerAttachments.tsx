import { useRef, useState } from 'react';
import { Button, Empty, Popconfirm, Table, message } from 'antd';
import { DeleteOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import { RecordInformationCard } from './RecordDetail';
import type { Customer } from '../Customers';

export type CustomerAttachment = {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
  uploadedBy: string;
  uploadedAt: string;
};

const acceptedExtensions = ['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt'];

function fileTypeLabel(file: File) {
  const ext = file.name.split('.').pop()?.trim().toUpperCase();
  return ext || file.type || 'File';
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatUploadedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Phnom_Penh', day: '2-digit', month: 'short', year: 'numeric' }).format(date).replace(/ /g, '-');
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Phnom_Penh', hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
  return `${day} ${time}`;
}

/** Uploadable customer attachments table stored for the demo session. */
export default function CustomerAttachments({ customer, onSave }: { customer: Customer; onSave: (customer: Customer) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const attachments = customer.attachments || [];

  const upload = async (files: File[]) => {
    setUploading(true);
    const added: CustomerAttachment[] = [];
    for (const file of files) {
      const lower = file.name.toLowerCase();
      if (!acceptedExtensions.some(ext => lower.endsWith(ext))) {
        message.error(`${file.name}: choose a PDF, image, Word, Excel, CSV, or TXT file.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        message.error(`${file.name}: maximum size is 10 MB.`);
        continue;
      }
      try {
        const url = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        });
        added.push({
          id: crypto.randomUUID(),
          name: file.name,
          type: fileTypeLabel(file),
          size: file.size,
          url,
          uploadedBy: 'Admin Admin',
          uploadedAt: new Date().toISOString(),
        });
      } catch {
        message.error(`Could not load ${file.name}.`);
      }
    }
    if (added.length) {
      onSave({
        ...customer,
        attachments: [...attachments, ...added],
        activity: [
          ...(customer.activity || []),
          {
            action: 'Customer attachments added',
            at: new Date().toISOString(),
            by: 'Admin Admin',
            description: `Added ${added.length} attachment${added.length === 1 ? '' : 's'}.`,
          },
        ],
      });
    }
    setUploading(false);
  };

  const remove = (attachment: CustomerAttachment) => {
    onSave({
      ...customer,
      attachments: attachments.filter(item => item.id !== attachment.id),
      activity: [
        ...(customer.activity || []),
        {
          action: 'Customer attachment removed',
          at: new Date().toISOString(),
          by: 'Admin Admin',
          description: `Removed ${attachment.name}.`,
        },
      ],
    });
  };

  return (
    <RecordInformationCard
      title={`Attachments (${attachments.length})`}
      actions={
        <Button icon={<UploadOutlined />} loading={uploading} onClick={() => input.current?.click()}>
          Upload Attachments
        </Button>
      }
    >
      <input
        ref={input}
        type="file"
        accept={acceptedExtensions.join(',')}
        multiple
        hidden
        aria-label="Upload customer attachments"
        onChange={event => {
          const files = Array.from(event.target.files || []);
          event.target.value = '';
          void upload(files);
        }}
      />
      <p className="customer-data-note customer-attachments-note no-print">
        PDF, JPG, PNG, WebP, DOC/DOCX, XLS/XLSX, CSV or TXT · Up to 10 MB per file · Stored for this demo session
      </p>
      <Table
        rowKey="id"
        size="small"
        pagination={false}
        scroll={{ x: 750 }}
        dataSource={attachments}
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No attachments supplied for this customer." /> }}
        columns={[
          {
            title: 'File name',
            dataIndex: 'name',
            render: (name: string, record: CustomerAttachment) => (
              <a href={record.url} download={name}>
                {name}
              </a>
            ),
          },
          { title: 'Type', dataIndex: 'type', width: 100 },
          { title: 'Size', dataIndex: 'size', width: 110, render: (size: number) => formatBytes(size) },
          { title: 'Uploaded by', dataIndex: 'uploadedBy', width: 140 },
          { title: 'Uploaded at', dataIndex: 'uploadedAt', width: 170, render: (at: string) => formatUploadedAt(at) },
          {
            title: 'Actions',
            key: 'actions',
            width: 100,
            className: 'no-print',
            render: (_: unknown, record: CustomerAttachment) => (
              <div className="picking-actions">
                <Button type="text" icon={<DownloadOutlined />} href={record.url} download={record.name} aria-label={`Download ${record.name}`} />
                <Popconfirm title="Remove this attachment?" onConfirm={() => remove(record)}>
                  <Button type="text" danger icon={<DeleteOutlined />} disabled={uploading} aria-label={`Remove ${record.name}`} />
                </Popconfirm>
              </div>
            ),
          },
        ]}
      />
    </RecordInformationCard>
  );
}
