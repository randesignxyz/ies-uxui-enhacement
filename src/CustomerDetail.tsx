import { Fragment, useState, type ReactNode } from 'react';
import { Badge, Button, Descriptions, Drawer, Form, Input, Typography, Table, Empty, Modal, Alert, Segmented } from 'antd';
import { EnvironmentOutlined, SolutionOutlined, ClockCircleOutlined, EditOutlined, FileTextOutlined, PaperClipOutlined, PictureOutlined, RiseOutlined, UserOutlined } from '@ant-design/icons';
import { RecordDetailHeader, RecordInformationCard, MissingValue } from './components/RecordDetail';
import { ActivityLog, type ActivityEntry } from './components/ActivityLog';
import CustomerPhotos from './components/CustomerPhotos';
import CustomerAttachments from './components/CustomerAttachments';
import CustomerAddresses from './components/CustomerAddresses';
import { formatCustomerPhone } from './components/PhoneInput';
import { formatCustomerType, type Customer } from './Customers';
import { RegistrationLink } from './registrationNavigation';

export default function CustomerDetail({ customer, customers, onSave, additionalDetails, attachmentDetails, activityDetails, generalSummary, detailConfig }: { customer: Customer; customers: Customer[]; onSave: (customer: Customer) => void; additionalDetails?: ReactNode; attachmentDetails?: ReactNode; activityDetails?: ReactNode; generalSummary?: ReactNode; detailConfig?: {reference?:string;referenceLabel?:string;status?:{text:string;tone:'success'|'processing'|'default'|'error'|'warning'};tabs?:{key:string;label:string;icon?:ReactNode}[]; hideActions?:boolean; actions?:ReactNode} }) {
 const [tab,setTab]=useState('details');
 const emptySection=(title:string,columns:string[],description:string)=><RecordInformationCard title={title}><Table size="small" pagination={false} scroll={{x:700}} dataSource={[]} columns={columns.map(label=>({title:label,key:label}))} locale={{emptyText:<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={description}/>}}/></RecordInformationCard>;
 const [editing,setEditing]=useState(false);
 const [promoting,setPromoting]=useState(false);
 const [visitsView,setVisitsView]=useState('plan');
 const [form]=Form.useForm();
 const value=(field:string)=>field==='Payment Terms'?customer.fields['Payment Terms']??customer.fields['Payment Term']:customer.fields[field];
 const renderPhones=(raw:unknown)=>{
  const phones=String(raw||'')
   .split(/[,;/]+/)
   .map(phone=>phone.trim())
   .filter((phone,index,list)=>phone&&list.findIndex(candidate=>candidate.replace(/[^+\d]/g,'')===phone.replace(/[^+\d]/g,''))===index);
  return phones.length?<span className="customer-phone-list">{phones.map((phone,i)=><Fragment key={phone}>{i>0&&<span className="customer-phone-separator" aria-hidden="true">/</span>}<a href={`tel:${phone.replace(/[^+\d]/g,'')}`}>{formatCustomerPhone(phone)}</a></Fragment>)}</span>:<MissingValue/>;
 };
 const show=(field:string)=>{
  const v=value(field) as string|number|boolean|undefined;
  if(v===''||v==null)return <MissingValue/>;
  if((field==='VAT'||field==='VAT Invoice')&&String(v).trim()==='0')return <MissingValue/>;
  if(field==='Opening Date'||field==='Closed Date')return String(v).replace(/^(\d{2}-[A-Za-z]{3}-)\d{2}(\d{2})$/,'$1$2');
  if((field==='Credit Limit'||field==='Commitment Limit')&&typeof v==='number')return v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  if(typeof v==='boolean')return v?'Yes':'No';
  return v;
 };
 const canPromote=customer.id.trim().toUpperCase().startsWith('L');
 const rawVat=String(value('VAT')??'').trim();
 const rawVatInvoice=String(value('VAT Invoice')??'').trim();
 const hasVat=Boolean((rawVat&&rawVat!=='0'&&rawVat.toLowerCase()!=='no')||(rawVatInvoice&&rawVatInvoice!=='0'&&rawVatInvoice.toLowerCase()!=='no'));
 const vatDisplay=(rawVat&&rawVat!=='0'&&rawVat.toLowerCase()!=='no'?rawVat:rawVatInvoice)||'';
 const suppliedSources=['VT','MC'].map(brand=>({brand,id:String(value(`${brand} Supplier ID`)??'').trim(),name:String(value(`${brand} Supplier Name`)??'').trim()})).filter(source=>source.id||source.name);
 const sellingBrands=String(value('Selling Brand')||'').split(',').map(brand=>brand.trim()).filter(Boolean);
 const supplySources=suppliedSources.length?suppliedSources:sellingBrands.length?sellingBrands.map(brand=>{const soStatus=String(value(`SO Status ${brand}`)??'').trim();return {brand,id:'',name:soStatus?`${brand} (${soStatus})`:brand}}):/^C\d+$/i.test(customer.id)?[{brand:'OFL',id:`OFL${customer.id.slice(1)}`,name:'OFL'}]:[];
 const activity=customer.activity||[];
 return <div className="picking-page picking-detail customer-detail">
  <RecordDetailHeader referenceLabel={detailConfig?.referenceLabel||'Customer ID'} titleLabel="Business Name (English)" subtitleLabel="Business Name (Khmer)" title={customer.name} subtitle={customer.alternate} reference={<Typography.Text copyable={{text:detailConfig?.reference||customer.id}}>{detailConfig?.reference||customer.id}</Typography.Text>} icon={<UserOutlined/>} status={detailConfig?.status||{text:customer.status,tone:customer.status==='Active'?'success':'default'}} actions={detailConfig?.hideActions?detailConfig.actions:<><Button type="primary" icon={<EditOutlined/>} onClick={()=>{form.setFieldsValue({name:customer.name,alternate:customer.alternate,contact:value('Contact Name'),phone:value('Phone1')});setEditing(true)}}>Edit</Button>{canPromote&&<Button icon={<RiseOutlined/>} onClick={()=>setPromoting(true)}>Promote Customer</Button>}</>} extra={<div className="customer-header-meta"><div className="customer-header-meta-grid">
   <Descriptions layout="horizontal" column={1} items={[
    {key:'paymentTerms',label:'Payment Terms',children:show('Payment Terms')},
    {key:'creditLimit',label:'Credit Limit',children:show('Credit Limit')},
    {key:'priceList',label:'Price List',children:show('Price List')},
   ]}/>
   <Descriptions layout="horizontal" column={1} items={[
    {key:'salesId',label:'Sales ID',children:show('Salesperson Code')},
    {key:'salesName',label:'Sales Name',children:show('Salesperson Name')},
    {key:'section',label:'Sales Section',children:show('Section')},
    {key:'subsection',label:'Sub-section',children:show('Sub-Section')},
   ]}/>
   <Descriptions layout="horizontal" column={1} items={supplySources.length?supplySources.flatMap(source=>[
    {key:`${source.brand}-id`,label:'Supplier ID',children:source.id||<MissingValue/>},
    {key:`${source.brand}-name`,label:'Supplier Name',children:source.name||<MissingValue/>},
   ]):[{key:'supplySources',label:'Supply Sources',children:<MissingValue/>}]}/>
  </div></div>} tabs={detailConfig?.tabs||[{key:'details',label:'General',icon:<FileTextOutlined/>},{key:'addresses',label:`Address (${customer.addresses.length})`,icon:<EnvironmentOutlined/>},{key:'merchandising',label:'Agreement',icon:<SolutionOutlined/>},{key:'photos',label:`Photos (${customer.photos?.length||0})`,icon:<PictureOutlined/>},{key:'attachments',label:`Attachments (${customer.attachments?.length||0})`,icon:<PaperClipOutlined/>},{key:'activity',label:`Activity Log (${activity.length})`,icon:<ClockCircleOutlined/>}]} activeTab={tab} onTabChange={setTab}/>
  {tab==='details'&&<>
   {generalSummary}
   <div className="customer-owner-information"><RecordInformationCard title="Owner information">
    <div className="customer-owner-grid">
     <Descriptions layout="horizontal" column={1} items={[
      {key:'ownerName',label:'Owner Name',children:show('Owner Name')},
      {key:'ownerNameKh',label:'Owner Name (KH)',children:show('Owner Name (KH)')},
      {key:'ownerPhone',label:'Phone',children:renderPhones(value('Owner Phone'))},
     ]}/>
     <Descriptions layout="horizontal" column={1} items={[
      {key:'contactNameKh',label:'Contact Name (KH)',children:show('Contact Name (KH)')},
      {key:'contactName',label:'Contact Name',children:show('Contact Name')},
      {key:'contactPhone',label:'Phone',children:renderPhones([value('Phone1'),value('Phone2'),value('Phone3')].filter(phone=>phone!==''&&phone!=null).join('/'))},
     ]}/>
     <Descriptions layout="horizontal" column={1} items={[
      ...(!hasVat?[{key:'idCard',label:'National ID',children:show('ID Card')}]:[]),
      {key:'vatInvoice',label:'VAT',children:hasVat?vatDisplay:show('VAT Invoice')},
     ]}/>
    </div>
   </RecordInformationCard></div>
   <div className="customer-outlet-information"><RecordInformationCard title="Outlet information">
    <div className="customer-outlet-grid">
     <Descriptions layout="horizontal" column={1} items={[
      {key:'customerType',label:'Customer Type',children:formatCustomerType(customer.type||value('Customer Type'))||<MissingValue/>},
      {key:'territory',label:'Territory',children:show('Territory')},
      {key:'region',label:'Region',children:show('Region')},
     ]}/>
     <Descriptions layout="horizontal" column={1} items={[
      {key:'outletType',label:'Outlet Type',children:show('Outlet Type')},
      {key:'subChannel',label:'Sub Channel',children:show('Sub Channel')},
      {key:'mainChannel',label:'Channel',children:show('Main Channel')},
     ]}/>
     <Descriptions layout="horizontal" column={1} items={[
      {key:'formNo',label:'Form No',children:value('Source Form No')?<RegistrationLink requestId={String(value('Source Form No'))} className="customer-registration-reference"/>:<MissingValue/>},
      {key:'openDate',label:'Created Date',children:show('Opening Date')},
      {key:'createdBy',label:'Created by',children:show('Created by')},
      {key:'closedDate',label:'Closed Date',children:show('Closed Date')},
     ]}/>
    </div>
   </RecordInformationCard></div>
   {additionalDetails}
  </>}
  {detailConfig&&tab==='request'&&additionalDetails}
  {detailConfig&&tab==='purchasing'&&<RecordInformationCard title="Purchase expectations"><Descriptions className="customer-purchase-information" column={{xs:1,sm:2}} items={[{key:'frequency',label:'Purchase Frequency',children:show('Frequency of Purchase')},{key:'remarks',label:'Remarks',children:show('Remarks')}]}/></RecordInformationCard>}
  {detailConfig&&tab==='documents'&&additionalDetails}
  {tab==='visits'&&<div className="customer-group-navigation no-print"><Segmented aria-label="Visit sections" value={visitsView} onChange={setVisitsView} options={[{value:'plan',label:'Planned Visits'},{value:'schedule',label:'Recurring Schedule'}]}/></div>}
  {tab==='merchandising'&&<RecordInformationCard title="Agreements"><Table className="customer-agreement-table" size="small" rowKey="id" pagination={false} scroll={{x:1100}} dataSource={customer.agreements||[]} locale={{emptyText:<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No agreements available"/>}} columns={[
   {title:'Agreement #',dataIndex:'agreementNumber',width:130},
   {title:'Customer #',dataIndex:'customerId',width:130},
   {title:'Business Name',dataIndex:'businessName',width:200},
   {title:'Agreement Type',dataIndex:'type',width:180},
   {title:'Brand',dataIndex:'brand',width:100},
   {title:'Budget Code',dataIndex:'budgetCode',width:140},
   {title:'Start Date',dataIndex:'startDate',width:125},
   {title:'End Date',dataIndex:'endDate',width:125},
   {title:'Status',dataIndex:'status',width:110,render:(status:string)=><Badge status={status==='Active'?'success':'default'} text={status||'—'}/>},
   {title:'Terms',dataIndex:'terms',width:260},
  ]}/></RecordInformationCard>}
  {tab==='visits'&&visitsView==='schedule'&&emptySection('Recurring visit schedule',['Salesperson','Day','Frequency','Time window','Effective from'],'No recurring visit schedule supplied for this customer.')}
  {tab==='visits'&&visitsView==='plan'&&emptySection('Planned visits',['Visit date','Assigned to','Purpose','Status','Outcome'],'No planned visits supplied for this customer.')}
  {tab==='addresses'&&<CustomerAddresses customer={customer} customers={customers}/>}
  {tab==='photos'&&<CustomerPhotos customer={customer} onSave={onSave}/>}
  {tab==='attachments'&&<>{attachmentDetails}<CustomerAttachments customer={customer} onSave={onSave}/></>}
  {tab==='activity'&&<>{activityDetails}<ActivityLog entries={activity}/></>}
  <Modal title="Promote Customer" open={canPromote&&promoting} onCancel={()=>setPromoting(false)} footer={<Button onClick={()=>setPromoting(false)}>Close</Button>}>
   <Descriptions column={1} items={[{key:'customer',label:'Customer',children:customer.name},{key:'code',label:'Customer code',children:customer.id},{key:'type',label:'Current type',children:formatCustomerType(customer.type)||<MissingValue/>}]}/>
   <Alert type="info" showIcon message="Promotion is not configured" description="Promotion criteria and target customer type have not been defined for this demo. No customer data will be changed."/>
  </Modal>
  <Drawer title="Edit" open={editing} onClose={()=>setEditing(false)} width={480} extra={<Button type="primary" onClick={()=>form.submit()}>Save changes</Button>}><p className="customer-data-note">Changes apply to this demo session.</p><Form form={form} layout="vertical" onFinish={values=>{
   const entry:ActivityEntry={action:'Customer updated',at:new Date().toISOString(),by:'Admin Admin',description:'Updated customer name or contact information in the demo.'};
   onSave({...customer,name:values.name.trim(),alternate:values.alternate?.trim()||'',fields:{...customer.fields,'Business Name':values.name.trim(),'Business Name (KH)':values.alternate?.trim()||'','Contact Name':values.contact?.trim()||'','Phone1':values.phone?.trim()||''},activity:[...activity,entry]});setEditing(false);
  }}><Form.Item name="name" label="Business name" rules={[{required:true,whitespace:true,message:'Enter a business name'}]}><Input/></Form.Item><Form.Item name="alternate" label="Business name (KH)"><Input/></Form.Item><Form.Item name="contact" label="Contact name"><Input/></Form.Item><Form.Item name="phone" label="Phone"><Input type="tel"/></Form.Item></Form></Drawer>
 </div>;
}
