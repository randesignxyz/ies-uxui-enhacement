import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Checkbox, Empty, Input, Modal } from 'antd';
import { AimOutlined, SearchOutlined } from '@ant-design/icons';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { addressPoint } from './CustomerAddresses';
import type { Customer } from '../Customers';

export default function CustomerListMap({customers,allCustomers,open,onClose}:{customers:Customer[];allCustomers:Customer[];open:boolean;onClose:()=>void}) {
 const [query,setQuery]=useState('');
 const [ready,setReady]=useState(false);
 const [hiddenSEs,setHiddenSEs]=useState<string[]>([]);
 const [codeGroup,setCodeGroup]=useState('All');
 const container=useRef<HTMLDivElement>(null);
 const map=useRef<L.Map|null>(null);
 const points=useMemo(()=>customers.flatMap(customer=>{
  const billing=customer.addresses.find(address=>address.Account==='Billing'&&addressPoint(address));
  const address=billing||customer.addresses.find(address=>addressPoint(address));
  const point=address&&addressPoint(address);
  return address&&point?[{customer,point,address}]:[];
 }),[customers]);
 const colors=useMemo(()=>{
  const palette=['#b39b00','#2563eb','#b91c1c','#15803d','#7c3aed','#c2410c','#0e7490','#be185d','#475569','#6d7c13','#4338ca','#a16207'];
  const names=[...new Set(allCustomers.map(customer=>customer.salesperson||'Unassigned'))].sort((a,b)=>a.localeCompare(b));
  return new Map(names.map((name,index)=>[name,palette[index]||`hsl(${Math.round(index*137.508)%360}, 65%, 38%)`]));
 },[allCustomers]);
 const legend=useMemo(()=>[...new Set(points.map(p=>p.customer.salesperson||'Unassigned'))].sort((a,b)=>a.localeCompare(b)).map(name=>({name,color:colors.get(name)||'#64748b',count:points.filter(p=>(p.customer.salesperson||'Unassigned')===name).length})),[points,colors]);
 const searchedPoints=useMemo(()=>{
  const term=query.trim().toLocaleLowerCase();
  return term?points.filter(({customer,address})=>[customer.id,customer.name,customer.salesperson,...Object.values(address)].join(' ').toLocaleLowerCase().includes(term)):points;
 },[points,query]);
 const visiblePoints=useMemo(()=>searchedPoints.filter(p=>!hiddenSEs.includes(p.customer.salesperson||'Unassigned')&&(codeGroup==='All'||p.customer.id.toUpperCase().startsWith(codeGroup))),[searchedPoints,hiddenSEs,codeGroup]);
 const selectedCount=legend.filter(item=>!hiddenSEs.includes(item.name)).length;
 const resetView=()=>{if(!map.current||!visiblePoints.length)return;map.current.fitBounds(L.latLngBounds(visiblePoints.map(p=>L.latLng(p.point.lat,p.point.lng))),{padding:[40,40],maxZoom:15})};
 useEffect(()=>{
  if(!open||!ready||!container.current||!points.length)return;
  const instance=L.map(container.current,{scrollWheelZoom:true});map.current=instance;
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19}).addTo(instance);
  const grouped=new Map<string,typeof points>();
  visiblePoints.forEach(point=>{const key=`${point.point.lat},${point.point.lng}`;const existing=grouped.get(key);if(existing)existing.push(point);else grouped.set(key,[point])});
  grouped.forEach(group=>{
   const pinColors=[...new Set(group.map(p=>colors.get(p.customer.salesperson||'Unassigned')||'#64748b'))];
   const background=pinColors.length===1?pinColors[0]:`conic-gradient(${pinColors.map((color,index)=>`${color} ${index*100/pinColors.length}% ${(index+1)*100/pinColors.length}%`).join(',')})`;
   const icon=L.divIcon({className:'customer-outlet-pin',html:`<span style="background:${background}"></span>`,iconSize:[32,42],iconAnchor:[16,42]});
   const content=document.createElement('div');content.className='customer-list-map-popup';
   group.forEach(({customer,address,point})=>{
    const section=document.createElement('div');
    const name=document.createElement('strong');name.textContent=customer.name;section.append(name);
    const reference=document.createElement('div');reference.textContent=`${customer.id} · ${address.Account} address`;section.append(reference);
    const salesperson=document.createElement('div');salesperson.textContent=`SE: ${customer.salesperson||'Unassigned'}`;const swatch=document.createElement('span');swatch.className='customer-map-legend-dot';swatch.style.background=colors.get(customer.salesperson||'Unassigned')||'#64748b';salesperson.prepend(swatch);section.append(salesperson);
    const fullAddress=document.createElement('div');fullAddress.textContent=['House No','Street No','Street Name','Village','Commune','District','Province'].map(key=>String(address[key]||'').trim()).filter(Boolean).join(', ');section.append(fullAddress);
    const link=document.createElement('a');link.textContent='Open in Google Maps';link.href=`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${point.lat},${point.lng}`)}`;link.target='_blank';link.rel='noopener noreferrer';section.append(link);
    content.append(section);
   });
   L.marker(group[0].point,{icon,title:group.map(p=>`${p.customer.name} · ${p.customer.salesperson||'Unassigned'}`).join(' · ')}).addTo(instance).bindPopup(content,{maxHeight:280});
  });
  L.control.scale({imperial:false}).addTo(instance);
  const fit=()=>{instance.invalidateSize();instance.fitBounds(L.latLngBounds((visiblePoints.length?visiblePoints:points).map(p=>L.latLng(p.point.lat,p.point.lng))),{padding:[40,40],maxZoom:15})};
  fit();const observer=new ResizeObserver(()=>instance.invalidateSize());observer.observe(container.current);
  return()=>{observer.disconnect();instance.remove();map.current=null};
 },[open,ready,points,visiblePoints,colors]);
 return <Modal title={`Customer Map (${visiblePoints.length} of ${customers.length})`} open={open} onCancel={onClose} footer={<Button onClick={onClose}>Close</Button>} width={1200} destroyOnClose afterOpenChange={value=>{setReady(value);if(!value){setHiddenSEs([]);setCodeGroup('All');setQuery('')}}}>
  <Input className="customer-map-search" aria-label="Search customers on map" placeholder="Search customers" prefix={<SearchOutlined/>} allowClear value={query} onChange={event=>setQuery(event.target.value)}/>
  <div className="picking-status-tabs customer-map-code-filters" role="group" aria-label="Map customer code group">{['All','SD','C','L','P'].map(group=><Button key={group} className={codeGroup===group?'active':''} aria-pressed={codeGroup===group} onClick={()=>setCodeGroup(group)}>{group}<span>{searchedPoints.filter(p=>!hiddenSEs.includes(p.customer.salesperson||'Unassigned')&&(group==='All'||p.customer.id.toUpperCase().startsWith(group))).length}</span></Button>)}</div>
  {points.length?<div className="customer-list-map-layout">
   <aside className="customer-map-se-sidebar" aria-label="Salespeople"><h3>Salespeople <span>({selectedCount} of {legend.length})</span></h3><div className="customer-map-se-select-all"><Checkbox checked={selectedCount===legend.length} indeterminate={selectedCount>0&&selectedCount<legend.length} onChange={event=>setHiddenSEs(event.target.checked?[]:legend.map(item=>item.name))}>Select all</Checkbox></div><ul className="customer-map-se-list">{legend.map(item=><li key={item.name}><Checkbox className="customer-map-se-checkbox" checked={!hiddenSEs.includes(item.name)} onChange={event=>setHiddenSEs(names=>event.target.checked?names.filter(name=>name!==item.name):[...names,item.name])}><span className="customer-map-se-option"><i className="customer-map-legend-dot" style={{background:item.color}} aria-hidden="true"/><span className="customer-map-se-name">{item.name}</span><span className="customer-map-se-count" aria-label={`${item.count} customers`}>{item.count}</span></span></Checkbox></li>)}</ul></aside>
   <div className="customer-map-wrapper"><div ref={container} className="customer-map-canvas customer-list-map-canvas" aria-label="Selected salesperson customer locations"/>{!visiblePoints.length&&<div className="customer-map-no-selection">{selectedCount===0?'No salespeople selected':'No customers match your search or filters'}</div>}<Button className="customer-map-center" icon={<AimOutlined/>} aria-label="Show selected customer locations" disabled={!visiblePoints.length} onClick={resetView}/></div>
  </div>:<Empty description="No customer coordinates available"/>}
 </Modal>;
}
