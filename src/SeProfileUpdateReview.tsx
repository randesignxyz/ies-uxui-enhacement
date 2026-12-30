import { Descriptions, Image, Table } from 'antd';
import type { SeProfileRequest } from './se-registration-requests.mjs';
import { RecordInformationCard, MissingValue } from './components/RecordDetail';
import { formatDate } from './components/ActivityLog';

const labels: Record<string, string> = {
 phone: 'Phone', ownerEnglish: 'Owner name (English)', ownerKhmer: 'Owner name (Khmer)', image: 'Shop photo',
 address: 'Shipping address', latitude: 'Latitude', longitude: 'Longitude', addressLabel: 'Address name',
 addressProvince: 'Province', addressDistrict: 'District', addressCommune: 'Commune', addressVillage: 'Village',
 addressHouse: 'House number', addressStreetNo: 'Street number', addressStreetName: 'Street name',
};
function value(field: string, text?: string) {
 if (!text) return <MissingValue/>;
 if (field === 'image' || field.startsWith('addressPhoto:')) return <Image src={text} alt="Customer update photo" width={72} height={72} style={{ objectFit: 'cover', borderRadius: 8 }}/>;
 return text;
}
export default function SeProfileUpdateReview({ request }: { request: SeProfileRequest }) {
 const adjusted = request.appliedChanges && JSON.stringify(request.appliedChanges) !== JSON.stringify(request.changes);
 return <RecordInformationCard title="Requested changes">
  <Descriptions className="customer-se-update-information" column={{ xs: 1, md: 2 }} items={[
   { key: 'reason', label: 'Reason', children: request.reason || <MissingValue/> },
   { key: 'address', label: 'Shipping address', children: request.shippingAddressLabel || <MissingValue/> },
   ...(request.reviewedAt ? [
    { key: 'reviewed', label: 'Reviewed', children: `${formatDate(request.reviewedAt)} · ${request.reviewedBy || 'Admin'}` },
    { key: 'reviewReason', label: 'Review reason', children: request.reviewReason || <MissingValue/> },
   ] : []),
  ]}/>
  <Table size="small" pagination={false} rowKey="field" scroll={{ x: 650 }} dataSource={Object.keys(request.changes).map(field => ({ field }))} columns={[
   { title: 'Field', dataIndex: 'field', render: field => labels[field] || (field.startsWith('addressPhoto:') ? 'Address photo' : field) },
   { title: 'Before submission', dataIndex: 'field', render: field => value(field, request.previous[field]) },
   { title: 'Requested', dataIndex: 'field', render: field => value(field, request.changes[field]) },
   ...(adjusted ? [{ title: 'Approved value', dataIndex: 'field', render: (field: string) => value(field, request.appliedChanges?.[field]) }] : []),
  ]}/>
 </RecordInformationCard>;
}
