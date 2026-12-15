import { Descriptions, Table, Tag } from 'antd';
import type { Customer } from './Customers';
import { RecordInformationCard } from './components/RecordDetail';
import CustomerDetail from './CustomerDetail';
import CustomerDocumentRequirements from './components/CustomerDocumentRequirements';
import { formatCustomerPhone } from './components/PhoneInput';
import './customer-list-2-detail.css';
import { customerPurchaseExpectations } from './data/customerList2';

export default function CustomerList2Detail({customer,customers,onSave}:{customer:Customer;customers:Customer[];onSave:(customer:Customer)=>void}) {
 const show=(key:string)=>customer.fields[key]||'—';
 const requestValue=(key:string)=>String(customer.fields[key]??'').trim();
 const processStatus=requestValue('Process Status');
 const processColor:Record<string,string>={completed:'success',approved:'success',pending:'warning','in progress':'processing',rejected:'error'};
 const requesterPhone=requestValue('Requester Phone');
 const requesterEmail=requestValue('Requester Email');
 const requesterRaw=requestValue('Requester Name')||requestValue('Requested By');
 const legacyRequester=requesterRaw.match(/^(\d+)\s+(.+?)\s+-\s+([^,]+),\s*(.+)$/);
 const requesterName=legacyRequester?.[2]||requesterRaw;
 const requesterId=requestValue('Requester Code')||legacyRequester?.[1]||'—';
 const requesterPosition=requestValue('Requester Job Title')||legacyRequester?.[3]||'—';
 const requesterFunction=requestValue('Requester Department')||legacyRequester?.[4]||'—';
 const card=(title:string,fields:[string,string][])=> <RecordInformationCard title={title}><Descriptions layout="horizontal" column={{xs:1,sm:2,lg:3}} items={fields.map(([label,key])=>({key,label,children:show(key)}))}/></RecordInformationCard>;

 return <CustomerDetail customer={customer} customers={customers} onSave={onSave} attachmentDetails={<div className="customer-list-2-detail"><CustomerDocumentRequirements customer={customer} onSave={onSave}/></div>} additionalDetails={<div className="customer-list-2-detail">
   <RecordInformationCard title="Request information"><div className="customer-request-grid">
    <Descriptions layout="horizontal" column={1} items={[
     {key:'requested',label:'Requested By',children:requesterName||'—'},
     {key:'requesterCode',label:'ID',children:requesterId},
     {key:'phone',label:'Phone',children:requesterPhone?<a aria-label={`Call requester at ${requesterPhone}`} href={`tel:${requesterPhone.replace(/[^+\d]/g,'')}`}>{formatCustomerPhone(requesterPhone)}</a>:'—'},
     {key:'email',label:'Email',children:requesterEmail?<a aria-label={`Email requester at ${requesterEmail}`} href={`mailto:${requesterEmail}`}>{requesterEmail}</a>:'—'},
    ]}/>
    <Descriptions layout="horizontal" column={1} items={[
     {key:'jobTitle',label:'Position',children:requesterPosition},
     {key:'department',label:'Function',children:requesterFunction},
     {key:'org',label:'Org Info',children:requestValue('Org Info')||'—'},
    ]}/>
    <Descriptions layout="horizontal" column={1} items={[
     {key:'form',label:'Form No',children:show('Source Form No')},
     {key:'purpose',label:'Purpose',children:show('Purpose')},
     {key:'process',label:'Process Status',children:processStatus?<Tag color={processColor[processStatus.toLowerCase()]||'default'}>{processStatus}</Tag>:'—'},
    ]}/>
   </div></RecordInformationCard>
   {card('Registration information',[['Form No','Source Form No'],['ID Card','ID Card'],['VAT Invoice','VAT Invoice']])}
   <RecordInformationCard title="Purchasing performance"><Table rowKey={(_,index)=>String(index)} size="small" pagination={false} scroll={{x:700}} dataSource={customerPurchaseExpectations[String(customer.fields['Source Form No'])]||[]} columns={[{title:'Category',dataIndex:'category'},{title:'Item',dataIndex:'item'},{title:'Monthly Purchase (Quantity)',dataIndex:'monthly'},{title:'Minimum Expectation per Delivery (Quantity)',dataIndex:'minimum'}]}/><Descriptions className="customer-purchase-information" column={{xs:1,sm:2}} items={[{key:'frequency',label:'Purchase Frequency',children:show('Frequency of Purchase')},{key:'remarks',label:'Remarks',children:show('Remarks')}]}/></RecordInformationCard>

 </div>}/>;
}
