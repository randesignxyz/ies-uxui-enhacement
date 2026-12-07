import { useRef, useState } from 'react';
import { Button, Empty, Image, Popconfirm, message } from 'antd';
import { DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import { RecordInformationCard } from './RecordDetail';
import type { Customer } from '../Customers';

export type CustomerPhoto={id:string;name:string;url:string;uploadedAt:string};
export default function CustomerPhotos({customer,onSave}:{customer:Customer;onSave:(customer:Customer)=>void}) {
 const input=useRef<HTMLInputElement>(null);
 const [uploading,setUploading]=useState(false);
 const photos=customer.photos||[];
 const upload=async(files:File[])=>{
  setUploading(true);
  const added:CustomerPhoto[]=[];
  for(const file of files){
   if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)){message.error(`${file.name}: choose a JPG, PNG, WebP, or GIF image.`);continue}
   if(file.size>10*1024*1024){message.error(`${file.name}: maximum size is 10 MB.`);continue}
   try{
    const url=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file)});
    await new Promise<void>((resolve,reject)=>{const image=new window.Image();image.onload=()=>resolve();image.onerror=()=>reject(new Error('Invalid image'));image.src=url});
    added.push({id:crypto.randomUUID(),name:file.name,url,uploadedAt:new Date().toISOString()});
   }catch{message.error(`Could not load ${file.name}.`)}
  }
  if(added.length)onSave({...customer,photos:[...photos,...added],activity:[...(customer.activity||[]),{action:'Customer photos added',at:new Date().toISOString(),by:'Admin Admin',description:`Added ${added.length} photo${added.length===1?'':'s'}.`}]});
  setUploading(false);
 };
 return <RecordInformationCard title={`Photos (${photos.length})`} actions={<Button icon={<UploadOutlined/>} loading={uploading} onClick={()=>input.current?.click()}>Upload Photos</Button>}>
  <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden aria-label="Upload customer photos" onChange={event=>{const files=Array.from(event.target.files||[]);event.target.value='';void upload(files)}}/>
  <div className="customer-photos-content">
   <p className="customer-data-note">JPG, PNG, WebP or GIF · Up to 10 MB per photo · Stored for this demo session</p>
   {photos.length?<Image.PreviewGroup><div className="customer-photo-grid">{photos.map(photo=><figure className="customer-photo" key={photo.id}><Image src={photo.url} alt={photo.name}/><figcaption><span title={photo.name}>{photo.name}</span><Popconfirm title="Remove this photo?" onConfirm={()=>onSave({...customer,photos:photos.filter(p=>p.id!==photo.id),activity:[...(customer.activity||[]),{action:'Customer photo removed',at:new Date().toISOString(),by:'Admin Admin',description:`Removed ${photo.name}.`}]})}><Button type="text" danger icon={<DeleteOutlined/>} disabled={uploading} aria-label={`Remove ${photo.name}`}/></Popconfirm></figcaption></figure>)}</div></Image.PreviewGroup>:<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No photos uploaded for this customer"/>}
  </div>
 </RecordInformationCard>;
}
