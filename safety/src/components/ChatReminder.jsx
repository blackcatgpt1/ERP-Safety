import {useEffect,useRef,useState} from 'react';
import {API_BASE} from '../config/api';
import './ChatReminder.css';
const base=API_BASE+'/communication/reminders';
async function request(path='',data){
 const r=await fetch(base+path,{credentials:'include',cache:'no-store',...(data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})});
 const j=await r.json();if(!r.ok||!j.success)throw new Error(j.message||'ไม่สามารถเชื่อมต่อได้');return j.data;
}
const local=v=>new Date(new Date(v).getTime()-new Date(v).getTimezoneOffset()*60000).toISOString().slice(0,16);
const blank=()=>({title:'',note:'',dueAt:local(Date.now()+300000),repeat:'none'});
const fmt=v=>new Date(v).toLocaleString('th-TH');
export function ReminderDialog({peer,onClose}){
 const ref=useRef(null);const [rows,setRows]=useState([]),[form,setForm]=useState(blank),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function load(){setRows(await request('?peer='+encodeURIComponent(peer.id)));}
 useEffect(()=>{ref.current.showModal();load().catch(e=>setError(e.message));},[peer.id]);
 const change=(k,v)=>setForm(f=>({...f,[k]:v}));
 async function run(fn){setBusy(true);setError('');try{await fn();await load();}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <dialog ref={ref} className="scr-dialog" onCancel={e=>{e.preventDefault();onClose();}}><header><strong>ตั้งค่าตัวเตือน · {peer.name}</strong><button onClick={onClose}>ปิด</button></header>
 <form onSubmit={e=>{e.preventDefault();run(async()=>{await request(form.id?'/edit':'',{...form,peerId:String(peer.id),dueAt:new Date(form.dueAt).toISOString()});setForm(blank());});}}>
 <label>หัวข้อ<input required maxLength={200} value={form.title} onChange={e=>change('title',e.target.value)}/></label>
 <label>วันและเวลา (ตามเวลาเครื่อง)<input required type="datetime-local" value={form.dueAt} onChange={e=>change('dueAt',e.target.value)}/></label>
 <label>แจ้งเตือนซ้ำ<select value={form.repeat} onChange={e=>change('repeat',e.target.value)}><option value="none">ไม่ซ้ำ</option><option value="daily">ทุกวัน</option><option value="weekly">ทุกสัปดาห์</option><option value="monthly">ทุกเดือน</option></select></label>
 <label>รายละเอียด<textarea maxLength={2000} value={form.note} onChange={e=>change('note',e.target.value)}/></label>
 <button disabled={busy} type="submit">{form.id?'บันทึกการแก้ไข':'สร้างตัวเตือน'}</button>{form.id&&<button type="button" onClick={()=>setForm(blank())}>ยกเลิกแก้ไข</button>}</form>
 {error&&<p role="alert">{error}</p>}<h3>รายการตัวเตือน</h3>{!rows.length&&<p>ไม่มีรายการ</p>}{rows.map(r=><article key={r.id}><strong>{r.title}</strong><p>{fmt(r.dueAt)} · {r.completedAt?'เสร็จสิ้น':'รอแจ้งเตือน'}</p><p>{r.note}</p>{!r.completedAt&&<button disabled={busy} onClick={()=>setForm({...r,dueAt:local(r.dueAt)})}>แก้ไข</button>} <button disabled={busy} onClick={()=>{if(window.confirm('ลบตัวเตือนนี้?'))run(()=>request('/delete',{id:r.id}));}}>ลบ</button></article>)}</dialog>;
}
export function ReminderFeed(){
 const [rows,setRows]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{let active=true,t;async function poll(){try{const r=await request('?due=1');if(active)setRows(r);}catch{}finally{if(active)t=setTimeout(poll,10000);}}poll();return()=>{active=false;clearTimeout(t);};},[]);
 async function act(r,path,extra={}){setBusy(true);setError('');try{await request(path,{id:r.id,dueAt:r.dueAt,...extra});setRows(old=>old.filter(x=>x.id!==r.id));}catch(e){setError(e.message);}finally{setBusy(false);}}
 if(!rows.length)return null;const r=rows[0];return <aside className="scr-toast" role="alert"><strong>ถึงเวลาตัวเตือน · {rows.length} รายการ</strong><h3>{r.title}</h3><p>{r.note}</p><small>{fmt(r.dueAt)}</small><div><button disabled={busy} onClick={()=>act(r,'/done')}>เสร็จสิ้น</button>{[5,10,15,30].map(n=><button key={n} disabled={busy} onClick={()=>act(r,'/snooze',{minutes:n})}>{n} นาที</button>)}</div>{error&&<p>{error}</p>}</aside>;
}
