import CustomerList2Detail from './CustomerList2Detail';
import Customers from './Customers';
import { customerList2Data } from './data/customerList2';

export default function CustomerList2({onBack}:{onBack:()=>void}) {
 return <Customers listTitle="Customer List 2" initialCustomers={customerList2Data} renderDetail={(customer,customers,onSave)=><CustomerList2Detail customer={customer} customers={customers} onSave={onSave}/>} onBack={onBack}/>;
}
