import {useEffect,useState} from "react";
import {Search,X,Upload,ChevronLeft,ChevronRight} from "lucide-react";

const KEY=String(import.meta.env.VITE_GIPHY_API_KEY||"").trim();
const PAGE=24;
const ID=/^[A-Za-z0-9_-]{1,80}$/;
export function parseGiphy(text) {
    const match=/^\[giphy:([A-Za-z0-9_-]{1,80})\](?:\n([\s\S]*))?$/.exec(text||"");
    return match?{id:match[1],caption:match[2]||""}:null;
}
export function packGiphy(id,caption="") {
    if(typeof id!=="string"||!ID.test(id))throw new Error("Invalid GIF");
    return "[giphy:"+id+"]"+(caption?"\n"+caption:"");
}
function safeMedia(url) {
    try {
        const u=new URL(url);
        return u.protocol==="https:"&&(u.hostname==="giphy.com"||u.hostname.endsWith(".giphy.com"))?url:"";
    }catch{return "";}
}
function media(item,small=false) {
    const im=item?.images||{};
    const list=small?[im.fixed_width_small,im.fixed_width,im.downsized,im.original]:[im.fixed_width,im.downsized,im.original,im.fixed_width_small];
    for(const r of list){const url=safeMedia(r?.url);if(url)return url;}
    return "";
}
async function giphy(path,params,signal) {
    if(!KEY)throw new Error("GIPHY API key is not configured");
    const url=new URL("https://api.giphy.com/v1/"+path);
    url.search=new URLSearchParams({api_key:KEY,rating:"g",...params}).toString();
    const res=await fetch(url,{signal,cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});
    if(res.status===429)throw new Error("GIF search limit reached. Please try again later.");
    if(!res.ok)throw new Error("GIF library is unavailable ("+res.status+")");
    const json=await res.json();
    if(!Array.isArray(json.data))throw new Error("Invalid GIF response");
    return json;
}
export function useGiphyMessages(items) {
    const ids=[...new Set(items.map(item=>parseGiphy(item.text)?.id).filter(Boolean))].slice(0,100).join(",");
    const [state,setState]=useState({ids:"",media:{},error:""});
    useEffect(()=>{
        if(!ids){setState({ids:"",media:{},error:""});return;}
        if(!KEY){setState({ids,media:{},error:"GIPHY API key is not configured"});return;}
        const ctrl=new AbortController();
        giphy("gifs",{ids},ctrl.signal).then(json=>{
            if(ctrl.signal.aborted)return;
            const result={};
            for(const item of json.data) {
                if(typeof item.id==="string"&&ID.test(item.id)&&media(item))result[item.id]={url:media(item),name:item.title||"GIF",creator:item.username||""};
            }
            setState({ids,media:result,error:""});
        }).catch(error=>{if(!ctrl.signal.aborted)setState({ids,media:{},error:error.message});});
        return ()=>ctrl.abort();
    },[ids]);
    return {media:state.ids===ids?state.media:{},error:state.ids===ids?state.error:"",loading:!!ids&&state.ids!==ids};
}
export function GifMessage({message,entry,loading,error}) {
    return <div className="dm-giphy-message">
        {entry?<>
            <img src={entry.url} alt={entry.name} loading="lazy" referrerPolicy="no-referrer"/>
            <small>{entry.creator?"@"+entry.creator+" · ":""}Powered by GIPHY</small>
        </>:<div className="dm-bubble">{loading?"Loading GIF…":error||"GIF unavailable"}</div>}
        {message.caption&&<div className="dm-bubble">{message.caption}</div>}
    </div>;
}
export default function GifPicker({onSelect,onClose,onUpload}) {
    const [kind,setKind]=useState("gifs");
    const [query,setQuery]=useState("");
    const [offset,setOffset]=useState(0);
    const [rows,setRows]=useState([]);
    const [paging,setPaging]=useState(null);
    const [loading,setLoading]=useState(Boolean(KEY));
    const [error,setError]=useState("");
    const [retry,setRetry]=useState(0);
    useEffect(()=>{
        if(!KEY)return;
        const ctrl=new AbortController();
        setLoading(true);
        setError("");
        setRows([]);
        setPaging(null);
        const trimmed=query.trim();
        const timer=setTimeout(()=>{
            const params={limit:String(PAGE),offset:String(offset),...(trimmed?{q:trimmed}:{})};
            giphy(kind+"/"+(trimmed?"search":"trending"),params,ctrl.signal).then(data=>{
                if(ctrl.signal.aborted)return;
                setRows(data.data);
                setPaging(data.pagination||null);
            }).catch(e=>{if(!ctrl.signal.aborted)setError(e.message);})
            .finally(()=>{if(!ctrl.signal.aborted)setLoading(false);});
        },trimmed?450:0);
        return ()=>{clearTimeout(timer);ctrl.abort();};
    },[kind,query,offset,retry]);
    useEffect(()=>{
        function close(e){if(e.key==="Escape"){e.stopPropagation();onClose();}}
        document.addEventListener("keydown",close,true);
        return ()=>document.removeEventListener("keydown",close,true);
    },[onClose]);
    const hasMore=rows.length===PAGE&&offset+PAGE<=(query.trim()?4999:499)&&(!Number.isFinite(Number(paging?.total_count))||offset+PAGE<Number(paging.total_count));
    return <section className="dm-gif-picker" data-kind={kind} aria-label="GIF library">
        <header className="dm-gif-header"><strong>GIFs & Stickers</strong><button type="button" title="Close GIF picker" aria-label="Close GIF picker" onClick={onClose}><X size={19}/></button></header>
        <div className="dm-gif-tabs">
            <button type="button" className={kind==="gifs"?"dm-gif-active":""} onClick={()=>{setKind("gifs");setOffset(0)}}>GIFs</button>
            <button type="button" className={kind==="stickers"?"dm-gif-active":""} onClick={()=>{setKind("stickers");setOffset(0)}}>Stickers</button>
        </div>
        <label className="dm-gif-search"><Search size={17}/><input autoFocus disabled={!KEY} placeholder="Search GIPHY" aria-label="Search GIPHY" value={query} maxLength={50} onChange={e=>{setQuery(e.target.value);setOffset(0)}}/>{query && <button type="button" title="Clear search" aria-label="Clear search" onClick={()=>{setQuery("");setOffset(0)}}><X size={15}/></button>}</label>
        <div className="dm-gif-section-label">{query.trim()?"Search results":"Trending"}{!loading && rows.length>0 && <small>Page {Math.floor(offset/PAGE)+1}</small>}</div>
        {!KEY?<div className="dm-gif-state">Set VITE_GIPHY_API_KEY in the frontend environment to enable online GIF search.</div>:loading?<div className="dm-gif-state">Loading GIFs…</div>:error?<div className="dm-gif-state">{error}<button type="button" onClick={()=>setRetry(n=>n+1)}>Retry</button></div>:!rows.length?<div className="dm-gif-state">No results. Try another search.</div>:<div className="dm-gif-grid">
            {rows.map(item=>{
                const url=media(item,true);
                return <button type="button" className="dm-gif-tile" key={item.id} title={item.title||"GIF"} disabled={!url||typeof item.id!=="string"||!ID.test(item.id)} onClick={()=>onSelect({id:item.id,url:media(item)||url,name:item.title||"GIF",creator:item.username||""})}>
                    {url?<img src={url} alt={item.title||"GIF"} loading="lazy" referrerPolicy="no-referrer"/>:<span>GIF unavailable</span>}
                </button>;
            })}
        </div>}
        <footer>
            <button type="button" onClick={onUpload}><Upload size={15}/> Upload GIF</button>
            <a href="https://giphy.com/" target="_blank" rel="noreferrer">Powered by GIPHY</a>
            <div className="dm-gif-pages"><button type="button" title="Previous page" disabled={loading||offset===0} onClick={()=>setOffset(n=>Math.max(0,n-PAGE))}><ChevronLeft size={17}/></button><button type="button" title="Next page" disabled={loading||!hasMore} onClick={()=>setOffset(n=>n+PAGE)}><ChevronRight size={17}/></button></div>
        </footer>
    </section>;
}
