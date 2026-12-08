import { useState } from 'react';
import { Button, Descriptions, Drawer, Form, Input, Typography, Tag, Table, Empty, Modal, Alert, Tabs, Tooltip, message, Segmented } from 'antd';
import { BankOutlined, ReloadOutlined, SyncOutlined, ClockCircleOutlined, EditOutlined, FileTextOutlined, PaperClipOutlined, PictureOutlined, RiseOutlined, UserOutlined } from '@ant-design/icons';
import { RecordDetailHeader, RecordInformationCard } from './components/RecordDetail';
import { ActivityLog, type ActivityEntry } from './components/ActivityLog';
import CustomerPhotos from './components/CustomerPhotos';
import CustomerPosm from './components/CustomerPosm';
import CustomerCodeTracking from './components/CustomerCodeTracking';
import CustomerAddresses from './components/CustomerAddresses';
import type { Customer } from './Customers';

export default function CustomerDetail({ customer, customers, onSave }: { customer: Customer; customers: Customer[]; onSave: (customer: Customer) => void }) {
 const [tab,setTab]=useState('details');
 const emptySection=(title:string,columns:string[],description:string)=><RecordInformationCard title={title}><Table size="small" pagination={false} scroll={{x:700}} dataSource={[]} columns={columns.map(label=>({title:label,key:label}))} locale={{emptyText:<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={description}/>}}/></RecordInformationCard>;
 const [editing,setEditing]=useState(false);
 const [promoting,setPromoting]=useState(false);
 const [logTab,setLogTab]=useState('history');
 const [salesView,setSalesView]=useState('terms');
 const [merchandisingView,setMerchandisingView]=useState('posm');
 const [visitsView,setVisitsView]=useState('plan');
 const [form]=Form.useForm();
 const value=(field:string)=>customer.fields[field];
 const show=(field:string)=>{const v=value(field);if(v===''||v==null)return '—';if(field==='Opening Date'||field==='Closed Date')return String(v).replace(/^(\d{2}-[A-Za-z]{3}-)\d{2}(\d{2})$/,'$1$2');if(field==='Credit Limit'&&typeof v==='number')return v.toLocaleString('en-US');if(field.startsWith('Phone'))return <a href={`tel:${String(v).replace(/[^+\d]/g,'')}`}>{v}</a>;return v};
 const card=(title:string,fields:string[])=><RecordInformationCard title={title}><Descriptions layout="horizontal" column={{xs:1,sm:2,lg:3}} items={fields.map(field=>({key:field,label:field.replace(/^Phone(\d)$/,'Phone $1'),children:show(field)}))}/></RecordInformationCard>;
 const activity=customer.activity||[];
 return <div className="picking-page picking-detail customer-detail">
  <RecordDetailHeader title={customer.name} subtitle={customer.alternate} reference={<Typography.Text copyable={{text:customer.id}}>{customer.id}</Typography.Text>} icon={<UserOutlined/>} status={{text:customer.status,tone:customer.status==='Active'?'success':'default'}} actions={<><Button type="primary" icon={<EditOutlined/>} onClick={()=>{form.setFieldsValue({name:customer.name,alternate:customer.alternate,contact:value('Contact Name'),phone:value('Phone1')});setEditing(true)}}>Edit</Button><Button icon={<RiseOutlined/>} onClick={()=>setPromoting(true)}>Promote Customer</Button></>} tabs={[{key:'details',label:'Details',icon:<FileTextOutlined/>},{key:'addresses',label:`Address (${customer.addresses.length})`},{key:'sales',label:'Sales Terms'},{key:'assignment',label:'Sales Assignment'},{key:'merchandising',label:'Merchandising'},{key:'visits',label:'Visits'},{key:'photos',label:`Photos (${customer.photos?.length||0})`,icon:<PictureOutlined/>},{key:'attachments',label:'Attachments',icon:<PaperClipOutlined/>},{key:'activity',label:`Activity Log (${activity.length})`,icon:<ClockCircleOutlined/>}]} activeTab={tab} onTabChange={setTab}/>
  {tab==='details'&&<>
   {card('Owner information',['Owner Name','Owner Name (KH)','Contact Name','Contact Name (KH)','Phone1','Phone2','Phone3'])}
   <div className="customer-outlet-information"><RecordInformationCard title="Outlet information">
    <Descriptions layout="horizontal" column={{xs:1,sm:2,lg:3}} items={[
     {key:'customerType',label:'Customer Type',children:customer.id.match(/^[A-Za-z]+/)?.[0].toUpperCase()||'—'},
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
  </>}
  {tab==='sales'&&<div className="customer-group-navigation no-print"><Segmented aria-label="Sales terms sections" value={salesView} onChange={setSalesView} options={[{value:'terms',label:'Credit & Payment Terms'},{value:'bank',label:'Bank Accounts'}]}/></div>}
  {tab==='merchandising'&&<div className="customer-group-navigation no-print"><Segmented aria-label="Merchandising sections" value={merchandisingView} onChange={setMerchandisingView} options={[{value:'posm',label:'POSM'},{value:'space',label:'Space Reserve'}]}/></div>}
  {tab==='visits'&&<div className="customer-group-navigation no-print"><Segmented aria-label="Visit sections" value={visitsView} onChange={setVisitsView} options={[{value:'plan',label:'Planned Visits'},{value:'schedule',label:'Recurring Schedule'}]}/></div>}
  {tab==='assignment'&&<RecordInformationCard title="Sales Assignment"><Descriptions layout="horizontal" column={{xs:1,sm:2,lg:3}} items={[
    {key:'salesperson',label:'Salesperson',children:['Salesperson Code','Salesperson Name'].map(field=>value(field)).filter(v=>v!==''&&v!=null).join(' · ')||'—'},
    {key:'section',label:'Sales section',children:show('Section')},
    {key:'subsection',label:'Sub-section',children:show('Sub-Section')},
    {key:'brands',label:'Selling brands',children:show('Selling Brand')},
   ]}/></RecordInformationCard>}
  {tab==='assignment'&&<RecordInformationCard title="Supply sources"><Table size="small" rowKey="brand" pagination={false} scroll={{x:600}} dataSource={['VT','MC'].map(brand=>({brand,id:value(`${brand} Supplier ID`)||'—',name:value(`${brand} Supplier Name`)||'—',status:value(`SO Status ${brand}`)||'—'}))} columns={[{title:'Brand',dataIndex:'brand'},{title:'Supplier ID',dataIndex:'id'},{title:'Supplier Name',dataIndex:'name'},{title:'Sales Order Status',dataIndex:'status',render:status=><Tag color={status==='Active'?'green':'default'}>{status}</Tag>}]}/></RecordInformationCard>}
  {tab==='sales'&&salesView==='terms'&&<>

   {card('Credit & Payment Terms',['Payment Term','Credit Limit'])}
   <RecordInformationCard title="Tax Information"><Descriptions layout="horizontal" column={{xs:1,sm:2,lg:3}} items={[{key:'vat',label:'VAT / tax registration number',children:show('VAT')}]}/></RecordInformationCard>
  </>}
  {tab==='merchandising'&&merchandisingView==='posm'&&<CustomerPosm customer={customer} onSave={onSave}/>}
  {tab==='merchandising'&&merchandisingView==='space'&&emptySection('Reserved display space',['Location','Display type','Size','Start date','End date','Status'],'No space reservations supplied for this customer.')}
  {tab==='visits'&&visitsView==='schedule'&&emptySection('Recurring visit schedule',['Salesperson','Day','Frequency','Time window','Effective from'],'No recurring visit schedule supplied for this customer.')}
  {tab==='visits'&&visitsView==='plan'&&emptySection('Planned visits',['Visit date','Assigned to','Purpose','Status','Outcome'],'No planned visits supplied for this customer.')}
  {tab==='sales'&&salesView==='bank'&&<RecordInformationCard title={<span className="customer-bank-title"><BankOutlined/> Customer Bank Accounts <span className="customer-bank-count">(0)</span></span>} actions={<><Tooltip title="Requires a connected bank account service"><Button type="primary" icon={<SyncOutlined/>} disabled>Sync Bank Accounts</Button></Tooltip><Button icon={<ReloadOutlined/>} onClick={()=>message.info('No bank accounts are available in this demo dataset.')}>Refresh</Button></>}><Table rowKey="id" size="small" scroll={{x:800}} pagination={false} dataSource={[]} columns={[{title:'Bank',dataIndex:'bank',width:140},{title:'Account Number',dataIndex:'number',width:190},{title:'Account Name',dataIndex:'name'},{title:'Source',dataIndex:'source',width:120},{title:'Status',dataIndex:'status',width:120}]} locale={{emptyText:<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No active bank accounts for this customer"/>}}/></RecordInformationCard>}
  {tab==='addresses'&&<CustomerAddresses customer={customer} customers={customers}/>}
  {tab==='photos'&&<CustomerPhotos customer={customer} onSave={onSave}/>}
  {tab==='attachments'&&emptySection('Attachments',['File name','Type','Size','Uploaded by','Uploaded at'],'No attachments supplied for this customer.')}
  {tab==='activity'&&<><Tabs className="customer-address-tabs" activeKey={logTab} onChange={setLogTab} items={[{key:'history',label:`Activity History (${activity.length})`},{key:'codes',label:'Customer Code Tracking'}]}/>{logTab==='history'?<ActivityLog entries={activity}/>:<><CustomerCodeTracking customer={customer} onSave={onSave}/></>}</>}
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
