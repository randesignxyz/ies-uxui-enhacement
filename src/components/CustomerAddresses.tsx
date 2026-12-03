import { useEffect, useRef, useState } from 'react';
import { Button, Descriptions, Empty, Select, Slider, Switch, Tabs, Typography } from 'antd';
import { AimOutlined, EnvironmentOutlined, ExportOutlined } from '@ant-design/icons';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { RecordInformationCard } from './RecordDetail';
import type { Customer } from '../Customers';

type Address = Customer['addresses'][number];
type Point = {lat:number;lng:number};
export function addressPoint(address:Address):Point|null {
 const text=String(address['Mapping Coordinate']||'').trim();
 if(!/^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(text))return null;
 const [lat,lng]=text.split(',').map(Number);
 return Math.abs(lat)<=90&&Math.abs(lng)<=180?{lat,lng}:null;
}
function popup(text:string){const element=document.createElement('span');element.textContent=text;return element}
function distance(a:Point,b:Point){const rad=Math.PI/180;const dlat=(b.lat-a.lat)*rad;const dlng=(b.lng-a.lng)*rad;const h=Math.sin(dlat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dlng/2)**2;return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(Math.max(0,1-h)))}
function OutletMap({point,customer,customers}:{point:Point;customer:Customer;customers:Customer[]}) {
 const container=useRef<HTMLDivElement>(null);const map=useRef<L.Map|null>(null);const layer=useRef<L.LayerGroup|null>(null);
 const [nearby,setNearby]=useState(false);const [radius,setRadius]=useState(5);
 const candidates=customers.filter(c=>c.id!==customer.id).flatMap(c=>{const address=c.addresses.find(a=>a.Account==='Billing'&&addressPoint(a));const p=address&&addressPoint(address);return p&&distance(point,p)<=radius?[{customer:c,point:p}]:[]});
 useEffect(()=>{if(!container.current)return;const instance=L.map(container.current,{scrollWheelZoom:false}).setView(point,14);map.current=instance;
 L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19}).addTo(instance);
 const icon=L.divIcon({className:'customer-outlet-pin',html:'<span></span>',iconSize:[32,42],iconAnchor:[16,42]});
 L.marker(point,{icon,title:customer.name}).addTo(instance).bindPopup(popup(customer.name));
 L.control.scale({imperial:false}).addTo(instance);layer.current=L.layerGroup().addTo(instance);
 const observer=new ResizeObserver(()=>instance.invalidateSize());observer.observe(container.current);
 return()=>{observer.disconnect();instance.remove();map.current=null;layer.current=null};
 },[point.lat,point.lng,customer.id,customer.name]);
 useEffect(()=>{const instance=map.current;const markers=layer.current;if(!instance||!markers)return;markers.clearLayers();if(!nearby)return;
 const circle=L.circle(point,{radius:radius*1000,color:'#b39b00',weight:1,fillOpacity:0.06}).addTo(markers);
 candidates.forEach(c=>L.circleMarker(c.point,{radius:7,color:'#fff',weight:2,fillColor:'#b39b00',fillOpacity:1}).addTo(markers).bindPopup(popup(`${c.customer.name} · ${distance(point,c.point).toFixed(1)} km`)));
 instance.fitBounds(circle.getBounds(),{padding:[20,20],maxZoom:14});
 },[nearby,radius,point.lat,point.lng,customer.id,customer.name,customers]);
 const url=`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${point.lat},${point.lng}`)}`;
 return <div className="customer-outlet-location"><div className="customer-map-heading"><h3><EnvironmentOutlined/> Outlet location</h3><div className="picking-actions no-print"><Typography.Text copyable={{text:url}}>Copy address link</Typography.Text><Button icon={<ExportOutlined/>} href={url} target="_blank" rel="noopener noreferrer">Open in Google Maps</Button></div></div>
 <div className="customer-map-wrapper"><div ref={container} className="customer-map-canvas" aria-label={`Billing location of ${customer.name}`}/><Button className="customer-map-center no-print" aria-label="Center on outlet" icon={<AimOutlined/>} onClick={()=>map.current?.setView(point,14)}/></div>
 <div className="customer-map-controls no-print"><div className="customer-nearby-control"><div><strong>Nearby customers</strong><span>{nearby?`${candidates.length} customers within ${radius} km`:`Within ${radius} km of this location`}</span></div><Switch checked={nearby} onChange={setNearby} aria-label="Show nearby customers"/></div><div className="customer-radius-control"><div><strong>Distance radius</strong><span>{radius} km</span></div><Slider min={1} max={20} value={radius} onChange={setRadius} marks={{1:'1 km',5:'5 km',10:'10 km',20:'20 km'}} tooltip={{formatter:v=>`${v} km`}} aria-label="Nearby customer distance"/></div></div>
 </div>;
}
export default function CustomerAddresses({customer,customers}:{customer:Customer;customers:Customer[]}) {
 const [tab,setTab]=useState('billing');const [selected,setSelected]=useState(0);
 const billing=customer.addresses.filter(a=>a.Account==='Billing');const shipping=customer.addresses.filter(a=>a.Account==='Shipping');
 const render=(address:Address,index:number,map:boolean)=>{const point=addressPoint(address);return <RecordInformationCard key={`${address['Billing/Shipping Address']}-${index}`} title={String(address['Billing/Shipping Address']||`${map?'Billing':'Shipping'} address`)}><Descriptions layout="horizontal" column={{xs:1,sm:2,lg:3}} items={['House No','Street No','Street Name','Province','District','Commune','Village','Hotspot','Direction','Mapping Coordinate'].map(key=>({key,label:key,children:address[key]||'—'}))}/>{map&&(point?<OutletMap point={point} customer={customer} customers={customers}/>:<Empty className="customer-map-empty" image={Empty.PRESENTED_IMAGE_SIMPLE} description="No valid coordinates supplied for this billing address"/>)}</RecordInformationCard>};
 return <><Tabs className="customer-address-tabs no-print" activeKey={tab} onChange={setTab} items={[{key:'billing',label:`Billing (${billing.length})`},{key:'shipping',label:`Shipping (${shipping.length})`}]}/>{tab==='billing'?<>{billing.length>1&&<Select aria-label="Billing address" className="customer-billing-selector" value={selected} onChange={setSelected} options={billing.map((a,i)=>({value:i,label:String(a['Billing/Shipping Address'])}))}/>} {billing.length?render(billing[selected]||billing[0],selected,true):<RecordInformationCard title="Billing address"><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No billing address supplied"/></RecordInformationCard>}</>:shipping.length?shipping.map((a,i)=>render(a,i,false)):<RecordInformationCard title="Shipping addresses"><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No shipping addresses supplied"/></RecordInformationCard>}</>;
}
