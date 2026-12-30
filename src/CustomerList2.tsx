import { useEffect, useState } from 'react';
import { Alert } from 'antd';
import CustomerList2Detail from './CustomerList2Detail';
import Customers from './Customers';
import type { Customer } from './Customers';
import { useRegistrationCustomers } from './registrationRecords';

export default function CustomerList2({onBack}:{onBack:()=>void}) {
 const {customers:registrationCustomers,saveCustomer:saveRegistration}=useRegistrationCustomers();
 const [localCustomers,setLocalCustomers]=useState<Customer[]>([]);
 const [loadError,setLoadError]=useState(false);
 useEffect(()=>{
  if(!import.meta.env.DEV)return;
  const controller=new AbortController();
  const load=async()=>{
   try{
    const response=await fetch('/__local/customer-master',{cache:'no-store',signal:controller.signal});
    if(!response.ok)throw new Error('Local customers unavailable');
    const rows:unknown=await response.json();
    if(!Array.isArray(rows)||rows.some(row=>!row||typeof row.id!=='string'||!row.fields||!Array.isArray(row.addresses)||row.privateLocal!==true))throw new Error('Invalid local customer data');
    if(!controller.signal.aborted){setLocalCustomers(rows);setLoadError(false)}
   }catch{if(!controller.signal.aborted)setLoadError(true)}
  };
  void load();
  import.meta.hot?.on('private-customers-updated',load);
  return()=>{controller.abort();import.meta.hot?.off('private-customers-updated',load)};
 },[]);
 const existingIds=new Set(registrationCustomers.map(customer=>customer.id));
 const customers=[...registrationCustomers,...localCustomers.filter(customer=>!existingIds.has(customer.id))];
 return <>{loadError&&<Alert type="warning" showIcon message="Local customer records could not be loaded. Check that this page is open on localhost."/>}<Customers listTitle="Customer List 2" initialCustomers={customers} renderDetail={(customer,customers,onSave)=><CustomerList2Detail customer={customer} customers={customers} onSave={updated=>updated.fields['Source Form No']?saveRegistration(updated):onSave(updated)}/>} onBack={onBack}/></>;
}
