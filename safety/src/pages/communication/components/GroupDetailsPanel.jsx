import { useEffect, useRef, useState } from "react";
import { MoreHorizontal, FolderOpen, Info, Users, X, Search, Download, FileText, Film, Image, RefreshCw, Pencil } from "lucide-react";
import { API_BASE } from "../../../config/api";
import "./GroupDetailsPanel.css";

export function GroupActions({ onChoose }) {
  const [open,setOpen]=useState(false);
  const root=useRef(null);
  const trigger=useRef(null);
  useEffect(()=>{
    if (!open) return;
    const outside=e=>{if (!root.current?.contains(e.target)) setOpen(false);};
    const escape=e=>{if(e.key==="Escape"){setOpen(false);trigger.current?.focus();}};
    document.addEventListener("pointerdown",outside);
    document.addEventListener("keydown",escape);
    return ()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};
  },[open]);
  return <div className="gdp-actions" ref={root}>
    <button type="button" ref={trigger} title="จัดการกลุ่ม" aria-label="จัดการกลุ่ม" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><MoreHorizontal size={21}/></button>
    {open && <div className="gdp-menu">
      <div className="gdp-menu-label">จัดการกลุ่ม</div>
      {[[ "files",FolderOpen,"ไฟล์และสื่อ"],["details",Info,"ข้อมูลและตั้งค่ากลุ่ม"],["members",Users,"สมาชิกกลุ่ม"]].map(([id,Icon,label])=>
        <button key={id} type="button" onClick={()=>{setOpen(false);onChoose(id);}}><Icon size={18}/><span>{label}</span></button>
      )}
    </div>}
  </div>;
}

function formatSize(value){
  const bytes=Number(value)||0;
  return bytes>=1048576 ? (bytes/1048576).toFixed(1)+" MB" : Math.max(1,Math.round(bytes/1024))+" KB";
}
function formatDate(value){
  const date=new Date(value);
  return value && !isNaN(date.getTime()) ? date.toLocaleString("th-TH",{dateStyle:"medium",timeStyle:"short"}) : "—";
}

export function GroupDetailsPanel({ mode,path,request,onClose }) {
  const filesMode=mode==="files";
  const [group,setGroup]=useState(null),[files,setFiles]=useState([]);
  const [filter,setFilter]=useState("all"),[query,setQuery]=useState("");
  const [pages,setPages]=useState([null]),[next,setNext]=useState(null);
  const [revision,setRevision]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState("");
  const [editing,setEditing]=useState(false),[saving,setSaving]=useState(false),[notice,setNotice]=useState("");
  const [name,setName]=useState(""),[description,setDescription]=useState("");
  const [preview,setPreview]=useState(null);
  const savingRef=useRef(false);
  useEffect(()=>{
    let alive=true;
    const controller=new AbortController();
    setLoading(true);setError("");setFiles([]);setNext(null);setPreview(null);
    const params=new URLSearchParams({type:filter,q:query.trim()});
    if(pages.at(-1)) params.set("before",pages.at(-1));
    const timer=setTimeout(()=>{
      request(path+(filesMode ? "/files?"+params : "/details"),{signal:controller.signal})
        .then(data=>{if(!alive)return;if(filesMode){setFiles(data.files);setNext(data.nextCursor);}else{setGroup(data);setName(data.name);setDescription(data.description||"");}})
        .catch(e=>{if(alive && e.name!=="AbortError")setError(e.message);})
        .finally(()=>{if(alive)setLoading(false);});
    },filesMode?200:0);
    return ()=>{alive=false;clearTimeout(timer);controller.abort();};
  },[path,request,filesMode,filter,query,pages,revision]);
  useEffect(()=>{
    const escape=e=>{if(e.key==="Escape"){if(preview)setPreview(null);else onClose();}};
    document.addEventListener("keydown",escape);
    return ()=>document.removeEventListener("keydown",escape);
  },[onClose,preview]);
  async function save(e){
    e.preventDefault();if(savingRef.current)return;
    savingRef.current=true;setSaving(true);setError("");setNotice("");
    try{
      await request(path+"/manage",{method:"POST",body:JSON.stringify({action:"update",name,description})});
      setGroup(g=>({...g,name:name.trim(),description:description.trim()}));setEditing(false);setNotice("บันทึกข้อมูลกลุ่มแล้ว");
    }catch(e){setError(e.message);}
    finally{savingRef.current=false;setSaving(false);}
  }
  const fileUrl=f=>API_BASE+"/communication"+path+"/files/"+f.id;
  return <aside className="gdp-panel" aria-label={filesMode?"ไฟล์และสื่อ":"ข้อมูลกลุ่ม"}>
    <header className="gdp-header"><div>{filesMode?<FolderOpen size={21}/>:<Info size={21}/>}<strong>{filesMode?"ไฟล์และสื่อ":"ข้อมูลกลุ่ม"}</strong></div>
      <button type="button" title="โหลดใหม่" aria-label="โหลดใหม่" disabled={saving||editing} onClick={()=>{setPages([null]);setRevision(v=>v+1);}}> <RefreshCw size={17}/></button>
      <button type="button" title="ปิด" aria-label="ปิด" onClick={onClose}><X size={19}/></button>
    </header>
    {filesMode && <div className="gdp-filters">
      <label className="gdp-search"><Search size={16}/><input aria-label="ค้นหาชื่อไฟล์" placeholder="ค้นหาชื่อไฟล์" maxLength={200} value={query} onChange={e=>{setQuery(e.target.value);setPages([null]);}}/></label>
      <div className="gdp-tabs">{[["all","ทั้งหมด"],["image","รูปภาพ"],["video","วิดีโอ"],["document","เอกสาร"]].map(([id,label])=><button type="button" aria-pressed={filter===id} key={id} onClick={()=>{setFilter(id);setPages([null]);}}>{label}</button>)}</div>
    </div>}
    <div className="gdp-content" aria-busy={loading}>
      {error && <div role="alert" className="gdp-error">{error}</div>}
      {notice && <div role="status" className="gdp-notice">{notice}</div>}
      {loading ? <p className="gdp-empty">กำลังโหลดข้อมูล…</p> : filesMode ? <>
        {preview && <div className="gdp-preview"><div><strong>{preview.name}</strong><button type="button" aria-label="ปิดตัวอย่าง" onClick={()=>setPreview(null)}><X size={16}/></button></div>
          {preview.mime.startsWith("image/") ? <img src={fileUrl(preview)} alt={preview.name}/> : <video src={fileUrl(preview)} controls playsInline preload="metadata"/>}</div>}
        {!error && !files.length && <p className="gdp-empty">ไม่พบไฟล์ในกลุ่มนี้</p>}
        {files.map(f=>{
          const image=f.mime.startsWith("image/"),video=f.mime.startsWith("video/"),Icon=video?Film:FileText;
          return <div className="gdp-file" key={f.id}>
            <button className="gdp-thumb" type="button" title={image||video?"ดูตัวอย่าง":"ดาวน์โหลดไฟล์"} onClick={()=>{if(image||video)setPreview(f);else window.location.assign(fileUrl(f)+"?download=1");}}>
              {image?<Image size={22}/>:<Icon size={22}/>}
          </button>
            <div className="gdp-file-meta"><strong title={f.name}>{f.name}</strong><small>{formatSize(f.size)} · {f.senderName||"—"}</small><small>{formatDate(f.createdAt)}</small></div>
            <a className="gdp-download" href={fileUrl(f)+"?download=1"} title="ดาวน์โหลด" aria-label={"ดาวน์โหลด "+f.name} download={f.name}><Download size={18}/></a>
          </div>;
        })}
        {!error && (pages.length>1||next) && <div className="gdp-pagination"><button type="button" disabled={pages.length===1} onClick={()=>setPages(p=>p.slice(0,-1))}>ก่อนหน้า</button><small>หน้า {pages.length}</small><button type="button" disabled={!next} onClick={()=>setPages(p=>[...p,next])}>ถัดไป</button></div>}
      </> : group && <>
        <div className="gdp-group-card"><span><Users size={27}/></span><strong>{group.name}</strong><small>{group.scope==="team"?"กลุ่มส่วนตัว":"แชนแนลขององค์กร"} · {group.memberCount} สมาชิก</small></div>
        {editing ? <form className="gdp-form" onSubmit={save}>
          <label>ชื่อกลุ่ม<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} disabled={saving}/></label>
          <label>คำอธิบาย<textarea rows={4} maxLength={500} value={description} onChange={e=>setDescription(e.target.value)} disabled={saving}/></label>
          <div><button type="button" disabled={saving} onClick={()=>{setEditing(false);setName(group.name);setDescription(group.description||"");setError("");}}>ยกเลิก</button><button className="gdp-primary" disabled={saving||!name.trim()} type="submit">{saving?"กำลังบันทึก…":"บันทึก"}</button></div>
        </form> : <><dl className="gdp-info"><dt>คำอธิบาย</dt><dd>{group.description||"ยังไม่มีคำอธิบาย"}</dd><dt>เจ้าของกลุ่ม</dt><dd>{group.ownerName||"—"}</dd><dt>สร้างเมื่อ</dt><dd>{formatDate(group.createdAt)}</dd></dl>
        {group.canEdit && <button type="button" className="gdp-edit" onClick={()=>{setEditing(true);setNotice("");}}><Pencil size={16}/> แก้ไขข้อมูลกลุ่ม</button>}</>}
      </>}
    </div>
  </aside>;
}
