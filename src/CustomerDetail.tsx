import { Fragment, useState, type ReactNode } from 'react';
import { Button, Descriptions, Drawer, Form, Input, Typography, Tag, Table, Empty, Modal, Alert, Tooltip, message, Segmented } from 'antd';
import { BankOutlined, ReloadOutlined, SyncOutlined, ClockCircleOutlined, EditOutlined, FileTextOutlined, PaperClipOutlined, PictureOutlined, RiseOutlined, UserOutlined } from '@ant-design/icons';
import { RecordDetailHeader, RecordInformationCard } from './components/RecordDetail';
import { ActivityLog, type ActivityEntry } from './components/ActivityLog';
import CustomerPhotos from './components/CustomerPhotos';
import CustomerAttachments from './components/CustomerAttachments';
import CustomerPosm from './components/CustomerPosm';
import CustomerSpaceReserve from './components/CustomerSpaceReserve';
import CustomerAddresses from './components/CustomerAddresses';
import { formatCustomerPhone } from './components/PhoneInput';
import type { Customer } from './Customers';

export default function CustomerDetail({ customer, customers, onSave, additionalDetails, attachmentDetails, detailConfig }: { customer: Customer; customers: Customer[]; onSave: (customer: Customer) => void; additionalDetails?: ReactNode; attachmentDetails?: ReactNode; detailConfig?: {tabs:{key:string;label:string;icon?:ReactNode}[]; hideActions?:boolean} }) {
 const [tab,setTab]=useState('details');
 const emptySection=(title:string,columns:string[],description:string)=><RecordInformationCard title={title}><Table size="small" pagination={false} scroll={{x:700}} dataSource={[]} columns={columns.map(label=>({title:label,key:label}))} locale={{emptyText:<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={description}/>}}/></RecordInformationCard>;
 const [editing,setEditing]=useState(false);
 const [promoting,setPromoting]=useState(false);
 const [salesView,setSalesView]=useState('terms');
 const [merchandisingView,setMerchandisingView]=useState('posm');
 const [visitsView,setVisitsView]=useState('plan');
 const [form]=Form.useForm();
 const value=(field:string)=>field==='Payment Terms'?customer.fields['Payment Terms']??customer.fields['Payment Term']:customer.fields[field];
 const renderPhones=(raw:unknown)=>{
  const phones=String(raw||'')
   .split(/[,;/]+/)
   .map(phone=>phone.trim())
   .filter((phone,index,list)=>phone&&list.indexOf(phone)===index);
  return phones.length?<span className="customer-phone-list">{phones.map((phone,i)=><Fragment key={phone}>{i>0&&<span className="customer-phone-separator" aria-hidden="true">/</span>}<a href={`tel:${phone.replace(/[^+\d]/g,'')}`}>{formatCustomerPhone(phone)}</a></Fragment>)}</span>:'—';
 };
 const show=(field:string)=>{
  const v=value(field) as string|number|boolean|undefined;
  if(v===''||v==null)return '—';
  if(field==='Opening Date'||field==='Closed Date')return String(v).replace(/^(\d{2}-[A-Za-z]{3}-)\d{2}(\d{2})$/,'$1$2');
  if((field==='Credit Limit'||field==='Commitment Limit')&&typeof v==='number')return v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  if(typeof v==='boolean')return v?'Yes':'No';
  return v;
 };
 const fieldLabels:Record<string,string>={'Effective Discount Groups':'Discount Groups','Allow Partial Delivery of Sales Order':'Partial Delivery (Order)','Allow Partial Delivery per Row':'Partial Delivery (Item)','Endorsable Checks from This BP':'Endorsable Checks'};
 const card=(title:string,fields:string[],className?:string)=><RecordInformationCard title={title}><Descriptions className={className} layout="horizontal" column={{xs:1,sm:2,lg:3}} items={fields.map(field=>({key:field,label:fieldLabels[field]||field,children:show(field)}))}/></RecordInformationCard>;
 const activity=customer.activity||[];
 return <div className="picking-page picking-detail customer-detail">
  <RecordDetailHeader identityLabel="Business information" referenceLabel="Customer ID" titleLabel="Business Name (English)" subtitleLabel="Business Name (Khmer)" title={customer.name} subtitle={customer.alternate} reference={<Typography.Text copyable={{text:customer.id}}>{customer.id}</Typography.Text>} icon={<UserOutlined/>} status={{text:customer.status,tone:customer.status==='Active'?'success':'default'}} actions={detailConfig?.hideActions?undefined:<><Button type="primary" icon={<EditOutlined/>} onClick={()=>{form.setFieldsValue({name:customer.name,alternate:customer.alternate,contact:value('Contact Name'),phone:value('Phone1')});setEditing(true)}}>Edit</Button><Button icon={<RiseOutlined/>} onClick={()=>setPromoting(true)}>Promote Customer</Button></>} tabs={detailConfig?.tabs||[{key:'details',label:'Details',icon:<FileTextOutlined/>},{key:'addresses',label:`Address (${customer.addresses.length})`},{key:'sales',label:'Sales Terms'},{key:'assignment',label:'Sales Assignment'},{key:'merchandising',label:'Agreement'},{key:'visits',label:'Visits'},{key:'photos',label:`Photos (${customer.photos?.length||0})`,icon:<PictureOutlined/>},{key:'attachments',label:`Attachments (${customer.attachments?.length||0})`,icon:<PaperClipOutlined/>},{key:'activity',label:`Activity Log (${activity.length})`,icon:<ClockCircleOutlined/>}]} activeTab={tab} onTabChange={setTab}/>
  {tab==='details'&&<>
   <div className="customer-owner-information"><RecordInformationCard title="Owner information">
    <Descriptions layout="horizontal" column={{xs:1,sm:2,lg:3}} items={[
     {key:'ownerName',label:'Owner Name',children:show('Owner Name')},
     {key:'contactName',label:'Contact Name',children:show('Contact Name')},
     {key:'contactNameKh',label:'Contact Name (KH)',children:show('Contact Name (KH)')},
     {key:'ownerNameKh',label:'Owner Name (KH)',children:show('Owner Name (KH)')},
     {key:'contactPhone',label:'Phone',children:renderPhones(value('Phone1'))},
     {key:'contactKhPhone',label:'Phone',children:renderPhones(value('Phone2'))},
    ]}/>
   </RecordInformationCard></div>
   <div className="customer-outlet-information"><RecordInformationCard title="Outlet information">
    <Descriptions layout="horizontal" column={{xs:1,sm:2,lg:3}} items={[
     {key:'customerType',label:'Customer Type',children:customer.type||show('Customer Type')},
     {key:'outletType',label:'Outlet Type',children:show('Outlet Type')},
     {key:'openDate',label:'Created Date',children:show('Opening Date')},
     {key:'territory',label:'Territory',children:show('Territory')},
     {key:'subChannel',label:'Sub Channel',children:show('Sub Channel')},
     {key:'createdBy',label:'Created by',children:show('Created by')},
     {key:'region',label:'Region',children:show('Region')},
     {key:'mainChannel',label:'Main Channel',children:show('Main Channel')},
     {key:'closedDate',label:'Closed Date',children:show('Closed Date')},
    ]}/>
   </RecordInformationCard></div>
   {additionalDetails}
  </>}
  {detailConfig&&tab==='request'&&additionalDetails}
  {detailConfig&&tab==='purchasing'&&<RecordInformationCard title="Purchase expectations"><Descriptions className="customer-purchase-information" column={{xs:1,sm:2}} items={[{key:'frequency',label:'Purchase Frequency',children:show('Frequency of Purchase')},{key:'remarks',label:'Remarks',children:show('Remarks')}]}/></RecordInformationCard>}
  {detailConfig&&tab==='documents'&&additionalDetails}
  {tab==='sales'&&<div className="customer-group-navigation no-print"><Segmented aria-label="Sales terms sections" value={salesView} onChange={setSalesView} options={[{value:'terms',label:'Credit & Payment Terms'},{value:'bank',label:'Bank Accounts'}]}/></div>}
  {tab==='merchandising'&&<div className="customer-group-navigation no-print"><Segmented aria-label="Agreement sections" value={merchandisingView} onChange={setMerchandisingView} options={[{value:'posm',label:'POSM'},{value:'space',label:'Space Reserve'}]}/></div>}
  {tab==='visits'&&<div className="customer-group-navigation no-print"><Segmented aria-label="Visit sections" value={visitsView} onChange={setVisitsView} options={[{value:'plan',label:'Planned Visits'},{value:'schedule',label:'Recurring Schedule'}]}/></div>}
  {tab==='assignment'&&<RecordInformationCard title="Sales Assignment"><Descriptions layout="horizontal" column={{xs:1,sm:2,lg:3}} items={[
    {key:'salesperson',label:'Salesperson',children:['Salesperson Code','Salesperson Name'].map(field=>value(field)).filter(v=>v!==''&&v!=null).join(' · ')||'—'},
    {key:'section',label:'Sales section',children:show('Section')},
    {key:'subsection',label:'Sub-section',children:show('Sub-Section')},
    {key:'brands',label:'Selling brands',children:show('Selling Brand')},
   ]}/></RecordInformationCard>}
  {tab==='assignment'&&<RecordInformationCard title="Supply sources"><Table size="small" rowKey="brand" pagination={false} scroll={{x:600}} dataSource={['VT','MC'].map(brand=>({brand,id:value(`${brand} Supplier ID`)||'—',name:value(`${brand} Supplier Name`)||'—',status:value(`SO Status ${brand}`)||'—'}))} columns={[{title:'Brand',dataIndex:'brand'},{title:'Supplier ID',dataIndex:'id'},{title:'Supplier Name',dataIndex:'name'},{title:'Sales Order Status',dataIndex:'status',render:status=><Tag color={status==='Active'?'green':'default'}>{status}</Tag>}]}/></RecordInformationCard>}
  {tab==='sales'&&salesView==='terms'&&<>
   {card('Credit & Payment Terms',['Payment Terms','Price List','Credit Limit','Commitment Limit','Effective Discount Groups','Effective Price'],'customer-credit-terms')}
   {card('Delivery & Check Settings',['Allow Partial Delivery of Sales Order','Allow Partial Delivery per Row','Endorsable Checks from This BP'],'customer-delivery-settings')}
   <RecordInformationCard title="Tax Information"><Descriptions className="customer-tax-information" layout="horizontal" column={{xs:1,sm:2,lg:3}} items={[{key:'vat',label:'VAT / Tax No',children:show('VAT')}]}/></RecordInformationCard>
  </>}
  {tab==='merchandising'&&merchandisingView==='posm'&&<CustomerPosm customer={customer} onSave={onSave}/>}
  {tab==='merchandising'&&merchandisingView==='space'&&<CustomerSpaceReserve customer={customer} onSave={onSave}/>}
  {tab==='visits'&&visitsView==='schedule'&&emptySection('Recurring visit schedule',['Salesperson','Day','Frequency','Time window','Effective from'],'No recurring visit schedule supplied for this customer.')}
  {tab==='visits'&&visitsView==='plan'&&emptySection('Planned visits',['Visit date','Assigned to','Purpose','Status','Outcome'],'No planned visits supplied for this customer.')}
  {tab==='sales'&&salesView==='bank'&&<RecordInformationCard title={<span className="customer-bank-title"><BankOutlined/> Customer Bank Accounts <span className="customer-bank-count">(0)</span></span>} actions={<><Tooltip title="Requires a connected bank account service"><Button type="primary" icon={<SyncOutlined/>} disabled>Sync Bank Accounts</Button></Tooltip><Button icon={<ReloadOutlined/>} onClick={()=>message.info('No bank accounts are available in this demo dataset.')}>Refresh</Button></>}><Table rowKey="id" size="small" scroll={{x:800}} pagination={false} dataSource={[]} columns={[{title:'Bank',dataIndex:'bank',width:140},{title:'Account Number',dataIndex:'number',width:190},{title:'Account Name',dataIndex:'name'},{title:'Source',dataIndex:'source',width:120},{title:'Status',dataIndex:'status',width:120}]} locale={{emptyText:<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No active bank accounts for this customer"/>}}/></RecordInformationCard>}
  {tab==='addresses'&&<CustomerAddresses customer={customer} customers={customers}/>}
  {tab==='photos'&&<CustomerPhotos customer={customer} onSave={onSave}/>}
  {tab==='attachments'&&<>{attachmentDetails}<CustomerAttachments customer={customer} onSave={onSave}/></>}
  {tab==='activity'&&<ActivityLog entries={activity}/>}
  <Modal title="Promote Customer" open={promoting} onCancel={()=>setPromoting(false)} footer={<Button onClick={()=>setPromoting(false)}>Close</Button>}>
   <Descriptions column={1} items={[{key:'customer',label:'Customer',children:customer.name},{key:'code',label:'Customer code',children:customer.id},{key:'type',label:'Current type',children:customer.type}]}/>
   <Alert type="info" showIcon message="Promotion is not configured" description="Promotion criteria and target customer type have not been defined for this demo. No customer data will be changed."/>
  </Modal>
  <Drawer title="Edit" open={editing} onClose={()=>setEditing(false)} width={480} extra={<Button type="primary" onClick={()=>form.submit()}>Save changes</Button>}><p className="customer-data-note">Changes apply to this demo session.</p><Form form={form} layout="vertical" onFinish={values=>{
   const entry:ActivityEntry={action:'Customer updated',at:new Date().toISOString(),by:'Admin Admin',description:'Updated customer name or contact information in the demo.'};
   onSave({...customer,name:values.name.trim(),alternate:values.alternate?.trim()||'',fields:{...customer.fields,'Business Name':values.name.trim(),'Business Name (KH)':values.alternate?.trim()||'','Contact Name':values.contact?.trim()||'','Phone1':values.phone?.trim()||''},activity:[...activity,entry]});setEditing(false);
  }}><Form.Item name="name" label="Business name" rules={[{required:true,whitespace:true,message:'Enter a business name'}]}><Input/></Form.Item><Form.Item name="alternate" label="Business name (KH)"><Input/></Form.Item><Form.Item name="contact" label="Contact name"><Input/></Form.Item><Form.Item name="phone" label="Phone"><Input type="tel"/></Form.Item></Form></Drawer>
 </div>;
}
