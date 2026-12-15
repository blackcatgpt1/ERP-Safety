import { useState } from "react";
import {
  User,
  Palette,
  MessageSquare,
  Bell,
  Shield,
  Hash,
  Globe,
  X,
  Moon,
  Sun,
  Monitor,
  RotateCcw,
  Check,
} from "lucide-react";

import "./ChatSettings.css";

export const defaultSettings = {
  theme: "dark",
  accent: "#208c83",
  background: "",
  sidebar: "",
  fontSize: 14,
  density: "comfortable",
  sound: true,
  notifications: true,
  enterToSend: true,
  showTime: true,
  language: "th",
  displayName: "Safety ERP User",
  status: "Online",
};

const menuItems = [
  { id: "profile", name: "โปรไฟล์", icon: User },
  { id: "appearance", name: "ธีมและการแสดงผล", icon: Palette },
  { id: "chat", name: "ตั้งค่าแชต", icon: MessageSquare },
  { id: "notifications", name: "การแจ้งเตือน", icon: Bell },
  { id: "privacy", name: "ความเป็นส่วนตัว", icon: Shield },
  { id: "room", name: "ตั้งค่าห้องสนทนา", icon: Hash },
  { id: "language", name: "ภาษา", icon: Globe },
];

const colors = [
  "#208c83",
  "#2563eb",
  "#7c3aed",
  "#db2777",
  "#dc2626",
  "#ea580c",
  "#ca8a04",
  "#16a34a",
  "#0891b2",
  "#64748b",
];

export default function ChatSettings({
  settings,
  setSettings,
  activeRoom,
  onUpdateRoom,
  onDeleteRoom,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState("appearance");

  function update(key, value) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function Toggle({ label, description, value, onChange }) {
    return (
      <div className="cs-setting-row">
        <div>
          <strong>{label}</strong>
          <p>{description}</p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={Boolean(value)}
          aria-label={label}
          className={`cs-toggle ${value ? "active" : ""}`}
          onClick={() => onChange(!value)}
        >
          <span />
        </button>
      </div>
    );
  }

  return (
    <div className="cs-overlay">
      <div className="cs-window" role="dialog" aria-label="Chat Settings">

        <aside className="cs-sidebar">

          <div className="cs-sidebar-title">
            <h2>Settings</h2>
            <small>Safety Chat</small>
          </div>

          {menuItems.map(({ id, name, icon: Icon }) => (
            <button
              key={id}
              className={`cs-menu ${
                activeTab === id ? "active" : ""
              }`}
              onClick={() => setActiveTab(id)}
            >
              <Icon size={18} />
              <span>{name}</span>
            </button>
          ))}

        </aside>

        <section className="cs-content">

          <header className="cs-header">
            <div>
              <h2>
                {menuItems.find((item) => item.id === activeTab)?.name}
              </h2>
              <small>จัดการการตั้งค่า Safety Chat</small>
            </div>

            <button onClick={onClose} aria-label="ปิดการตั้งค่า">
              <X size={22} />
            </button>
          </header>

          <div className="cs-body">

            {activeTab === "appearance" && (
              <>
                <h3>Theme Mode</h3>

                <div className="cs-theme-grid">
                  {[
                    { id: "light", name: "Light", icon: Sun },
                    { id: "dark", name: "Dark", icon: Moon },
                    { id: "system", name: "System", icon: Monitor },
                  ].map(({ id, name, icon: Icon }) => (
                    <button
                      key={id}
                      className={`cs-theme-card ${
                        settings.theme === id ? "active" : ""
                      }`}
                      onClick={() => update("theme", id)}
                    >
                      <Icon size={28} />
                      <span>{name}</span>
                    </button>
                  ))}
                </div>

                <h3>Accent Color</h3>

                <div className="cs-colors">
                  {colors.map((color) => (
                    <button
                      key={color}
                      title={color}
                      aria-label={`เลือกสี ${color}`}
                      style={{ background: color }}
                      onClick={() => update("accent", color)}
                    >
                      {settings.accent === color && (
                        <Check size={18} color="#ffffff" />
                      )}
                    </button>
                  ))}

                  <input
                    type="color"
                    aria-label="กำหนดสีเอง"
                    value={settings.accent}
                    onChange={(e) =>
                      update("accent", e.target.value)
                    }
                  />
                </div>

                <h3>Custom Colors</h3>

                <div className="cs-setting-row">
                  <span>สีพื้นหลังพื้นที่สนทนา</span>

                  <input
                    type="color"
                    value={settings.background || "#151e29"}
                    onChange={(e) =>
                      update("background", e.target.value)
                    }
                  />
                </div>

                <div className="cs-setting-row">
                  <span>สี Sidebar</span>

                  <input
                    type="color"
                    value={settings.sidebar || "#192b3c"}
                    onChange={(e) =>
                      update("sidebar", e.target.value)
                    }
                  />
                </div>

                <h3>Font Size</h3>

                <div className="cs-range">
                  <input
                    type="range"
                    min="12"
                    max="20"
                    value={settings.fontSize}
                    onChange={(e) =>
                      update("fontSize", Number(e.target.value))
                    }
                  />

                  <strong>{settings.fontSize}px</strong>
                </div>

                <h3>Display Density</h3>

                <select
                  value={settings.density}
                  onChange={(e) =>
                    update("density", e.target.value)
                  }
                >
                  <option value="comfortable">Comfortable</option>
                  <option value="compact">Compact</option>
                </select>

                <button
                  className="cs-reset"
                  onClick={() =>
                    setSettings((previous) => ({
                      ...previous,
                      theme: defaultSettings.theme,
                      accent: defaultSettings.accent,
                      background: "",
                      sidebar: "",
                      fontSize: defaultSettings.fontSize,
                      density: defaultSettings.density,
                    }))
                  }
                >
                  <RotateCcw size={17} />
                  Reset Default Theme
                </button>
              </>
            )}

            {activeTab === "profile" && (
              <>
                <h3>Profile Information</h3>

                <label>ชื่อที่แสดง</label>

                <input
                  type="text"
                  value={settings.displayName}
                  maxLength={80}
                  onChange={(e) =>
                    update("displayName", e.target.value)
                  }
                />

                <h3>Availability Status</h3>

                <select
                  value={settings.status}
                  onChange={(e) =>
                    update("status", e.target.value)
                  }
                >
                  <option value="Online">Online</option>
                  <option value="Away">Away</option>
                  <option value="Busy">Busy</option>
                  <option value="Offline">Offline</option>
                </select>
              </>
            )}

            {activeTab === "chat" && (
              <>
                <h3>Message Preferences</h3>

                <Toggle
                  label="Enter to Send"
                  description="กด Enter เพื่อส่งข้อความ"
                  value={settings.enterToSend}
                  onChange={(value) =>
                    update("enterToSend", value)
                  }
                />

                <Toggle
                  label="Show Timestamp"
                  description="แสดงเวลาที่ส่งข้อความ"
                  value={settings.showTime}
                  onChange={(value) =>
                    update("showTime", value)
                  }
                />
              </>
            )}

            {activeTab === "notifications" && (
              <>
                <h3>Notification Preferences</h3>

                <Toggle
                  label="Chat Notifications"
                  description="บันทึกการตั้งค่าการแจ้งเตือน"
                  value={settings.notifications}
                  onChange={(value) =>
                    update("notifications", value)
                  }
                />

                <Toggle
                  label="Notification Sound"
                  description="บันทึกการตั้งค่าเสียงแจ้งเตือน"
                  value={settings.sound}
                  onChange={(value) =>
                    update("sound", value)
                  }
                />

                <p className="cs-note">
                  ต้องเชื่อมระบบแจ้งเตือน Backend ก่อนจึงจะรับการแจ้งเตือนจริงได้
                </p>
              </>
            )}

            {activeTab === "privacy" && (
              <>
                <h3>Privacy & Security</h3>

                <p className="cs-note">
                  ระบบสิทธิ์เข้าถึงห้องสนทนาและการยืนยันตัวตน
                  จะเปิดใช้งานหลังจากเชื่อม Catalyst Authentication
                </p>
              </>
            )}

            {activeTab === "room" && (
              <>
                {!activeRoom ? (
                  <div className="cs-empty">
                    <Hash size={40} />
                    <h3>ยังไม่ได้เลือกห้องสนทนา</h3>
                    <p>กรุณาเลือก Channel ก่อนเข้าตั้งค่าห้อง</p>
                  </div>
                ) : (
                  <>
                    <h3>Room Information</h3>

                    <label>ชื่อห้องสนทนา</label>

                    <input
                      value={activeRoom.name}
                      maxLength={100}
                      onChange={(e) =>
                        onUpdateRoom({
                          name: e.target.value,
                        })
                      }
                    />

                    <label>รายละเอียดห้อง</label>

                    <textarea
                      rows={4}
                      value={activeRoom.description || ""}
                      onChange={(e) =>
                        onUpdateRoom({
                          description: e.target.value,
                        })
                      }
                    />

                    <h3>Room Appearance</h3>

                    <div className="cs-setting-row">
                      <span>สีประจำห้อง</span>

                      <input
                        type="color"
                        value={activeRoom.color || "#208c83"}
                        onChange={(e) =>
                          onUpdateRoom({
                            color: e.target.value,
                          })
                        }
                      />
                    </div>

                    <h3>Room Preferences</h3>

                    <Toggle
                      label="Pin Channel"
                      description="ปักหมุดห้องสนทนา"
                      value={activeRoom.pinned}
                      onChange={(value) =>
                        onUpdateRoom({ pinned: value })
                      }
                    />

                    <Toggle
                      label="Mute Notifications"
                      description="กำหนดให้ห้องนี้ปิดเสียง"
                      value={activeRoom.muted}
                      onChange={(value) =>
                        onUpdateRoom({ muted: value })
                      }
                    />

                    <Toggle
                      label="Private Room"
                      description="ตั้งค่าประเภทห้องใน UI ยังไม่ได้บังคับสิทธิ์จริง"
                      value={activeRoom.private}
                      onChange={(value) =>
                        onUpdateRoom({ private: value })
                      }
                    />

                    <Toggle
                      label="Archive Room"
                      description="ซ่อนห้องจากรายการสนทนาหลัก"
                      value={activeRoom.archived}
                      onChange={(value) =>
                        onUpdateRoom({ archived: value })
                      }
                    />

                    <div className="cs-danger-zone">
                      <h3>Danger Zone</h3>

                      <button
                        onClick={onDeleteRoom}
                        className="cs-danger"
                      >
                        Delete Channel
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {activeTab === "language" && (
              <>
                <h3>Display Language</h3>

                <select
                  value={settings.language}
                  onChange={(e) =>
                    update("language", e.target.value)
                  }
                >
                  <option value="th">ภาษาไทย</option>
                  <option value="en">English</option>
                </select>

                <p className="cs-note">
                  บันทึกภาษาที่เลือกไว้ ระบบแปลเมนูทั้งแอปจะต้องเพิ่ม i18n ภายหลัง
                </p>
              </>
            )}

          </div>

          <footer className="cs-footer">
            <span>
              <Check size={15} />
              บันทึกการตั้งค่าอัตโนมัติ
            </span>

            <button onClick={onClose}>Done</button>
          </footer>

        </section>
      </div>
    </div>
  );
}