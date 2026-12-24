import {useEffect,useState} from "react";
import {API_BASE} from "../../../config/api";
import "./SharedMedia.css";

const tabs=[["image","รูปภาพ"],["video","วิดีโอ"],["audio","เสียง"],["file","ไฟล์"],["link","ลิงก์"]];
function entries(rows){
  return rows.flatMap(row=>{
    const out=[];
    const f=row.attachment;
    if(f){const type=f.mime?.split("/")[0];out.push({...row,key:row.id+":file",type:["image","video","audio"].includes(type)?type:"file",name:f.name,file:f});}
    const urls=(row.text||"").match(/https?:\/\/[^\s<>"']+/gi)||[];
    urls.forEach((raw,i)=>{try{const url=new URL(raw.replace(/[.,;!?]+$/,""));if(["http:","https:"].includes(url.protocol))out.push({...row,key:row.id+":link:"+i,type:"link",name:url.href,url:url.href});}catch{}});
    return out;
  });
}
export default function SharedMedia({peer,me,request,onClose,groupMode=false}){
  const [rows,setRows]=useState([]),[cursor,setCursor]=useState(null),[next,setNext]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[revision,setRevision]=useState(0);
  const [tab,setTab]=useState("image"),[query,setQuery]=useState(""),[sender,setSender]=useState("all"),[grid,setGrid]=useState(true),[preview,setPreview]=useState(null);
  useEffect(()=>{const ctrl=new AbortController();setLoading(true);setError("");request((groupMode?"/channels/":"/direct/")+peer.id+"/media"+(cursor?"?before="+encodeURIComponent(cursor):""),{signal:ctrl.signal}).then(data=>{if(!ctrl.signal.aborted){setRows(old=>cursor?[...old,...data.rows.filter(r=>!old.some(x=>x.id===r.id))]:data.rows);setNext(data.nextCursor);}}).catch(e=>{if(!ctrl.signal.aborted)setError(e.message);}).finally(()=>{if(!ctrl.signal.aborted)setLoading(false);});return()=>ctrl.abort();},[peer.id,cursor,revision,request,groupMode]);
  useEffect(()=>{const handler=e=>{if(e.key==="Escape"){if(preview)setPreview(null);else onClose();}};document.addEventListener("keydown",handler);return()=>document.removeEventListener("keydown",handler);},[preview,onClose]);
  const senders = [...new Map(rows.filter(r=>String(r.senderId)!==String(me)).map(r=>[String(r.senderId),r.senderName||String(r.senderId)])).entries()];
  const visible=entries(rows).filter(x=>x.type===tab&&x.name.toLowerCase().includes(query.toLowerCase())&&(sender==="all"||(sender==="me"?String(x.senderId)===String(me):groupMode?String(x.senderId)===sender:String(x.senderId)!==String(me))));
  const fileUrl=x=>API_BASE+"/communication"+(groupMode?"/channels/"+encodeURIComponent(peer.id):"")+"/files/"+encodeURIComponent(x.file.id);
  return <div className="dsm-overlay" onClick={onClose}><section className="dsm-panel" role="dialog" aria-modal="true" aria-label="ประวัติไฟล์และสื่อ" onClick={e=>e.stopPropagation()}>
    <header><div><strong>ไฟล์และสื่อที่แชร์</strong><small>{peer.name}</small></div><button type="button" onClick={onClose} aria-label="ปิด">✕</button></header>
    <nav>{tabs.map(([id,label])=><button type="button" key={id} className={tab===id?"selected":""} onClick={()=>{setTab(id);setPreview(null);}}>{label}</button>)}</nav>
    <div className="dsm-tools"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ค้นหาจากรายการที่โหลดแล้ว"/><select value={sender} onChange={e=>setSender(e.target.value)}><option value="all">ทุกคน</option><option value="me">ฉัน</option>{groupMode?senders.map(([id,name])=><option key={id} value={id}>{name}</option>):<option value="peer">{peer.name}</option>}</select><button type="button" onClick={()=>setGrid(v=>!v)}>{grid?"รายการ":"ตาราง"}</button><button type="button" onClick={()=>{setCursor(null);setRevision(v=>v+1);}}>รีเฟรช</button></div>
    <div className="dsm-body">{error&&<p role="alert">{error} <button type="button" onClick={()=>setRevision(v=>v+1)}>ลองใหม่</button></p>}{!visible.length&&!loading&&<p>ไม่พบข้อมูลในรายการที่โหลดแล้ว</p>}
    <div className={grid?"dsm-grid":"dsm-list"}>{visible.map(x=><article key={x.key}>
      {x.type==="image"&&<button type="button" onClick={()=>setPreview(x)}><img src={fileUrl(x)} alt={x.name} loading="lazy"/></button>}
      {x.type==="video"&&<button type="button" onClick={()=>setPreview(x)}>เปิดวิดีโอ</button>}
      {x.type==="audio"&&<audio src={fileUrl(x)} controls preload="none"/>}
      <strong title={x.name}>{x.name}</strong><small>{String(x.senderId)===String(me)?"ฉัน":groupMode?(x.senderName||x.senderId):peer.name} · {new Date(x.createdAt).toLocaleString("th-TH")}</small>
      {x.file?<a href={fileUrl(x)+"?download=1"}>ดาวน์โหลด</a>:<a href={x.url} target="_blank" rel="noopener noreferrer">เปิดลิงก์</a>}
    </article>)}</div>{loading&&<p>กำลังโหลด...</p>}{next&&!loading&&<button type="button" onClick={()=>setCursor(next)}>โหลดประวัติเพิ่มเติม</button>}</div>
    {preview&&<div className="dsm-preview"><button type="button" onClick={()=>setPreview(null)}>ปิดตัวอย่าง ✕</button>{preview.type==="image"?<img src={fileUrl(preview)} alt={preview.name}/>:<video src={fileUrl(preview)} controls playsInline/>}</div>}
  </section></div>;
}
