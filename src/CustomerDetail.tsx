import { useState } from 'react';
import { Button, Descriptions, Drawer, Form, Input, Typography, Tag, Table, Empty, Modal, Alert } from 'antd';
import { ClockCircleOutlined, EditOutlined, FileTextOutlined, RiseOutlined, UserOutlined } from '@ant-design/icons';
import { RecordDetailHeader, RecordInformationCard } from './components/RecordDetail';
import { ActivityLog, type ActivityEntry } from './components/ActivityLog';
import CustomerAddresses from './components/CustomerAddresses';
import type { Customer } from './Customers';

export default function CustomerDetail({ customer, customers, onSave }: { customer: Customer; customers: Customer[]; onSave: (customer: Customer) => void }) {
 const [tab,setTab]=useState('details');
 const emptySection=(title:string,columns:string[],description:string)=><RecordInformationCard title={title}><Table size="small" pagination={false} scroll={{x:700}} dataSource={[]} columns={columns.map(label=>({title:label,key:label}))} locale={{emptyText:<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={description}/>}}/></RecordInformationCard>;
 const [editing,setEditing]=useState(false);
 const [promoting,setPromoting]=useState(false);
 const [tracking,setTracking]=useState(false);
 const [form]=Form.useForm();
 const value=(field:string)=>customer.fields[field];
 const show=(field:string)=>{const v=value(field);if(v===''||v==null)return '—';if(field==='Credit Limit'&&typeof v==='number')return v.toLocaleString('en-US');if(field.startsWith('Phone'))return <a href={`tel:${String(v).replace(/[^+\d]/g,'')}`}>{v}</a>;return v};
 const card=(title:string,fields:string[])=><RecordInformationCard title={title}><Descriptions layout="horizontal" column={{xs:1,sm:2,lg:3}} items={fields.map(field=>({key:field,label:field.replace(/^Phone(\d)$/,'Phone $1'),children:show(field)}))}/></RecordInformationCard>;
 const activity=customer.activity||[];
 return <div className="picking-page picking-detail customer-detail">
  <RecordDetailHeader title={customer.name} subtitle={customer.alternate} reference={<Typography.Text copyable={{text:customer.id}}>{customer.id}</Typography.Text>} icon={<UserOutlined/>} status={{text:customer.status,tone:customer.status==='Active'?'success':'default'}} actions={<><Button type="primary" icon={<EditOutlined/>} onClick={()=>{form.setFieldsValue({name:customer.name,alternate:customer.alternate,contact:value('Contact Name'),phone:value('Phone1')});setEditing(true)}}>Edit Customer</Button><Button icon={<RiseOutlined/>} onClick={()=>setPromoting(true)}>Promote Customer</Button><Button icon={<ClockCircleOutlined/>} onClick={()=>setTracking(true)}>Customer Code Tracking</Button></>} tabs={[{key:'details',label:'Details',icon:<FileTextOutlined/>},{key:'sales',label:'Sale Info'},{key:'posm',label:'POSM'},{key:'space',label:'Space Reserve'},{key:'supply',label:'Supply Source'},{key:'schedule',label:'Visit Schedule'},{key:'addresses',label:`Address (${customer.addresses.length})`},{key:'plan',label:'Visit Plan'},{key:'contacts',label:'Contacts'},{key:'bank',label:'Bank Accounts'},{key:'activity',label:`Activity Log (${activity.length})`,icon:<ClockCircleOutlined/>}]} activeTab={tab} onTabChange={setTab}/>
  {tab==='details'&&<>
   {card('Customer information',['Customer Type','Region','Main Channel','Sub Channel','Outlet Type','Opening Date','Closed Date'])}
   {card('Customer references',['ID L9','ID L0','ID M0','ID C0'])}
  </>}
  {tab==='sales'&&<>
   {card('Sales assignment',['Salesperson Code','Salesperson Name','Section','Sub-Section','Selling Brand'])}
   {card('Payment & tax information',['Payment Term','Credit Limit','VAT'])}
  </>}
  {tab==='contacts'&&card('Owner & contact information',['Owner Name','Owner Name (KH)','Contact Name','Contact Name (KH)','Phone1','Phone2','Phone3'])}
  {tab==='supply'&&<RecordInformationCard title="Supply sources"><Table size="small" rowKey="brand" pagination={false} scroll={{x:600}} dataSource={['VT','MC'].map(brand=>({brand,id:value(`${brand} Supplier ID`)||'—',name:value(`${brand} Supplier Name`)||'—',status:value(`SO Status ${brand}`)||'—'}))} columns={[{title:'Brand',dataIndex:'brand'},{title:'Supplier ID',dataIndex:'id'},{title:'Supplier Name',dataIndex:'name'},{title:'Sales Order Status',dataIndex:'status',render:status=><Tag color={status==='Active'?'green':'default'}>{status}</Tag>}]}/></RecordInformationCard>}
  {tab==='posm'&&emptySection('Point-of-sale materials',['Item code','Material','Allocated quantity','Placement date','Condition'],'No POSM allocations supplied for this customer.')}
  {tab==='space'&&emptySection('Reserved display space',['Location','Display type','Size','Start date','End date','Status'],'No space reservations supplied for this customer.')}
  {tab==='schedule'&&emptySection('Recurring visit schedule',['Salesperson','Day','Frequency','Time window','Effective from'],'No recurring visit schedule supplied for this customer.')}
  {tab==='plan'&&emptySection('Planned visits',['Visit date','Assigned to','Purpose','Status','Outcome'],'No planned visits supplied for this customer.')}
  {tab==='bank'&&emptySection('Bank accounts',['Bank','Account holder','Account number','Currency','Default'],'No bank accounts supplied for this customer.')}
  {tab==='addresses'&&<CustomerAddresses customer={customer} customers={customers}/>}
  {tab==='activity'&&<ActivityLog entries={activity}/>}
  <Modal title="Promote Customer" open={promoting} onCancel={()=>setPromoting(false)} footer={<Button onClick={()=>setPromoting(false)}>Close</Button>}>
   <Descriptions column={1} items={[{key:'customer',label:'Customer',children:customer.name},{key:'code',label:'Customer code',children:customer.id},{key:'type',label:'Current type',children:customer.type}]}/>
   <Alert type="info" showIcon message="Promotion is not configured" description="Promotion criteria and target customer type have not been defined for this demo. No customer data will be changed."/>
  </Modal>
  <Drawer title="Customer Code Tracking" open={tracking} onClose={()=>setTracking(false)} width={600}>
   <Descriptions column={1} items={[{key:'current',label:'Current customer code',children:<Typography.Text copyable>{customer.id}</Typography.Text>},...['ID L9','ID L0','ID M0','ID C0'].map(field=>({key:field,label:field,children:show(field)}))]}/>
   <ActivityLog entries={[]} note="The source spreadsheet includes current reference IDs but does not include customer code change history."/>
  </Drawer>
  <Drawer title="Edit Customer" open={editing} onClose={()=>setEditing(false)} width={480} extra={<Button type="primary" onClick={()=>form.submit()}>Save changes</Button>}><p className="customer-data-note">Changes apply to this demo session.</p><Form form={form} layout="vertical" onFinish={values=>{
   const entry:ActivityEntry={action:'Customer updated',at:new Date().toISOString(),by:'Admin Admin',description:'Updated customer name or contact information in the demo.'};
   onSave({...customer,name:values.name.trim(),alternate:values.alternate?.trim()||'',fields:{...customer.fields,'Business Name':values.name.trim(),'Business Name (KH)':values.alternate?.trim()||'','Contact Name':values.contact?.trim()||'','Phone1':values.phone?.trim()||''},activity:[...activity,entry]});setEditing(false);
  }}><Form.Item name="name" label="Business name" rules={[{required:true,whitespace:true,message:'Enter a business name'}]}><Input/></Form.Item><Form.Item name="alternate" label="Business name (KH)"><Input/></Form.Item><Form.Item name="contact" label="Contact name"><Input/></Form.Item><Form.Item name="phone" label="Phone"><Input type="tel"/></Form.Item></Form></Drawer>
 </div>;
}
