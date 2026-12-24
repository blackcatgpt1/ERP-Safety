import { useEffect, useRef, useState } from "react";
import {
  Hash,
  Lock,
  Users,
  Globe,
  Plus,
  X,
  Search,
  Check,
  Send,
  RefreshCw,
  ArrowLeft,
  Paperclip,
  Image,
  Smile,
  FileText,
} from "lucide-react";
import { API_BASE } from "../../../config/api";
import { useAuth } from "../../../contexts/AuthContext";
import "./GroupChannels.css";
import ConversationPinMenu from "./ConversationPinMenu";
import UserAvatar from "../../../components/UserAvatar";
import ChatCapture, {CaptureButtons,captureBase64,MEDIA_LIMIT} from "./ChatCapture";
import GifPicker, {parseGiphy, packGiphy, useGiphyMessages, GifMessage} from "./GifPicker";
import "./DirectMessages.css";
import EmojiPicker, {isSingleEmoji} from "./EmojiPicker";
import ImagePreview from "./ImagePreview";
import { Download } from "lucide-react";

import { GroupActions, GroupDetailsPanel } from "./GroupDetailsPanel";
import SharedMedia from "./SharedMedia";

const GROUP_FILE_ACCEPT = ".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.7z,.webm,.mp4,.weba,.m4a";

async function request(path, options = {}) {
  const res = await fetch(API_BASE + "/communication" + path, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success)
    throw Object.assign(new Error(json?.message || "Unable to connect to channels"), {status:res.status});
  return json.data;
}
export function useChannels() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]),
    [error, setError] = useState(""),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    setGroups([]);
    setError("");
    if (!user?.id) return;
    let alive = true,
      timer;
    async function load() {
      try {
        const data = await request("/channels");
        if (alive) {
          setGroups(data);
          setError("");
        }
      } catch (e) {
        if (alive) setError(e.message);
      } finally {
        if (alive) timer = setTimeout(load, 5000);
      }
    }
    load();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [user?.id, revision]);
  return { groups, error, refresh: () => setRevision((n) => n + 1) };
}
export function useChannelUnread() {
  const { user } = useAuth();
  const [unread, setUnread] = useState({});
  useEffect(() => {
    setUnread({});
    if (!user?.id) return;
    let alive = true, timer, running = false, queued = false;
    async function loadUnread() {
      if (!alive) return;
      if (running) { queued = true; return; }
      running = true;
      clearTimeout(timer);
      try {
        const data = await request("/channels/unread");
        if (alive) setUnread(Object.fromEntries(data.map(item=>[String(item.channelId),Number(item.count)||0])));
      } catch (error) {
        if (alive) console.error("Group unread error:",error.message);
      } finally {
        running=false;
        if (alive) {
          if (queued) { queued=false; loadUnread(); }
          else timer=setTimeout(loadUnread,4000);
        }
      }
    }
    window.addEventListener("group-unread-refresh",loadUnread);
    loadUnread();
    return ()=>{alive=false;clearTimeout(timer);window.removeEventListener("group-unread-refresh",loadUnread);};
  },[user?.id]);
  return unread;
}

export function ChannelList({groups,error,search,selected,onSelect,onCreate,unread={},isPinned=()=>false,onTogglePin}) {
  const rows = groups.filter((g) =>
    g.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <section className="sc-list-section gc-list">
      <h4>
        <Users size={15} />
        กลุ่มสนทนา
        <button type="button" title="สร้างกลุ่ม" onClick={onCreate}>
          <Plus size={15} />
        </button>
      </h4>

      {error && <p className="sc-small-note gc-list-error">{error}</p>}

      {!rows.length && !error && <p className="sc-small-note">ยังไม่มีกลุ่ม</p>}

      {rows.map((g) => {
        const count = unread[String(g.id)] || 0;

        return (
          <div className="sc-pin-row" key={g.id}>
          <button
            type="button"
            className={[
              "sc-room",
              String(selected) === String(g.id) ? "sc-room-active" : "",
              count > 0 ? "gc-room-unread" : "",
            ].join(" ")}
            onClick={() => onSelect(g)}
            title={g.name}
          >
            {g.scope === "team" ? <Lock size={15} /> : <Hash size={15} />}

            <span className="gc-room-name">{g.name}</span>

            {count > 0 && (
              <span className="gc-unread-badge">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </button>
          <ConversationPinMenu name={g.name} pinned={isPinned("group",g.id)} onToggle={()=>onTogglePin("group",g.id)}/>
          </div>
        );
      })}
    </section>
  );
}
export function CreateChannel({ onClose, onCreated }) {
  const dialog = useRef(null),
    [scope, setScope] = useState("team"),
    [name, setName] = useState(""),
    [description, setDescription] = useState(""),
    [directory, setDirectory] = useState([]),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState([]),
    [loading, setLoading] = useState(true),
    [directoryError, setDirectoryError] = useState(""),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  const busy = useRef(false);
  useEffect(() => {
    dialog.current?.showModal();
    let alive = true;
    request("/users")
      .then((data) => {
        if (alive) setDirectory(data);
      })
      .catch((e) => {
        if (alive) setDirectoryError(e.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);
  const normalized = query.trim().toLowerCase();
  const rows = directory.filter((u) =>
    (u.name + " " + u.username).toLowerCase().includes(normalized),
  );
  const invalid =
    !name.trim() ||
    /[<>"|@#\x00-\x1f]/.test(name) ||
    (scope === "team" && !selected.length);
  function toggle(u) {
    setSelected((prev) =>
      prev.some((x) => x.id === u.id)
        ? prev.filter((x) => x.id !== u.id)
        : prev.length < 100
          ? [...prev, u]
          : prev,
    );
  }
  async function submit(e) {
    e.preventDefault();
    if (invalid || busy.current) return;
    busy.current = true;
    setSaving(true);
    setError("");
    try {
      const group = await request("/channels", {
        method: "POST",
        body: JSON.stringify({
          scope,
          name,
          description,
          members: scope === "team" ? selected.map((u) => u.id) : [],
        }),
      });
      onCreated(group);
    } catch (e) {
      setError(e.message);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="gc-dialog"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy.current) onClose();
      }}
      aria-labelledby="gc-title"
    >
      <form onSubmit={submit} className="gc-form">
        <header className="gc-dialog-header">
          <span className="gc-heading-icon">
            <Users size={23} />
          </span>
          <div>
            <h2 id="gc-title">สร้างกลุ่มสนทนา</h2>
            <p>รวมเพื่อนร่วมงานไว้ในพื้นที่สนทนาเดียวกัน</p>
          </div>
          <button type="button" title="ปิด" onClick={onClose} disabled={saving}>
            <X size={22} />
          </button>
        </header>
        <div className="gc-dialog-body">
          <fieldset>
            <legend>ประเภทกลุ่ม</legend>
            <div className="gc-scope">
              {[
                {
                  id: "team",
                  title: "กลุ่มส่วนตัว",
                  desc: "เฉพาะสมาชิกที่เลือก",
                  icon: Lock,
                },
                {
                  id: "organization",
                  title: "กลุ่มองค์กร",
                  desc: "ผู้ใช้ที่ยืนยันแล้วทุกคน",
                  icon: Globe,
                },
              ].map(({ id, title, desc, icon: Icon }) => (
                <button
                  type="button"
                  className={scope === id ? "gc-scope-active" : ""}
                  key={id}
                  aria-pressed={scope === id}
                  onClick={() => setScope(id)}
                >
                  <Icon size={22} />
                  <span>
                    <strong>{title}</strong>
                    <small>{desc}</small>
                  </span>
                  {scope === id && <Check size={16} />}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="gc-field">
            <strong>
              ชื่อกลุ่ม <span>*</span>
            </strong>
            <div className="gc-name">
              <Hash size={21} />
              <input
                autoFocus
                required
                maxLength={100}
                placeholder="เช่น IT Support"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <small>
              {/[<>"|@#\x00-\x1f]/.test(name)
                ? "ชื่อมีอักขระที่ไม่รองรับ"
                : "ตั้งชื่อที่สื่อความหมายกับทีม"}
            </small>
          </label>
          {scope === "team" ? (
            <fieldset>
              <legend>
                เพิ่มสมาชิก <span>*</span> <small>{selected.length} คน</small>
              </legend>
              {!!selected.length && (
                <div className="gc-chips">
                  {selected.map((u) => (
                    <button
                      type="button"
                      key={u.id}
                      onClick={() => toggle(u)}
                      title={"นำ " + u.name + " ออก"}
                    >
                      {u.name}
                      <X size={13} />
                    </button>
                  ))}
                </div>
              )}
              <label className="gc-search">
                <Search size={17} />
                <input
                  aria-label="ค้นหาสมาชิก"
                  placeholder="ค้นหาชื่อหรือชื่อผู้ใช้"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <div className="gc-people" aria-label="สมาชิกที่เลือกได้">
                {loading ? (
                  <p>กำลังโหลดรายชื่อ...</p>
                ) : directoryError ? (
                  <p role="alert">{directoryError}</p>
                ) : !rows.length ? (
                  <p>ไม่พบผู้ใช้งาน</p>
                ) : (
                  rows.map((u) => {
                    const checked = selected.some((x) => x.id === u.id);
                    return (
                      <button
                        type="button"
                        key={u.id}
                        aria-pressed={checked}
                        onClick={() => toggle(u)}
                        disabled={!checked && selected.length >= 100}
                      >
                        <UserAvatar userId={u.id} name={u.name} size={35} />

                        <span className="gc-person">
                          <strong>{u.name}</strong>
                          <small>@{u.username}</small>
                        </span>
                        <span
                          className={
                            "gc-check " + (checked ? "gc-checked" : "")
                          }
                        >
                          {checked && <Check size={15} />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </fieldset>
          ) : (
            <p className="gc-org-note">
              <Globe size={18} />{" "}
              ทุกบัญชีที่เปิดใช้งานและยืนยันแล้วสามารถเห็นและส่งข้อความในกลุ่มนี้ได้
            </p>
          )}
          <label className="gc-field">
            <strong>
              คำอธิบาย <small>ไม่บังคับ</small>
            </strong>
            <textarea
              rows={4}
              maxLength={500}
              placeholder="กลุ่มนี้ใช้สำหรับอะไร"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <small className="gc-counter">{description.length}/500</small>
          </label>
          {error && (
            <p className="gc-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <footer className="gc-dialog-footer">
          <button
            type="button"
            className="gc-secondary"
            onClick={onClose}
            disabled={saving}
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            className="gc-primary"
            disabled={invalid || saving}
          >
            {saving ? "กำลังสร้าง..." : "สร้างกลุ่ม"}
            <Plus size={18} />
          </button>
        </footer>
      </form>
    </dialog>
  );
}
function merge(old, incoming) {
  const map = new Map([...old, ...incoming].map((m) => [m.id, m]));
  return [...map.values()]
    .sort((a, b) =>
      BigInt(a.id) < BigInt(b.id) ? -1 : BigInt(a.id) > BigInt(b.id) ? 1 : 0,
    )
    .slice(-100);
}

export function GroupConversation({ group, onBack, active: tabActive = true }) {
  const [viewer, setViewer] = useState(null);

  {tabActive && viewer && (
    <ImagePreview
        key={viewer.id}
        file={viewer}
        fileUrl={
            API_BASE +
            "/communication" +
            path +
            "/files/" +
            encodeURIComponent(viewer.id)
        }
        onClose={() => setViewer(null)}
    />
)}
  const { user } = useAuth();
  const me = String(user?.id || "");
  const [items, setItems] = useState([]),
    [draft, setDraft] = useState(""),
    [error, setError] = useState(""),
    [sendError, setSendError] = useState(""),
    [loading, setLoading] = useState(true),
    [sending, setSending] = useState(false),
    [showMembers, setShowMembers] = useState(false),
    [members, setMembers] = useState([]),
    [memberError, setMemberError] = useState(""),
    [revision, setRevision] = useState(0);
  const bottom = useRef(null),
    feed = useRef(null),
    stick = useRef(true),
    pending = useRef(null),
    busy = useRef(false);


useEffect(() => {
    setViewer(null);
}, [group.id, tabActive]);
  const path = "/channels/" + group.id;
  const [groupPanel,setGroupPanel] = useState(null);
  const [captureMode,setCaptureMode]=useState(null);
  const [media,setMedia]=useState(null);
  const [mediaPreview,setMediaPreview]=useState("");
  const [showGifPicker,setShowGifPicker]=useState(false);
  const [selectedGif,setSelectedGif]=useState(null);
  const [showStickers,setShowStickers]=useState(false);
  const fileInput=useRef(null), imageInput=useRef(null), gifInput=useRef(null);
  const giphyMessages=useGiphyMessages(items.filter(item=>!item.attachment));
  useEffect(()=>{
    if(!tabActive){setCaptureMode(null);setShowGifPicker(false);setShowStickers(false);}
  },[tabActive]);
  useEffect(()=>{
    if(!media || !/\.(jpg|jpeg|png|webp|gif|mp4|webm|weba|m4a)$/i.test(media.name)){setMediaPreview("");return;}
    const url=URL.createObjectURL(media);setMediaPreview(url);return ()=>URL.revokeObjectURL(url);
  },[media]);
  function chooseMedia(value){
    if(!value || busy.current) return;
    if(!value.size || value.size>MEDIA_LIMIT){setSendError("File must be 4 MB or smaller");return;}
    if(!GROUP_FILE_ACCEPT.split(",").some(ext=>value.name.toLowerCase().endsWith(ext))){setSendError("Unsupported file type");return;}
    setMedia(value);setSelectedGif(null);setShowGifPicker(false);setShowStickers(false);setSendError("");
  }
  function pickMedia(e){chooseMedia(e.target.files?.[0]);e.target.value="";}
  function selectGif(value){
    if(busy.current)return;
    setSelectedGif(value);setMedia(null);setShowGifPicker(false);setShowStickers(false);setSendError("");
  }
  function openCapture(mode){setShowGifPicker(false);setShowStickers(false);setCaptureMode(mode);}


  const [memberCount, setMemberCount] = useState(group.memberCount);

  useEffect(() => {
    setMemberCount(group.memberCount);
  }, [group.id, group.memberCount]);

  const lastReadRef = useRef("");

  const latestMessageId = items.at(-1)?.id;

  useEffect(() => {
    if (!tabActive || !latestMessageId || !me) return;

    let active = true;

    async function markAsRead() {
      if (!active || !feed.current || feed.current.closest("[hidden]")) return;
      if (document.visibilityState !== "visible") return;
      if (!document.hasFocus()) return;

      const readKey = `${me}:${group.id}:${latestMessageId}`;

      if (lastReadRef.current === readKey) return;

      try {
        await request(path + "/read", {
          method: "POST",
          body: JSON.stringify({
            messageId: String(latestMessageId),
          }),
        });

        if (active) {
          lastReadRef.current = readKey;

          window.dispatchEvent(new Event("group-unread-refresh"));
        }
      } catch (error) {
        console.error("Mark group as read:", error.message);
      }
    }

    markAsRead();

    window.addEventListener("focus", markAsRead);
    document.addEventListener("visibilitychange", markAsRead);

    return () => {
      active = false;

      window.removeEventListener("focus", markAsRead);
      document.removeEventListener("visibilitychange", markAsRead);
    };
  }, [path, group.id, me, latestMessageId,tabActive]);
  useEffect(() => {
    if (!tabActive) return;
    let alive = true,
      timer;
    async function load() {
      try {
        const rows = await request(path + "/messages");
        if (alive) {
          setItems((old) => merge(old, rows));
          setError("");
        }
      } catch (e) {
        if (alive) {
          setError(e.message);
          if ([401,403,404].includes(e.status)) {
            setItems([]);setShowMembers(false);setGroupPanel(null);
          }
        }
      } finally {
        if (alive) {
          setLoading(false);
          timer = setTimeout(load, 3000);
        }
      }
    }
    load();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [path, revision,tabActive]);
  useEffect(() => {
    if (tabActive && stick.current) bottom.current?.scrollIntoView({ block: "nearest" });
  }, [items.at(-1)?.id,tabActive]);
  useEffect(() => {
    if (!tabActive || !showMembers) return;
    let alive = true;
    setMemberError("");
    request(path + "/members")
      .then((r) => {
        if (alive) setMembers(r);
      })
      .catch((e) => {
        if (alive) setMemberError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [path, showMembers,tabActive]);
  async function submit(e) {
    e.preventDefault();
    const caption = draft.trim();
    const text = selectedGif ? packGiphy(selectedGif.id, caption) : caption;
    if ((!text && !media) || busy.current) return;
    if ([...text].length > 4000){setSendError("Message is too long");return;}
    busy.current = true;
    setSending(true);
    setSendError("");
    if (!pending.current || pending.current.text !== text || pending.current.media !== media)
      pending.current = { text, media, clientId: crypto.randomUUID() };
    try {
      const {clientId}=pending.current;
      const payload=media?{text,clientId,name:media.name,base64:await captureBase64(media)}:{text,clientId};
      const msg = await request(path + (media?"/file":"/messages"), {
        method: "POST",
        body: JSON.stringify(payload),
      });
      stick.current = true;
      setItems((old) => merge(old, [msg]));
      setDraft("");
      setMedia(null);
      setSelectedGif(null);
      setShowGifPicker(false);
      setShowStickers(false);
      pending.current = null;
    } catch (e) {
      setSendError(e.message);
    } finally {
      busy.current = false;
      setSending(false);
    }
  }
  return (
    <div className="gc-conversation">
      <header className="gc-chat-header">
        <button type="button" className="gc-back" onClick={onBack} title="กลับ">
          <ArrowLeft size={20} />
        </button>
        <span className="gc-heading-icon">
          {group.scope === "team" ? <Lock size={23} /> : <Hash size={23} />}
        </span>
        <div className="gc-chat-title">
          <strong>{group.name}</strong>
          <small>
            {group.description ||
              (group.scope === "team" ? "กลุ่มส่วนตัว" : "กลุ่มองค์กร")}{" "}
            · {memberCount} สมาชิก
          </small>
        </div>
        <button
          type="button"
          title="สมาชิก"
          aria-expanded={showMembers}
          onClick={() => { setGroupPanel(null); setShowMembers((v) => !v); }}
        >
          <Users size={19} />
          {memberCount}
        </button>
        <button
          type="button"
          title="โหลดใหม่"
          onClick={() => setRevision((v) => v + 1)}
        >
          <RefreshCw size={18} />
        </button>
          {tabActive && <GroupActions onChoose={(choice) => {
            setShowMembers(choice === "members");
            setGroupPanel(choice === "members" ? null : choice);
          }}/>}
        <button type="button" title="ปิดกลุ่ม" onClick={onBack}>
          <X size={19} />
        </button>
      </header>
      <div className="gc-chat-body">
        <div
          className="gc-feed"
          ref={feed}
          onScroll={() => {
            const el = feed.current;
            stick.current =
              el.scrollHeight - el.scrollTop - el.clientHeight < 100;
          }}
        >
          {error && (
            <p role="alert" className="gc-error">
              {error}
            </p>
          )}
          {!items.length && !error && (
            <div className="gc-empty">
              <Hash size={40} />
              <h2>{loading ? "กำลังโหลดข้อความ..." : group.name}</h2>
              {!loading && <p>ส่งข้อความแรกเพื่อเริ่มการสนทนา</p>}
            </div>
          )}
          {items.map((m) => {
            const own = String(m.senderId) === me;
            const gif = !m.attachment ? parseGiphy(m.text) : null;
            return (
              <article
                key={m.id}
                className={"gc-message " + (own ? "gc-own" : "")}
              >
                <UserAvatar userId={m.senderId} name={m.senderName} size={35} />

                <div>
                  <div className="gc-meta">
                    <strong>{own ? "You" : m.senderName}</strong>
                    <small>
                      {new Date(m.createdAt).toLocaleString("th-TH", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </small>
                  </div>
                  {gif ? <GifMessage message={gif} entry={giphyMessages.media[gif.id]} loading={giphyMessages.loading} error={giphyMessages.error}/>
                    : (!m.attachment || m.text !== "[File] "+m.attachment.name) && <p className={isSingleEmoji(m.text)?"gc-big-sticker":undefined}>{m.text}</p>}
                  {m.attachment && (
    <div className="dm-attachment">
        {m.attachment.mime?.startsWith("image/") && (
            <button
                type="button"
                className="dm-image-link"
                onClick={() => setViewer(m.attachment)}
                aria-label={"Preview " + m.attachment.name}
            >
                <img
                    src={API_BASE + "/communication" + path + "/files/" + m.attachment.id}
                    alt={m.attachment.name}
                    loading="lazy"
                />
            </button>
        )}

        {m.attachment.mime?.startsWith("audio/") && <audio src={API_BASE + "/communication" + path + "/files/" + m.attachment.id} controls preload="none" style={{maxWidth:"100%"}}/>}
        {m.attachment.mime?.startsWith("video/") && (
            <video
                className="chat-media-video"
                src={API_BASE + "/communication" + path + "/files/" + m.attachment.id}
                controls
                playsInline
                preload="metadata"
            />
        )}

        <a
            className="dm-file-card"
            href={API_BASE + "/communication" + path + "/files/" + m.attachment.id + "?download=1"}
            download={m.attachment.name}
        >
            <span className="dm-file-icon">
                <FileText size={20} />
            </span>

            <span className="dm-file-info">
                <strong>{m.attachment.name}</strong>
                <small>
                    {m.attachment.size >= 1048576
                        ? (m.attachment.size / 1048576).toFixed(1) + " MB"
                        : Math.max(1, Math.round(m.attachment.size / 1024)) + " KB"}
                </small>
            </span>

            <Download size={18} />
        </a>
    </div>
)}
                </div>
              </article>
            );
          })}
          <div ref={bottom} />
        </div>
        {tabActive && groupPanel === "files" && <SharedMedia key={group.id} peer={group} me={me} request={request} groupMode onClose={()=>setGroupPanel(null)}/>}
        {tabActive && groupPanel && groupPanel !== "files" && <GroupDetailsPanel key={group.id+":"+groupPanel}
          mode={groupPanel} path={path} request={request}
          onClose={()=>setGroupPanel(null)}/>}
        {tabActive && showMembers && (
          <GroupMemberManager
            key={group.id}
            group={group}
            me={me}
            onCountChange={setMemberCount}
            onClose={() => setShowMembers(false)}
            onDeleted={() => {
              setShowMembers(false);
              onBack();
            }}
          />
        )}
      </div>
      <form className="gc-composer" onSubmit={submit}>
        <input type="file" ref={fileInput} accept={GROUP_FILE_ACCEPT} onChange={pickMedia} hidden/>
        <input type="file" ref={imageInput} accept="image/jpeg,image/png,image/webp,image/gif" onChange={pickMedia} hidden/>
        <input type="file" ref={gifInput} accept=".gif,image/gif" onChange={pickMedia} hidden/>
        {tabActive && captureMode && <ChatCapture mode={captureMode} onClose={()=>setCaptureMode(null)} onSelect={value=>{chooseMedia(value);setCaptureMode(null);}}/>}
        {media && <div className="gc-media-pending dm-pending-file">
          {mediaPreview ? (/\.(weba|m4a)$/i.test(media.name) ? <audio src={mediaPreview} controls style={{maxWidth:"100%"}}/> : /\.(webm|mp4)$/i.test(media.name) ? <video className="chat-media-video" src={mediaPreview} controls playsInline/> : <img src={mediaPreview} alt="Attachment preview"/>) : <FileText size={23}/>}
          <span><strong>{media.name}</strong><small>{Math.max(1,Math.round(media.size/1024))} KB</small></span>
          <button type="button" disabled={sending} onClick={()=>setMedia(null)} aria-label="Remove attachment"><X size={18}/></button>
        </div>}
        {selectedGif && <div className="gc-media-pending dm-pending-file dm-gif-pending">
          <img src={selectedGif.url} alt={selectedGif.name} referrerPolicy="no-referrer"/>
          <span><strong>{selectedGif.name}</strong><small>Powered by GIPHY</small></span>
          <button type="button" disabled={sending} onClick={()=>setSelectedGif(null)} aria-label="Remove GIF"><X size={18}/></button>
        </div>}
        {tabActive && showGifPicker && <GifPicker onSelect={selectGif} onClose={()=>setShowGifPicker(false)} onUpload={()=>{setShowGifPicker(false);gifInput.current?.click();}}/>}
        {tabActive && showStickers && <EmojiPicker accountId={me} disabled={sending}
          onClose={()=>setShowStickers(false)} onSelect={emoji=>setDraft(value=>(value+emoji).length<=4000?value+emoji:value)}/>}
        <div className="gc-media-tools dm-media-tools">
          <button type="button" title="Attach a file" aria-label="Attach a file" disabled={sending} onClick={()=>fileInput.current?.click()}><Paperclip size={18}/></button>
          <button type="button" title="Attach an image" aria-label="Attach an image" disabled={sending} onClick={()=>imageInput.current?.click()}><Image size={18}/></button>
          <CaptureButtons disabled={sending} onOpen={openCapture}/>
          <button type="button" title="Search GIFs" disabled={sending} aria-expanded={showGifPicker} onClick={()=>{setShowGifPicker(v=>!v);setShowStickers(false);}}>GIF</button>
          <button type="button" title="Choose a sticker" aria-label="Choose a sticker" disabled={sending} aria-expanded={showStickers} onClick={()=>{setShowStickers(v=>!v);setShowGifPicker(false);}}><Smile size={18}/></button>
        </div>
        {sendError && (
          <p role="alert" className="gc-error">
            {sendError}
          </p>
        )}
        <div>
          <textarea
            aria-label="ข้อความ"
            rows={2}
            placeholder={"ส่งข้อความถึง #" + group.name}
            maxLength={4000}
            value={draft}
            disabled={sending}
            onPaste={e=>{
              const file=[...e.clipboardData.items].find(item=>item.kind==="file");
              if(file){e.preventDefault();chooseMedia(file.getAsFile());}
            }}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                e.currentTarget.form.requestSubmit();
              }
            }}
          />
          <button
            type="submit"
            className="gc-primary"
            title="ส่งข้อความ"
            disabled={(!draft.trim() && !media && !selectedGif) || sending}
          >
            <Send size={20} />
          </button>
        </div>
        <small>Enter เพื่อส่ง · Shift + Enter เพื่อขึ้นบรรทัดใหม่</small>
      </form>
    </div>
  );
}

function GroupMemberManager({ group, me, onClose, onDeleted, onCountChange }) {
  const [members,setMembers]=useState([]);
  const [users,setUsers]=useState([]);
  const [details,setDetails]=useState(null);
  const [selectedUser,setSelectedUser]=useState("");
  const [search,setSearch]=useState("");
  const [directorySearch,setDirectorySearch]=useState("");
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [revision,setRevision]=useState(0);
  const inFlight=useRef(false);
  const isOwner=String(group.ownerId)===String(me);
  const isPrivate=(details?.scope||group.scope)==="team";
  const canEdit=details?.canEdit===true;
  const path="/channels/"+group.id;


  useEffect(()=>{
    let alive=true;
    const controller=new AbortController();
    setLoading(true);setError("");
    const options={signal:controller.signal};
    async function load(){
      try {
        const [info,list]=await Promise.all([request(path+"/details",options),request(path+"/members",options)]);
        if(!alive)return;
        setDetails(info);setMembers(list);onCountChange?.(info.memberCount);
        if(info.canEdit && info.scope==="team"){
          const directory=await request("/users",options);
          if(alive)setUsers(directory);
        }else setUsers([]);
      }catch(e){
        if(alive && e.name!=="AbortError"){
          setError(e.message);
          if([401,403,404].includes(e.status)){setDetails(null);setMembers([]);setUsers([]);}
        }
      }finally{if(alive)setLoading(false);}
    }
    load();
    return ()=>{alive=false;controller.abort();};
  },[path,revision,onCountChange,group.scope,group.memberCount]);

  async function manage(action,userId){
    if(inFlight.current || (action!=="delete" && !canEdit))return;
    inFlight.current=true;setSaving(true);setError("");setNotice("");
    try{
      await request(path+"/manage",{method:"POST",body:JSON.stringify({action,userId})});
      window.dispatchEvent(new Event("group-channels-changed"));
      window.dispatchEvent(new Event("group-unread-refresh"));
      if(action==="delete"){onDeleted();return;}
      setSelectedUser("");setDirectorySearch("");
      setNotice(action==="restrict"?"เปิดการกำหนดสมาชิกแล้ว":action==="add"?"เพิ่มสมาชิกสำเร็จ":"นำสมาชิกออกสำเร็จ");
      setRevision(n=>n+1);
    }catch(e){setError(e.message);}
    finally{inFlight.current=false;setSaving(false);}
  }
  function matches(user,q){
    return (String(user.name||"")+" "+String(user.username||"")).toLowerCase().includes(q.trim().toLowerCase());
  }
  const availableUsers=users.filter(u=>!members.some(m=>String(m.id)===String(u.id)) && matches(u,directorySearch));
  const visibleMembers=members.filter(m=>matches(m,search));

  return <aside className="gc-member-panel gc-management gc-member-editor">
    <h4><span>สมาชิกกลุ่ม</span><button type="button" aria-label="ปิด" onClick={onClose}><X size={18}/></button></h4>
    {error && <p className="gc-error" role="alert">{error}</p>}
    {notice && <p className="gc-member-notice" role="status">{notice}</p>}
    {loading && <small>กำลังโหลดข้อมูล...</small>}
    {!isPrivate && <section className="gc-member-mode">
      <strong><Globe size={17}/> แชนแนลองค์กร</strong>
      <p>สมาชิกคือผู้ใช้ที่เปิดใช้งานและยืนยันบัญชีแล้วทุกคน</p>
      {canEdit && <button type="button" className="gc-primary" disabled={saving||loading} onClick={()=>{
        if(window.confirm("เปลี่ยนเป็นกลุ่มที่กำหนดสมาชิกเองหรือไม่? สมาชิกที่ใช้งานอยู่และประวัติแชทจะยังคงอยู่ ผู้ใช้ใหม่จะไม่เข้ากลุ่มอัตโนมัติ"))manage("restrict");
      }}><Lock size={16}/> กำหนดสมาชิกเอง</button>}
    </section>}
    {isPrivate && canEdit && <section className="gc-member-add">
      <h4><Plus size={17}/> เพิ่มสมาชิก</h4>
      <label className="gc-member-search"><Search size={16}/><input placeholder="ค้นหาผู้ใช้ที่จะเพิ่ม" aria-label="ค้นหาผู้ใช้ที่จะเพิ่ม" value={directorySearch} onChange={e=>{setDirectorySearch(e.target.value);setSelectedUser("");}} disabled={loading||saving}/></label>
      <select aria-label="เลือกสมาชิกใหม่" value={selectedUser} disabled={saving||loading} onChange={e=>setSelectedUser(e.target.value)}>
        <option value="">{availableUsers.length?"เลือกผู้ใช้":"ไม่มีผู้ใช้ที่สามารถเพิ่มได้"}</option>
        {availableUsers.map(u=><option key={u.id} value={u.id}>{u.name} (@{u.username})</option>)}
      </select>
      <button type="button" className="gc-primary" disabled={!selectedUser||saving||loading} onClick={()=>manage("add",selectedUser)}><Plus size={16}/> เพิ่มสมาชิก</button>
    </section>}
    <label className="gc-member-search"><Search size={16}/><input placeholder="ค้นหาสมาชิกในกลุ่ม" aria-label="ค้นหาสมาชิกในกลุ่ม" value={search} onChange={e=>setSearch(e.target.value)}/></label>
    <p className="gc-member-list-label">สมาชิก {details?.memberCount ?? members.length} คน</p>
    {!loading && !visibleMembers.length && <small>ไม่พบสมาชิก</small>}
    {visibleMembers.map(member=>{
      const owner=String(member.id)===String(group.ownerId);
      return <div className="gc-management-member" key={member.id}>
        <UserAvatar userId={member.id} name={member.name} size={35}/>
        <span className="gc-management-name"><strong>{member.name}</strong><small>@{member.username}</small></span>
        {owner?<span className="gc-owner-badge">Owner</span>:canEdit && isPrivate?<button type="button" className="gc-remove-user" disabled={saving||loading} title="นำสมาชิกออก" aria-label={"นำ "+member.name+" ออกจากกลุ่ม"} onClick={()=>{
          if(window.confirm("นำ "+member.name+" ออกจากกลุ่มหรือไม่? ผู้ใช้นี้จะไม่สามารถเปิดกลุ่มหรือไฟล์ในกลุ่มได้อีก"))manage("remove",member.id);
        }}><X size={16}/></button>:null}
      </div>;
    })}
    {isOwner && <section className="gc-danger-zone"><button type="button" disabled={saving||loading} onClick={()=>{
      if(window.confirm("ยืนยันการลบกลุ่ม "+group.name+" และข้อความทั้งหมดหรือไม่?"))manage("delete");
    }}>ลบกลุ่ม</button><small>การลบกลุ่มไม่สามารถย้อนกลับได้</small></section>}
  </aside>;
}
