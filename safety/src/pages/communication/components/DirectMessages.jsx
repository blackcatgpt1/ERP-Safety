import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowLeft, MessageCircle, RefreshCw, Search, Send, Users, Paperclip, Image, Smile, X, Download, FileText } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { useLocation, useNavigate } from "react-router-dom";
import { API_BASE } from "../../../config/api";
import "./DirectMessages.css";
import ImagePreview from "./ImagePreview";
import GifPicker,{parseGiphy,packGiphy,useGiphyMessages,GifMessage} from "./GifPicker";
import {useChatUnread,UnreadBadge} from "../../../contexts/ChatUnreadContext";

async function request(path, options = {}) {
    const response = await fetch(API_BASE + "/communication" + path, {
        ...options, credentials: "include", cache: "no-store",
        headers: { Accept: "application/json", ...(options.body ? {"Content-Type": "application/json"} : {}) },
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.success) throw new Error(result?.message || "Communication request failed");
    return result.data;
}
const MAX_FILE_BYTES = 4 * 1024 * 1024;
const FILE_ACCEPT = ".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.7z";
const STICKERS = ["👍","🎉","❤️","😂","🙏","✅","🙌","😎","💯","🔥","😊","👋"];
function readBase64(file) {
    return new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(String(reader.result).split(",")[1]);
        reader.onerror=()=>reject(new Error("Unable to read file"));
        reader.readAsDataURL(file);
    });
}
function fileSize(bytes) {return bytes >= 1048576 ? (bytes/1048576).toFixed(1)+" MB" : Math.max(1,Math.round(bytes/1024))+" KB";}
function Attachment({file,onPreview}) {
    const url=API_BASE+"/communication/files/"+encodeURIComponent(file.id);
    const image=file.mime?.startsWith("image/");
    return <div className="dm-attachment">
        {image && <button type="button" className="dm-image-link" onClick={()=>onPreview(file)} aria-label={"Preview "+file.name}><img src={url} alt={file.name} loading="lazy"/></button>}
        <a className="dm-file-card" href={url+"?download=1"} download={file.name}>
            <span className="dm-file-icon"><FileText size={20}/></span>
            <span className="dm-file-info"><strong>{file.name}</strong><small>{fileSize(file.size)}</small></span>
            <Download size={18}/>
        </a>
    </div>;
}
function Initial({ name }) {
    return <span className="dm-avatar">{(name || "?").trim().slice(0, 1).toUpperCase()}</span>;
}
function locateNewBoundary(data, peerId, firstLoad, seen, highWater) {
    return data.find(item => String(item.senderId)===String(peerId) && (
        firstLoad ? item.readAt===null : !seen.has(String(item.id)) && (item.readAt===null || BigInt(item.id)>highWater)
    ))?.id || null;
}
function Conversation({ peer, me, onBack }) {
    const [items, setItems] = useState([]);
    const [showGifPicker,setShowGifPicker]=useState(false);
    const [selectedGif,setSelectedGif]=useState(null);
    const giphyMessages=useGiphyMessages(items);
    function selectGiphy(item){
        setSelectedGif(item);
        setFile(null);
        setShowGifPicker(false);
        setShowStickers(false);
        setSendError("");
    }
    const [newBoundary,setNewBoundary]=useState(null);
    const dividerRef=useRef(null);
    const initialJump=useRef(false);
    const [viewer,setViewer]=useState(null);
    const {markThrough}=useChatUnread();
    const readRequested=useRef("0");
    const [draft, setDraft] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState("");
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState("");
    const [showStickers, setShowStickers] = useState(false);
    const fileInput=useRef(null), imageInput=useRef(null), gifInput=useRef(null);
    useEffect(()=>{
        if (!file || !/\.(jpg|jpeg|png|webp|gif)$/i.test(file.name)) {setPreview("");return;}
        const url=URL.createObjectURL(file);
        setPreview(url);
        return ()=>URL.revokeObjectURL(url);
    },[file]);
    function chooseFile(value) {
        if (!value || sendingRef.current) return;
        if (!value.size || value.size>MAX_FILE_BYTES) {setSendError("File must be 4 MB or smaller");return;}
        if (!FILE_ACCEPT.split(",").some(ext=>value.name.toLowerCase().endsWith(ext))) {setSendError("Unsupported file type");return;}
        setFile(value);
        setSelectedGif(null);
        setShowGifPicker(false);
        setShowStickers(false);
        setSendError("");
    }
    function pick(event) {
        chooseFile(event.target.files?.[0]);
        event.target.value="";
    }
    const last = useRef(null);
    const scroller = useRef(null);
    const pending = useRef(null);
    const sendingRef = useRef(false);
    const alive = useRef(false);
    const refreshRef = useRef(null);
    const shouldScroll = useRef(true);
    useEffect(() => {
        alive.current = true;
        const ctrl = new AbortController();
        let timer;
        let running = false;
        let firstLoad=true;
        let highWater=0n;
        const seen=new Set();
        async function refresh() {
            if (running || ctrl.signal.aborted) return;
            running = true;
            clearTimeout(timer);
            try {
                const data = await request("/direct/" + peer.id, { signal: ctrl.signal });
                if (ctrl.signal.aborted) return;
                const boundary=locateNewBoundary(data,peer.id,firstLoad,seen,highWater);
                if(boundary){
                    if(firstLoad)initialJump.current=true;
                    setNewBoundary(old=>old??String(boundary));
                }
                for(const item of data){
                    seen.add(String(item.id));
                    if(BigInt(item.id)>highWater)highWater=BigInt(item.id);
                }
                firstLoad=false;
                if(seen.size>1000){
                    const current=new Set(data.map(item=>String(item.id)));
                    for(const id of seen)if(!current.has(id))seen.delete(id);
                }
                const box = scroller.current;
                shouldScroll.current = !box || box.scrollHeight - box.scrollTop - box.clientHeight < 100;
                setItems(previous => {
                    const merged = new Map([...previous, ...data].map(item => [item.id, item]));
                    return [...merged.values()].sort((a,b) => BigInt(a.id) < BigInt(b.id) ? -1 : BigInt(a.id) > BigInt(b.id) ? 1 : 0).slice(-100);
                });
                setError("");
            } catch (e) {
                if (!ctrl.signal.aborted) setError(e.message);
            } finally {
                running = false;
                if (!ctrl.signal.aborted) {
                    setLoading(false);
                    timer = setTimeout(refresh, 4000);
                }
            }
        }
        refreshRef.current = refresh;
        refresh();
        return () => { alive.current = false; ctrl.abort(); clearTimeout(timer); };
    }, [peer.id]);
    useEffect(() => {
        if(initialJump.current&&dividerRef.current){
            initialJump.current=false;
            dividerRef.current.scrollIntoView({block:"start"});
        }else if(shouldScroll.current)last.current?.scrollIntoView({block:"nearest"});
    },[items,newBoundary]);
    useEffect(()=>{
        let cancelled=false,frame;
        function markVisible(){
            if(cancelled||viewer||document.hidden||!document.hasFocus())return;
            const box=scroller.current;
            if(!box||box.scrollHeight-box.scrollTop-box.clientHeight>110)return;
            const incoming=items.filter(item=>String(item.senderId)===String(peer.id));
            if(!incoming.length)return;
            const through=incoming.reduce((max,item)=>BigInt(item.id)>BigInt(max)?item.id:max,"0");
            if(BigInt(through)<=BigInt(readRequested.current))return;
            const previous=readRequested.current;
            readRequested.current=through;
            request("/direct/"+peer.id+"/read",{method:"POST",body:JSON.stringify({throughId:through})})
                .then(()=>markThrough(peer.id,through))
                .catch(()=>{if(readRequested.current===through)readRequested.current=previous;});
        }
        frame=requestAnimationFrame(markVisible);
        const box=scroller.current;
        box?.addEventListener("scroll",markVisible,{passive:true});
        document.addEventListener("visibilitychange",markVisible);
        window.addEventListener("focus",markVisible);
        return ()=>{cancelled=true;cancelAnimationFrame(frame);box?.removeEventListener("scroll",markVisible);document.removeEventListener("visibilitychange",markVisible);window.removeEventListener("focus",markVisible);};
    },[items,peer.id,viewer,markThrough]);
    async function send(event) {
        event.preventDefault();
        const caption=draft.trim();
        const text=selectedGif?packGiphy(selectedGif.id,caption):caption;
        if ((!text && !file) || sendingRef.current) return;
        if([...text].length>4000){setSendError("Message is too long");return;}
        sendingRef.current = true;
        setSending(true);
        setSendError("");
        try {
            if (!pending.current || pending.current.text !== text || pending.current.file !== file) {
                pending.current={text,file,clientId:crypto.randomUUID()};
            }
            const {clientId}=pending.current;
            const payload=file ? {text,clientId,name:file.name,base64:await readBase64(file)} : {text,clientId};
            const saved = await request("/direct/" + peer.id + (file?"/file":""), {method:"POST",body:JSON.stringify(payload)});
            if (!alive.current) return;
            shouldScroll.current = true;
            setItems(previous => previous.some(item => item.id === saved.id) ? previous : [...previous, saved]);
            setDraft("");
            setFile(null);
            setSelectedGif(null);
            setShowGifPicker(false);
            setShowStickers(false);
            pending.current = null;
            refreshRef.current?.();
        } catch (e) {
            if (alive.current) setSendError(e.message);
        } finally {
            sendingRef.current = false;
            if (alive.current) setSending(false);
        }
    }
    const dividerIndex=newBoundary===null?-1:items.findIndex(item=>BigInt(item.id)>=BigInt(newBoundary));
    return <section className="dm-conversation">
        <header className="dm-conversation-header">
            <button className="dm-back" onClick={onBack} title="Back to contacts"><ArrowLeft size={19}/></button>
            <Initial name={peer.name}/>
            <div><strong>{peer.name}</strong><small>Direct message · @{peer.username}</small></div>
            <button className="dm-refresh" onClick={() => refreshRef.current?.()} title="Refresh messages"><RefreshCw size={17}/></button>
        </header>
        {error && <div className="dm-error" role="alert">{error}</div>}
        <div className="dm-feed" ref={scroller}>
            {loading ? <p className="dm-muted">Loading messages…</p> : !items.length && !error ? <div className="dm-empty"><MessageCircle size={32}/><strong>Start a conversation</strong><span>Send a message to {peer.name}.</span></div> : null}
            {items.map((item,index) => {
                const own = String(item.senderId) === me;
                const gif=!item.attachment?parseGiphy(item.text):null;
                return <Fragment key={item.id}>
                    {index===dividerIndex && <div ref={dividerRef} className="dm-new-divider" role="separator" aria-label="New messages"><span>ข้อความใหม่</span></div>}
                    <article className={"dm-message" + (own ? " dm-mine" : "")}>
                    <Initial name={own ? "You" : peer.name}/>
                    <div className="dm-bubble-wrap">
                        <div className="dm-meta"><strong>{own ? "You" : peer.name}</strong><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("th-TH",{dateStyle:"short",timeStyle:"short"})}</time></div>
                        {item.attachment ? <>
                            {item.text !== "[File] "+item.attachment.name && <div className="dm-bubble">{item.text}</div>}
                            <Attachment file={item.attachment} onPreview={setViewer}/>
                        </> : gif ? <GifMessage message={gif} entry={giphyMessages.media[gif.id]} loading={giphyMessages.loading} error={giphyMessages.error}/> :
                            <div className={"dm-bubble"+(STICKERS.includes(item.text)?" dm-sticker":"")}>{item.text}</div>}
                    </div>
                </article></Fragment>;
            })}
            <div ref={last}/>
        </div>
        <form className="dm-compose" onSubmit={send}>
            <input type="file" ref={fileInput} accept={FILE_ACCEPT} onChange={pick} hidden/>
            <input type="file" ref={imageInput} accept="image/jpeg,image/png,image/webp,image/gif" onChange={pick} hidden/>
            <input type="file" ref={gifInput} accept=".gif,image/gif" onChange={pick} hidden/>
            {sendError && <div className="dm-error" role="alert">{sendError}</div>}
            {file && <div className="dm-pending-file">
                {preview ? <img src={preview} alt="Attachment preview"/>:<FileText size={23}/>}
                <span><strong>{file.name}</strong><small>{fileSize(file.size)}</small></span>
                <button type="button" disabled={sending} onClick={()=>setFile(null)} title="Remove attachment"><X size={18}/></button>
            </div>}
            {selectedGif && <div className="dm-pending-file dm-gif-pending">
                <img src={selectedGif.url} alt={selectedGif.name} referrerPolicy="no-referrer"/>
                <span><strong>{selectedGif.name}</strong><small>Powered by GIPHY</small></span>
                <button type="button" disabled={sending} onClick={()=>setSelectedGif(null)} title="Remove GIF"><X size={18}/></button>
            </div>}
            {showGifPicker && <GifPicker onSelect={selectGiphy} onClose={()=>setShowGifPicker(false)} onUpload={()=>{setShowGifPicker(false);gifInput.current?.click();}}/>}
            {showStickers && <div className="dm-sticker-picker">
                <header><strong>Stickers</strong><button type="button" onClick={()=>setShowStickers(false)} title="Close"><X size={16}/></button></header>
                <div>{STICKERS.map(emoji=><button type="button" key={emoji} title={"Use "+emoji} onClick={()=>{setSelectedGif(null);setDraft(emoji);setShowStickers(false);}}>{emoji}</button>)}</div>
            </div>}
            <div className="dm-media-tools">
                <button type="button" title="Attach a file" disabled={sending} onClick={()=>fileInput.current?.click()}><Paperclip size={18}/></button>
                <button type="button" title="Attach an image" disabled={sending} onClick={()=>imageInput.current?.click()}><Image size={18}/></button>
                <button type="button" title="Search GIFs" disabled={sending} aria-expanded={showGifPicker} onClick={()=>{setShowGifPicker(!showGifPicker);setShowStickers(false);}}>GIF</button>
                <button type="button" title="Choose a sticker" disabled={sending} onClick={()=>{setShowStickers(!showStickers);setShowGifPicker(false);}}><Smile size={18}/></button>
            </div>
            <div className="dm-input">
                <textarea aria-label="Message" placeholder={"Message " + peer.name} maxLength={4000} value={draft} disabled={sending}
                    onChange={event => setDraft(event.target.value)}
                    onPaste={event=>{const image=[...event.clipboardData.items].find(item=>item.kind==="file");if(image){event.preventDefault();chooseFile(image.getAsFile());}}}
                    onKeyDown={event => {if(event.key==="Enter"&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();event.currentTarget.form.requestSubmit();}}}/>
                <button type="submit" disabled={sending || (!draft.trim() && !file && !selectedGif)} title="Send message"><Send size={19}/></button>
            </div>
            <small>Enter to send · Shift + Enter for a new line</small>
        </form>
        {viewer && <ImagePreview key={viewer.id} file={viewer} onClose={()=>setViewer(null)}/>}
    </section>;
}
export default function DirectMessages() {
    const {user} = useAuth();
    const {counts,total}=useChatUnread();
    const location = useLocation();
    const navigate = useNavigate();
    const target = new URLSearchParams(location.search).get("dm");
    const [contacts, setContacts] = useState([]);
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [reload, setReload] = useState(0);
    useEffect(() => {
        const ctrl = new AbortController();
        setLoading(true);
        setError("");
        request("/users", {signal: ctrl.signal}).then(data => {
            if (!ctrl.signal.aborted) {
                setContacts(data);
                setSelected(old => old && data.some(person => person.id === old.id) ? data.find(person => person.id === old.id) : null);
            }
        }).catch(e => {if(!ctrl.signal.aborted) setError(e.message);})
          .finally(() => {if(!ctrl.signal.aborted) setLoading(false);});
        return () => ctrl.abort();
    }, [reload, user?.id]);
    useEffect(() => {
        if (!target || loading || error) return;
        const person = contacts.find(item => String(item.id) === target);
        if (person) {
            setSelected(person);
            navigate("/communication", {replace:true});
        }
    }, [target, contacts, loading, error, location.key, navigate]);
    const filtered = contacts.filter(person => (person.name + " " + person.username).toLowerCase().includes(query.trim().toLowerCase()))
        .sort((a,b)=>Number(Boolean(counts[b.id]))-Number(Boolean(counts[a.id])));
    return <div className={"dm-workspace"+(selected ? " dm-has-selection" : "")}>
        <aside className="dm-directory">
            <header><div><strong>Direct Messages <UnreadBadge count={total}/></strong><small>Employee directory</small></div><button title="Refresh contacts" onClick={()=>setReload(n=>n+1)}><RefreshCw size={17}/></button></header>
            <label className="dm-search"><Search size={16}/><input aria-label="Search employees" placeholder="Find a colleague" value={query} onChange={event=>setQuery(event.target.value)}/></label>
            {error && <div className="dm-error" role="alert">{error}</div>}
            {loading ? <p className="dm-muted">Loading employees…</p> : !filtered.length && !error ? <p className="dm-muted">No employees found.</p> : null}
            <div className="dm-contacts">
            {filtered.map(person => <button key={person.id} className={"dm-contact"+(selected?.id===person.id?" dm-current":"")} onClick={()=>setSelected(person)}><Initial name={person.name}/><span><strong>{person.name}</strong><small>@{person.username}</small></span><UnreadBadge count={counts[person.id]}/></button>)}
            </div>
        </aside>
        {selected ? <Conversation key={selected.id} peer={selected} me={String(user?.id)} onBack={()=>setSelected(null)}/> :
            <section className="dm-empty dm-start"><Users size={42}/><h2>Connect with your team</h2><span>Select an employee to start a direct message.</span></section>}
    </div>;
}
