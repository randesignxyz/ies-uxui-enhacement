import { useId, useState } from 'react';
import { Checkbox, Empty, Input, Popover } from 'antd';
import { DownOutlined } from '@ant-design/icons';

type Option={value:string;label:string};
export default function CheckboxFilter({options,value,onChange,placeholder,label,className}:{options:Option[];value?:string[];onChange:(value:string[]|undefined)=>void;placeholder:string;label:string;className?:string}) {
 const [open,setOpen]=useState(false);const [search,setSearch]=useState('');const id=useId();
 const selected=value??options.map(option=>option.value);
 const visible=options.filter(option=>option.label.toLowerCase().includes(search.toLowerCase()));
 const checkedCount=visible.filter(option=>selected.includes(option.value)).length;
 const update=(next:string[])=>onChange(options.every(option=>next.includes(option.value))&&options.length?undefined:next);
 const summary=value===undefined?'':selected.length===0?'None selected':selected.length===1?options.find(option=>option.value===selected[0])?.label||selected[0]:`${selected.length} selected`;
 const content=<div className="checkbox-filter-menu" id={id} aria-label={label}>
  <div className="checkbox-filter-select-all"><Checkbox checked={visible.length>0&&checkedCount===visible.length} indeterminate={checkedCount>0&&checkedCount<visible.length} disabled={!visible.length} onChange={event=>{const visibleValues=visible.map(option=>option.value);update(event.target.checked?[...new Set([...selected,...visibleValues])]:selected.filter(item=>!visibleValues.includes(item)))}}>Select all</Checkbox></div>
  <div className="checkbox-filter-options">{visible.length?visible.map(option=><div className="checkbox-filter-option" key={option.value}><Checkbox checked={selected.includes(option.value)} onChange={event=>update(event.target.checked?[...selected,option.value]:selected.filter(item=>item!==option.value))}>{option.label}</Checkbox></div>):<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No matches"/>}</div>
 </div>;
 return <Popover content={content} trigger="click" placement="bottomLeft" open={open} onOpenChange={next=>{setOpen(next);if(!next)setSearch('')}} overlayInnerStyle={{padding:0}}>
  <Input className={className} aria-label={label} role="combobox" aria-expanded={open} aria-controls={id} aria-haspopup="dialog" placeholder={placeholder} value={open?search:summary} suffix={<DownOutlined style={{fontSize:12}}/>} onFocus={()=>{setSearch('');setOpen(true)}} onChange={event=>{setSearch(event.target.value);setOpen(true)}} onKeyDown={event=>{if(event.key==='Escape')setOpen(false);if(event.key==='ArrowDown'){event.preventDefault();setOpen(true)}}}/>
 </Popover>;
}
