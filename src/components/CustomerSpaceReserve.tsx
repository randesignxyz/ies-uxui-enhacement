import { useRef, useState } from 'react';
import { Button, DatePicker, Drawer, Empty, Form, Input, Popconfirm, Select, Table, Tag } from 'antd';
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

export type SpaceReservePhoto = OutletPhoto;

export type SpaceReserveItem = {
  id: string;
  location: string;
  displayType: string;
  size: string;
  startDate: string;
  endDate: string;
  status: 'Active' | 'Pending' | 'Expired';
  remarks?: string;
  photos: OutletPhoto[];
};

function defaultSpaceReserves(customer: Customer): SpaceReserveItem[] {
  const outletLabel = customer.outlet ? `${customer.outlet} · ${customer.name}` : customer.name;
  return [
    {
      id: `${customer.id}-sr-1`,
      location: 'Main Entrance Endcap',
      displayType: 'Gondola End Display',
      size: '1.2m × 0.8m',
      startDate: '2026-10-01',
      endDate: '2027-03-31',
      status: 'Active',
      remarks: 'Front-facing brand display near store entrance.',
      photos: [
        {
          id: `${customer.id}-sr-1-p1`,
          name: 'entrance-endcap-front.svg',
          url: makeOutletSamplePhoto('Entrance Endcap · Front View', outletLabel, '#b39b00', '#faf8ee'),
          uploadedAt: '2026-10-02T03:15:00.000Z',
        },
        {
          id: `${customer.id}-sr-1-p2`,
          name: 'entrance-endcap-stock.svg',
          url: makeOutletSamplePhoto('Entrance Endcap · Shelf Stock', outletLabel, '#8f7c00', '#f5f5f5'),
          uploadedAt: '2026-10-02T03:18:00.000Z',
        },
      ],
    },
    {
      id: `${customer.id}-sr-2`,
      location: 'Beverage Aisle · Bay 2',
      displayType: 'Floor Display Rack',
      size: '1.8m × 0.6m',
      startDate: '2026-11-15',
      endDate: '2027-05-15',
      status: 'Active',
      remarks: 'Eye-level beverage shelf allocation.',
      photos: [
        {
          id: `${customer.id}-sr-2-p1`,
          name: 'beverage-aisle-bay2.svg',
          url: makeOutletSamplePhoto('Beverage Aisle · Bay 2', outletLabel, '#2563eb', '#f8fafc'),
          uploadedAt: '2026-11-16T04:00:00.000Z',
        },
      ],
    },
  ];
}

const statusColors: Record<SpaceReserveItem['status'], string> = {
  Active: 'green',
  Pending: 'gold',
  Expired: 'default',
};

/** Reserved outlet display spaces with sample data and attachable outlet photos. */
export default function CustomerSpaceReserve({ customer, onSave }: { customer: Customer; onSave: (customer: Customer) => void }) {
  const rows = customer.spaceReserves ?? defaultSpaceReserves(customer);
  const [editing, setEditing] = useState<SpaceReserveItem | null | undefined>(undefined);
  const [draftPhotos, setDraftPhotos] = useState<OutletPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [targetRowId, setTargetRowId] = useState<string | null>(null);
  const rowFileInput = useRef<HTMLInputElement>(null);
  const [form] = Form.useForm();

  const update = (items: SpaceReserveItem[], action: string, description: string) =>
    onSave({
      ...customer,
      spaceReserves: items,
      activity: [...(customer.activity || []), { action, description, at: new Date().toISOString(), by: 'Admin Admin' }],
    });

  const openEditor = (row: SpaceReserveItem | null) => {
    form.resetFields();
    form.setFieldsValue(
      row
        ? {
            ...row,
            startDate: row.startDate ? dayjs(row.startDate) : null,
            endDate: row.endDate ? dayjs(row.endDate) : null,
          }
        : { status: 'Active' },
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
      const next = rows.map(item => (item.id === targetRowId ? { ...item, photos: [...item.photos, ...added] } : item));
      update(next, 'Space reserve photo added', `${target?.location || 'Space reserve'} · Added ${added.length} outlet photo${added.length === 1 ? '' : 's'}.`);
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

  const formatDate = (value: string) => (value ? dayjs(value).format('DD-MMM-YYYY') : '—');

  return (
    <>
      <input
        ref={rowFileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        hidden
        aria-label="Attach outlet photo to space reservation"
        onChange={event => {
          const files = Array.from(event.target.files || []);
          event.target.value = '';
          void handleRowPhotoUpload(files);
        }}
      />
      <RecordInformationCard title={`Reserved display space (${rows.length})`}>
        <Table
          rowKey="id"
          size="small"
          scroll={{ x: 1180 }}
          pagination={false}
          dataSource={rows}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No space reservations supplied for this customer." /> }}
          columns={[
            { title: 'Location', dataIndex: 'location', width: 190 },
            { title: 'Display type', dataIndex: 'displayType', width: 170 },
            { title: 'Size', dataIndex: 'size', width: 120 },
            { title: 'Start date', dataIndex: 'startDate', width: 125, render: formatDate },
            { title: 'End date', dataIndex: 'endDate', width: 125, render: formatDate },
            {
              title: 'Status',
              dataIndex: 'status',
              width: 100,
              render: (status: SpaceReserveItem['status']) => <Tag color={statusColors[status] || 'default'}>{status}</Tag>,
            },
            {
              title: 'Outlet photos',
              key: 'photos',
              width: 240,
              render: (_: unknown, row: SpaceReserveItem) => (
                <OutletPhotoCell
                  photos={row.photos}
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
              render: (_: unknown, row: SpaceReserveItem) => (
                <div className="picking-actions">
                  <Button type="text" icon={<EditOutlined />} aria-label={`Edit ${row.location}`} onClick={() => openEditor(row)} />
                  <Popconfirm
                    title="Remove this space reservation?"
                    onConfirm={() => update(rows.filter(item => item.id !== row.id), 'Space reservation removed', `Removed ${row.location}.`)}
                  >
                    <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Remove ${row.location}`} />
                  </Popconfirm>
                </div>
              ),
            },
          ]}
        />
        <div className="customer-posm-footer no-print">
          <Button block type="dashed" icon={<PlusOutlined />} onClick={() => openEditor(null)}>
            New Space Reservation
          </Button>
        </div>
      </RecordInformationCard>
      <Drawer
        title={editing ? 'Edit Space Reservation' : 'New Space Reservation'}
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
            const row: SpaceReserveItem = {
              id: editing?.id || crypto.randomUUID(),
              location: values.location.trim(),
              displayType: values.displayType.trim(),
              size: values.size?.trim() || '—',
              startDate: values.startDate?.format('YYYY-MM-DD') || '',
              endDate: values.endDate?.format('YYYY-MM-DD') || '',
              status: values.status || 'Active',
              remarks: values.remarks?.trim() || '',
              photos: draftPhotos,
            };
            update(
              editing ? rows.map(item => (item.id === row.id ? row : item)) : [...rows, row],
              editing ? 'Space reservation updated' : 'Space reservation added',
              `${row.location} (${row.displayType}) · ${row.photos.length} photo${row.photos.length === 1 ? '' : 's'}.`,
            );
            setEditing(undefined);
          }}
        >
          <Form.Item name="location" label="Location" rules={[{ required: true, whitespace: true, message: 'Enter a display location' }]}>
            <Input placeholder="e.g. Main Entrance Endcap" />
          </Form.Item>
          <Form.Item name="displayType" label="Display type" rules={[{ required: true, whitespace: true, message: 'Enter a display type' }]}>
            <Input placeholder="e.g. Gondola End Display" />
          </Form.Item>
          <Form.Item name="size" label="Size">
            <Input placeholder="e.g. 1.2m × 0.8m" />
          </Form.Item>
          <Form.Item name="startDate" label="Start date">
            <DatePicker format="DD-MMM-YYYY" />
          </Form.Item>
          <Form.Item
            name="endDate"
            label="End date"
            dependencies={['startDate']}
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value) {
                  const start = getFieldValue('startDate');
                  return value && start && value.isBefore(start, 'day')
                    ? Promise.reject(new Error('End date must be on or after the start date'))
                    : Promise.resolve();
                },
              }),
            ]}
          >
            <DatePicker format="DD-MMM-YYYY" />
          </Form.Item>
          <Form.Item name="status" label="Status">
            <Select options={['Active', 'Pending', 'Expired'].map(value => ({ value, label: value }))} />
          </Form.Item>
          <Form.Item name="remarks" label="Remarks">
            <Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} maxLength={500} />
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
