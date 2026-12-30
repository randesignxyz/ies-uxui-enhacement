import { useState, type ReactNode } from 'react';
import { useSeCustomers } from './useSeCustomers';
import { Alert, Badge, Button, Input, Pagination, Select, Table, Tabs, Tooltip, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ArrowLeftOutlined, ClearOutlined, EnvironmentOutlined, ExportOutlined, FileSearchOutlined, ImportOutlined, ReloadOutlined, SearchOutlined, SwapOutlined, SyncOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { syncCustomersToExternal } from './customerSyncApi';
import type { CodeChange } from './components/CustomerCodeTracking';
import type { PosmItem } from './components/CustomerPosm';
import type { SpaceReserveItem } from './components/CustomerSpaceReserve';
import type { CustomerPhoto } from './components/CustomerPhotos';
import type { CustomerAttachment } from './components/CustomerAttachments';
import CheckboxFilter from './components/CheckboxFilter';
import CustomerListMap from './components/CustomerListMap';
import CustomerDetail from './CustomerDetail';
import { addressPoint } from './components/CustomerAddresses';
import { useRecordTabOffset } from './components/useRecordTabOffset';
import type { ActivityEntry } from './components/ActivityLog';
import './picking.css';
import './customers.css';
import customerData from './data/customers.json';
import { applyCustomerEdits, getCustomerEdits, type CustomerEdits } from './customerEdits';

export type CustomerPurchaseExpectation = { category: string; item: string; monthly: number; minimum: number };
export type CustomerAgreement = { id: string; agreementNumber?: string; customerId?: string; businessName?: string; type?: string; brand?: string; budgetCode?: string; startDate?: string; endDate?: string; status?: string; terms?: string };
export type Customer = { privateLocal?: boolean; photos?: CustomerPhoto[]; attachments?: CustomerAttachment[]; posm?: PosmItem[]; spaceReserves?: SpaceReserveItem[]; agreements?: CustomerAgreement[]; purchaseExpectations?: CustomerPurchaseExpectation[]; codeHistory?: CodeChange[]; activity?: ActivityEntry[]; id: string; name: string; alternate: string; type: string; region: string; salesperson: string; channel: string; outlet: string; status: string; fields: Record<string, string | number>; addresses: Record<string, string | number>[] };

const recordKey = (customer:Customer)=>String(customer.fields['Source Form No']||customer.id);

const listKeys = ['id','name','alternate','type','region','salesperson','channel','outlet','status'] as const;

const PROVINCE_CODES: Record<string, string> = {
 banteaymeanchey: 'BMC', battambang: 'BTB', kampongcham: 'KCM', kampongchhnang: 'KCG',
 kampongspeu: 'KSP', kampongthom: 'KTM', kampot: 'KPT', kandal: 'KDL', kep: 'KEP',
 kohkong: 'KKG', kratie: 'KRT', mondulkiri: 'MON', oddarmeanchey: 'OMC', pailin: 'PLN',
 phnompenh: 'PNP', preahsihanouk: 'SHK', preahvihear: 'PVH', preyveng: 'PVG',
 pursat: 'PST', ratanakiri: 'RAT', siemreap: 'SRP', stungtreng: 'STG',
 svayrieng: 'SVR', takeo: 'TAK', tboungkhmum: 'TBK',
};

function getProvinceCode(customer: Customer): string {
 const direct = String(customer.fields['Province Code'] || '').trim();
 if (direct) return direct;
 const fromAddress = String(customer.addresses?.find(a => String(a['Province Code'] || '').trim())?.['Province Code'] || '').trim();
 if (fromAddress) return fromAddress;
 const province = String(customer.fields['Province'] || '').trim();
 if (!province) return '';
 const key = province.toLowerCase().replace(/[^a-z]/g, '');
 return PROVINCE_CODES[key] || province;
}

export function formatCustomerType(value: unknown): string {
 const raw = String(value || '').trim();
 const key = raw.toLowerCase();
 if (key === 'direct' || key === 'c') return 'C';
 if (key === 'indirect' || key === 'l') return 'L';
 if (key === 'prospect' || key === 'p') return 'P';
 return raw;
}

export default function Customers({ onBack, listTitle = 'Customer List', initialCustomers = customerData, renderDetail }: { onBack: () => void; listTitle?: string; initialCustomers?: Customer[]; renderDetail?: (customer:Customer,customers:Customer[],onSave:(customer:Customer)=>void)=>ReactNode }) {
 const {customers:sourceCustomers,error:syncError}=useSeCustomers(initialCustomers);
 const workspace=useRecordTabOffset();
 const [mapsOpen,setMapsOpen]=useState(false);
 const [syncing,setSyncing]=useState(false);
 const [messageApi,messageContext]=message.useMessage();
 const [customerEdits,setCustomerEdits]=useState<Record<string,CustomerEdits>>({});
 const [editSources,setEditSources]=useState<Record<string,Customer>>({});
 const customers=sourceCustomers.map(customer=>{
  const key=recordKey(customer),edits=customerEdits[key],base=editSources[key];
  if(!edits||!base)return customer;
  // A newer approved source value takes precedence over an older session edit.
  const applicable:CustomerEdits={};
  for(const field of Object.keys(edits) as (keyof Customer)[]){
   if(field==='fields')continue;
   if(JSON.stringify(customer[field])===JSON.stringify(base[field]))Object.assign(applicable,{[field]:edits[field]});
  }
  if(edits.fields)applicable.fields=Object.fromEntries(Object.entries(edits.fields).filter(([field])=>customer.fields[field]===base.fields[field]));
  return applyCustomerEdits(customer,applicable);
 });
 const saveCustomer=(updated:Customer)=>{
  const key=recordKey(updated);
  const source=sourceCustomers.find(customer=>recordKey(customer)===key);
  if(source)setEditSources(sources=>({...sources,[key]:source}));
  if(source)setCustomerEdits(edits=>({...edits,[key]:getCustomerEdits(source,updated)}));
 };
 const [query,setQuery]=useState(''); const [customerGroup,setCustomerGroup]=useState('All'); const [region,setRegion]=useState<string>(); const [advanced,setAdvanced]=useState(false); const [page,setPage]=useState(1); const [pageSize,setPageSize]=useState(20);
 const [salesperson,setSalesperson]=useState<string[]>();
 const [subSection,setSubSection]=useState<string[]>();
 const [sort,setSort]=useState<{key?:string;order?:'ascend'|'descend'|null}>({key:'subSection',order:'ascend'});
 const [open,setOpen]=useState<string[]>([]); const [active,setActive]=useState('list');
 const compareText=(a:string,b:string)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'});
 const compareValue=(a:unknown,b:unknown)=>{
  const va=String(a||'').trim();
  const vb=String(b||'').trim();
  if(va!==vb){if(!va)return 1;if(!vb)return -1;return compareText(va,vb)}
  return 0;
 };
 const compareDate=(a:unknown,b:unknown)=>{
  const ta=Date.parse(String(a||''));
  const tb=Date.parse(String(b||''));
  if(Number.isFinite(ta)&&Number.isFinite(tb))return ta-tb;
  if(Number.isFinite(ta))return -1;
  if(Number.isFinite(tb))return 1;
  return 0;
 };
 const compareSubSection=(a:Customer,b:Customer)=>compareValue(a.fields['Sub-Section'],b.fields['Sub-Section'])||compareValue(a.salesperson,b.salesperson)||compareText(a.name||'',b.name||'')||compareText(a.id,b.id);
 const sorters:Record<string,(a:Customer,b:Customer)=>number>={
  id:(a,b)=>compareText(a.id,b.id),
  name:(a,b)=>compareText(a.name,b.name)||compareText(a.id,b.id),
  outlet:(a,b)=>compareValue(a.outlet,b.outlet)||compareSubSection(a,b),
  channel:(a,b)=>compareValue(a.fields['Sub Channel'],b.fields['Sub Channel'])||compareSubSection(a,b),
  salesperson:(a,b)=>compareValue(a.salesperson,b.salesperson)||compareSubSection(a,b),
  subSection:compareSubSection,
  province:(a,b)=>compareValue(getProvinceCode(a),getProvinceCode(b))||compareSubSection(a,b),
  district:(a,b)=>compareValue(a.fields['District'],b.fields['District'])||compareSubSection(a,b),
  createDate:(a,b)=>compareDate(a.fields['Opening Date'],b.fields['Opening Date'])||compareSubSection(a,b),
  status:(a,b)=>compareValue(a.status,b.status)||compareSubSection(a,b),
 };
 const filtered=customers.filter(c=>(customerGroup==='All'||c.id.toUpperCase().startsWith(customerGroup))&&(!region||c.region===region)&&(salesperson===undefined||salesperson.includes(c.salesperson))&&(subSection===undefined||subSection.includes(String(c.fields['Sub-Section']||'')))&&[...listKeys.map(key=>c[key]),getProvinceCode(c),c.fields['Province'],...c.addresses.flatMap(address=>Object.values(address))].join(' ').toLowerCase().includes(query.toLowerCase()));
 const hasActiveFilters=Boolean(query||region||subSection!==undefined||salesperson!==undefined||customerGroup!=='All');
 const clearAllFilters=()=>{setQuery('');setRegion(undefined);setSubSection(undefined);setSalesperson(undefined);setCustomerGroup('All');setPage(1)};
 const salespersonOptions=[...new Set(customers.filter(c=>subSection===undefined||subSection.includes(String(c.fields['Sub-Section']||''))).map(c=>c.salesperson).filter(Boolean))].sort((a,b)=>a.localeCompare(b)).map(value=>({value,label:value}));
 const activeSorter=sort.key&&sort.order?sorters[sort.key]:compareSubSection;
 const sorted=[...filtered].sort((a,b)=>(sort.order==='descend'?-1:1)*activeSorter(a,b));
 const paged=sorted.slice((page-1)*pageSize,page*pageSize);
 const current=customers.find(c=>recordKey(c)===active);
 const review=(c:Customer)=>{setOpen(ids=>ids.includes(recordKey(c))?ids:[...ids,recordKey(c)]);setActive(recordKey(c))};
 const exportList=()=>{const keys=listKeys;const csv=[keys,...sorted.map(c=>keys.map(k=>k==='type'?formatCustomerType(c[k]):c[k]))].map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='customers.csv';a.click();URL.revokeObjectURL(url)};
 const syncCustomers=async()=>{
  if(syncing)return;
  setSyncing(true);
  try{
   const result=await syncCustomersToExternal(customers);
   const details=[
    typeof result.added==='number'?`${result.added} added`:'',
    typeof result.updated==='number'?`${result.updated} updated`:'',
    typeof result.totalCustomers==='number'?`total ${result.totalCustomers}`:'',
   ].filter(Boolean).join(', ');
   messageApi.success(details?`Synced customers (${details})`:'Customers synced');
  }catch(error){
   messageApi.error(error instanceof Error?error.message:'Unable to sync customers.');
  }finally{
   setSyncing(false);
  }
 };
 const columns:ColumnsType<Customer>=[
  {title:'ID',key:'id',dataIndex:'id',width:135,sortOrder:sort.key==='id'?sort.order:null,sorter:true,render:(_,c)=><Button type="link" className="customer-reference" icon={<ExportOutlined/>} onClick={()=>review(c)}>{c.id}</Button>},
  {title:'Business Name',key:'name',dataIndex:'name',width:300,sortOrder:sort.key==='name'?sort.order:null,sorter:true,render:(value,c)=>{
   const billing=c.addresses.find(address=>address.Account==='Billing');
   const point=billing?addressPoint(billing):null;
   const address=billing?['House No','Street No','Street Name','Village','Commune','District','Province'].map(key=>String(billing[key]||'').trim()).filter(Boolean).join(', '):'';
   const location=point?`${point.lat},${point.lng}`:address;
   return <span className="customer-business-name"><Tooltip title={location?'Open billing address in Google Maps':'No billing location available'}><Button type="link" className="customer-business-map" icon={<EnvironmentOutlined/>} disabled={!location} href={location?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`:undefined} target="_blank" rel="noopener noreferrer" aria-label={`Open billing address for ${c.name} in Google Maps`}/></Tooltip> <span className="customer-business-name-text">{value}</span></span>;
  }},
  {title:'Outlet Type',key:'outlet',dataIndex:'outlet',width:210,sortOrder:sort.key==='outlet'?sort.order:null,sorter:true,render:(value:string)=>value||'—'},
  {title:'Sub Channel',key:'channel',dataIndex:'channel',width:170,sortOrder:sort.key==='channel'?sort.order:null,sorter:true,render:(_:string,record:Customer)=>record.fields['Sub Channel']||'—'},
  {title:'Salesperson',key:'salesperson',dataIndex:'salesperson',width:140,sortOrder:sort.key==='salesperson'?sort.order:null,sorter:true,render:(value:string)=>value||'—'},
  {title:'Sub Section',key:'subSection',width:130,sortOrder:sort.key==='subSection'?sort.order:null,sorter:true,render:(_,c)=>c.fields['Sub-Section']||'—'},
  {title:'Province',key:'province',width:110,sortOrder:sort.key==='province'?sort.order:null,sorter:true,render:(_,c)=>{const code=getProvinceCode(c);const full=String(c.fields['Province']||'').trim();if(!code)return '—';return full&&full!==code?<Tooltip title={full}><span>{code}</span></Tooltip>:code;}},
  {title:'District',key:'district',width:180,sortOrder:sort.key==='district'?sort.order:null,sorter:true,render:(_,c)=>c.fields['District']||'—'},
  {title:'Create Date',key:'createDate',width:140,sortOrder:sort.key==='createDate'?sort.order:null,sorter:true,render:(_,c)=>c.fields['Opening Date']||'—'},
  {title:'Status',key:'status',dataIndex:'status',width:110,sortOrder:sort.key==='status'?sort.order:null,sorter:true,render:value=><Badge status={value==='Active'?'success':'default'} text={value||'—'}/>},
 ];
 return <div ref={workspace} className={`picking-page picking-workspace customer-workspace${active==='list'?' customer-list-active':''}`}>{messageContext}<CustomerListMap customers={filtered} allCustomers={customers} open={mapsOpen} onClose={()=>setMapsOpen(false)}/>
  <div className="picking-list-heading no-print"><div className="picking-list-title"><Button icon={<ArrowLeftOutlined/>} aria-label="Back to CRM" onClick={onBack}/><h1>{listTitle}</h1></div><div className="picking-actions">
    <Button icon={<EnvironmentOutlined/>} onClick={()=>setMapsOpen(true)}>Maps</Button>
    <Button icon={<SyncOutlined spin={syncing}/>} loading={syncing} onClick={()=>void syncCustomers()}>Sync</Button>
    <Tooltip title="Requires a connected customer API"><Button disabled icon={<ImportOutlined/>}>Import</Button></Tooltip>
    <Button icon={<ExportOutlined/>} onClick={exportList}>Export</Button><Tooltip title="Requires a connected customer API"><Button disabled icon={<SwapOutlined/>}>Transfer SE</Button></Tooltip><Button type="primary" icon={<ReloadOutlined/>} aria-label="Reload customers" onClick={()=>{setQuery('');setRegion(undefined);setSalesperson(undefined);setSubSection(undefined);setCustomerGroup('All');setSort({key:'subSection',order:'ascend'});setPage(1)}}>Reload</Button></div></div>
  {syncError&&<Alert type="warning" showIcon message={syncError} style={{marginBottom:16}}/>}
  <Tabs className="picking-record-tabs no-print" type="editable-card" hideAdd activeKey={active} onChange={key=>{setActive(key)}} onEdit={(key,action)=>{if(action==='remove'){setOpen(ids=>ids.filter(id=>id!==key));if(active===key)setActive('list')}}} items={[{key:'list',label:<><UnorderedListOutlined/> {listTitle}</>,closable:false},...open.map(id=>{const customer=customers.find(c=>recordKey(c)===id);return {key:id,label:customer?`${customer.id} · ${customer.name}`:id,closable:true}})]}/>
  <div hidden={active!=='list'} className="customer-list-view"><section className="picking-list-panel">
   <div className="picking-list-controls"><div className="customer-toolbar"><div className="customer-search"><Input aria-label="Search customers" placeholder="Customer number, name or salesperson" allowClear suffix={<SearchOutlined/>} value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/><Button icon={<FileSearchOutlined/>} aria-label="Toggle region filter" aria-expanded={advanced} onClick={()=>setAdvanced(!advanced)}/></div>
   <CheckboxFilter className="customer-subsection-filter" label="Filter by Sub Section" placeholder="All Sub Sections" value={subSection} onChange={value=>{setSubSection(value);const allowed=new Set(customers.filter(c=>value===undefined||value.includes(String(c.fields['Sub-Section']||''))).map(c=>c.salesperson).filter(Boolean));setSalesperson(prev=>{if(!prev)return undefined;const retained=prev.filter(name=>allowed.has(name));return retained.length&&retained.length<allowed.size?retained:undefined});setPage(1)}} options={[...new Set(customers.map(c=>String(c.fields['Sub-Section']||'')).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).map(value=>({value,label:value}))}/>
   <CheckboxFilter className="customer-salesperson-filter" label="Filter by salesperson" placeholder="All salespeople" value={salesperson} onChange={value=>{setSalesperson(value);setPage(1)}} options={salespersonOptions}/>
   <Button icon={<ClearOutlined/>} disabled={!hasActiveFilters} onClick={clearAllFilters}>Clear filters</Button>
   </div>
   {advanced&&<Select className="customer-region" aria-label="Region" placeholder="All regions" allowClear value={region} onChange={v=>{setRegion(v);setPage(1)}} options={[...new Set(customers.map(c=>c.region).filter(Boolean))].sort().map(value=>({value,label:value}))}/>}
   <div className="customer-status-bar"><div className="picking-status-tabs" role="group" aria-label="Customer code group">{['All','SD','C','L','P'].map(value=><Button key={value} className={customerGroup===value?'active':''} aria-pressed={customerGroup===value} onClick={()=>{setCustomerGroup(value);setPage(1)}}>{value}<span>{customers.filter(c=>value==='All'||c.id.toUpperCase().startsWith(value)).length}</span></Button>)}</div><Pagination className="customer-top-pagination no-print" current={page} pageSize={pageSize} total={sorted.length} onChange={(p,size)=>{setPage(p);setPageSize(size)}} showSizeChanger pageSizeOptions={[10,20,50,100]} showTotal={(total,range)=>`${range[0]}-${range[1]} of ${total} items`}/></div></div>
   <Table rowKey={recordKey} size="small" columns={columns} dataSource={paged} scroll={{x:1500,y:'60vh'}} pagination={false} onChange={(_,__,sorter)=>{const currentSorter=Array.isArray(sorter)?sorter[0]:sorter;setSort(currentSorter?.order?{key:String(currentSorter.columnKey||''),order:currentSorter.order}:{});}}/>
  </section></div>
  {current&&(renderDetail?<div key={recordKey(current)}>{renderDetail(current,customers,saveCustomer)}</div>:<CustomerDetail key={recordKey(current)} customer={current} customers={customers} onSave={saveCustomer}/>)}
 </div>;
}
