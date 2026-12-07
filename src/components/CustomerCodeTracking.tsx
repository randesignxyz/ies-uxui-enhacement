import { useState } from 'react';
import { Button, Descriptions, Modal, Typography, Form, Input } from 'antd';
import { EditOutlined } from '@ant-design/icons';
import { ActivityLog, type ActivityEntry } from './ActivityLog';
import type { Customer } from '../Customers';

const codes=['ID L9','ID L0','ID M0','ID C0'] as const;
const labels:Record<string,string>={'ID L9':'L9 Customer','ID L0':'L0 Customer','ID M0':'M0 Customer','ID C0':'C0 Customer'};
export type CodeChange=ActivityEntry & {before:Record<string,string>;after:Record<string,string>;remarks:string};
export default function CustomerCodeTracking({customer,onSave}:{customer:Customer;onSave:(customer:Customer)=>void}) {
 const [editing,setEditing]=useState(false);
 const [form]=Form.useForm();
 const [view,setView]=useState<CodeChange|null>(null);
 const current=Object.fromEntries(codes.map(code=>[code,String(customer.fields[code]||(code==='ID C0'&&customer.id.startsWith('C')?customer.id:''))]));
 const imported:CodeChange[]=codes.map(code=>({action:labels[code],at:'',by:'Source spreadsheet',description:(customer.codeHistory?.[0]?.before[code]??current[code])||'—',before:{[code]:customer.codeHistory?.[0]?.before[code]??current[code]},after:{[code]:customer.codeHistory?.[0]?.before[code]??current[code]},remarks:''}));
 const changes:CodeChange[]=(customer.codeHistory||[]).flatMap(entry=>codes.filter(code=>entry.before[code]!==entry.after[code]).map(code=>({...entry,action:labels[code],description:`${entry.before[code]||'—'} → ${entry.after[code]||'—'}`,before:{[code]:entry.before[code]},after:{[code]:entry.after[code]}})));
 const history=[...imported.reverse(),...changes];
 return <>
  <div className="customer-code-toolbar"><Button icon={<EditOutlined/>} onClick={()=>{form.setFieldsValue({...current,remarks:''});setEditing(true)}}>Update Customer Codes</Button></div>
  <Modal title={`Customer Code: ${customer.id}`} open={editing} onCancel={()=>setEditing(false)} onOk={()=>form.submit()} okText="Save changes" width={640}>
   <Form form={form} layout="vertical" onFinish={values=>{
    const after={...current,...Object.fromEntries(codes.filter(code=>code!=='ID C0').map(code=>[code,String(values[code]||'').trim()]))};
    const changed=codes.filter(code=>current[code]!==after[code]);
    if(!changed.length){setEditing(false);return}
    const entry:CodeChange={action:'Customer codes updated',at:new Date().toISOString(),by:'Admin Admin',description:`Updated ${changed.map(code=>labels[code]).join(', ')}.`,before:{...current},after,remarks:values.remarks?.trim()||''};
    onSave({...customer,fields:{...customer.fields,...after},codeHistory:[...(customer.codeHistory||[]),entry],activity:[...(customer.activity||[]),{action:entry.action,at:entry.at,by:entry.by,description:entry.description}]});setEditing(false);
   }}>
    {codes.map(code=>code==='ID C0'?<Form.Item key={code} label={labels[code]}><Typography.Text>{current[code]||'—'}</Typography.Text></Form.Item>:<Form.Item key={code} label={labels[code]} name={code} rules={[{max:40,message:'Use at most 40 characters'}]}><Input allowClear placeholder="Please enter"/></Form.Item>)}
    <Form.Item label="Remarks" name="remarks"><Input.TextArea autoSize={{minRows:3,maxRows:6}} maxLength={1000} placeholder="Reason for this change"/></Form.Item>
   </Form><p className="customer-data-note">Changes apply to this demo session.</p>
  </Modal>
  <ActivityLog entries={history} actionPlacement="action" note="Imported codes are the current spreadsheet values. Historical change dates were not supplied." renderAction={entry=><Button type="link" style={{padding:0,height:'auto',display:'block'}} onClick={()=>setView(entry as CodeChange)}>{entry.at?'View change':'View codes'}</Button>}/>
  <Modal title={`Customer Code: ${customer.id}`} open={!!view} onCancel={()=>setView(null)} footer={<Button onClick={()=>setView(null)}>Close</Button>} width={680}>
   {view&&<><Descriptions layout="horizontal" column={1} items={[...codes.filter(code=>code in view.after).map(code=>({key:code,label:labels[code],children:view.before[code]===view.after[code]?(view.after[code]||'—'):<span><Typography.Text delete type="secondary">{view.before[code]||'—'}</Typography.Text><span aria-label="changed to"> → </span><Typography.Text strong>{view.after[code]||'—'}</Typography.Text></span>})),{key:'remarks',label:'Remarks',children:<span style={{whiteSpace:'pre-wrap'}}>{view.remarks||'—'}</span>},{key:'by',label:view.at?'Changed by':'Source',children:view.by},{key:'at',label:view.at?'Changed at':'Date',children:view.at?new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Phnom_Penh',dateStyle:'medium',timeStyle:'short'}).format(new Date(view.at)):'—'}]}/></>}
  </Modal>
 </>;
}
