import type { Customer } from '../Customers';

export const customerList2Source = [
 ['002540','005957','Hea Rith (Kakab1)','samy.thev','11','11'],
 ['002537','005955','Rukha F&B','khuyseng.huo','11','11'],
 ['002536','005954','Rik Reay Water Park Restaurant','thai.chheun','11','11'],
 ['002538','005956','J2P Mart','kimheak.heng','10','11'],
 ['002534','005953','Seang Soyheang','bunchheang.mey','10','10'],
 ['002522','005951','Pu Vy Mee Sour Chhnganh Olympic','vichet.nung','10','10'],
 ['002523','005952','Seourng Vantha','rothanak.mai','10','10'],
 ['002521','005950','Heng Sok Leap Restaurant','thai.chheun','10','10'],
 ['002516','005947',"Dane (Ou' Russei)",'daravun.uy','10','10'],
 ['002517','005948','Ben Sambath (Dang Tong Thmey)','sovannareach.chum','10','10'],
 ['002520','005949','Phum Kroeus Koh Sner','thai.chheun','10','10'],
 ['002506','005946','Hely Baby Mart','heang.nguon','10','10'],
 ['002505','005945','Amory Mart','kimheak.heng','10','10'],
 ['002491','005944','Depot Che Sokchea (Tuol Prech)','sochea.mok','09','09'],
 ['002490','005943','Chhoem Sopheak','rothanak.mai','09','09'],
 ['002503','005945','Sim Kimsiang','sokly.kim','09','09'],
 ['002489','005942','Hang Bay 6868 MiNa','sokhneath.chhit','09','09'],
 ['002488','005941','Chhean Sreymom','vysal.men','09','09'],
 ['002483','005939','Ta Sokhom Volleyball & Snooker','sarin.lieng','09','09'],
 ['002474','005938','Baby & Mommy Shop','heang.nguon','09','09'],
];

// Request metadata is retained without treating it as customer master data.
export const customerList2Data: Customer[] = customerList2Source.map(([form,customer,business,requester,requested,posted])=>({
 id:`C${customer}`,name:business,alternate:'',type:'C',region:'',salesperson:'',channel:'',outlet:'',status:'',addresses:[],
 fields:{'Source Form No':`RC-${form}`,'Customer Code':`C${customer}`,'Business Name':business,'Customer Type':'C','Requested By':requester,'Requested Date':`2026-12-${requested}`,'Request Status':'Submitted','Workflow Status':'Approved','SAP Posted Date':`2026-12-${posted}`,'SAP Status':'Posted'},
}));

const amory=customerList2Data.find(customer=>customer.fields['Source Form No']==='RC-002505')!;
Object.assign(amory,{outlet:'Minimart',region:'Central1',channel:'Modern Trade',salesperson:'Heng Kimheak'});
Object.assign(amory.fields,{
 'Purpose':'New Account','Price & Trade':'RPL','VAT Invoice':'No','Payment Term':'COD','Outlet Type':'Minimart','Region':'Central1','Main Channel':'Modern Trade','Sub Channel':'Minimart','Salesperson Code':'002296','Salesperson Name':'Heng Kimheak',
 'Process Status':'Completed','Requester Code':'002510','Requester Name':'Chansomphos Vannak','Requester Job Title':'Executive','Requester Department':'Sales Administration','Org Info':'Sales Distribution Operations, SAL, OFL','Requester Phone':'061599333','Requester Email':'chansomphos.vannak@vital.com.kh',
 'ID Card':'010832787 (01)','Owner Name':'Chhun Sophearoth','Owner Phone':'069282996','Purchase Name':'Chhun Sophearoth','Purchase Phone':'069282996','Frequency of Purchase':'1 time/month',
});
amory.addresses=['Billing','Shipping'].map((Account,index)=>({Account,'Billing/Shipping Address':`${index?'S01':'B01'}-Amory Mart`,'Village':'Chrey Muoy Roy','Commune':'Sambour Meas','District':'Mukh Kampul','Province':'Kandal','Mapping Coordinate':'11.722548507951066, 104.9148607626574'}));
Object.assign(amory.fields,{'Province':'Kandal','District':'Mukh Kampul'});

Object.assign(amory.fields,{'Contact Name':amory.fields['Purchase Name'],'Phone1':amory.fields['Owner Phone'],'Phone2':amory.fields['Purchase Phone'],'Price List':amory.fields['Price & Trade'],'House No':'','Village':'Chrey Muoy Roy','Commune':'Sambour Meas','Default Address':'Chrey Muoy Roy, Sambour Meas, Mukh Kampul, Kandal'});

// Registration details transcribed from the supplied customer requests.
export const customerPurchaseExpectations: Record<string, { category: string; item: string; monthly: number; minimum: number }[]> = {
 'RC-002505': [{category:'Vital',item:'EC: Vital 1.5L',monthly:5,minimum:5},{category:'Vital',item:'EC: Vital 500mL',monthly:5,minimum:5}],
};
const registrationDetails = [
 {form:'002474',kh:'បេប៊ី & ម៉ាមី សប',owner:'Seak Kimchay',ownerKh:'សៀក គីមឆាយ',id:'061842326 (01)',phone:'010622933',purchasePhone:'010622933',outlet:'Baby Mart',channel:'Modern Trade',sub:'Baby Mart',region:'Central1',price:'RPL',payment:'COD',sales:'Nguon Heang',code:'003451',frequency:'2 times/month',village:'Cheang Tong',commune:'Krang Thnong',district:'Saensokh',province:'Phnom Penh',coordinate:'11.573941817327979, 104.83148664236069',items:[['Vital','Vital 500 mL',20,10]]},
 {form:'002517',kh:'បេន សម្បត្តិ (ដងទង់ថ្មី)',owner:'Khim Sokha',ownerKh:'គឹម សុខា',id:'110586074',phone:'0975253223',purchasePhone:'081924849',region:'Region2',payment:'PRE',sales:'Chum Sovannareach',code:'002577',street:'NR3',village:'Trapeang Reang',commune:'Angk Romeas',district:'Dang Tong',province:'Kampot',coordinate:'10.7648383, 104.36739',items:[['Vital','Vital 500 mL',100,100],['Mee Chiet','MC Pack - Minced Pork',25,25],['Vital','Vital 1.5 L',50,50]]},
 {form:'002488',kh:'ឈាន ស្រីមុំ',owner:'Chhean Sreymom',ownerKh:'ឈាន ស្រីមុំ',id:'100913546 (01)',phone:'089856402',purchasePhone:'0965424156',region:'Region2',payment:'PRE',sales:'Men Vysal',code:'003049',street:'123',house:'18',village:'Char',commune:'Char',district:'Prey Kabbas',province:'Takeo',coordinate:'11.199278366911763, 104.91804957389832',shippingCoordinate:'11.199239557692666, 104.9180955067277',items:[['Vital','EC: Vital 500mL',100,100],['Vital','EC: Vital 1.5L',100,100],['Mee Chiet','EC: MC Bowl - Minced Pork',100,100]]},
 {form:'002490',kh:'ឈើម សុភ័ក្ត្រ',owner:'Chhoem Sopheak',ownerKh:'ឈើម សុភ័ក្ត្រ',id:'030881357 (01)',phone:'016952539',purchasePhone:'0962030639',region:'Central3',sales:'Mai Rothanak',code:'003673',frequency:'2 times/month',village:'Snuol Chrum',commune:"Tuek L’ak",district:'Kong Pisei',province:'Kampong Speu',coordinate:'11.336729, 104.616400',items:[['Vital','Vital 1.5 L',250,100],['Vital','Vital 500 mL',250,100]]},
 {form:'002516',kh:'ដាណេ (អូរឫស្សី)',owner:'Chuon Dane',ownerKh:'ជួន ដាណេ',id:'020979759 (01)',phone:'098427783',purchasePhone:'093442371',region:'Central1',sales:'Uy Daravun',code:'003634',street:'139',commune:'Ou Ruessei Ti Muoy',district:'Prampir Meakkakra',province:'Phnom Penh',coordinate:'11.566792, 104.914660',items:[['Vital','Vital 1.5 L',100,100],['Mee Chiet','EC: MC Pack - Minced Pork',50,50]]},
 {form:'002491',kh:'ដេប៉ូ ចេ សុខជា (ទួលព្រេច)',owner:'Mao Sokchea',ownerKh:'ម៉ៅ សុខជា',id:'020152713 (02)',phone:'012667715',purchasePhone:'070550084',region:'Central2',sales:'Mok Sochea',code:'003578',village:'Angk Srae Pou',commune:'Tuol Prech',district:'Angk Snuol',province:'Kandal',coordinate:'11.620925543357574, 104.68261834233999',items:[['Vital','Vital 1.5 L',100,100],['Vital','Vital 500 mL',100,100],['Vital','Vital 350 mL',100,100],['Vital','Vital 350 mL',100,100]]},
 {form:'002489',kh:'ហាងបាយ 6868 មីណា',owner:'Kheng Khan',ownerKh:'ខេង ខាន់',id:'061438675 (01)',phone:'0969376699',purchasePhone:'015862900',outlet:'Restaurant',channel:'HoReCa',sub:'Regular Restaurant',price:'RPL',region:'Central1',sales:'Chhit Sokhneath',code:'005630',commune:'Tonle Basak',district:'Chamkar Mon',province:'Phnom Penh',coordinate:'11.5461901, 104.9305773',hotspot:'វត្តថាន់',direction:'ចម្ងាយ50ម៉ែត្រពីវត្តថាន់',items:[['Vital','EC: Vital 1.5L',15,15],['Vital','EC: Vital 500mL',30,30]]},
 {form:'002540',kh:'ហ៊ា រិទ្ធ (កាកាប១)',owner:'Yorn Panharith',ownerKh:'យ៉ន បញ្ញារិទ្ធ',id:'040461826 (01)',phone:'0964253536',purchasePhone:'068286821',region:'Central1',sales:'Thev Samy',code:'003584',commune:'Kakab 1',district:'Pur SenChey',province:'Phnom Penh',coordinate:'11.544905208831581, 104.86044377088547',items:[['Vital','Vital 1.5 L',100,100],['Vital','Vital 500 mL',100,100],['Vital','Vital 250 mL',50,50],['Vital','Vital 350 mL',50,50],['Mee Chiet','MC Pack - Minced Pork',50,50],['Mee Chiet','MC Pack - Salted Egg',50,50],['Mee Chiet','MC Pack - Shrimp Sour Soup',50,50],['Mee Chiet','MC Cup - Minced Pork',50,50]]},
];
for (const detail of registrationDetails) {
 const customer=customerList2Data.find(row=>row.fields['Source Form No']===`RC-${detail.form}`)!;
 Object.assign(customer,{alternate:detail.kh,outlet:detail.outlet||'Mini-Wholesale',channel:detail.channel||'General Trade',region:detail.region,salesperson:detail.sales});
 Object.assign(customer.fields,{'Business Name (KH)':detail.kh,'Purpose':'New Account','Process Status':'Completed','Requester Code':'002510','Requester Name':'Chansomphos Vannak','Requester Job Title':'Executive','Requester Department':'Sales Administration','Org Info':'Sales Distribution Operations, SAL, OFL','Requester Phone':'061599333','Requester Email':'chansomphos.vannak@vital.com.kh','Outlet Type':customer.outlet,'Main Channel':customer.channel,'Sub Channel':detail.sub||'Wholesale','Region':detail.region,'Price & Trade':detail.price||'WPL','Payment Term':detail.payment||'COD','VAT Invoice':'No','Salesperson Name':detail.sales,'Salesperson Code':detail.code,'ID Card':detail.id,'Owner Name':detail.owner,'Owner Name (KH)':detail.ownerKh,'Owner Phone':detail.phone,'Purchase Name':detail.owner,'Purchase Name (KH)':detail.ownerKh,'Purchase Phone':detail.purchasePhone,'Frequency of Purchase':detail.frequency||'1 time/month','Contact Name':detail.owner,'Phone1':detail.phone,'Phone2':detail.purchasePhone,'Province':detail.province,'District':detail.district,'Personal ID Provided':'Yes'});
 customer.addresses=['Billing','Shipping'].map((Account,index)=>({Account,'Billing/Shipping Address':`${index?'S01':'B01'}-${customer.name}`,'Street No':detail.street||'','House No':detail.house||'',Village:detail.village||'',Commune:detail.commune,District:detail.district,Province:detail.province,Hotspot:detail.hotspot||'',Direction:detail.direction||'','Mapping Coordinate':index&&detail.shippingCoordinate?detail.shippingCoordinate:detail.coordinate}));
 customerPurchaseExpectations[`RC-${detail.form}`]=detail.items.map(([category,item,monthly,minimum])=>({category:String(category),item:String(item),monthly:Number(monthly),minimum:Number(minimum)}));
}

for (const customer of customerList2Data) {
 if (!customer.fields['Process Status']) continue;
 Object.assign(customer.fields, {
  'Contact Name (KH)': customer.fields['Purchase Name (KH)'] || '',
  'Payment Terms': customer.fields['Payment Term'] || '',
  'Price List': customer.fields['Price & Trade'] || '',
 });
}

// A source request is an activity reference; its full details belong to registration.
for (const customer of customerList2Data) {
 const requestId=String(customer.fields['Source Form No']||'');
 const requestedAt=String(customer.fields['Requested Date']||'');
 if(!requestId||!requestedAt)continue;
 customer.activity=[{
  action:'Customer registration requested',
  at:requestedAt,
  by:String(customer.fields['Requester Name']||customer.fields['Requested By']||'—'),
  description:String(customer.fields['Purpose']||'Customer registration request'),
  relatedRecord:{module:'customer-registration',id:requestId},
 },...(customer.activity||[])];
}
