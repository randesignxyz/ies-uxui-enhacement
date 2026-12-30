import type { ReactNode } from 'react';
import { Descriptions, Empty, Table } from 'antd';
import type { Customer } from './Customers';
import { RecordInformationCard, MissingValue } from './components/RecordDetail';
import CustomerDetail from './CustomerDetail';
import CustomerDocumentRequirements from './components/CustomerDocumentRequirements';
import RegistrationRequestInformation from './components/RegistrationRequestInformation';
import './customer-list-2-detail.css';
import { customerPurchaseExpectations } from './data/customerList2';

export default function CustomerList2Detail({customer,customers,onSave,registrationMode=false,requestDetails,detailActions}:{customer:Customer;customers:Customer[];onSave:(customer:Customer)=>void;registrationMode?:boolean;requestDetails?:ReactNode;detailActions?:ReactNode}) {
 const show=(key:string)=>customer.fields[key]==null||customer.fields[key]===''?<MissingValue/>:customer.fields[key];
 const requestId=String(customer.fields['Source Form No']||'');
 const status=String(customer.fields['Process Status']||customer.fields['Request Status']||'—');

 return <CustomerDetail customer={customer} customers={customers} onSave={onSave} attachmentDetails={<div className="customer-list-2-detail"><CustomerDocumentRequirements customer={customer} onSave={onSave}/></div>} generalSummary={registrationMode?<div className="customer-list-2-detail"><RegistrationRequestInformation customer={customer}/>{requestDetails}</div>:undefined} detailConfig={registrationMode?{hideActions:true,actions:detailActions,reference:requestId,referenceLabel:'Request ID',status:{text:status,tone:status==='Completed'||status==='Approved'?'success':status==='Rejected'?'error':'processing'}}:undefined} additionalDetails={<div className="customer-list-2-detail">
   <RecordInformationCard title="Purchase expectations">
    <Table className="customer-purchase-table" rowKey={(_,index)=>String(index)} size="small" pagination={false} scroll={{x:700}} dataSource={customer.purchaseExpectations||customerPurchaseExpectations[String(customer.fields['Source Form No'])]||[]} locale={{emptyText:<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No purchase expectations supplied"/>}} columns={[
     {title:'Category',dataIndex:'category',width:120},
     {title:'Item',dataIndex:'item'},
     {title:'Monthly Qty',dataIndex:'monthly',width:140,align:'right',render:(quantity:number|null|undefined)=>quantity==null?<MissingValue/>:quantity.toLocaleString('en-US')},
     {title:'Minimum Qty / Delivery',dataIndex:'minimum',width:180,align:'right',render:(quantity:number|null|undefined)=>quantity==null?<MissingValue/>:quantity.toLocaleString('en-US')},
    ]}/>
    <Descriptions className="customer-purchase-information" layout="horizontal" column={{xs:1,sm:1,md:2}} items={[{key:'frequency',label:'Purchase Frequency',children:show('Frequency of Purchase')},{key:'remarks',label:'Remarks',children:show('Remarks')}]}/>
   </RecordInformationCard>

 </div>}/>;
}
