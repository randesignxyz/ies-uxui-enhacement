import { Card, Divider } from 'antd';
import { ApartmentOutlined, AuditOutlined, BellOutlined, CalendarOutlined, ContactsOutlined, DatabaseOutlined, DownOutlined, EnvironmentOutlined, FileDoneOutlined, FileTextOutlined, NodeIndexOutlined, ScheduleOutlined, SettingOutlined, ShareAltOutlined, ShopOutlined, SolutionOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import './crm.css';

export const crmTools = [
  { name: 'Contact', description: 'Contact Management', icon: ContactsOutlined },
  { name: 'Contract', description: 'Contract List', icon: FileDoneOutlined, expandable: true },
  { name: 'Customer', description: 'Customer List', icon: UserOutlined, expandable: true },
  { name: 'Visit Plan', description: 'Plan to visit customer', icon: NodeIndexOutlined },
  { name: 'Visit Schedule', description: 'Schedule to visit customer', icon: CalendarOutlined, expandable: true },
  { name: 'Notification', description: 'Notification Management', icon: BellOutlined },
  { name: 'Gratis Settlement', description: 'Gratis List', icon: ScheduleOutlined, expandable: true },
  { name: 'Gratis Configuration', description: 'Gratis Configuration List', icon: SettingOutlined },
  { name: 'Terms', description: 'Terms List', icon: FileTextOutlined, expandable: true },
  { name: 'Sales Organization Hierarchy', description: 'Filter records by sales organization hierarchy.', icon: ApartmentOutlined },
  { name: 'Register Customer', description: 'Customer registration requests', icon: SolutionOutlined, expandable: true },
  { name: 'Shipping Address', description: 'Specify the delivery address for shipments.', icon: TeamOutlined },
  { name: 'Share Customer', description: 'Original owner of the shared customer record.', icon: ShareAltOutlined },
  { name: 'Verified Location', description: 'Location has been checked and confirmed for accuracy', icon: AuditOutlined },
  { name: 'Request Address Update', description: 'Residential address street, city, and postal code', icon: EnvironmentOutlined },
  { name: 'Partner Store Suggestion', description: 'Partner Store Suggestion List', icon: ShopOutlined },
  { name: 'Location', description: 'Location', icon: EnvironmentOutlined, master: true },
  { name: 'Master Data', description: 'Master Data', icon: DatabaseOutlined, master: true },
];

export default function CrmMenu({ onOpen }: { onOpen: (name: string) => void }) {
  const renderCards = (master: boolean) => <div className="crm-grid">
    {crmTools.filter(tool => Boolean(tool.master) === master).map(tool => <Card key={tool.name} className="crm-card" styles={{ body: { padding: 0 } }}>
      <button className="crm-card-button" onClick={() => onOpen(tool.name)}>
        <span className="crm-icon" aria-hidden="true"><tool.icon /></span>
        <span className="crm-card-copy">
          <span className="crm-title">{tool.name}{tool.expandable && <DownOutlined aria-hidden="true" />}</span>
          <span className="crm-description">{tool.description}</span>
        </span>
      </button>
    </Card>)}
  </div>;

  return <main className="legacy-main crm-main" aria-label="CRM modules">
    {renderCards(false)}
    <Divider orientation="left" className="crm-divider">Master Data</Divider>
    {renderCards(true)}
  </main>;
}
