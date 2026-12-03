import { useState } from 'react';
import { Badge, Button, Dropdown, Input, Select, Table, Tabs, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ArrowLeftOutlined, EllipsisOutlined, EnvironmentOutlined, ExportOutlined, FileSearchOutlined, ImportOutlined, ReloadOutlined, SearchOutlined, SwapOutlined, SyncOutlined, UnorderedListOutlined } from '@ant-design/icons';
import CustomerDetail from './CustomerDetail';
import type { ActivityEntry } from './components/ActivityLog';
import './picking.css';
import './customers.css';
import customerData from './data/customers.json';

export type Customer = { activity?: ActivityEntry[]; id: string; name: string; alternate: string; type: string; region: string; salesperson: string; channel: string; outlet: string; status: string; fields: Record<string, string | number>; addresses: Record<string, string | number>[] };

const listKeys = ['id','name','alternate','type','region','salesperson','channel','outlet','status'] as const;

export default function Customers({ onBack }: { onBack: () => void }) {
 const [customers,setCustomers]=useState<Customer[]>(customerData);
 const [query,setQuery]=useState(''); const [status,setStatus]=useState('All'); const [region,setRegion]=useState<string>(); const [advanced,setAdvanced]=useState(false); const [page,setPage]=useState(1); const [pageSize,setPageSize]=useState(20);
 const [open,setOpen]=useState<string[]>([]); const [active,setActive]=useState('list');
 const filtered=customers.filter(c=>(status==='All'||c.status===status)&&(!region||c.region===region)&&[...listKeys.map(key=>c[key]),...c.addresses.flatMap(address=>Object.values(address))].join(' ').toLowerCase().includes(query.toLowerCase()));
 const current=customers.find(c=>c.id===active);
 const review=(c:Customer)=>{setOpen(ids=>ids.includes(c.id)?ids:[...ids,c.id]);setActive(c.id)};
 const exportList=()=>{const keys=listKeys;const csv=[keys,...filtered.map(c=>keys.map(k=>c[k]))].map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='customers.csv';a.click();URL.revokeObjectURL(url)};
 const columns:ColumnsType<Customer>=[
  {title:'Customer #',dataIndex:'id',width:135,sorter:(a,b)=>a.id.localeCompare(b.id),render:(_,c)=><Button type="link" className="customer-reference" icon={<ExportOutlined/>} onClick={()=>review(c)}>{c.id}</Button>},
  {title:'Customer Name',dataIndex:'name',width:300,sorter:(a,b)=>a.name.localeCompare(b.name),render:(value,c)=><span>{value} <span className="customer-alternate">{c.alternate}</span></span>},
  ...(['type','region','salesperson','channel','outlet'] as const).map(key=>({title:({type:'Type',region:'Region',salesperson:'Salesperson',channel:'Channel',outlet:'Outlet Type'})[key],dataIndex:key,width:key==='outlet'?210:key==='channel'?170:140,render:(value:string)=>value||'—'})),
  {title:'Status',dataIndex:'status',width:110,render:value=><Badge status={value==='Active'?'success':'default'} text={value}/>},
  {title:'',key:'actions',width:45,render:(_,c)=><Dropdown menu={{items:[{key:'view',label:'View customer',onClick:()=>review(c)}]}} trigger={['click']}><Button type="text" aria-label={`Actions for ${c.id}`} icon={<EllipsisOutlined/>}/></Dropdown>},
 ];
 return <div className="picking-page picking-workspace customer-workspace">
  <div className="picking-list-heading no-print"><div className="picking-list-title"><Button icon={<ArrowLeftOutlined/>} aria-label="Back to CRM" onClick={onBack}/><h1>Customer List</h1></div></div>
  <Tabs className="picking-record-tabs no-print" type="editable-card" hideAdd activeKey={active} onChange={key=>{setActive(key)}} onEdit={(key,action)=>{if(action==='remove'){setOpen(ids=>ids.filter(id=>id!==key));if(active===key)setActive('list')}}} items={[{key:'list',label:<><UnorderedListOutlined/> Customer List</>,closable:false},...open.map(id=>({key:id,label:customers.find(c=>c.id===id)?.name||id,closable:true}))]}/>
  <div hidden={active!=='list'}><section className="picking-list-panel">
   <div className="picking-list-controls"><div className="customer-toolbar"><div className="customer-search"><Input aria-label="Search customers" placeholder="Customer number, name or salesperson" allowClear suffix={<SearchOutlined/>} value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/><Button icon={<FileSearchOutlined/>} aria-label="Toggle region filter" aria-expanded={advanced} onClick={()=>setAdvanced(!advanced)}/></div><div className="picking-actions">
    {[{label:'Maps',icon:<EnvironmentOutlined/>},{label:'Sync',icon:<SyncOutlined/>},{label:'Import',icon:<ImportOutlined/>}].map(action=><Tooltip key={action.label} title="Requires a connected customer API"><Button disabled icon={action.icon}>{action.label}</Button></Tooltip>)}
    <Button icon={<ExportOutlined/>} onClick={exportList}>Export</Button><Tooltip title="Requires a connected customer API"><Button disabled icon={<SwapOutlined/>}>Transfer SE</Button></Tooltip><Button icon={<ReloadOutlined/>} aria-label="Reload customers" onClick={()=>{setQuery('');setRegion(undefined);setStatus('All');setPage(1)}}/>
   </div></div>
   {advanced&&<Select className="customer-region" aria-label="Region" placeholder="All regions" allowClear value={region} onChange={v=>{setRegion(v);setPage(1)}} options={[...new Set(customers.map(c=>c.region).filter(Boolean))].sort().map(value=>({value,label:value}))}/>}
   <div className="picking-status-tabs" role="group" aria-label="Customer status">{['All','Active','Inactive'].map(value=><Button key={value} className={status===value?'active':''} onClick={()=>{setStatus(value);setPage(1)}}>{value}<span>{customers.filter(c=>value==='All'||c.status===value).length}</span></Button>)}</div></div>
   <Table rowKey="id" size="small" columns={columns} dataSource={filtered} scroll={{x:1500}} pagination={{current:page,pageSize,onChange:(p,size)=>{setPage(p);setPageSize(size)},showSizeChanger:true,pageSizeOptions:[10,20,50,100],showTotal:(total,range)=>`${range[0]}-${range[1]} of ${total} items`}}/>
  </section><p className="customer-data-note">Demo data from customer_report · {customers.length} customers · {customers.reduce((count,c)=>count+c.addresses.length,0)} billing / shipping addresses</p></div>
  {current&&<CustomerDetail key={current.id} customer={current} customers={customers} onSave={updated=>setCustomers(rows=>rows.map(row=>row.id===updated.id?updated:row))}/>}
 </div>;
}
