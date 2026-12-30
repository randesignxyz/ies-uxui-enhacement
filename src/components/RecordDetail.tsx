import type { ReactNode } from 'react';
import { Badge } from 'antd';
import type { BadgeProps } from 'antd';
import './record-detail.css';

type DetailTab = { key: string; label: ReactNode; icon?: ReactNode };
type RecordDetailHeaderProps = {
  title: ReactNode;
  identityLabel?: ReactNode;
  titleLabel?: ReactNode;
  subtitleLabel?: ReactNode;
  reference: ReactNode;
  referenceLabel?: ReactNode;
  subtitle?: ReactNode;
  icon: ReactNode;
  status: { text: string; tone: BadgeProps['status'] };
  actions?: ReactNode;
  extra?: ReactNode;
  tabs: DetailTab[];
  activeTab: string;
  onTabChange: (key: string) => void;
};

/** Shared IES read-only record header with status, actions and section tabs. */
export function RecordDetailHeader({ title, identityLabel, titleLabel, subtitleLabel, subtitle, reference, referenceLabel, icon, status, actions, extra, tabs, activeTab, onTabChange }: RecordDetailHeaderProps) {
  const inlineStatus = Boolean(referenceLabel && titleLabel && subtitleLabel);
  return <section className="picking-detail-header">
    <div className="picking-detail-summary">
      <div className="picking-detail-icon">{icon}</div>
      <div className="picking-detail-identity">
        {identityLabel && <div className="record-detail-identity-label">{identityLabel}</div>}
        {titleLabel && subtitleLabel ? <div className={`record-detail-business-names${referenceLabel ? ' record-detail-business-names-with-id' : ''}${inlineStatus ? ' record-detail-business-names-inline-status' : ''}`}>
          <div><div className="record-detail-name-label">{subtitleLabel}</div><div lang="km" className="record-detail-business-name-kh">{subtitle || '—'}</div></div>
          <div><div className="record-detail-name-label">{titleLabel}</div><h1>{title}</h1></div>
          {referenceLabel && <div><div className="record-detail-name-label">{referenceLabel}</div><div className="record-detail-customer-id">{reference}<Badge status={status.tone} text={status.text}/></div></div>}
        </div> : <>
          {titleLabel && <div className="record-detail-name-label">{titleLabel}</div>}
          <h1>{title}</h1>
          {subtitle && <div className="record-detail-subtitle">{subtitle}</div>}
        </>}
        {!inlineStatus && <div className="picking-detail-reference"><span>{reference}</span><Badge status={status.tone} text={status.text}/></div>}
        {extra}
      </div>
      {actions && <div className="picking-actions no-print">{actions}</div>}
    </div>
    <div className="picking-detail-tabs no-print" role="tablist">
      {tabs.map(tab => <button key={tab.key} role="tab" aria-selected={activeTab === tab.key} className={activeTab === tab.key ? 'active' : ''} onClick={() => onTabChange(tab.key)}>{tab.icon}{tab.label}</button>)}
    </div>
  </section>;
}

/** Titled information card for inline Ant Design Descriptions. */
export function RecordInformationCard({ title, actions, children }: { title: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return <section className="picking-panel picking-information-card"><h2 className={actions ? 'record-information-heading-actions' : undefined}>{title}{actions && <span className="picking-actions no-print">{actions}</span>}</h2>{children}</section>;
}

/** Consistent, subdued placeholder for unavailable read-only information. */
export function MissingValue() {
  return <span className="record-missing-value" aria-label="Not provided">—</span>;
}
