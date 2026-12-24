import { useEffect, useRef } from "react";
import {
  X, User, Settings, Palette, Bell,
  Shield, MessageSquare, Keyboard,
  Info, ArrowLeft, Accessibility
} from "lucide-react";

import { CurrentUserAvatar } from "../../../components/UserAvatar";
import "./ProfilePanel.css";

export default function ProfilePanel({
  user,
  settings,
  onClose,
  onSettings,
  onStatus,
  onBack
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  const name =
    `${user?.first_name || ""} ${user?.last_name || ""}`.trim()
    || user?.username
    || "Safety ERP User";

  const groups = [
    {
      title: "บัญชีของฉัน",
      items: [
        [User, "ข้อมูลโปรไฟล์", "profile"],
        [Settings, "การตั้งค่าทั่วไป", "appearance"],
        [Palette, "ธีมและการแสดงผล", "appearance"],
        [Bell, "การแจ้งเตือน", "notifications"]
      ]
    },
    {
      title: "การสนทนาและเครื่องมือ",
      items: [
        [MessageSquare, "ตั้งค่าการสนทนา", "chat"],
        [Accessibility, "การเข้าถึง", "accessibility"]
      ]
    },
    {
      title: "ความปลอดภัย",
      items: [
        [Shield, "สิทธิ์และความปลอดภัย", "privacy"]
      ]
    },
    {
      title: "ความช่วยเหลือ",
      items: [
        [Keyboard, "แป้นพิมพ์ลัด", "accessibility"],
        [Info, "ข้อมูลบัญชี", "profile"]
      ]
    }
  ];

  return (
    <dialog
      ref={dialogRef}
      className="spp-panel"
      aria-label="โปรไฟล์และการตั้งค่า"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const rect = e.currentTarget.getBoundingClientRect();

          if (
            e.clientX < rect.left ||
            e.clientX > rect.right ||
            e.clientY < rect.top ||
            e.clientY > rect.bottom
          ) onClose();
        }
      }}
    >
      <div className="spp-header">
        <button
          type="button"
          className="spp-close"
          aria-label="ปิด"
          onClick={onClose}
        >
          <X size={20} />
        </button>

        <CurrentUserAvatar size={82} />

        <h2>{name}</h2>
        <p>{user?.email || "Safety ERP"}</p>

        <small>
          ID ผู้ใช้งาน: {user?.id || "—"}
        </small>

        <div className="spp-status">
          <i className={`spp-dot spp-${(
            settings.status || "Offline"
          ).toLowerCase()}`} />

          <select
            aria-label="สถานะของฉัน"
            value={settings.status || "Offline"}
            onChange={(e) => onStatus(e.target.value)}
          >
            <option value="Online">ว่าง</option>
            <option value="Away">ไม่อยู่</option>
            <option value="Busy">ไม่ว่าง</option>
            <option value="Offline">ออฟไลน์</option>
          </select>
        </div>
      </div>

      <div className="spp-body">
        {groups.map((group) => (
          <section
            className="spp-section"
            key={group.title}
          >
            <h3>{group.title}</h3>

            <div className="spp-grid">
              {group.items.map(([Icon, label, tab]) => (
                <button
                  type="button"
                  key={label}
                  onClick={() => {
                    onClose();
                    onSettings(tab);
                  }}
                >
                  <Icon size={19} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </section>
        ))}

        <button
          type="button"
          className="spp-back"
          onClick={onBack}
        >
          <ArrowLeft size={18} />
          กลับหน้าหลัก ERP
        </button>
      </div>

      <footer className="spp-footer">
        Safety ERP · Communication
      </footer>
    </dialog>
  );
}