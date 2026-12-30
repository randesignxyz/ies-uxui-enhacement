import { useState } from 'react';
import { getCommunes, getDistricts, getProvinces, getVillages } from '@sothikhorn/cambodia-gazetteer';
import { Button, Empty, Form, Input, InputNumber, Modal, Popconfirm, Radio, Select, Table, message } from 'antd';
import type { FormInstance } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import MasterAddressModal, { type MasterAddressValue } from './MasterAddressModal';
import PhoneInput from './PhoneInput';
import ProspectRegistrationFields from './ProspectRegistrationFields';
import type { CustomerAttachment } from './CustomerAttachments';
import type { CustomerPhoto } from './CustomerPhotos';
import {
  RegistrationAttachmentsSection,
  RegistrationPhotoBlock,
  extractMapCoordinates,
} from './RegistrationSharedFields';
import { formatCustomerType, type Customer, type CustomerPurchaseExpectation } from '../Customers';

const khProvinces = getProvinces();

type AddressDraft = Record<string, string | number>;

const initialFormValues = {
  customerType: 'C',
  vatInvoice: 'No',
};

const subChannelsByChannel: Record<string, string[]> = {
  'Modern Trade': ['Minimart', 'Supermarket', 'Baby Mart'],
  'General Trade': ['Mini-Wholesale', 'Wholesale', 'Mega-Wholesale', 'Grocery', 'Retailer'],
  HoReCa: ['Regular Restaurant', 'Restaurant', 'Cafe'],
  Distribution: ['Sub-Distribution'],
  'Sport & Fitness': ['Sport Club'],
};

const defaultSalesExecutives = [
  { code: '002296', name: 'Heng Kimheak' },
  { code: '003451', name: 'Nguon Heang' },
  { code: '002577', name: 'Chum Sovannareach' },
  { code: '003049', name: 'Men Vysal' },
  { code: '003673', name: 'Mai Rothanak' },
  { code: '003634', name: 'Uy Daravun' },
  { code: '003578', name: 'Mok Sochea' },
  { code: '005630', name: 'Chhit Sokhneath' },
  { code: '003584', name: 'Thev Samy' },
];

export function hasRegistrationDraftEntries(form: FormInstance, extraDirty = false): boolean {
  if (extraDirty) return true;
  return Object.entries(form.getFieldsValue(true)).some(([key, value]) => {
    if (key in initialFormValues) {
      return value !== initialFormValues[key as keyof typeof initialFormValues];
    }
    return value !== undefined && value !== null && value !== '' && (!Array.isArray(value) || value.length > 0);
  });
}

function nextRequestNumber(existing: Customer[]): string {
  const maxNum = existing.reduce((highest, customer) => {
    const match = String(customer.fields['Source Form No'] || '').match(/^RC-(\d+)$/);
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 2540);
  return `RC-${String(maxNum + 1).padStart(6, '0')}`;
}

function nextCustomerCode(existing: Customer[], customerType: string): string {
  const normalized = formatCustomerType(customerType);
  const prefix = normalized === 'L' ? 'L' : normalized === 'P' ? 'P' : 'C';
  const maxNum = existing.reduce((highest, customer) => {
    const match = customer.id.match(new RegExp(`^${prefix}(\\d+)$`, 'i'));
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, prefix === 'C' ? 5957 : 1000);
  return `${prefix}${String(maxNum + 1).padStart(6, '0')}`;
}

function formatAddressLine(address: AddressDraft): string {
  return ['House No', 'Street No', 'Street Name', 'Village', 'Commune', 'District', 'Province']
    .map(key => String(address[key] || '').trim())
    .filter(Boolean)
    .join(', ');
}

/** Registration creation form sharing a unified card layout across C, L, and P customer types. */
export default function CustomerRegistrationForm({
  form,
  existing,
  onDirtyChange,
  onCancel,
  onCreate,
}: {
  form: FormInstance;
  existing: Customer[];
  onDirtyChange: (dirty: boolean) => void;
  onCancel: () => void;
  onCreate: (record: Customer) => void;
}) {
  const [addresses, setAddresses] = useState<AddressDraft[]>([]);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [addressModalAccount, setAddressModalAccount] = useState<'Billing' | 'Shipping'>('Shipping');
  const [editingAddressIndex, setEditingAddressIndex] = useState<number | null>(null);

  const [purchaseItems, setPurchaseItems] = useState<CustomerPurchaseExpectation[]>([]);
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [editingPurchaseIndex, setEditingPurchaseIndex] = useState<number | null>(null);
  const [purchaseForm] = Form.useForm();

  const [attachments, setAttachments] = useState<CustomerAttachment[]>([]);
  const [profilePhoto, setProfilePhoto] = useState<CustomerPhoto | null>(null);

  const selectedChannel = Form.useWatch('channel', form);
  const selectedCustomerType = formatCustomerType(Form.useWatch('customerType', form) || 'C');
  const isCodeL = selectedCustomerType === 'L';
  const isProspect = selectedCustomerType === 'P';
  const needsSourceSupplier = selectedCustomerType !== 'C';
  const vatEnabled = (Form.useWatch('vatInvoice', form) || 'No') === 'Yes';
  const subChannelOptions = [
    ...new Set([
      ...(selectedChannel ? subChannelsByChannel[selectedChannel] || [] : Object.values(subChannelsByChannel).flat()),
      ...existing.map(c => String(c.fields['Sub Channel'] || '').trim()).filter(Boolean),
    ]),
  ].sort();

  const regionOptions = [
    ...new Set(['Central1', 'Central2', 'Central3', 'Region2', 'Region3', ...existing.map(c => c.region).filter(Boolean)]),
  ].sort();

  const outletOptions = [
    ...new Set([
      'Minimart',
      'Mini-Wholesale',
      'Wholesale',
      'Supermarket',
      'Restaurant',
      'Cafe',
      'Grocery',
      ...existing.map(c => c.outlet).filter(Boolean),
    ]),
  ].sort();

  const salesMap = new Map<string, string>();
  defaultSalesExecutives.forEach(item => salesMap.set(item.name, item.code));
  existing.forEach(c => {
    const name = String(c.fields['Salesperson Name'] || c.salesperson || '').trim();
    const code = String(c.fields['Salesperson Code'] || '').trim();
    if (name && !salesMap.has(name)) salesMap.set(name, code);
  });
  const salesOptions = [...salesMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([name, code]) => ({ value: name, label: code ? `${name} · ${code}` : name }));

  const supplierOptions = ['OFL', 'VT', 'MC'].map(value => ({ value, label: value }));

  const syncDirty = (
    nextAddresses = addresses,
    nextItems = purchaseItems,
    nextFiles = attachments,
    nextPhoto = profilePhoto,
  ) => {
    onDirtyChange(nextAddresses.length > 0 || nextItems.length > 0 || nextFiles.length > 0 || nextPhoto !== null);
  };

  const editingAddress = editingAddressIndex !== null ? addresses[editingAddressIndex] : undefined;
  const addressModalInitial: Partial<MasterAddressValue> | undefined = editingAddress
    ? {
        country: String(editingAddress.Country || 'Cambodia'),
        houseNo: String(editingAddress['House No'] || ''),
        streetNo: String(editingAddress['Street No'] || ''),
        province: String(editingAddress.Province || ''),
        district: String(editingAddress.District || ''),
        commune: String(editingAddress.Commune || ''),
        village: String(editingAddress.Village || ''),
        location: extractMapCoordinates(String(editingAddress['Mapping Coordinate'] || '')) || undefined,
      }
    : undefined;

  const openAddressModal = (account: 'Billing' | 'Shipping', index: number | null) => {
    setAddressModalAccount(account);
    setEditingAddressIndex(index);
    setAddressModalOpen(true);
  };

  const handleSaveAddress = (value: MasterAddressValue) => {
    const businessName = (form.getFieldValue('name') || 'Customer').trim();
    const account = isCodeL ? 'Shipping' : addressModalAccount;
    const count = addresses.filter(a => a.Account === account).length + 1;
    const defaultLabel = `${account === 'Billing' ? 'B' : 'S'}${String(count).padStart(2, '0')}-${businessName}`;
    const entry: AddressDraft = {
      Account: account,
      Country: value.country,
      'Billing/Shipping Address': String(editingAddress?.['Billing/Shipping Address'] || '').trim() || defaultLabel,
      Province: value.province,
      District: value.district,
      Commune: value.commune,
      Village: value.village,
      'House No': value.houseNo,
      'Street No': value.streetNo,
      Hotspot: String(editingAddress?.Hotspot || ''),
      Direction: String(editingAddress?.Direction || ''),
      'Mapping Coordinate': value.location ? `${value.location.lat.toFixed(6)}, ${value.location.lng.toFixed(6)}` : '',
    };
    const next = editingAddressIndex !== null
      ? addresses.map((item, idx) => (idx === editingAddressIndex ? entry : item))
      : [...addresses, entry];
    setAddresses(next);
    syncDirty(next, purchaseItems, attachments);
    setAddressModalOpen(false);
  };

  const openPurchaseModal = (index: number | null) => {
    setEditingPurchaseIndex(index);
    purchaseForm.resetFields();
    if (index !== null && purchaseItems[index]) {
      purchaseForm.setFieldsValue(purchaseItems[index]);
    } else {
      purchaseForm.setFieldsValue({ category: 'Vital', monthly: 10, minimum: 5 });
    }
    setPurchaseModalOpen(true);
  };

  const savePurchaseItem = async () => {
    const values = await purchaseForm.validateFields();
    const item: CustomerPurchaseExpectation = {
      category: values.category.trim(),
      item: values.item.trim(),
      monthly: Number(values.monthly),
      minimum: Number(values.minimum),
    };
    const next = editingPurchaseIndex !== null
      ? purchaseItems.map((row, idx) => (idx === editingPurchaseIndex ? item : row))
      : [...purchaseItems, item];
    setPurchaseItems(next);
    syncDirty(addresses, next, attachments);
    setPurchaseModalOpen(false);
  };

  const handleAutoFill = () => {
    const province = khProvinces.find(item => item.en_name === 'Phnom Penh') || khProvinces[0];
    const district = province ? getDistricts(province.code)[0] : undefined;
    const commune = district ? getCommunes(district.code)[0] : undefined;
    const village = commune ? getVillages(commune.code)[0] : undefined;

    const currentType = formatCustomerType(form.getFieldValue('customerType') || 'C');
    const namePrefix = currentType === 'P' ? 'Demo Prospect' : 'Demo Minimart';
    let sequence = 1;
    while (existing.some(row => row.name.toLowerCase() === `${namePrefix} ${sequence}`.toLowerCase())) {
      sequence++;
    }
    const businessName = `${namePrefix} ${sequence}`;
    const fillCodeL = currentType === 'L';

    if (currentType === 'P') {
      const samplePhotoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><rect width="320" height="320" fill="#faf8ee"/><rect x="36" y="48" width="248" height="224" rx="16" fill="#fff" stroke="#e6d98b" stroke-width="4"/><rect x="64" y="80" width="192" height="44" rx="8" fill="#b39b00"/><text x="82" y="109" font-family="Arial,sans-serif" font-size="18" font-weight="700" fill="#fff">PROSPECT SHOP</text><rect x="64" y="148" width="192" height="86" rx="8" fill="#f7f3dd"/></svg>`;
      const samplePhoto: CustomerPhoto = {
        id: crypto.randomUUID(),
        name: 'shop-profile-sample.svg',
        url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(samplePhotoSvg)}`,
        uploadedAt: new Date().toISOString(),
      };
      const sampleAttachment: CustomerAttachment = {
        id: crypto.randomUUID(),
        name: 'shop-verification.txt',
        type: 'TXT',
        size: 128,
        url: `data:text/plain;charset=utf-8,${encodeURIComponent(`Sample prospect attachment for ${businessName}`)}`,
        uploadedBy: 'Admin Admin',
        uploadedAt: new Date().toISOString(),
      };
      form.setFieldsValue({
        customerType: 'P',
        name: businessName,
        ownerName: 'Sok Dara',
        ownerNameKh: 'សុខ តារា',
        ownerPhone: '+855 012 345 678',
        phone2: '+855 098 765 432',
        channel: 'Modern Trade',
        subChannel: 'Minimart',
        outletType: 'Minimart',
        region: 'Central1',
        assignedPic: 'Heng Kimheak',
        assignedSos: 'OFL',
        latitude: '11.556400',
        longitude: '104.928200',
        prospectProvince: province?.en_name || 'Phnom Penh',
        prospectDistrict: district?.en_name || '',
        prospectCommune: commune?.en_name || '',
        prospectVillage: village?.en_name || '',
        prospectHouseNo: '25',
        prospectStreetNo: '123',
        prospectStreetName: 'Street 123',
      });
      setProfilePhoto(samplePhoto);
      setAttachments([sampleAttachment]);
      syncDirty(addresses, purchaseItems, [sampleAttachment], samplePhoto);
      return;
    }

    form.setFieldsValue({
      customerType: currentType,
      vatInvoice: 'No',
      vatNumber: undefined,
      idCard: '010832787 (01)',
      purpose: 'New Account',
      priceList: 'RPL',
      paymentTerms: 'COD',
      region: 'Central1',
      channel: 'Modern Trade',
      subChannel: 'Minimart',
      outletType: 'Minimart',
      salesperson: 'Heng Kimheak',
      sourceSupplier: currentType === 'C' ? undefined : 'OFL',
      alternate: `ដេម៉ូ មីនីម៉ាត ${sequence}`,
      name: businessName,
      ownerNameKh: 'សុខ តារា',
      ownerName: 'Sok Dara',
      ownerPhone: '+855 012 345 678',
      contactNameKh: 'សុខ តារា',
      contactName: 'Sok Dara',
      contactPhone: '+855 012 345 678',
      frequency: '1 time/month',
      remarks: 'Sample customer registration request for review.',
    });

    const sampleAddresses: AddressDraft[] = [
      ...(!fillCodeL
        ? [
            {
              Account: 'Billing',
              'Billing/Shipping Address': `B01-${businessName}`,
              Province: province?.en_name || 'Phnom Penh',
              District: district?.en_name || '',
              Commune: commune?.en_name || '',
              Village: village?.en_name || '',
              'House No': '25',
              'Street No': '123',
              'Street Name': 'Street 123',
              Hotspot: 'Central Market',
              Direction: '50m from main road',
              'Mapping Coordinate': '11.5564, 104.9282',
            },
          ]
        : []),
      {
        Account: 'Shipping',
        'Billing/Shipping Address': `S01-${businessName}`,
        Province: province?.en_name || 'Phnom Penh',
        District: district?.en_name || '',
        Commune: commune?.en_name || '',
        Village: village?.en_name || '',
        'House No': '25',
        'Street No': '123',
        'Street Name': 'Street 123',
        Hotspot: 'Central Market',
        Direction: 'Store front entrance',
        'Mapping Coordinate': '11.5564, 104.9282',
      },
    ];
    const sampleItems: CustomerPurchaseExpectation[] = [
      { category: 'Vital', item: 'EC: Vital 1.5L', monthly: 50, minimum: 10 },
      { category: 'Vital', item: 'EC: Vital 500mL', monthly: 80, minimum: 20 },
    ];
    setAddresses(sampleAddresses);
    setPurchaseItems(sampleItems);
    syncDirty(sampleAddresses, sampleItems, attachments);
  };

  const buildAndCreate = (status: 'Draft' | 'Submitted') => {
    const values = form.getFieldsValue(true) as Record<string, string | undefined>;
    const businessName = (values.name || '').trim() || 'Draft Registration';
    if (status === 'Submitted' && existing.some(row => row.name.trim().toLowerCase() === businessName.toLowerCase())) {
      Modal.warning({
        title: 'Duplicate customer name',
        content: `A registration or customer named "${businessName}" already exists.`,
      });
      return;
    }

    const requestNo = nextRequestNumber(existing);
    const customerType = formatCustomerType(values.customerType || 'C');
    const customerCode = nextCustomerCode(existing, customerType);
    const today = new Date().toISOString().slice(0, 10);

    if (customerType === 'P') {
      const picName = (values.assignedPic || '').trim();
      const picCode = salesMap.get(picName) || '';
      const sos = values.assignedSos?.trim() || '';
      const coordText = values.latitude && values.longitude ? `${values.latitude.trim()}, ${values.longitude.trim()}` : '';
      const prospectAddressLine = [
        values.prospectHouseNo?.trim(),
        values.prospectStreetNo?.trim(),
        values.prospectStreetName?.trim(),
        values.prospectVillage?.trim(),
        values.prospectCommune?.trim(),
        values.prospectDistrict?.trim(),
        values.prospectProvince?.trim(),
      ]
        .filter(Boolean)
        .join(', ');
      const prospectAddresses: AddressDraft[] = values.prospectProvince
        ? [
            {
              Account: 'Shipping',
              'Billing/Shipping Address': `S01-${businessName}`,
              'House No': values.prospectHouseNo?.trim() || '',
              'Street No': values.prospectStreetNo?.trim() || '',
              'Street Name': values.prospectStreetName?.trim() || '',
              Village: values.prospectVillage?.trim() || '',
              Commune: values.prospectCommune?.trim() || '',
              District: values.prospectDistrict?.trim() || '',
              Province: values.prospectProvince?.trim() || '',
              'Mapping Coordinate': coordText,
            },
          ]
        : [];
      const record: Customer = {
        id: customerCode,
        name: businessName,
        alternate: '',
        type: 'P',
        region: values.region || '',
        salesperson: picName,
        channel: values.channel || '',
        outlet: values.outletType || '',
        status: 'Active',
        photos: profilePhoto ? [profilePhoto] : [],
        attachments,
        fields: {
          'Source Form No': requestNo,
          'Customer Code': customerCode,
          'Business Name': businessName,
          'Customer Type': 'P',
          Purpose: 'New Account',
          'Requested By': 'Admin Admin',
          'Requester Name': 'Admin Admin',
          'Requested Date': today,
          'Request Status': status,
          'Process Status': status,
          'Workflow Status': status === 'Draft' ? 'Draft' : 'Pending',
          'Owner Name': values.ownerName?.trim() || '',
          'Owner Name (KH)': values.ownerNameKh?.trim() || '',
          'Owner Phone': values.ownerPhone?.trim() || '',
          'Contact Name': values.ownerName?.trim() || '',
          'Contact Name (KH)': values.ownerNameKh?.trim() || '',
          Phone1: values.ownerPhone?.trim() || '',
          Phone2: values.phone2?.trim() || '',
          'Outlet Type': values.outletType || '',
          'Main Channel': values.channel || '',
          'Sub Channel': values.subChannel || '',
          Region: values.region || '',
          'Salesperson Name': picName,
          'Salesperson Code': picCode,
          ...(sos === 'VT' ? { 'VT Supplier ID': `VT${customerCode.slice(1)}`, 'VT Supplier Name': 'VT' } : {}),
          ...(sos === 'MC' ? { 'MC Supplier ID': `MC${customerCode.slice(1)}`, 'MC Supplier Name': 'MC' } : {}),
          ...(sos === 'OFL' ? { 'VT Supplier ID': `OFL${customerCode.slice(1)}`, 'VT Supplier Name': 'OFL' } : {}),
          Province: values.prospectProvince || '',
          District: values.prospectDistrict || '',
          Commune: values.prospectCommune || '',
          Village: values.prospectVillage || '',
          'Default Address': prospectAddressLine,
        },
        addresses: prospectAddresses,
        activity: [
          {
            action: status === 'Draft' ? 'Prospect saved as draft' : 'Prospect registration requested',
            at: new Date().toISOString(),
            by: 'Admin Admin',
            description: 'New Prospect registration',
          },
        ],
      };
      onCreate(record);
      return;
    }

    const salespersonName = (values.salesperson || '').trim();
    const salespersonCode = salesMap.get(salespersonName) || '';
    const finalAddresses = customerType === 'L' ? addresses.filter(a => a.Account !== 'Billing') : addresses;
    const primaryAddress = finalAddresses.find(a => a.Account === 'Billing') || finalAddresses[0];
    const fullAddress = primaryAddress ? formatAddressLine(primaryAddress) : '';
    const supplier = customerType === 'C' ? '' : values.sourceSupplier?.trim() || '';

    const record: Customer = {
      id: customerCode,
      name: businessName,
      alternate: values.alternate?.trim() || '',
      type: customerType,
      region: values.region || '',
      salesperson: salespersonName,
      channel: values.channel || '',
      outlet: values.outletType || '',
      status: 'Active',
      photos: profilePhoto ? [profilePhoto] : [],
      attachments,
      purchaseExpectations: purchaseItems,
      fields: {
        'Source Form No': requestNo,
        'Customer Code': customerCode,
        'Business Name': businessName,
        'Business Name (KH)': values.alternate?.trim() || '',
        'Customer Type': customerType,
        Purpose: values.purpose || 'New Account',
        'Requested By': 'Admin Admin',
        'Requester Name': 'Admin Admin',
        'Requested Date': today,
        'Request Status': status,
        'Process Status': status,
        'Workflow Status': status === 'Draft' ? 'Draft' : 'Pending',
        'Owner Name': values.ownerName?.trim() || '',
        'Owner Name (KH)': values.ownerNameKh?.trim() || '',
        'Owner Phone': values.ownerPhone?.trim() || '',
        'Contact Name': values.contactName?.trim() || '',
        'Contact Name (KH)': values.contactNameKh?.trim() || '',
        Phone1: values.contactPhone?.trim() || values.ownerPhone?.trim() || '',
        'ID Card': vatEnabled ? '' : values.idCard?.trim() || '',
        'VAT Invoice': vatEnabled ? values.vatNumber?.trim() || 'Yes' : 'No',
        ...(vatEnabled && values.vatNumber?.trim() ? { VAT: values.vatNumber.trim() } : {}),
        'Outlet Type': values.outletType || '',
        'Main Channel': values.channel || '',
        'Sub Channel': values.subChannel || '',
        Region: values.region || '',
        'Payment Term': values.paymentTerms || '',
        'Payment Terms': values.paymentTerms || '',
        'Price List': values.priceList || '',
        'Price & Trade': values.priceList || '',
        'Salesperson Name': salespersonName,
        'Salesperson Code': salespersonCode,
        ...(supplier === 'VT' ? { 'VT Supplier ID': `VT${customerCode.slice(1)}`, 'VT Supplier Name': 'VT' } : {}),
        ...(supplier === 'MC' ? { 'MC Supplier ID': `MC${customerCode.slice(1)}`, 'MC Supplier Name': 'MC' } : {}),
        ...(supplier === 'OFL' ? { 'VT Supplier ID': `OFL${customerCode.slice(1)}`, 'VT Supplier Name': 'OFL' } : {}),
        Province: String(primaryAddress?.Province || ''),
        District: String(primaryAddress?.District || ''),
        Commune: String(primaryAddress?.Commune || ''),
        Village: String(primaryAddress?.Village || ''),
        'Default Address': fullAddress,
        'Frequency of Purchase': values.frequency || '',
        Remarks: values.remarks?.trim() || '',
      },
      addresses: finalAddresses,
      activity: [
        {
          action: status === 'Draft' ? 'Registration saved as draft' : 'Customer registration requested',
          at: new Date().toISOString(),
          by: 'Admin Admin',
          description: values.purpose || 'New Account',
        },
      ],
    };

    onCreate(record);
  };

  const handleSubmit = async () => {
    try {
      await form.validateFields();
      if (isProspect) {
        if (!profilePhoto) {
          message.error('Please upload a profile photo.');
          return;
        }
        if (attachments.length === 0) {
          message.error('Please add at least one attachment.');
          return;
        }
      }
      buildAndCreate('Submitted');
    } catch {
      message.error('Please fill in all required fields.');
    }
  };

  const renderAddressSection = (account: 'Billing' | 'Shipping', title: string) => {
    const rows = addresses
      .map((address, index) => ({ address, index }))
      .filter(entry => entry.address.Account === account);
    return (
      <section className="customer-form-section">
        <h3>{title}</h3>
        <div className="customer-form-table-wrap">
          {rows.length > 0 ? (
            <Table
              rowKey={entry => String(entry.index)}
              size="small"
              pagination={false}
              scroll={{ x: 520 }}
              dataSource={rows}
              columns={[
                { title: 'Address Name', width: 140, render: (_, entry) => entry.address['Billing/Shipping Address'] || '—' },
                { title: 'Full Address', key: 'full', render: (_, entry) => formatAddressLine(entry.address) || '—' },
                { title: 'Coordinates', width: 155, render: (_, entry) => entry.address['Mapping Coordinate'] || '—' },
                {
                  title: 'Actions',
                  key: 'actions',
                  width: 80,
                  render: (_, entry) => (
                    <div className="picking-actions">
                      <Button type="text" icon={<EditOutlined />} aria-label={`Edit ${account.toLowerCase()} address`} onClick={() => openAddressModal(account, entry.index)} />
                      <Popconfirm
                        title="Remove this address?"
                        onConfirm={() => {
                          const next = addresses.filter((_, idx) => idx !== entry.index);
                          setAddresses(next);
                          syncDirty(next, purchaseItems, attachments);
                        }}
                      >
                        <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Remove ${account.toLowerCase()} address`} />
                      </Popconfirm>
                    </div>
                  ),
                },
              ]}
            />
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={`No ${title.toLowerCase()} added yet`} />
          )}
          <Button block type="dashed" icon={<PlusOutlined />} className="customer-form-add-row" aria-label={`Add ${title.toLowerCase()}`} onClick={() => openAddressModal(account, null)}>
            Add {title}
          </Button>
        </div>
      </section>
    );
  };

  return (
    <section className="customer-create-page">
      <Form form={form} layout="vertical" initialValues={initialFormValues}>
        <div className="customer-form-layout">
          <section className={`customer-form-section ${isProspect ? 'customer-form-span-full' : ''}`.trim()}>
            <h3>General Information</h3>
          {isProspect ? (
            <div className="customer-form-type-row">
              <Form.Item name="customerType" label="Customer Type" rules={[{ required: true, message: 'Select customer type' }]}>
                <Select
                  placeholder="Select Customer Type"
                  options={['C', 'L', 'P'].map(value => ({ value, label: value }))}
                  onChange={value => {
                    const nextType = formatCustomerType(value);
                    if (nextType === 'C') form.setFieldValue('sourceSupplier', undefined);
                    if (nextType === 'L') {
                      const nextAddresses = addresses.filter(a => a.Account !== 'Billing');
                      if (nextAddresses.length !== addresses.length) {
                        setAddresses(nextAddresses);
                        syncDirty(nextAddresses, purchaseItems, attachments);
                      }
                    }
                  }}
                />
              </Form.Item>
              <p className="customer-form-type-note">
                Prospect (P) captures shop profile, outlet assignment, map location, and verification attachments.
              </p>
            </div>
          ) : (
            <div className="customer-form-grid-3">
              <Form.Item name="customerType" label="Customer Type" rules={[{ required: true, message: 'Select customer type' }]}>
                <Select
                  placeholder="Select Customer Type"
                  options={['C', 'L', 'P'].map(value => ({ value, label: value }))}
                  onChange={value => {
                    const nextType = formatCustomerType(value);
                    if (nextType === 'C') form.setFieldValue('sourceSupplier', undefined);
                    if (nextType === 'L') {
                      const nextAddresses = addresses.filter(a => a.Account !== 'Billing');
                      if (nextAddresses.length !== addresses.length) {
                        setAddresses(nextAddresses);
                        syncDirty(nextAddresses, purchaseItems, attachments);
                      }
                    }
                  }}
                />
              </Form.Item>
              <Form.Item name="vatInvoice" label="VAT">
                <Radio.Group
                  options={['Yes', 'No']}
                  onChange={event => form.setFieldValue(event.target.value === 'Yes' ? 'idCard' : 'vatNumber', undefined)}
                />
              </Form.Item>
              {vatEnabled ? (
                <Form.Item name="vatNumber" label="VAT Number" rules={[{ required: true, whitespace: true, message: 'Enter VAT Number' }]}>
                  <Input placeholder="Enter VAT Number" />
                </Form.Item>
              ) : (
                <Form.Item name="idCard" label="ID Card" rules={[{ required: true, whitespace: true, message: 'Enter ID Card' }]}>
                  <Input placeholder="Enter ID Card" />
                </Form.Item>
              )}
              <Form.Item name="purpose" label="Purpose" rules={[{ required: true, message: 'Select Purpose' }]}>
                <Select placeholder="Select Purpose" options={['New Account', 'Update customer'].map(value => ({ value, label: value }))} />
              </Form.Item>
              <Form.Item name="priceList" label="Price & Trade Offer" rules={[{ required: true, message: 'Select Price & Trade Offer' }]}>
                <Select placeholder="Select Price & Trade Offer" options={['RPL', 'WPL', 'VPL'].map(value => ({ value, label: value }))} />
              </Form.Item>
              <Form.Item name="paymentTerms" label="Payment Term" rules={[{ required: true, message: 'Select Payment Term' }]}>
                <Select placeholder="Select Payment Term" options={['COD', 'PRE', 'CR03', 'CR14', 'CR15', 'CR30'].map(value => ({ value, label: value }))} />
              </Form.Item>
            </div>
          )}
        </section>

        {isProspect ? (
          <ProspectRegistrationFields
            form={form}
            profilePhoto={profilePhoto}
            onProfilePhotoChange={photo => {
              setProfilePhoto(photo);
              syncDirty(addresses, purchaseItems, attachments, photo);
            }}
            attachments={attachments}
            onAttachmentsChange={files => {
              setAttachments(files);
              syncDirty(addresses, purchaseItems, files, profilePhoto);
            }}
            channelOptions={['General Trade', 'Modern Trade', 'HoReCa', 'Distribution', 'Sport & Fitness']}
            subChannelOptions={subChannelOptions}
            outletOptions={outletOptions}
            regionOptions={regionOptions}
            picOptions={salesOptions}
            sosOptions={['OFL', 'VT', 'MC']}
          />
        ) : (
          <>
            <section className="customer-form-section">
              <h3>Outlet Information</h3>
              <div className="customer-form-grid-3">
                <Form.Item name="channel" label="Channel" rules={[{ required: true, message: 'Select Channel' }]}>
                  <Select placeholder="Select Channel" options={['General Trade', 'Modern Trade', 'HoReCa', 'Distribution', 'Sport & Fitness'].map(value => ({ value, label: value }))} />
                </Form.Item>
                <Form.Item name="subChannel" label="Sub Channel" rules={[{ required: true, message: 'Select Sub Channel' }]}>
                  <Select showSearch placeholder="Select Sub Channel" options={subChannelOptions.map(value => ({ value, label: value }))} />
                </Form.Item>
                <Form.Item name="outletType" label="Outlet Type" rules={[{ required: true, message: 'Select Outlet Type' }]}>
                  <Select showSearch placeholder="Select Outlet Type" options={outletOptions.map(value => ({ value, label: value }))} />
                </Form.Item>
                <Form.Item name="region" label="Region" rules={[{ required: true, message: 'Select Region' }]}>
                  <Select showSearch placeholder="Select Region" options={regionOptions.map(value => ({ value, label: value }))} />
                </Form.Item>
                <Form.Item name="salesperson" label="Sale Executive" rules={[{ required: true, message: 'Select Sale Executive' }]}>
                  <Select showSearch optionFilterProp="label" placeholder="Select Sale Executive" options={salesOptions} />
                </Form.Item>
                {needsSourceSupplier && (
                  <Form.Item name="sourceSupplier" label="Source Supplier">
                    <Select allowClear placeholder="Select Source Supplier" options={supplierOptions} />
                  </Form.Item>
                )}
              </div>
            </section>

            <section className="customer-form-section">
              <h3>Owner &amp; Shop</h3>
              <RegistrationPhotoBlock
                photo={profilePhoto}
                onChange={photo => {
                  setProfilePhoto(photo);
                  syncDirty(addresses, purchaseItems, attachments, photo);
                }}
              />
              <div className="customer-form-grid">
                <Form.Item name="name" label="Business Name (EN)" rules={[{ required: true, whitespace: true, message: 'Enter Business Name (EN)' }]}>
                  <Input placeholder="Enter Business Name (EN)" />
                </Form.Item>
                <Form.Item name="alternate" label="Business Name (KH)" rules={[{ required: true, whitespace: true, message: 'Enter Business Name (KH)' }]}>
                  <Input placeholder="Enter Business Name (KH)" />
                </Form.Item>
                <Form.Item name="ownerName" label="Owner Name (EN)" rules={[{ required: true, whitespace: true, message: 'Enter Owner Name (EN)' }]}>
                  <Input placeholder="Enter Owner Name (EN)" />
                </Form.Item>
                <Form.Item name="ownerNameKh" label="Owner Name (KH)" rules={[{ required: true, whitespace: true, message: 'Enter Owner Name (KH)' }]}>
                  <Input placeholder="Enter Owner Name (KH)" />
                </Form.Item>
                <Form.Item name="contactName" label="Purchase Name (EN)" rules={[{ required: true, whitespace: true, message: 'Enter Purchase Name (EN)' }]}>
                  <Input placeholder="Enter Purchase Name (EN)" />
                </Form.Item>
                <Form.Item name="contactNameKh" label="Purchase Name (KH)" rules={[{ required: true, whitespace: true, message: 'Enter Purchase Name (KH)' }]}>
                  <Input placeholder="Enter Purchase Name (KH)" />
                </Form.Item>
                <Form.Item name="ownerPhone" label="Owner Phone" rules={[{ required: true, whitespace: true, message: 'Enter Owner Phone' }]}>
                  <PhoneInput placeholder="Enter Owner Phone" />
                </Form.Item>
                <Form.Item name="contactPhone" label="Purchase Phone" rules={[{ required: true, whitespace: true, message: 'Enter Purchase Phone' }]}>
                  <PhoneInput placeholder="Enter Purchase Phone" />
                </Form.Item>
              </div>
            </section>

            {!isCodeL && renderAddressSection('Billing', 'Billing Address')}
            {renderAddressSection('Shipping', 'Shipping Address')}

            <section className="customer-form-section">
              <h3>Purchasing Performance</h3>
              <div className="customer-form-table-wrap">
                <Table
                  rowKey={(_, index) => String(index)}
                  size="small"
                  pagination={false}
                  scroll={{ x: 520 }}
                  dataSource={purchaseItems}
                  locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No purchasing items added yet" /> }}
                  columns={[
                    { title: 'Category', dataIndex: 'category', width: 95 },
                    { title: 'Item', dataIndex: 'item' },
                    { title: 'Monthly (Qty)', dataIndex: 'monthly', width: 110, align: 'right', render: value => Number(value).toLocaleString('en-US') },
                    { title: 'Min / Delivery', dataIndex: 'minimum', width: 110, align: 'right', render: value => Number(value).toLocaleString('en-US') },
                    {
                      title: 'Actions',
                      key: 'actions',
                      width: 80,
                      render: (_, __, index) => (
                        <div className="picking-actions">
                          <Button type="text" icon={<EditOutlined />} aria-label="Edit item" onClick={() => openPurchaseModal(index)} />
                          <Popconfirm
                            title="Remove this item?"
                            onConfirm={() => {
                              const next = purchaseItems.filter((_, idx) => idx !== index);
                              setPurchaseItems(next);
                              syncDirty(addresses, next, attachments);
                            }}
                          >
                            <Button type="text" danger icon={<DeleteOutlined />} aria-label="Remove item" />
                          </Popconfirm>
                        </div>
                      ),
                    },
                  ]}
                />
                <Button block type="dashed" icon={<PlusOutlined />} className="customer-form-add-row" onClick={() => openPurchaseModal(null)}>
                  Add Purchasing Item
                </Button>
              </div>
            </section>

            <section className="customer-form-section">
              <h3>Frequency &amp; Remarks</h3>
              <div className="customer-form-grid-3">
                <Form.Item name="frequency" label="Frequency of Purchase" rules={[{ required: true, message: 'Select Frequency of Purchase' }]}>
                  <Select placeholder="Select Frequency of Purchase" options={['1 time/month', '2 times/month', 'Weekly', 'Bi-weekly', 'Monthly'].map(value => ({ value, label: value }))} />
                </Form.Item>
              </div>
              <Form.Item name="remarks" label="Remarks">
                <Input.TextArea autoSize={{ minRows: 3, maxRows: 6 }} maxLength={500} placeholder="Enter Remarks" />
              </Form.Item>
            </section>

            <RegistrationAttachmentsSection
              attachments={attachments}
              className={isCodeL ? 'customer-form-span-full' : ''}
              onChange={files => {
                setAttachments(files);
                syncDirty(addresses, purchaseItems, files, profilePhoto);
              }}
            />
          </>
        )}
        </div>

        <div className="customer-create-footer">
          <Button onClick={handleAutoFill}>Auto Fill</Button>
          <Button onClick={onCancel}>Close</Button>
          <Button onClick={() => buildAndCreate('Draft')}>Save Draft</Button>
          <Button type="primary" onClick={() => void handleSubmit()}>{isProspect ? 'Create Prospect' : 'Submit'}</Button>
        </div>
      </Form>

      <MasterAddressModal
        open={addressModalOpen}
        title={editingAddressIndex !== null ? 'Edit address' : 'Add address'}
        initialValue={addressModalInitial}
        onCancel={() => setAddressModalOpen(false)}
        onSave={handleSaveAddress}
      />

      <Modal
        title={editingPurchaseIndex !== null ? 'Edit Purchasing Item' : 'New Purchasing Item'}
        open={purchaseModalOpen}
        onCancel={() => setPurchaseModalOpen(false)}
        onOk={() => void savePurchaseItem()}
        okText="Save Item"
        width={520}
        destroyOnClose
      >
        <Form form={purchaseForm} layout="vertical">
          <Form.Item name="category" label="Category" rules={[{ required: true, whitespace: true, message: 'Enter category' }]}>
            <Select options={['Vital', 'Mee Chiet', 'OM'].map(value => ({ value, label: value }))} />
          </Form.Item>
          <Form.Item name="item" label="Item" rules={[{ required: true, whitespace: true, message: 'Enter item name' }]}>
            <Input placeholder="e.g. EC: Vital 1.5L" />
          </Form.Item>
          <div className="customer-form-grid">
            <Form.Item name="monthly" label="Monthly Purchase (Quantity)" rules={[{ required: true, message: 'Enter monthly quantity' }]}>
              <InputNumber min={1} precision={0} />
            </Form.Item>
            <Form.Item name="minimum" label="Minimum Expectation per Delivery (Quantity)" rules={[{ required: true, message: 'Enter minimum quantity' }]}>
              <InputNumber min={1} precision={0} />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </section>
  );
}
