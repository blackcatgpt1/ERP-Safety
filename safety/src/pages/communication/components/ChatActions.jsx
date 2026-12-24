import { useEffect, useRef, useState } from "react";
import {
  MoreVertical,
  CalendarDays,
  AlarmClock,
  Images,
  Star,
  Link,
  Printer,
  Pin,
  PinOff,
  MessagesSquare,
  BellOff,
} from "lucide-react";
import "./ChatActions.css";
import { ReminderDialog } from "../../../components/ChatReminder";

export default function ChatActions({
  peer,
  me,
  items,
  pinned,
  onTogglePin,
  onMedia,
}) {
  const root = useRef(null);
  const trigger = useRef(null);
  const [reminder, setReminder] = useState(false);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!open) return;
    const outside = (e) => {
      if (!root.current?.contains(e.target)) setOpen(false);
    };
    const escape = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  async function copyLink() {
    const url = new URL("/communication", window.location.origin);
    url.searchParams.set("dm", String(peer.id));
    try {
      await navigator.clipboard.writeText(url.href);
      setNotice("คัดลอกลิงก์แล้ว");
    } catch {
      setNotice("คัดลอกไม่สำเร็จ: " + url.href);
    }
  }
  function printChat() {
    const win = window.open("", "_blank", "width=800,height=700");
    if (!win) {
      setNotice("กรุณาอนุญาตหน้าต่างป๊อปอัป");
      return;
    }
    win.opener = null;
    const doc = win.document;
    doc.title = "ประวัติการสนทนา";
    const heading = doc.createElement("h1");
    heading.textContent = "สนทนากับ " + peer.name;
    doc.body.append(heading);
    const note = doc.createElement("p");
    note.textContent = "เฉพาะข้อความที่โหลดอยู่ในหน้าปัจจุบัน";
    doc.body.append(note);
    for (const item of items) {
      const p = doc.createElement("p");
      p.textContent = `${new Date(item.createdAt).toLocaleString("th-TH")} | ${String(item.senderId) === String(me) ? "คุณ" : peer.name}: ${item.text || item.attachment?.name || ""}`;
      p.style.whiteSpace = "pre-wrap";
      p.style.overflowWrap = "anywhere";
      doc.body.append(p);
    }
    win.focus();
    win.print();
  }
  const sections = [
    [
      "แผน",
      [
        [CalendarDays, "กำหนดการประชุม"],
        [AlarmClock, "ตั้งค่าตัวเตือน", () => setReminder(true)],
      ],
    ],
    [
      "ข้อมูล",
      [
        [Images, "ดูไฟล์สื่อ", onMedia],
        [Star, "ข้อความที่ติดดาว"],
        [Link, "คัดลอกลิงก์การสนทนา", copyLink],
      ],
    ],
    [
      "การดำเนินการ",
      [
        [Printer, "พิมพ์ประวัติแชท", printChat],
        [
          pinned ? PinOff : Pin,
          pinned ? "ถอนหมุดการสนทนา" : "ปักหมุดการสนทนา",
          onTogglePin,
        ],
        [MessagesSquare, "แชททั่วไป"],
        [BellOff, "ปิดเสียงการสนทนา"],
      ],
    ],
  ];
  return (
    <div ref={root} className="sca-root">
      <button
        ref={trigger}
        type="button"
        className="dm-refresh"
        title="เมนูการสนทนา"
        aria-label="เมนูการสนทนา"
        aria-expanded={open}
        onClick={() => {
          setNotice("");
          setOpen((v) => !v);
        }}
      >
        <MoreVertical size={20} />
      </button>
      {open && (
        <div className="sca-menu">
          {sections.map(([title, rows]) => (
            <section key={title}>
              <div className="sca-label">{title}</div>
              {rows.map(([Icon, label, action]) => (
                <button
                  key={label}
                  type="button"
                  disabled={!action}
                  onClick={() => {
                    setOpen(false);
                    action?.();
                  }}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  {!action && <small>เร็วๆ นี้</small>}
                </button>
              ))}
            </section>
          ))}
        </div>
      )}
      {reminder && (
        <ReminderDialog
          key={peer.id}
          peer={peer}
          onClose={() => setReminder(false)}
        />
      )}
      {notice && (
        <div className="sca-notice" role="status">
          {notice}
          <button
            type="button"
            aria-label="ปิดข้อความ"
            onClick={() => setNotice("")}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
