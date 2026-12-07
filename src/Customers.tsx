import { useState } from 'react';
import { Badge, Button, Input, Select, Table, Tabs, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ArrowLeftOutlined, EnvironmentOutlined, ExportOutlined, FileSearchOutlined, ImportOutlined, ReloadOutlined, SearchOutlined, SwapOutlined, SyncOutlined, UnorderedListOutlined } from '@ant-design/icons';
import type { CodeChange } from './components/CustomerCodeTracking';
import type { PosmItem } from './components/CustomerPosm';
import type { CustomerPhoto } from './components/CustomerPhotos';
import CheckboxFilter from './components/CheckboxFilter';
import CustomerListMap from './components/CustomerListMap';
import CustomerDetail from './CustomerDetail';
import { addressPoint } from './components/CustomerAddresses';
import type { ActivityEntry } from './components/ActivityLog';
import './picking.css';
import './customers.css';
import customerData from './data/customers.json';

export type Customer = { photos?: CustomerPhoto[]; posm?: PosmItem[]; codeHistory?: CodeChange[]; activity?: ActivityEntry[]; id: string; name: string; alternate: string; type: string; region: string; salesperson: string; channel: string; outlet: string; status: string; fields: Record<string, string | number>; addresses: Record<string, string | number>[] };

const listKeys = ['id','name','alternate','type','region','salesperson','channel','outlet','status'] as const;

export default function Customers({ onBack }: { onBack: () => void }) {
 const [mapsOpen,setMapsOpen]=useState(false);
 const [customers,setCustomers]=useState<Customer[]>(customerData);
 const [query,setQuery]=useState(''); const [customerGroup,setCustomerGroup]=useState('All'); const [region,setRegion]=useState<string>(); const [advanced,setAdvanced]=useState(false); const [page,setPage]=useState(1); const [pageSize,setPageSize]=useState(20);
 const [salesperson,setSalesperson]=useState<string[]>();
 const [subSection,setSubSection]=useState<string[]>();
 const [open,setOpen]=useState<string[]>([]); const [active,setActive]=useState('list');
 const filtered=customers.filter(c=>(customerGroup==='All'||c.id.toUpperCase().startsWith(customerGroup))&&(!region||c.region===region)&&(salesperson===undefined||salesperson.includes(c.salesperson))&&(subSection===undefined||subSection.includes(String(c.fields['Sub-Section']||'')))&&[...listKeys.map(key=>c[key]),...c.addresses.flatMap(address=>Object.values(address))].join(' ').toLowerCase().includes(query.toLowerCase()));
 const current=customers.find(c=>c.id===active);
 const review=(c:Customer)=>{setOpen(ids=>ids.includes(c.id)?ids:[...ids,c.id]);setActive(c.id)};
 const exportList=()=>{const keys=listKeys;const csv=[keys,...filtered.map(c=>keys.map(k=>c[k]))].map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='customers.csv';a.click();URL.revokeObjectURL(url)};
 const columns:ColumnsType<Customer>=[
  {title:'ID',dataIndex:'id',width:135,sorter:(a,b)=>a.id.localeCompare(b.id),render:(_,c)=><Button type="link" className="customer-reference" icon={<ExportOutlined/>} onClick={()=>review(c)}>{c.id}</Button>},
  {title:'Business Name',dataIndex:'name',width:300,sorter:(a,b)=>a.name.localeCompare(b.name),render:(value,c)=>{
   const billing=c.addresses.find(address=>address.Account==='Billing');
   const point=billing?addressPoint(billing):null;
   const address=billing?['House No','Street No','Street Name','Village','Commune','District','Province'].map(key=>String(billing[key]||'').trim()).filter(Boolean).join(', '):'';
   const location=point?`${point.lat},${point.lng}`:address;
   return <span><Tooltip title={location?'Open billing address in Google Maps':'No billing location available'}><Button type="link" className="customer-business-map" icon={<EnvironmentOutlined/>} disabled={!location} href={location?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`:undefined} target="_blank" rel="noopener noreferrer" aria-label={`Open billing address for ${c.name} in Google Maps`}/></Tooltip> {value}</span>;
  }},
  ...(['outlet','channel'] as const).map(key=>({title:({type:'Type',region:'Region',salesperson:'Salesperson',channel:'Sub Channel',outlet:'Outlet Type'})[key],dataIndex:key,width:key==='outlet'?210:key==='channel'?170:140,render:(value:string,record:Customer)=>(key==='channel'?record.fields['Sub Channel']:value)||'—'})),
  {title:'Salesperson',dataIndex:'salesperson',width:140,render:(value:string)=>value||'—'},
  {title:'Sub Section',key:'subSection',width:130,sorter:(a,b)=>String(a.fields['Sub-Section']||'').localeCompare(String(b.fields['Sub-Section']||''),undefined,{numeric:true,sensitivity:'base'}),render:(_,c)=>c.fields['Sub-Section']||'—'},
  {title:'Province',key:'province',width:150,render:(_,c)=>c.fields['Province']||'—'},
  {title:'District',key:'district',width:180,render:(_,c)=>c.fields['District']||'—'},
  {title:'Create Date',key:'createDate',width:140,render:(_,c)=>c.fields['Opening Date']||'—'},
  {title:'Status',dataIndex:'status',width:110,render:value=><Badge status={value==='Active'?'success':'default'} text={value}/>},
 ];
 return <div className="picking-page picking-workspace customer-workspace"><CustomerListMap customers={filtered} allCustomers={customers} open={mapsOpen} onClose={()=>setMapsOpen(false)}/>
  <div className="picking-list-heading no-print"><div className="picking-list-title"><Button icon={<ArrowLeftOutlined/>} aria-label="Back to CRM" onClick={onBack}/><h1>Customer List</h1></div><div className="picking-actions">
    <Button icon={<EnvironmentOutlined/>} onClick={()=>setMapsOpen(true)}>Maps</Button>
    {[{label:'Sync',icon:<SyncOutlined/>},{label:'Import',icon:<ImportOutlined/>}].map(action=><Tooltip key={action.label} title="Requires a connected customer API"><Button disabled icon={action.icon}>{action.label}</Button></Tooltip>)}
    <Button icon={<ExportOutlined/>} onClick={exportList}>Export</Button><Tooltip title="Requires a connected customer API"><Button disabled icon={<SwapOutlined/>}>Transfer SE</Button></Tooltip><Button type="primary" icon={<ReloadOutlined/>} aria-label="Reload customers" onClick={()=>{setQuery('');setRegion(undefined);setSalesperson(undefined);setSubSection(undefined);setCustomerGroup('All');setPage(1)}}>Reload</Button></div></div>
  <Tabs className="picking-record-tabs no-print" type="editable-card" hideAdd activeKey={active} onChange={key=>{setActive(key)}} onEdit={(key,action)=>{if(action==='remove'){setOpen(ids=>ids.filter(id=>id!==key));if(active===key)setActive('list')}}} items={[{key:'list',label:<><UnorderedListOutlined/> Customer List</>,closable:false},...open.map(id=>({key:id,label:customers.find(c=>c.id===id)?.name||id,closable:true}))]}/>
  <div hidden={active!=='list'}><section className="picking-list-panel">
   <div className="picking-list-controls"><div className="customer-toolbar"><div className="customer-search"><Input aria-label="Search customers" placeholder="Customer number, name or salesperson" allowClear suffix={<SearchOutlined/>} value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/><Button icon={<FileSearchOutlined/>} aria-label="Toggle region filter" aria-expanded={advanced} onClick={()=>setAdvanced(!advanced)}/></div>
   <CheckboxFilter className="customer-salesperson-filter" label="Filter by salesperson" placeholder="All salespeople" value={salesperson} onChange={value=>{setSalesperson(value);setPage(1)}} options={[...new Set(customers.map(c=>c.salesperson).filter(Boolean))].sort((a,b)=>a.localeCompare(b)).map(value=>({value,label:value}))}/>
   <CheckboxFilter className="customer-subsection-filter" label="Filter by Sub Section" placeholder="All Sub Sections" value={subSection} onChange={value=>{setSubSection(value);setPage(1)}} options={[...new Set(customers.map(c=>String(c.fields['Sub-Section']||'')).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).map(value=>({value,label:value}))}/>
   </div>
   {advanced&&<Select className="customer-region" aria-label="Region" placeholder="All regions" allowClear value={region} onChange={v=>{setRegion(v);setPage(1)}} options={[...new Set(customers.map(c=>c.region).filter(Boolean))].sort().map(value=>({value,label:value}))}/>}
   <div className="picking-status-tabs" role="group" aria-label="Customer code group">{['All','SD','C','L','P'].map(value=><Button key={value} className={customerGroup===value?'active':''} aria-pressed={customerGroup===value} onClick={()=>{setCustomerGroup(value);setPage(1)}}>{value}<span>{customers.filter(c=>value==='All'||c.id.toUpperCase().startsWith(value)).length}</span></Button>)}</div></div>
   <Table rowKey="id" size="small" columns={columns} dataSource={filtered} scroll={{x:1500}} pagination={{current:page,pageSize,onChange:(p,size)=>{setPage(p);setPageSize(size)},showSizeChanger:true,pageSizeOptions:[10,20,50,100],showTotal:(total,range)=>`${range[0]}-${range[1]} of ${total} items`}}/>
  </section><p className="customer-data-note">Demo data from customer_report · {customers.length} customers · {customers.reduce((count,c)=>count+c.addresses.length,0)} billing / shipping addresses</p></div>
  {current&&<CustomerDetail key={current.id} customer={current} customers={customers} onSave={updated=>setCustomers(rows=>rows.map(row=>row.id===updated.id?updated:row))}/>}
 </div>;
}
