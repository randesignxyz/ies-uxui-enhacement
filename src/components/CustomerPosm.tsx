import { useRef, useState } from 'react';
import { Button, DatePicker, Drawer, Empty, Form, Input, InputNumber, Popconfirm, Table } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { RecordInformationCard } from './RecordDetail';
import {
  OutletPhotoCell,
  OutletPhotoEditor,
  makeOutletSamplePhoto,
  readOutletImageFiles,
  type OutletPhoto,
} from './outletPhotos';
import type { Customer } from '../Customers';

export type PosmItem = {
  id: string;
  category: string;
  item: string;
  quantity: number;
  installed: string;
  effective: string;
  expiry: string;
  remarks: string;
  photos?: OutletPhoto[];
};

function defaultPosmItems(customer: Customer): PosmItem[] {
  const outletLabel = customer.outlet ? `${customer.outlet} · ${customer.name}` : customer.name;
  return [
    {
      id: `${customer.id}-posm-1`,
      category: 'Signage',
      item: 'Outdoor Lightbox Signboard',
      quantity: 1,
      installed: '2026-09-15',
      effective: '2026-09-15',
      expiry: '2027-09-14',
      remarks: 'Installed above main storefront entrance.',
      photos: [
        {
          id: `${customer.id}-posm-1-p1`,
          name: 'outdoor-lightbox-sign.svg',
          url: makeOutletSamplePhoto('Outdoor Lightbox Signboard', outletLabel, '#b39b00', '#faf8ee'),
          uploadedAt: '2026-09-16T02:30:00.000Z',
        },
      ],
    },
    {
      id: `${customer.id}-posm-2`,
      category: 'Chiller',
      item: 'Branded Standing Cooler 400L',
      quantity: 2,
      installed: '2026-10-10',
      effective: '2026-10-10',
      expiry: '2027-10-09',
      remarks: 'Placed near beverage aisle.',
      photos: [
        {
          id: `${customer.id}-posm-2-p1`,
          name: 'branded-standing-cooler.svg',
          url: makeOutletSamplePhoto('Branded Standing Cooler 400L', outletLabel, '#15803d', '#f0fdf4'),
          uploadedAt: '2026-10-11T03:00:00.000Z',
        },
      ],
    },
  ];
}

/** Point-of-sale materials table with sample outlet data and attachable photos. */
export default function CustomerPosm({ customer, onSave }: { customer: Customer; onSave: (customer: Customer) => void }) {
  const [editing, setEditing] = useState<PosmItem | null | undefined>(undefined);
  const [draftPhotos, setDraftPhotos] = useState<OutletPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [targetRowId, setTargetRowId] = useState<string | null>(null);
  const rowFileInput = useRef<HTMLInputElement>(null);
  const [form] = Form.useForm();
  const rows = customer.posm ?? defaultPosmItems(customer);

  const update = (items: PosmItem[], action: string, description: string) =>
    onSave({
      ...customer,
      posm: items,
      activity: [...(customer.activity || []), { action, description, at: new Date().toISOString(), by: 'Admin Admin' }],
    });

  const edit = (row: PosmItem | null) => {
    form.resetFields();
    form.setFieldsValue(
      row
        ? {
            ...row,
            installed: row.installed ? dayjs(row.installed) : null,
            effective: row.effective ? dayjs(row.effective) : null,
            expiry: row.expiry ? dayjs(row.expiry) : null,
          }
        : { quantity: 1 },
    );
    setDraftPhotos(row?.photos || []);
    setEditing(row);
  };

  const handleRowPhotoUpload = async (files: File[]) => {
    if (!targetRowId || !files.length) return;
    setUploading(true);
    const added = await readOutletImageFiles(files);
    if (added.length) {
      const target = rows.find(item => item.id === targetRowId);
      const next = rows.map(item => (item.id === targetRowId ? { ...item, photos: [...(item.photos || []), ...added] } : item));
      update(next, 'POSM photo added', `${target?.item || 'POSM item'} · Added ${added.length} outlet photo${added.length === 1 ? '' : 's'}.`);
    }
    setTargetRowId(null);
    setUploading(false);
  };

  const handleDrawerPhotoUpload = async (files: File[]) => {
    if (!files.length) return;
    setUploading(true);
    const added = await readOutletImageFiles(files);
    if (added.length) setDraftPhotos(prev => [...prev, ...added]);
    setUploading(false);
  };

  const date = (value: string) => (value ? dayjs(value).format('DD-MMM-YYYY') : '—');

  return (
    <>
      <input
        ref={rowFileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        hidden
        aria-label="Attach outlet photo to POSM item"
        onChange={event => {
          const files = Array.from(event.target.files || []);
          event.target.value = '';
          void handleRowPhotoUpload(files);
        }}
      />
      <RecordInformationCard title={`Point-of-sale materials (${rows.length})`}>
        <Table
          rowKey="id"
          size="small"
          scroll={{ x: 1420 }}
          pagination={false}
          dataSource={rows}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No data" /> }}
          columns={[
            { title: 'Category', dataIndex: 'category', width: 130 },
            { title: 'Item', dataIndex: 'item', width: 210 },
            { title: 'Quantity', dataIndex: 'quantity', width: 90, align: 'right' },
            { title: 'Date Installed', dataIndex: 'installed', width: 130, render: date },
            { title: 'Effective Date', dataIndex: 'effective', width: 130, render: date },
            { title: 'Expiry Date', dataIndex: 'expiry', width: 130, render: date },
            { title: 'Remarks', dataIndex: 'remarks', width: 220, render: value => value || '—' },
            {
              title: 'Outlet photos',
              key: 'photos',
              width: 240,
              render: (_: unknown, row: PosmItem) => (
                <OutletPhotoCell
                  photos={row.photos || []}
                  loading={uploading && targetRowId === row.id}
                  onAttach={() => {
                    setTargetRowId(row.id);
                    rowFileInput.current?.click();
                  }}
                />
              ),
            },
            {
              title: 'Actions',
              key: 'actions',
              width: 95,
              className: 'no-print',
              render: (_: unknown, row: PosmItem) => (
                <div className="picking-actions">
                  <Button type="text" icon={<EditOutlined />} aria-label={`Edit ${row.item}`} onClick={() => edit(row)} />
                  <Popconfirm
                    title="Remove this POSM item?"
                    onConfirm={() => update(rows.filter(item => item.id !== row.id), 'POSM item removed', `Removed ${row.item}.`)}
                  >
                    <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Remove ${row.item}`} />
                  </Popconfirm>
                </div>
              ),
            },
          ]}
        />
        <div className="customer-posm-footer no-print">
          <Button block type="dashed" icon={<PlusOutlined />} onClick={() => edit(null)}>
            New Item
          </Button>
        </div>
      </RecordInformationCard>
      <Drawer
        title={editing ? 'Edit POSM Item' : 'New POSM Item'}
        open={editing !== undefined}
        onClose={() => setEditing(undefined)}
        width={540}
        extra={
          <Button type="primary" onClick={() => form.submit()}>
            Save
          </Button>
        }
      >
        <p className="customer-data-note">Changes apply to this demo session.</p>
        <Form
          form={form}
          layout="vertical"
          onFinish={values => {
            const row: PosmItem = {
              id: editing?.id || crypto.randomUUID(),
              category: values.category.trim(),
              item: values.item.trim(),
              quantity: values.quantity,
              installed: values.installed?.format('YYYY-MM-DD') || '',
              effective: values.effective?.format('YYYY-MM-DD') || '',
              expiry: values.expiry?.format('YYYY-MM-DD') || '',
              remarks: values.remarks?.trim() || '',
              photos: draftPhotos,
            };
            update(
              editing ? rows.map(item => (item.id === row.id ? row : item)) : [...rows, row],
              editing ? 'POSM item updated' : 'POSM item added',
              `${row.item} · Quantity: ${row.quantity} · ${draftPhotos.length} photo${draftPhotos.length === 1 ? '' : 's'}.`,
            );
            setEditing(undefined);
          }}
        >
          <Form.Item name="category" label="Category" rules={[{ required: true, whitespace: true, message: 'Enter a category' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="item" label="Item" rules={[{ required: true, whitespace: true, message: 'Enter an item' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="quantity" label="Quantity" rules={[{ required: true, message: 'Enter a quantity' }]}>
            <InputNumber min={1} precision={0} />
          </Form.Item>
          <Form.Item name="installed" label="Date Installed">
            <DatePicker format="DD-MMM-YYYY" />
          </Form.Item>
          <Form.Item name="effective" label="Effective Date">
            <DatePicker format="DD-MMM-YYYY" />
          </Form.Item>
          <Form.Item
            name="expiry"
            label="Expiry Date"
            dependencies={['effective']}
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value) {
                  const effective = getFieldValue('effective');
                  return value && effective && value.isBefore(effective, 'day')
                    ? Promise.reject(new Error('Expiry date must be on or after the effective date'))
                    : Promise.resolve();
                },
              }),
            ]}
          >
            <DatePicker format="DD-MMM-YYYY" />
          </Form.Item>
          <Form.Item name="remarks" label="Remarks">
            <Input.TextArea autoSize={{ minRows: 3, maxRows: 6 }} maxLength={1000} />
          </Form.Item>
          <Form.Item label={`Outlet photos (${draftPhotos.length})`}>
            <OutletPhotoEditor
              photos={draftPhotos}
              uploading={uploading}
              onUpload={files => void handleDrawerPhotoUpload(files)}
              onRemove={id => setDraftPhotos(prev => prev.filter(item => item.id !== id))}
            />
          </Form.Item>
        </Form>
      </Drawer>
    </>
  );
}
