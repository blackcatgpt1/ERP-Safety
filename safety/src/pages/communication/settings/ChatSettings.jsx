import { useEffect, useRef, useState } from "react";
import { CurrentUserAvatar } from "../../../components/UserAvatar";
import AvatarEditor from "../../../components/profile/AvatarEditor";

import {
  User,
  Palette,
  MessageSquare,
  Bell,
  Shield,
  Hash,
  X,
  Moon,
  Sun,
  Monitor,
  RotateCcw,
  Check,
  Search,
  Settings,
  Eye,
  ChevronRight,
  Info,
  Type,
  Send,
  Keyboard,
  Accessibility,
  CircleHelp,
} from "lucide-react";

import "./ChatSettings.css";

// =========================================
// DEFAULT SETTINGS
// =========================================

export const defaultSettings = {
  theme: "light",
  accent: "#208c83",
  background: "",
  sidebar: "",
  topbar: "",
  rail: "",
  fontSize: 14,
  density: "comfortable",
  sound: true,
  notifications: true,
  enterToSend: true,
  showTime: true,
  showAvatars: true,
  messageStyle: "bubble",
  chatLayout: "single",
  reduceMotion: false,
  language: "th",
  status: "Online",
};

// =========================================
// SETTINGS MENUS
// =========================================

const menuItems = [
  {
    id: "profile",
    name: "ข้อมูลส่วนบุคคล",
    icon: User,
    hint: "บัญชี ERP ชื่อ อีเมล สถานะ",
  },
  {
    id: "appearance",
    name: "การแสดงผล",
    icon: Palette,
    hint: "ธีม สี ขนาดตัวอักษร ความหนาแน่น",
  },
  {
    id: "chat",
    name: "ข้อความและแชต",
    icon: MessageSquare,
    hint: "ส่งข้อความ Enter เวลา รูปโปรไฟล์ บับเบิล",
  },
  {
    id: "notifications",
    name: "การแจ้งเตือน",
    icon: Bell,
    hint: "เสียง การแจ้งเตือน",
  },
  {
    id: "privacy",
    name: "ความเป็นส่วนตัว",
    icon: Shield,
    hint: "สิทธิ์ ความปลอดภัย ข้อมูล",
  },
  {
    id: "room",
    name: "ห้องสนทนา",
    icon: Hash,
    hint: "ชื่อห้อง ปักหมุด เก็บถาวร ลบ แชนแนล",
  },
  {
    id: "accessibility",
    name: "การเข้าถึง",
    icon: Accessibility,
    hint: "ลดภาพเคลื่อนไหว ทางลัด คีย์บอร์ด",
  },
];

// =========================================
// THEME COLORS
// =========================================

const colors = [
  ["#208c83", "เขียวอมฟ้า"],
  ["#2563eb", "น้ำเงิน"],
  ["#7c3aed", "ม่วง"],
  ["#db2777", "ชมพู"],
  ["#ea580c", "ส้ม"],
  ["#16a34a", "เขียว"],
  ["#64748b", "เทา"],
];

// =========================================
// SETTINGS PANEL
// =========================================

function Panel({ title, description, children }) {
  return (
    <section className="cs-panel">
      <div className="cs-panel-heading">
        <h3>{title}</h3>

        {description && <p>{description}</p>}
      </div>

      {children}
    </section>
  );
}

// =========================================
// TOGGLE SWITCH
// =========================================

function Toggle({ label, description, value, onChange }) {
  return (
    <div className="cs-setting-row">
      <div>
        <strong>{label}</strong>

        {description && <p>{description}</p>}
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

// =========================================
// INFORMATION NOTE
// =========================================

function Note({ children }) {
  return (
    <div className="cs-note">
      <Info size={17} />

      <span>{children}</span>
    </div>
  );
}

// =========================================
// THEME PREVIEW
// =========================================

function ThemePreview({ theme }) {
  return (
    <div aria-hidden="true" className={`cs-theme-preview cs-preview-${theme}`}>
      <div className="cs-preview-rail">
        <i />
        <i />
        <i />
      </div>

      <div className="cs-preview-side">
        <i />
        <i />
        <i />
        <i />
      </div>

      <div className="cs-preview-main">
        <b />
        <i />
        <i />
        <em />
      </div>
    </div>
  );
}

// =========================================
// MAIN CHAT SETTINGS
// =========================================

export default function ChatSettings({
  settings,
  setSettings,
  activeRoom,
  initialTab = "appearance",
  onUpdateRoom,
  onDeleteRoom,
  onClose,
  user,
}) {
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(() =>
    menuItems.some((item) => item.id === initialTab)
      ? initialTab
      : "appearance",
  );

  const [query, setQuery] = useState("");

  const [roomName, setRoomName] = useState(activeRoom?.name || "");

  const [roomError, setRoomError] = useState("");

  const dialogRef = useRef(null);
  const bodyRef = useRef(null);

  // =========================================
  // OPEN SETTINGS DIALOG
  // =========================================

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    dialog.showModal();

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  useEffect(() => {
    bodyRef.current?.scrollTo({
      top: 0,
    });
  }, [activeTab]);

  useEffect(() => {
    setRoomName(activeRoom?.name || "");
  }, [activeRoom?.id, activeRoom?.name]);

  // =========================================
  // ACCOUNT INFORMATION
  // =========================================

  const accountName =
    `${user?.first_name || ""} ${user?.last_name || ""}`.trim() ||
    user?.username ||
    "Safety ERP User";

  const isLight =
    settings.theme === "light" ||
    (settings.theme === "system" &&
      !window.matchMedia("(prefers-color-scheme: dark)").matches);

  const currentMenu = menuItems.find((item) => item.id === activeTab);

  const visibleMenus = menuItems.filter((item) =>
    `${item.name} ${item.hint}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  // =========================================
  // UPDATE SETTINGS
  // =========================================

  function update(key, value) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  // =========================================
  // RESET APPEARANCE
  // =========================================

  function resetAppearance() {
    setSettings((previous) => ({
      ...previous,
      theme: defaultSettings.theme,
      accent: defaultSettings.accent,
      background: "",
      sidebar: "",
      topbar: "",
      rail: "",
      fontSize: defaultSettings.fontSize,
      density: defaultSettings.density,
    }));
  }

  // =========================================
  // RENDER
  // =========================================

  return (
    <dialog
      ref={dialogRef}
      className="cs-window"
      aria-labelledby="cs-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {/* WINDOW HEADER */}

      <header className="cs-window-header">
        <div className="cs-title-icon">
          <Settings size={22} />
        </div>

        <div>
          <h2 id="cs-title">โปรไฟล์และการตั้งค่า</h2>

          <small>Safety Chat</small>
        </div>

        <button
          type="button"
          className="cs-close"
          onClick={onClose}
          aria-label="ปิดการตั้งค่า"
        >
          <X size={23} />
        </button>
      </header>

      <div className="cs-layout">
        {/* SIDEBAR */}

        <aside className="cs-sidebar">
          <label className="cs-search">
            <Search size={17} />

            <input
              aria-label="ค้นหาการตั้งค่า"
              placeholder="ค้นหาการตั้งค่า"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>

          <nav aria-label="หมวดการตั้งค่า">
            {visibleMenus.map(({ id, name, icon: Icon }) => (
              <button
                type="button"
                key={id}
                className={`cs-menu ${activeTab === id ? "active" : ""}`}
                aria-current={activeTab === id ? "page" : undefined}
                onClick={() => setActiveTab(id)}
              >
                <Icon size={19} />

                <span>{name}</span>

                <ChevronRight className="cs-menu-chevron" size={15} />
              </button>
            ))}

            {!visibleMenus.length && (
              <p className="cs-no-results">ไม่พบเมนูที่ค้นหา</p>
            )}
          </nav>

          <div className="cs-sidebar-foot">
            <CircleHelp size={16} />
            การตั้งค่าบนอุปกรณ์นี้
          </div>
        </aside>

        {/* MAIN CONTENT */}

        <section className="cs-content">
          <header className="cs-section-header">
            <div>
              <h2>{currentMenu?.name}</h2>
              <p>{currentMenu?.hint}</p>
            </div>
          </header>

          <div className="cs-body" ref={bodyRef}>
            {/* =========================================
                PROFILE SETTINGS
            ========================================= */}

            {activeTab === "profile" && (
              <>
                <Panel title="บัญชี Safety ERP">
                  <div className="cs-profile-card">
                    <div className="cs-profile-avatar-wrapper">
                      <CurrentUserAvatar size={64} />

                      <button
                        type="button"
                        className="cs-change-avatar"
                        onClick={() => setAvatarOpen(true)}
                      >
                        เปลี่ยนรูป
                      </button>

                      {avatarOpen && (
                        <AvatarEditor onClose={() => setAvatarOpen(false)} />
                      )}
                    </div>

                    <div>
                      <strong>{accountName}</strong>

                      <p>{user?.email || "ไม่ระบุอีเมล"}</p>
                    </div>

                    <span className="cs-role">
                      {user?.isSuperAdmin
                        ? "Super Admin"
                        : user?.roles?.[0]?.role_name || "Employee"}
                    </span>
                  </div>

                  <div className="cs-field">
                    <span>ชื่อผู้ใช้</span>

                    <strong>{user?.username || "—"}</strong>
                  </div>

                  <div className="cs-field">
                    <span>รหัสผู้ใช้</span>

                    <strong>{user?.id != null ? String(user.id) : "—"}</strong>
                  </div>

                  <Note>
                    ข้อมูลบัญชีมาจาก ERP ที่เข้าสู่ระบบอยู่
                    ไม่สามารถแก้ไขตัวตนผ่านหน้า Chat นี้
                  </Note>
                </Panel>

                <Panel
                  title="สถานะของฉัน"
                  description="ใช้แสดงสถานะบนหน้าจอนี้ ยังไม่ซิงค์กับผู้ใช้อื่น"
                >
                  <div className="cs-status-grid">
                    {[
                      ["Online", "ว่าง"],
                      ["Away", "ไม่อยู่"],
                      ["Busy", "ไม่ว่าง"],
                      ["Offline", "ออฟไลน์"],
                    ].map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={settings.status === id}
                        className={`cs-choice ${
                          settings.status === id ? "active" : ""
                        }`}
                        onClick={() => update("status", id)}
                      >
                        <i
                          className={`cs-status-indicator sc-status-${id.toLowerCase()}`}
                        />

                        {label}

                        {settings.status === id && <Check size={16} />}
                      </button>
                    ))}
                  </div>
                </Panel>
              </>
            )}

            {/* =========================================
                APPEARANCE SETTINGS
            ========================================= */}

            {activeTab === "appearance" && (
              <>
                <Panel
                  title="ธีม"
                  description="เลือกโหมดที่เหมาะกับสภาพแสงของคุณ"
                >
                  <div className="cs-theme-grid">
                    {[
                      ["light", "สว่าง", Sun],
                      ["dark", "มืด", Moon],
                      ["system", "ตามระบบ", Monitor],
                    ].map(([id, label, Icon]) => (
                      <button
                        type="button"
                        key={id}
                        aria-pressed={settings.theme === id}
                        className={`cs-theme-card ${
                          settings.theme === id ? "active" : ""
                        }`}
                        onClick={() => update("theme", id)}
                      >
                        <ThemePreview theme={id} />

                        <span className="cs-theme-label">
                          <Icon size={17} />

                          {label}

                          {settings.theme === id && (
                            <Check className="cs-theme-check" size={17} />
                          )}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="cs-setting-row cs-color-row">
                    <div>
                      <strong>สีหลัก</strong>
                      <p>สีปุ่ม เมนู และจุดเน้น</p>
                    </div>

                    <div className="cs-colors">
                      {colors.map(([color, label]) => (
                        <button
                          key={color}
                          type="button"
                          title={label}
                          aria-label={label}
                          aria-pressed={settings.accent === color}
                          style={{
                            background: color,
                          }}
                          onClick={() => update("accent", color)}
                        >
                          {settings.accent === color && (
                            <Check size={18} color="white" />
                          )}
                        </button>
                      ))}

                      <input
                        type="color"
                        aria-label="เลือกสีหลักเอง"
                        value={settings.accent}
                        onChange={(e) => update("accent", e.target.value)}
                      />
                    </div>
                  </div>
                </Panel>

                <Panel
                  title="ชุดสีสำเร็จรูป"
                  description="เลือกชุดสีเพื่อเปลี่ยนหน้าตาแชตทันที"
                >
                  <div className="cs-preset-grid">
                    {[
                      [
                        "Ocean",
                        "light",
                        "#2563eb",
                        "#f4f8ff",
                        "#e5edfa",
                        "#ffffff",
                        "#dbeafe",
                      ],
                      [
                        "Forest",
                        "light",
                        "#15803d",
                        "#f5faf6",
                        "#e5f1e8",
                        "#ffffff",
                        "#dcece0",
                      ],
                      [
                        "Lavender",
                        "light",
                        "#7c3aed",
                        "#faf7ff",
                        "#eee7fa",
                        "#ffffff",
                        "#e9ddfa",
                      ],
                      [
                        "Midnight",
                        "dark",
                        "#818cf8",
                        "#111827",
                        "#1e293b",
                        "#1e293b",
                        "#0f172a",
                      ],
                      [
                        "Graphite",
                        "dark",
                        "#94a3b8",
                        "#18181b",
                        "#27272a",
                        "#27272a",
                        "#202024",
                      ],
                    ].map(
                      ([
                        name,
                        theme,
                        accent,
                        background,
                        sidebar,
                        topbar,
                        rail,
                      ]) => (
                        <button
                          type="button"
                          key={name}
                          className="cs-preset"
                          aria-pressed={
                            settings.theme === theme &&
                            settings.accent === accent &&
                            settings.background === background &&
                            settings.sidebar === sidebar &&
                            settings.topbar === topbar &&
                            settings.rail === rail
                          }
                          onClick={() =>
                            setSettings((previous) => ({
                              ...previous,
                              theme,
                              accent,
                              background,
                              sidebar,
                              topbar,
                              rail,
                            }))
                          }
                        >
                          <span
                            className="cs-preset-preview"
                            style={{ background }}
                          >
                            <i style={{ background: rail }} />
                            <i style={{ background: sidebar }} />
                            <b style={{ background: accent }} />
                          </span>
                          {name}
                        </button>
                      ),
                    )}
                  </div>
                </Panel>



                <Panel title="มุมมองหน้าต่างแชท">
  <div className="cs-chat-layout-grid">
    {[
      {
        id: "single",
        title: "แชทเดี่ยว",
        description: "เปิดหน้าต่างแชททีละหนึ่งการสนทนา",
        count: 1
      },
      {
        id: "multi",
        title: "แชทหลายหน้าต่าง",
        description: "เปิดหลายการสนทนาพร้อมกัน",
        count: 3
      }
    ].map((layout) => (
      <button
        key={layout.id}
        type="button"
        className={`cs-chat-layout-card ${
          (settings.chatLayout || "single") === layout.id
            ? "is-selected"
            : ""
        }`}
        aria-pressed={
          (settings.chatLayout || "single") === layout.id
        }
        onClick={() => update("chatLayout", layout.id)}
      >
        <strong>{layout.title}</strong>

        <span>{layout.description}</span>

        <div className="cs-chat-layout-preview">
          {Array.from({ length: layout.count }, (_, index) => (
            <div
              key={index}
              className="cs-preview-window"
            >
              <div className="cs-preview-header">
                <i />
                <b />
              </div>

              <div className="cs-preview-body">
                <div className="cs-preview-message" />
                <div className="cs-preview-message outgoing" />
              </div>

              <div className="cs-preview-input" />
            </div>
          ))}
        </div>
      </button>
    ))}
  </div>

  <Note>
    สลับระหว่างมุมมองแชทเดี่ยวและหลายหน้าต่าง
    ด้วย Alt + Enter
  </Note>
</Panel>

                {/* WORKSPACE APPEARANCE */}

                <Panel title="รูปแบบพื้นที่สนทนา">
                  <label className="cs-setting-row">
                    <div>
                      <strong>พื้นหลังแชต</strong>
                      <p>ปรับสีพื้นที่อ่านข้อความ</p>
                    </div>

                    <input
                      type="color"
                      value={
                        settings.background || (isLight ? "#f5f7fa" : "#151e29")
                      }
                      onChange={(e) => update("background", e.target.value)}
                    />
                  </label>

                  <label className="cs-setting-row">
                    <div>
                      <strong>พื้นหลัง Sidebar</strong>
                      <p>ปรับสีรายการห้องสนทนา</p>
                    </div>

                    <input
                      type="color"
                      value={
                        settings.sidebar || (isLight ? "#edf2f7" : "#192b3c")
                      }
                      onChange={(e) => update("sidebar", e.target.value)}
                    />
                  </label>

                  {[
                    ["topbar", "แถบด้านบน", isLight ? "#ffffff" : "#192c3d"],
                    [
                      "rail",
                      "แถบเมนูด้านซ้าย",
                      isLight ? "#e8eef4" : "#142330",
                    ],
                  ].map(([key, label, fallback]) => (
                    <label className="cs-setting-row" key={key}>
                      <strong>{label}</strong>
                      <input
                        type="color"
                        aria-label={label}
                        value={settings[key] || fallback}
                        onChange={(e) => update(key, e.target.value)}
                      />
                    </label>
                  ))}

                  <Note>
                    เลือกสีพื้นหลังที่อ่านได้ชัดเจน
                    หรือกดคืนค่ารูปแบบเริ่มต้นด้านล่าง
                  </Note>
                </Panel>

                {/* FONT SIZE & DENSITY */}

                <Panel title="ขนาดและความหนาแน่น">
                  <div className="cs-setting-row">
                    <div>
                      <strong>
                        <Type size={16} />
                        ขนาดตัวอักษร
                      </strong>

                      <p>ข้อความและรายการห้อง</p>
                    </div>

                    <label className="cs-range">
                      <input
                        type="range"
                        aria-label="ขนาดตัวอักษร"
                        min="12"
                        max="20"
                        value={settings.fontSize}
                        onChange={(e) =>
                          update("fontSize", Number(e.target.value))
                        }
                      />

                      <strong>{settings.fontSize}px</strong>
                    </label>
                  </div>

                  <div
                    className="cs-message-sample"
                    style={{
                      fontSize: settings.fontSize,
                    }}
                  >
                    สวัสดีครับ ยินดีต้อนรับสู่ Safety Chat
                  </div>

                  <label className="cs-setting-row">
                    <div>
                      <strong>ระยะห่างของรายการ</strong>
                      <p>กระชับหรืออ่านสบาย</p>
                    </div>

                    <select
                      value={settings.density}
                      onChange={(e) => update("density", e.target.value)}
                    >
                      <option value="comfortable">มาตรฐาน</option>

                      <option value="compact">กระชับ</option>
                    </select>
                  </label>
                </Panel>

                <button className="cs-reset" onClick={resetAppearance}>
                  <RotateCcw size={17} />
                  คืนค่ารูปแบบเริ่มต้น
                </button>
              </>
            )}

            {/* =========================================
                CHAT SETTINGS
            ========================================= */}

            {activeTab === "chat" && (
              <>
                <Panel title="หน้าต่างสนทนา">
                  <label className="cs-setting-row">
                    <strong>รูปแบบหน้าต่างแชท</strong>
                    <select
                      value={settings.chatLayout || "single"}
                      onChange={(e) => update("chatLayout", e.target.value)}
                    >
                      <option value="single">Single Chat</option>
                      <option value="multi">Multi Chat (สูงสุด 3)</option>
                    </select>
                  </label>
                  <Note>สลับรูปแบบด้วย Alt + Enter</Note>
                </Panel>
                <Panel title="การส่งข้อความ">
                  <Toggle
                    label="Enter เพื่อส่งข้อความ"
                    description="เมื่อปิด ให้ใช้ปุ่มส่งข้อความแทน"
                    value={settings.enterToSend}
                    onChange={(value) => update("enterToSend", value)}
                  />
                </Panel>

                <Panel title="รูปแบบข้อความ">
                  <Toggle
                    label="แสดงเวลาที่ส่งข้อความ"
                    value={settings.showTime}
                    onChange={(value) => update("showTime", value)}
                  />

                  <Toggle
                    label="แสดงรูปตัวอักษรโปรไฟล์ผู้ส่ง"
                    value={settings.showAvatars}
                    onChange={(value) => update("showAvatars", value)}
                  />

                  <label className="cs-setting-row">
                    <strong>รูปแบบข้อความ</strong>

                    <select
                      value={settings.messageStyle}
                      onChange={(e) => update("messageStyle", e.target.value)}
                    >
                      <option value="bubble">กล่องข้อความ</option>

                      <option value="plain">ข้อความเรียบ</option>
                    </select>
                  </label>
                </Panel>
              </>
            )}

            {/* =========================================
                NOTIFICATION SETTINGS
            ========================================= */}

            {activeTab === "notifications" && (
              <Panel title="การแจ้งเตือน">
                <Note>
                  บันทึกเป็นค่าที่ต้องการไว้ก่อน ระบบรับการแจ้งเตือนและเสียงจริง
                  ยังไม่ได้เชื่อมต่อ Backend
                </Note>

                <Toggle
                  label="รับการแจ้งเตือนข้อความ"
                  value={settings.notifications}
                  onChange={(value) => update("notifications", value)}
                />

                <Toggle
                  label="เสียงแจ้งเตือน"
                  value={settings.sound}
                  onChange={(value) => update("sound", value)}
                />
              </Panel>
            )}

            {/* =========================================
                PRIVACY SETTINGS
            ========================================= */}

            {activeTab === "privacy" && (
              <Panel title="ข้อมูลและสิทธิ์">
                <Note>
                  ใช้ Session ของ Safety ERP สำหรับบัญชีที่เข้าใช้งาน
                  แต่ห้องและข้อความปัจจุบัน ยังเป็นข้อมูลทดลองใน LocalStorage
                  ของเบราว์เซอร์ ไม่ใช่ระบบสนทนาที่แยกสิทธิ์สมาชิกจริง
                </Note>

                <div className="cs-field">
                  <span>ข้อมูลผู้ใช้</span>

                  <strong>ERP Session</strong>
                </div>

                <div className="cs-field">
                  <span>สิทธิ์เข้าถึงห้อง / การซิงค์ข้อความ</span>

                  <strong>รอ Backend</strong>
                </div>

                <p className="cs-muted">
                  อย่าใช้ข้อมูลบริษัทหรือข้อมูลส่วนบุคคล
                  ที่เป็นความลับกับห้องทดลอง
                </p>
              </Panel>
            )}

            {/* =========================================
                ROOM SETTINGS
            ========================================= */}

            {activeTab === "room" &&
              (!activeRoom ? (
                <Panel title="ห้องสนทนา">
                  <div className="cs-empty">
                    <Hash size={36} />

                    <p>เลือกห้องสนทนาก่อนเปิดเมนูนี้</p>
                  </div>
                </Panel>
              ) : (
                <>
                  <Panel title="รายละเอียดห้อง">
                    <label className="cs-label">
                      ชื่อห้อง
                      <input
                        value={roomName}
                        maxLength={100}
                        onChange={(e) => {
                          setRoomName(e.target.value);
                          setRoomError("");
                        }}
                      />
                    </label>

                    <button
                      className="cs-reset cs-save-room"
                      onClick={() => {
                        const name = roomName.trim();

                        if (!name) {
                          setRoomError("กรุณาระบุชื่อห้อง");

                          return;
                        }

                        if (onUpdateRoom({ name }) === false) {
                          setRoomError("ชื่อห้องซ้ำกับห้องอื่น");
                        } else {
                          setRoomError("");
                        }
                      }}
                    >
                      บันทึกชื่อห้อง
                    </button>

                    {roomError && (
                      <p className="cs-error" role="alert">
                        {roomError}
                      </p>
                    )}

                    <label className="cs-label">
                      รายละเอียด
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={activeRoom.description || ""}
                        onChange={(e) =>
                          onUpdateRoom({
                            description: e.target.value,
                          })
                        }
                      />
                    </label>

                    <label className="cs-setting-row">
                      <strong>สีประจำห้อง</strong>

                      <input
                        type="color"
                        value={activeRoom.color || "#208c83"}
                        onChange={(e) =>
                          onUpdateRoom({
                            color: e.target.value,
                          })
                        }
                      />
                    </label>
                  </Panel>

                  {/* ROOM MANAGEMENT */}

                  <Panel title="จัดการห้อง">
                    <Toggle
                      label="ปักหมุด"
                      value={activeRoom.pinned}
                      onChange={(value) =>
                        onUpdateRoom({
                          pinned: value,
                        })
                      }
                    />

                    <Toggle
                      label="ปิดเสียงห้อง"
                      description="บันทึกความต้องการไว้ ระบบแจ้งเตือนจริงยังไม่เชื่อมต่อ"
                      value={activeRoom.muted}
                      onChange={(value) =>
                        onUpdateRoom({
                          muted: value,
                        })
                      }
                    />

                    <Toggle
                      label="ห้องส่วนตัว (ทดลอง)"
                      description="เปลี่ยนป้ายแสดงผลเท่านั้น ไม่ใช่การจำกัดสิทธิ์"
                      value={activeRoom.private}
                      onChange={(value) =>
                        onUpdateRoom({
                          private: value,
                        })
                      }
                    />

                    <Toggle
                      label="เก็บถาวร"
                      description="ซ่อนห้องจากรายการปกติ เรียกคืนได้ที่เมนูเก็บถาวร"
                      value={activeRoom.archived}
                      onChange={(value) =>
                        onUpdateRoom({
                          archived: value,
                        })
                      }
                    />
                  </Panel>

                  {/* DELETE ROOM */}

                  <Panel title="ลบห้องสนทนา">
                    <p className="cs-muted">
                      ลบห้องและข้อความที่จัดเก็บ บนเบราว์เซอร์นี้
                    </p>

                    <button className="cs-danger" onClick={onDeleteRoom}>
                      ลบห้องสนทนา
                    </button>
                  </Panel>
                </>
              ))}

            {/* =========================================
                ACCESSIBILITY
            ========================================= */}

            {activeTab === "accessibility" && (
              <>
                <Panel title="ภาพเคลื่อนไหว">
                  <Toggle
                    label="ลดการเคลื่อนไหว"
                    description="ปิดเอฟเฟกต์และการเลื่อนแบบนุ่มนวลใน Chat"
                    value={settings.reduceMotion}
                    onChange={(value) => update("reduceMotion", value)}
                  />
                </Panel>

                <Panel title="แป้นพิมพ์ลัด">
                  <div className="cs-field">
                    <span>
                      <Keyboard size={17} />
                      ค้นหาแชนแนล
                    </span>

                    <kbd>Ctrl / ⌘ + K</kbd>
                  </div>

                  <div className="cs-field">
                    <span>
                      <Send size={17} />
                      ส่งข้อความ (เมื่อเปิดใช้งาน)
                    </span>

                    <kbd>Enter</kbd>
                  </div>

                  <div className="cs-field">
                    <span>
                      <Eye size={17} />
                      ปิดหน้าต่างการตั้งค่า
                    </span>

                    <kbd>Esc</kbd>
                  </div>
                </Panel>
              </>
            )}
          </div>

          {/* =========================================
              SETTINGS FOOTER
          ========================================= */}

          <footer className="cs-footer">
            <span>
              <Check size={16} />
              บันทึกแยกตามบัญชีบนเบราว์เซอร์นี้อัตโนมัติ
            </span>

            <button type="button" onClick={onClose}>
              เสร็จสิ้น
            </button>
          </footer>
        </section>
      </div>
    </dialog>
  );
}
