import type { ReactNode } from 'react';
import { Empty, Timeline } from 'antd';
import { CalendarOutlined, UserOutlined, FileTextOutlined } from '@ant-design/icons';
import './activity-log.css';
import { RegistrationLink } from '../registrationNavigation';

export type ActivityEntry = { action: string; at: string; by: string; description?: string; relatedRecord?: {module:'customer-registration';id:string} };

export function formatDate(value: string) {
  const dateOnly=/^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly?`${value}T00:00:00+07:00`:value);
  if (Number.isNaN(date.getTime())) return '—';
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Phnom_Penh', day: '2-digit', month: 'short', year: 'numeric' }).format(date).replace(/ /g, '-');
  if(dateOnly)return day;
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Phnom_Penh', hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
  return `${day} ${time}`;
}

/** Shared IES activity timeline; callers supply entries in chronological order. */
export function ActivityLog({ entries, note, renderAction, actionPlacement = 'description' }: { actionPlacement?: 'action' | 'description'; entries: ActivityEntry[]; note?: string; renderAction?: (entry: ActivityEntry) => ReactNode }) {
  return <section className="record-activity-card no-print">
    {entries.length ? <Timeline items={[...entries].reverse().map(entry => ({
      color: '#b39b00',
      children: <div className="record-activity-row">
        <div className="record-activity-action"><strong>{entry.action}</strong>{actionPlacement==='action'&&renderAction?.(entry)}</div>
        <span className="record-activity-meta"><CalendarOutlined/><time dateTime={entry.at}>{formatDate(entry.at)}</time></span>
        <span className="record-activity-meta"><UserOutlined/><span>By: <strong>{entry.by}</strong></span></span>
        <span className="record-activity-meta"><FileTextOutlined/><span>{entry.description?.startsWith('Remark: ')?<><span className="activity-remark-label">Remark: </span><span className="activity-remark-value">{entry.description.slice(8)}</span></>:entry.description || '—'}{actionPlacement==='description'&&renderAction?.(entry)}{entry.relatedRecord?.module==='customer-registration'&&<RegistrationLink requestId={entry.relatedRecord.id}/>}</span></span>
      </div>
    }))}/> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No activity recorded yet"/>}
    {note && <p className="record-activity-note">{note}</p>}
  </section>;
}
