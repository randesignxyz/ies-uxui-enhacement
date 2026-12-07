import { useState } from 'react';
import { Button, DatePicker, Drawer, Empty, Form, Input, InputNumber, Popconfirm, Table } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { RecordInformationCard } from './RecordDetail';
import type { Customer } from '../Customers';

export type PosmItem={id:string;category:string;item:string;quantity:number;installed:string;effective:string;expiry:string;remarks:string};
export default function CustomerPosm({customer,onSave}:{customer:Customer;onSave:(customer:Customer)=>void}) {
 const [editing,setEditing]=useState<PosmItem|null|undefined>(undefined);
 const [form]=Form.useForm();
 const rows=customer.posm||[];
 const update=(items:PosmItem[],action:string,description:string)=>onSave({...customer,posm:items,activity:[...(customer.activity||[]),{action,description,at:new Date().toISOString(),by:'Admin Admin'}]});
 const edit=(row:PosmItem|null)=>{form.resetFields();form.setFieldsValue(row?{...row,installed:row.installed?dayjs(row.installed):null,effective:row.effective?dayjs(row.effective):null,expiry:row.expiry?dayjs(row.expiry):null}:{quantity:1});setEditing(row)};
 const date=(value:string)=>value?dayjs(value).format('DD-MMM-YYYY'):'—';
 return <>
  <RecordInformationCard title="Point-of-sale materials"><Table rowKey="id" size="small" scroll={{x:1200}} pagination={false} dataSource={rows} locale={{emptyText:<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No data"/>}} columns={[
   {title:'Category',dataIndex:'category',width:140},
   {title:'Item',dataIndex:'item',width:200},
   {title:'Quantity',dataIndex:'quantity',width:100,align:'right'},
   {title:'Date Installed',dataIndex:'installed',width:145,render:date},
   {title:'Effective Date',dataIndex:'effective',width:145,render:date},
   {title:'Expiry Date',dataIndex:'expiry',width:145,render:date},
   {title:'Remarks',dataIndex:'remarks',width:220,render:value=>value||'—'},
   {title:'Actions',key:'actions',width:95,render:(_,row)=><div className="picking-actions"><Button type="text" icon={<EditOutlined/>} aria-label={`Edit ${row.item}`} onClick={()=>edit(row)}/><Popconfirm title="Remove this POSM item?" onConfirm={()=>update(rows.filter(item=>item.id!==row.id),'POSM item removed',`Removed ${row.item}.`)}><Button type="text" danger icon={<DeleteOutlined/>} aria-label={`Remove ${row.item}`}/></Popconfirm></div>},
  ]}/><div className="customer-posm-footer no-print"><Button block type="dashed" icon={<PlusOutlined/>} onClick={()=>edit(null)}>New Item</Button></div></RecordInformationCard>
  <Drawer title={editing?'Edit POSM Item':'New POSM Item'} open={editing!==undefined} onClose={()=>setEditing(undefined)} width={540} extra={<Button type="primary" onClick={()=>form.submit()}>Save</Button>}>
   <p className="customer-data-note">Changes apply to this demo session.</p>
   <Form form={form} layout="vertical" onFinish={values=>{
    const row:PosmItem={id:editing?.id||crypto.randomUUID(),category:values.category.trim(),item:values.item.trim(),quantity:values.quantity,installed:values.installed?.format('YYYY-MM-DD')||'',effective:values.effective?.format('YYYY-MM-DD')||'',expiry:values.expiry?.format('YYYY-MM-DD')||'',remarks:values.remarks?.trim()||''};
    update(editing?rows.map(item=>item.id===row.id?row:item):[...rows,row],editing?'POSM item updated':'POSM item added',`${row.item} · Quantity: ${row.quantity}.`);setEditing(undefined);
   }}>
    <Form.Item name="category" label="Category" rules={[{required:true,whitespace:true,message:'Enter a category'}]}><Input/></Form.Item>
    <Form.Item name="item" label="Item" rules={[{required:true,whitespace:true,message:'Enter an item'}]}><Input/></Form.Item>
    <Form.Item name="quantity" label="Quantity" rules={[{required:true,message:'Enter a quantity'}]}><InputNumber min={1} precision={0}/></Form.Item>
    <Form.Item name="installed" label="Date Installed"><DatePicker format="DD-MMM-YYYY"/></Form.Item>
    <Form.Item name="effective" label="Effective Date"><DatePicker format="DD-MMM-YYYY"/></Form.Item>
    <Form.Item name="expiry" label="Expiry Date" dependencies={['effective']} rules={[({getFieldValue})=>({validator(_,value){const effective=getFieldValue('effective');return value&&effective&&value.isBefore(effective,'day')?Promise.reject(new Error('Expiry date must be on or after the effective date')):Promise.resolve()}})]}><DatePicker format="DD-MMM-YYYY"/></Form.Item>
    <Form.Item name="remarks" label="Remarks"><Input.TextArea autoSize={{minRows:3,maxRows:6}} maxLength={1000}/></Form.Item>
   </Form>
  </Drawer>
 </>;
}
