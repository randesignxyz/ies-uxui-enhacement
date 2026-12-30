import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Descriptions, Empty, Slider, Switch, Typography, Tooltip, message } from 'antd';
import { AimOutlined, CopyOutlined, EnvironmentOutlined, ExportOutlined } from '@ant-design/icons';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { RecordInformationCard, MissingValue } from './RecordDetail';
import { formatCustomerType, type Customer } from '../Customers';

type Address = Customer['addresses'][number];
type Point = {lat:number;lng:number};
type MapAddress = {point:Point;label:string};
export function addressPoint(address:Address):Point|null {
 const text=String(address['Mapping Coordinate']||'').trim();
 if(!/^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(text))return null;
 const [lat,lng]=text.split(',').map(Number);
 return Math.abs(lat)<=90&&Math.abs(lng)<=180?{lat,lng}:null;
}
function popup(text:string){const element=document.createElement('span');element.textContent=text;return element}
function distance(a:Point,b:Point){const rad=Math.PI/180;const dlat=(b.lat-a.lat)*rad;const dlng=(b.lng-a.lng)*rad;const h=Math.sin(dlat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dlng/2)**2;return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(Math.max(0,1-h)))}
function OutletMap({point,customer,customers,label,locations,mapTitle,focus}:{focus?:MapAddress|null;point:Point;customer:Customer;customers:Customer[];label?:string;locations?:MapAddress[];mapTitle?:string}) {
 const pins=useRef<Map<string,L.Marker>>(new Map());
 const container=useRef<HTMLDivElement>(null);const map=useRef<L.Map|null>(null);const layer=useRef<L.LayerGroup|null>(null);
 const [nearby,setNearby]=useState(false);const [radius,setRadius]=useState(5);
 const candidates=customers.filter(c=>c.id!==customer.id).flatMap(c=>{const address=c.addresses.find(a=>a.Account==='Billing'&&addressPoint(a));const p=address&&addressPoint(address);return p&&distance(point,p)<=radius?[{customer:c,point:p}]:[]});
 useEffect(()=>{if(!container.current)return;const instance=L.map(container.current,{scrollWheelZoom:false}).setView(point,14);map.current=instance;
 L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19}).addTo(instance);
 const icon=L.divIcon({className:'customer-outlet-pin',html:'<span></span>',iconSize:[32,42],iconAnchor:[16,42]});
 const addresses=locations||[{point,label:customer.name}];
 const grouped=new Map<string,{point:Point;labels:string[]}>();
 addresses.forEach(address=>{const key=`${address.point.lat},${address.point.lng}`;const group=grouped.get(key);if(group)group.labels.push(address.label);else grouped.set(key,{point:address.point,labels:[address.label]})});
 grouped.forEach(address=>{const marker=L.marker(address.point,{icon,title:address.labels.join(' · ')}).addTo(instance).bindPopup(popup(address.labels.join(' · ')));address.labels.forEach(label=>pins.current.set(label,marker))});
 if(locations&&locations.length>1)instance.fitBounds(L.latLngBounds(locations.map(address=>L.latLng(address.point.lat,address.point.lng))),{padding:[40,40],maxZoom:16});
 L.control.scale({imperial:false}).addTo(instance);layer.current=L.layerGroup().addTo(instance);
 const observer=new ResizeObserver(()=>instance.invalidateSize());observer.observe(container.current);
 return()=>{observer.disconnect();instance.remove();pins.current.clear();map.current=null;layer.current=null};
 },[point.lat,point.lng,customer.id,customer.name,locations]);
 useEffect(()=>{if(focus&&map.current){map.current.setView(focus.point,16);pins.current.get(focus.label)?.openPopup()}},[focus,locations]);
 useEffect(()=>{const instance=map.current;const markers=layer.current;if(!instance||!markers)return;markers.clearLayers();if(!nearby||locations)return;
 const circle=L.circle(point,{radius:radius*1000,color:'#b39b00',weight:1,fillOpacity:0.06}).addTo(markers);
 candidates.forEach(c=>L.circleMarker(c.point,{radius:7,color:'#fff',weight:2,fillColor:'#b39b00',fillOpacity:1}).addTo(markers).bindPopup(popup(`${c.customer.name} · ${distance(point,c.point).toFixed(1)} km`)));
 instance.fitBounds(circle.getBounds(),{padding:[20,20],maxZoom:14});
 },[nearby,radius,point.lat,point.lng,customer.id,customer.name,customers,locations]);
 const url=`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${point.lat},${point.lng}`)}`;
 return <div className="customer-outlet-location"><div className="customer-map-heading"><h3><EnvironmentOutlined/> {mapTitle||(locations?`Address locations (${locations.length})`:'Outlet location')}</h3>{!locations&&<div className="picking-actions no-print"><Typography.Text copyable={{text:url}}>Copy address link</Typography.Text><Button icon={<ExportOutlined/>} href={url} target="_blank" rel="noopener noreferrer">Open in Google Maps</Button></div>}</div>
 <div className="customer-map-wrapper"><div ref={container} className="customer-map-canvas" aria-label={label||`Billing location of ${customer.name}`}/><Button className="customer-map-center no-print" aria-label={locations?"Show all address locations":"Center on outlet"} icon={<AimOutlined/>} onClick={()=>locations&&locations.length>1?map.current?.fitBounds(L.latLngBounds(locations.map(address=>L.latLng(address.point.lat,address.point.lng))),{padding:[40,40],maxZoom:16}):map.current?.setView(point,14)}/></div>
 {!locations&&<div className="customer-map-controls no-print"><div className="customer-nearby-control"><div><strong>Nearby customers</strong><span>{nearby?`${candidates.length} customers within ${radius} km`:`Within ${radius} km of this location`}</span></div><Switch checked={nearby} onChange={setNearby} aria-label="Show nearby customers"/></div><div className="customer-radius-control"><div><strong>Distance radius</strong><span>{radius} km</span></div><Slider min={1} max={20} value={radius} onChange={setRadius} marks={{1:'1 km',5:'5 km',10:'10 km',20:'20 km'}} tooltip={{formatter:v=>`${v} km`}} aria-label="Nearby customer distance"/></div></div>}
 </div>;
}
export default function CustomerAddresses({customer,customers}:{customer:Customer;customers:Customer[]}) {
 const [mapVisible,setMapVisible]=useState(false);
 const [messageApi,messageContext]=message.useMessage();
 const copyMapLink=async(url:string)=>{try{await navigator.clipboard.writeText(url);messageApi.success('Map link copied')}catch{messageApi.error('Unable to copy map link. Please try again.')}};
 const billingAllowed=formatCustomerType(customer.type||customer.fields['Customer Type'])!=='L'&&!customer.id.trim().toUpperCase().startsWith('L');
 const billing=billingAllowed?customer.addresses.filter(a=>a.Account==='Billing'):[];
 const shipping=customer.addresses.filter(a=>a.Account==='Shipping').sort((a,b)=>String(a['Billing/Shipping Address']||'').localeCompare(String(b['Billing/Shipping Address']||''),'en',{numeric:true,sensitivity:'base'}));
 const locations=useMemo(()=>customer.addresses.filter(address=>(billingAllowed&&address.Account==='Billing')||address.Account==='Shipping').flatMap(address=>{const point=addressPoint(address);return point?[{point,label:`${address.Account} · ${address['Billing/Shipping Address']||'Address'}`}]:[]}),[customer.addresses,billingAllowed]);
 const render=(address:Address,index:number)=>{
  const addressKey=`${address.Account}-${address['Billing/Shipping Address']}-${index}`;
  const title=String(address['Billing/Shipping Address']||'').trim()||`${address.Account} address`;
  const point=addressPoint(address);
  const fullAddress=String(address['Full address']||'').trim()||['House No','Street No','Street Name','Village','Commune','District','Province'].map(key=>String(address[key]||'').trim()).filter(Boolean).join(', ');
  const location=point?`${point.lat},${point.lng}`:fullAddress;
  const mapUrl=location?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`:'';
  return <section key={addressKey} className="customer-shipping-entry" aria-label={title}><div className="customer-shipping-entry-header"><h3>{title}</h3><span className="customer-full-address-actions no-print"><Tooltip title={mapUrl?'Copy map link':'No location supplied for this address'}><span><Button size="small" icon={<CopyOutlined/>} aria-label={`Copy map link for ${address.Account}: ${title}`} disabled={!mapUrl} onClick={()=>void copyMapLink(mapUrl)}/></span></Tooltip><Tooltip title={mapUrl?'View on map (opens in a new tab)':'No location supplied for this address'}><span><Button size="small" icon={<EnvironmentOutlined/>} aria-label={`View ${address.Account}: ${title} on map (opens in a new tab)`} disabled={!mapUrl} href={mapUrl||undefined} target="_blank" rel="noopener noreferrer"/></span></Tooltip></span></div><Descriptions layout="horizontal" column={{xs:1,sm:2,lg:3}} items={[{key:'fullAddress',label:'Full Address',span:{xs:1,sm:2,lg:2},children:fullAddress||<MissingValue/>},{key:'Hotspot',label:'Hotspot',span:{xs:1,sm:2,lg:1},children:address.Hotspot||<MissingValue/>},{key:'Direction',label:'Direction',span:{xs:1,sm:1,lg:2},children:address.Direction&&String(address.Direction).trim()!=='0'?address.Direction:<MissingValue/>},{key:'coordinates',label:'Coordinates',children:address['Mapping Coordinate']||<MissingValue/>}]}/></section>;
 };
 const group=(name:string,addresses:Address[])=><RecordInformationCard title={`${name} Addresses (${addresses.length})`}>
  {addresses.length?<div className="customer-shipping-group">{addresses.map(render)}</div>:<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={`No ${name.toLowerCase()} addresses supplied`}/>}
 </RecordInformationCard>;
 return <>
  {messageContext}
  <div className="customer-address-map-toolbar no-print"><Tooltip title={locations.length?undefined:'No valid address coordinates supplied'}><span className="customer-map-toggle"><EnvironmentOutlined/><span>Map View</span><Switch size="small" checked={mapVisible&&locations.length>0} disabled={!locations.length} aria-label={billingAllowed?'Map View for all billing and shipping addresses':'Map View for shipping addresses'} onChange={setMapVisible}/></span></Tooltip></div>
  {mapVisible&&locations.length>0&&<div className="customer-address-shared-map"><RecordInformationCard title="Address Map"><OutletMap point={locations[0].point} customer={customer} customers={customers} locations={locations} label={billingAllowed?'All billing and shipping address locations':'All shipping address locations'} mapTitle={billingAllowed?`Billing & shipping locations (${locations.length})`:`Shipping locations (${locations.length})`}/>{locations.length<billing.length+shipping.length&&<p className="customer-shipping-map-note">{billing.length+shipping.length-locations.length} address(es) without valid coordinates cannot be shown on the map.</p>}</RecordInformationCard></div>}
  {billingAllowed&&group('Billing',billing)}{group('Shipping',shipping)}
 </>;
}
