import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

import {
  MessageSquare,
  Search,
  Pin,
  Hash,
  Users,
  FileText,
  Settings,
  Plus,
  ArrowLeft,
  Send,
  Smile,
  Info,
  X,
  Bell,
  Star,
  AtSign,
  Clock,
  ChevronDown,
  Menu,
  Archive,
  Lock,
  BellOff,
  RotateCcw,
} from "lucide-react";

import ChatSettings, {
  defaultSettings,
} from "./settings/ChatSettings";

import "./Communication.css";

const initialRooms = [
  {
    id: "1",
    name: "ประกาศ",
    pinned: true,
  },
  {
    id: "2",
    name: "General",
    pinned: true,
  },
  {
    id: "3",
    name: "IT Support",
    pinned: true,
  },
  {
    id: "4",
    name: "Sales",
    pinned: false,
  },
  {
    id: "5",
    name: "Accounting",
    pinned: false,
  },
  {
    id: "6",
    name: "Human Resources",
    pinned: false,
  },
  {
    id: "7",
    name: "Warehouse",
    pinned: false,
  },
].map((room) => ({
  ...room,
  description: "",
  color: "#208c83",
  muted: false,
  private: false,
  archived: false,
}));

const navigation = [
  {
    name: "แชต",
    icon: MessageSquare,
    id: "chat",
  },
  {
    name: "ปักหมุด",
    icon: Pin,
    id: "pinned",
  },
  {
    name: "แชนแนล",
    icon: Hash,
    id: "channels",
  },
  {
    name: "ผู้ติดต่อ",
    icon: Users,
    id: "users",
  },
  {
    name: "ประวัติ",
    icon: Clock,
    id: "history",
  },
  {
    name: "ไฟล์",
    icon: FileText,
    id: "files",
  },
  {
    name: "เก็บถาวร",
    icon: Archive,
    id: "archive",
  },
];

function loadStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);

    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("LocalStorage Error:", error);
  }
}

export default function Communication() {
  const navigate = useNavigate();
  const bottomRef = useRef(null);

  const [settings, setSettings] = useState(() => ({
    ...defaultSettings,
    ...loadStorage("safety-chat-settings", {}),
  }));

  const [rooms, setRooms] = useState(() =>
    loadStorage("safety-chat-rooms", initialRooms)
  );

  const [messages, setMessages] = useState(() =>
    loadStorage("safety-chat-messages", {})
  );

  const [activeRoomId, setActiveRoomId] = useState(null);
  const [activeMenu, setActiveMenu] = useState("chat");

  const [search, setSearch] = useState("");
  const [globalSearch, setGlobalSearch] = useState("");
  const [message, setMessage] = useState("");

  const [showDetails, setShowDetails] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [settingsTab, setSettingsTab] = useState("appearance");

  const [systemDark, setSystemDark] = useState(() =>
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );

  const activeRoom =
    rooms.find((room) => room.id === activeRoomId) || null;

  const currentMessages = activeRoom
    ? messages[activeRoom.id] || []
    : [];

  const isLightTheme =
    settings.theme === "light" ||
    (settings.theme === "system" && !systemDark);

  const profileInitial =
    settings.displayName?.trim().charAt(0).toUpperCase() || "S";

  const availableRooms = rooms.filter(
    (room) => !room.archived
  );

  /* =========================
     STORAGE
  ========================= */

  useEffect(() => {
    saveStorage("safety-chat-settings", settings);
  }, [settings]);

  useEffect(() => {
    saveStorage("safety-chat-rooms", rooms);
  }, [rooms]);

  useEffect(() => {
    saveStorage("safety-chat-messages", messages);
  }, [messages]);

  /* =========================
     SYSTEM THEME
  ========================= */

  useEffect(() => {
    const media = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    function handleThemeChange(event) {
      setSystemDark(event.matches);
    }

    media.addEventListener("change", handleThemeChange);

    return () => {
      media.removeEventListener("change", handleThemeChange);
    };
  }, []);

  /* =========================
     AUTO SCROLL
  ========================= */

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [currentMessages.length, activeRoomId]);

  /* =========================
     KEYBOARD SHORTCUT
  ========================= */

  useEffect(() => {
    function handleShortcut(event) {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();

        document.getElementById("scGlobalSearch")?.focus();
      }

      if (event.key === "Escape") {
        setShowSettings(false);
        setShowProfile(false);
        setShowEmoji(false);
        setGlobalSearch("");
      }
    }

    window.addEventListener("keydown", handleShortcut);

    return () => {
      window.removeEventListener("keydown", handleShortcut);
    };
  }, []);

  /* =========================
     SETTINGS
  ========================= */

  function openSettings(tab = "appearance") {
    setSettingsTab(tab);
    setShowSettings(true);
    setShowProfile(false);
  }

  function updateProfileStatus(status) {
    setSettings((previous) => ({
      ...previous,
      status,
    }));

    setShowProfile(false);
  }

  /* =========================
     ROOM MANAGEMENT
  ========================= */

  function openRoom(room) {
    if (!room || room.archived) return;

    setActiveRoomId(room.id);
    setShowSidebar(false);
    setGlobalSearch("");
    setMessage("");
    setShowEmoji(false);
  }

  function closeRoom() {
    setActiveRoomId(null);
    setShowDetails(false);
    setMessage("");
  }

  function createRoom() {
    const name = window.prompt("ชื่อห้องสนทนา");

    if (!name?.trim()) return;

    const roomName = name.trim().slice(0, 100);

    const exists = rooms.some(
      (room) =>
        room.name.toLowerCase() === roomName.toLowerCase()
    );

    if (exists) {
      window.alert("มีห้องสนทนาชื่อนี้อยู่แล้ว");
      return;
    }

    const room = {
      id: crypto.randomUUID(),
      name: roomName,
      description: "",
      color: settings.accent || "#208c83",
      pinned: false,
      muted: false,
      private: false,
      archived: false,
    };

    setRooms((previous) => [...previous, room]);

    setActiveMenu("chat");

    openRoom(room);
  }

  function togglePin(roomId) {
    setRooms((previous) =>
      previous.map((room) =>
        room.id === roomId
          ? {
              ...room,
              pinned: !room.pinned,
            }
          : room
      )
    );
  }

  function updateRoomSettings(changes) {
    if (!activeRoom) return;

    setRooms((previous) =>
      previous.map((room) =>
        room.id === activeRoom.id
          ? {
              ...room,
              ...changes,
            }
          : room
      )
    );
  }

  function restoreRoom(roomId) {
    setRooms((previous) =>
      previous.map((room) =>
        room.id === roomId
          ? {
              ...room,
              archived: false,
            }
          : room
      )
    );
  }

  function deleteActiveRoom() {
    if (!activeRoom) return;

    const confirmed = window.confirm(
      `ต้องการลบห้อง "${activeRoom.name}" และข้อความทั้งหมดหรือไม่?`
    );

    if (!confirmed) return;

    const roomId = activeRoom.id;

    setRooms((previous) =>
      previous.filter((room) => room.id !== roomId)
    );

    setMessages((previous) => {
      const next = { ...previous };

      delete next[roomId];

      return next;
    });

    closeRoom();

    setShowSettings(false);
  }

  /* =========================
     MESSAGE MANAGEMENT
  ========================= */

  function sendMessage(event) {
    event.preventDefault();

    const text = message.trim();

    if (!text || !activeRoom || activeRoom.archived) return;

    const item = {
      id: crypto.randomUUID(),
      sender:
        settings.displayName?.trim() || "Safety ERP User",
      text: text.slice(0, 4000),
      createdAt: new Date().toISOString(),
      time: new Date().toLocaleTimeString("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      edited: false,
    };

    setMessages((previous) => ({
      ...previous,
      [activeRoom.id]: [
        ...(previous[activeRoom.id] || []),
        item,
      ],
    }));

    setMessage("");
    setShowEmoji(false);
  }

  function editMessage(item) {
    if (!activeRoom || activeRoom.archived) return;

    const text = window.prompt("แก้ไขข้อความ", item.text);

    if (!text?.trim()) return;

    setMessages((previous) => ({
      ...previous,
      [activeRoom.id]: (
        previous[activeRoom.id] || []
      ).map((msg) =>
        msg.id === item.id
          ? {
              ...msg,
              text: text.trim().slice(0, 4000),
              edited: true,
            }
          : msg
      ),
    }));
  }

  function deleteMessage(id) {
    if (!activeRoom || activeRoom.archived) return;

    if (!window.confirm("ต้องการลบข้อความนี้หรือไม่?")) {
      return;
    }

    setMessages((previous) => ({
      ...previous,
      [activeRoom.id]: (
        previous[activeRoom.id] || []
      ).filter((item) => item.id !== id),
    }));
  }

  /* =========================
     SEARCH
  ========================= */

  const filteredRooms = availableRooms.filter((room) =>
    room.name.toLowerCase().includes(search.toLowerCase())
  );

  const pinnedRooms = filteredRooms.filter(
    (room) => room.pinned
  );

  const otherRooms = filteredRooms.filter(
    (room) => !room.pinned
  );

  const archivedRooms = rooms.filter(
    (room) =>
      room.archived &&
      room.name.toLowerCase().includes(search.toLowerCase())
  );

  const globalResults = globalSearch.trim()
    ? availableRooms.filter((room) =>
        room.name
          .toLowerCase()
          .includes(globalSearch.toLowerCase())
      )
    : [];

  /* =========================
     ROOM COMPONENT
  ========================= */

  function renderRoom(room) {
    return (
      <button
        type="button"
        key={room.id}
        className={`sc-room ${
          activeRoomId === room.id ? "sc-room-active" : ""
        }`}
        onClick={() => openRoom(room)}
        title={room.name}
      >
        {room.private ? (
          <Lock
            size={15}
            style={{
              color: room.color || settings.accent,
            }}
          />
        ) : (
          <Hash
            size={15}
            style={{
              color: room.color || settings.accent,
            }}
          />
        )}

        <span>{room.name}</span>

        {room.muted && (
          <BellOff
            size={13}
            className="sc-room-indicator"
          />
        )}
      </button>
    );
  }

  return (
    <div
      className={`sc-app ${
        isLightTheme ? "sc-light" : ""
      } ${
        settings.density === "compact" ? "sc-compact" : ""
      }`}
      style={{
        "--sc-primary": settings.accent,
        "--sc-active": `${settings.accent}33`,
        "--sc-font-size": `${settings.fontSize}px`,

        ...(settings.background
          ? {
              "--sc-bg": settings.background,
            }
          : {}),

        ...(settings.sidebar
          ? {
              "--sc-sidebar": settings.sidebar,
            }
          : {}),

        fontSize: `${settings.fontSize}px`,
      }}
    >
      {/* =========================
          TOP BAR
      ========================= */}

      <header className="sc-topbar">
        <button
          className="sc-mobile-menu"
          onClick={() => setShowSidebar(!showSidebar)}
          aria-label="เปิดเมนู"
        >
          <Menu size={20} />
        </button>

        <div className="sc-brand">
          <MessageSquare size={23} />
          <strong>Safety Chat</strong>
        </div>

        <div className="sc-global-search">
          <Search size={17} />

          <input
            id="scGlobalSearch"
            placeholder="ค้นหาแชนแนล (Ctrl + K)"
            value={globalSearch}
            onChange={(event) =>
              setGlobalSearch(event.target.value)
            }
          />

          {globalSearch.trim() && (
            <div className="sc-search-results">
              {globalResults.length === 0 && (
                <p>ไม่พบห้องสนทนา</p>
              )}

              {globalResults.map((room) => (
                <button
                  key={room.id}
                  onClick={() => openRoom(room)}
                >
                  <Hash size={16} />
                  {room.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          className="sc-create"
          onClick={createRoom}
          title="สร้าง Channel"
        >
          <Plus size={21} />
        </button>

        <div className="sc-top-actions">
          <button
            title="ห้องที่ปักหมุด"
            onClick={() => {
              setActiveMenu("pinned");
              setShowSidebar(true);
            }}
          >
            <Star size={19} />
          </button>

          <button
            title="ผู้ติดต่อ"
            onClick={() => {
              setActiveMenu("users");
              setShowSidebar(true);
            }}
          >
            <AtSign size={19} />
          </button>

          <button
            title="ตั้งค่าการแจ้งเตือน"
            onClick={() => openSettings("notifications")}
          >
            <Bell size={19} />
          </button>

          <div className="sc-profile-wrapper">
            <button
              className="sc-profile"
              onClick={() =>
                setShowProfile(!showProfile)
              }
              aria-label="โปรไฟล์"
            >
              {profileInitial}

              <i
                className={`sc-status-dot sc-status-${(
                  settings.status || "Offline"
                ).toLowerCase()}`}
              />
            </button>

            {showProfile && (
              <div className="sc-dropdown">
                <strong>
                  {settings.displayName ||
                    "Safety ERP User"}
                </strong>

                <small>Development Profile</small>

                {[
                  "Online",
                  "Away",
                  "Busy",
                  "Offline",
                ].map((status) => (
                  <button
                    key={status}
                    onClick={() =>
                      updateProfileStatus(status)
                    }
                  >
                    {status}

                    {settings.status === status
                      ? " •"
                      : ""}
                  </button>
                ))}

                <hr className="sc-divider" />

                <button
                  onClick={() =>
                    openSettings("profile")
                  }
                >
                  <Settings size={16} />
                  Profile Settings
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* =========================
          MAIN BODY
      ========================= */}

      <div className="sc-body">
        <nav className="sc-rail">
          <div className="sc-rail-main">
            {navigation.map(
              ({ id, name, icon: Icon }) => (
                <button
                  key={id}
                  className={
                    activeMenu === id
                      ? "sc-selected"
                      : ""
                  }
                  onClick={() => {
                    setActiveMenu(id);
                    setShowSidebar(true);
                  }}
                  title={name}
                >
                  <Icon size={19} />
                  <span>{name}</span>
                </button>
              )
            )}
          </div>

          <div className="sc-rail-bottom">
            <button
              onClick={() => navigate("/")}
              title="กลับ ERP"
            >
              <ArrowLeft size={19} />
              <span>ERP</span>
            </button>

            <button
              onClick={() =>
                openSettings("appearance")
              }
              title="ตั้งค่า"
            >
              <Settings size={19} />
              <span>ตั้งค่า</span>
            </button>
          </div>
        </nav>

        {/* =========================
            CHAT SIDEBAR
        ========================= */}

        <aside
          className={`sc-sidebar ${
            showSidebar ? "sc-sidebar-open" : ""
          }`}
        >
          <div className="sc-local-search">
            <Search size={15} />

            <input
              placeholder="ค้นหา"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <div className="sc-quick-actions">
            <button
              onClick={createRoom}
              title="สร้างห้อง"
            >
              <Plus size={16} />
            </button>

            <button
              onClick={() =>
                setActiveMenu("pinned")
              }
              title="ปักหมุด"
            >
              <Pin size={16} />
            </button>

            <button
              onClick={() =>
                setActiveMenu("channels")
              }
              title="แชนแนล"
            >
              <Hash size={16} />
            </button>

            <button
              onClick={() => setActiveMenu("users")}
              title="ผู้ติดต่อ"
            >
              <Users size={16} />
            </button>
          </div>

          {[
            "chat",
            "pinned",
            "channels",
          ].includes(activeMenu) && (
            <>
              {activeMenu !== "channels" && (
                <section className="sc-list-section">
                  <h4>
                    <ChevronDown size={14} />
                    หมุดของฉัน
                  </h4>

                  {pinnedRooms.map(renderRoom)}

                  {pinnedRooms.length === 0 && (
                    <p className="sc-small-note">
                      ไม่มีห้องที่ปักหมุด
                    </p>
                  )}
                </section>
              )}

              {activeMenu !== "pinned" && (
                <section className="sc-list-section">
                  <h4>
                    <ChevronDown size={14} />
                    แชนแนล

                    <button
                      onClick={createRoom}
                      title="สร้างแชนแนล"
                    >
                      <Plus size={14} />
                    </button>
                  </h4>

                  {(
                    activeMenu === "channels"
                      ? filteredRooms
                      : otherRooms
                  ).map(renderRoom)}
                </section>
              )}
            </>
          )}

          {activeMenu === "users" && (
            <div className="sc-sidebar-note">
              <Users size={25} />

              <p>รอเชื่อมต่อระบบผู้ใช้งาน</p>
            </div>
          )}

          {activeMenu === "history" && (
            <section className="sc-list-section">
              <h4>ประวัติการสนทนา</h4>

              {filteredRooms
                .filter(
                  (room) => messages[room.id]?.length
                )
                .map(renderRoom)}
            </section>
          )}

          {activeMenu === "files" && (
            <div className="sc-sidebar-note">
              <FileText size={25} />

              <p>
                ยังไม่ได้เปิดใช้งาน File Sharing
              </p>
            </div>
          )}

          {activeMenu === "archive" && (
            <section className="sc-list-section">
              <h4>
                <Archive size={14} />
                ห้องที่เก็บถาวร
              </h4>

              {archivedRooms.length === 0 && (
                <p className="sc-small-note">
                  ไม่มีห้องที่เก็บถาวร
                </p>
              )}

              {archivedRooms.map((room) => (
                <div
                  className="sc-archived-room"
                  key={room.id}
                >
                  <Archive size={15} />

                  <span>{room.name}</span>

                  <button
                    title="เรียกคืนห้อง"
                    onClick={() =>
                      restoreRoom(room.id)
                    }
                  >
                    <RotateCcw size={15} />
                  </button>
                </div>
              ))}
            </section>
          )}
        </aside>

        {/* =========================
            CHAT WORKSPACE
        ========================= */}

        <main className="sc-workspace">
          {!activeRoom ? (
            <div className="sc-welcome">
              <MessageSquare
                size={65}
                strokeWidth={1}
              />

              <h1>Safety Chat</h1>

              <p>
                Enterprise Communication System
              </p>

              <span>
                เลือกห้องสนทนาเพื่อเริ่มต้นการสื่อสารภายในองค์กร
              </span>

              <button
                onClick={() =>
                  availableRooms.length
                    ? openRoom(availableRooms[0])
                    : createRoom()
                }
              >
                {availableRooms.length
                  ? "เริ่มต้นสนทนา"
                  : "สร้างห้องสนทนา"}
              </button>
            </div>
          ) : (
            <>
              {/* CHAT HEADER */}

              <header className="sc-chat-header">
                <div
                  className="sc-room-symbol"
                  style={{
                    color:
                      activeRoom.color ||
                      settings.accent,
                  }}
                >
                  {activeRoom.private ? (
                    <Lock size={22} />
                  ) : (
                    <Hash size={22} />
                  )}
                </div>

                <div className="sc-chat-title">
                  <strong>
                    {activeRoom.name}

                    {activeRoom.muted && (
                      <BellOff
                        size={14}
                        className="sc-inline-icon"
                      />
                    )}
                  </strong>

                  <small>
                    {activeRoom.description ||
                      (activeRoom.private
                        ? "Private Channel (Demo)"
                        : "Communication Channel")}
                  </small>
                </div>

                <button
                  title="ปักหมุดห้อง"
                  onClick={() =>
                    togglePin(activeRoom.id)
                  }
                >
                  <Star
                    size={19}
                    fill={
                      activeRoom.pinned
                        ? "currentColor"
                        : "none"
                    }
                  />
                </button>

                <button
                  onClick={() =>
                    openSettings("room")
                  }
                  title="ตั้งค่าห้องสนทนา"
                >
                  <Settings size={19} />
                </button>

                <button
                  onClick={() =>
                    setShowDetails(!showDetails)
                  }
                  title="รายละเอียดห้อง"
                >
                  <Info size={20} />
                </button>

                <button
                  onClick={closeRoom}
                  title="ปิดห้องสนทนา"
                >
                  <X size={20} />
                </button>
              </header>

              {/* MESSAGES */}

              <div className="sc-messages">
                {currentMessages.length === 0 && (
                  <div className="sc-empty">
                    <Hash
                      size={42}
                      style={{
                        color:
                          activeRoom.color ||
                          settings.accent,
                      }}
                    />

                    <h2>
                      Welcome to #{activeRoom.name}
                    </h2>

                    <p>
                      {activeRoom.description ||
                        "เริ่มต้นการสนทนาในห้องนี้"}
                    </p>
                  </div>
                )}

                {currentMessages.map((item) => (
                  <article
                    key={item.id}
                    className="sc-message"
                  >
                    <div className="sc-avatar">
                      {item.sender
                        ?.charAt(0)
                        .toUpperCase() || "S"}
                    </div>

                    <div className="sc-message-content">
                      <div className="sc-message-meta">
                        <strong>
                          {item.sender}
                        </strong>

                        {settings.showTime && (
                          <small>{item.time}</small>
                        )}

                        {item.edited && (
                          <small>
                            แก้ไขแล้ว
                          </small>
                        )}
                      </div>

                      <div className="sc-message-text">
                        {item.text}
                      </div>

                      {!activeRoom.archived && (
                        <div className="sc-message-actions">
                          <button
                            onClick={() =>
                              editMessage(item)
                            }
                          >
                            แก้ไข
                          </button>

                          <button
                            onClick={() =>
                              deleteMessage(item.id)
                            }
                          >
                            ลบ
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                ))}

                <div ref={bottomRef} />
              </div>

              {/* MESSAGE COMPOSER */}

              {activeRoom.archived ? (
                <div className="sc-archive-notice">
                  <Archive size={18} />

                  ห้องนี้ถูกเก็บถาวร

                  <button
                    onClick={() =>
                      restoreRoom(activeRoom.id)
                    }
                  >
                    เรียกคืนห้อง
                  </button>
                </div>
              ) : (
                <form
                  className="sc-composer"
                  onSubmit={sendMessage}
                >
                  {showEmoji && (
                    <div className="sc-emojis">
                      {[
                        "😀",
                        "👍",
                        "❤️",
                        "🎉",
                        "🙏",
                        "✅",
                      ].map((emoji) => (
                        <button
                          type="button"
                          key={emoji}
                          onClick={() => {
                            setMessage(
                              (previous) =>
                                (
                                  previous + emoji
                                ).slice(0, 4000)
                            );

                            setShowEmoji(false);
                          }}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="sc-input-box">
                    <input
                      placeholder={`ส่งข้อความถึง #${activeRoom.name}`}
                      value={message}
                      onChange={(event) =>
                        setMessage(
                          event.target.value
                        )
                      }
                      maxLength={4000}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          (
                            !settings.enterToSend ||
                            event.nativeEvent.isComposing
                          )
                        ) {
                          event.preventDefault();
                        }
                      }}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowEmoji(!showEmoji)
                      }
                      title="Emoji"
                    >
                      <Smile size={21} />
                    </button>

                    <button
                      type="submit"
                      className="sc-send"
                      disabled={!message.trim()}
                      title="ส่งข้อความ"
                    >
                      <Send size={19} />
                    </button>
                  </div>

                  <small>
                    {settings.enterToSend
                      ? "Enter เพื่อส่งข้อความ"
                      : "กดปุ่ม Send เพื่อส่งข้อความ"}

                    {" · Development Mode"}
                  </small>
                </form>
              )}
            </>
          )}
        </main>

        {/* =========================
            ROOM DETAILS
        ========================= */}

        {showDetails && activeRoom && (
          <aside className="sc-details">
            <div className="sc-detail-header">
              <strong>Room Details</strong>

              <button
                onClick={() =>
                  setShowDetails(false)
                }
              >
                <X size={18} />
              </button>
            </div>

            <div className="sc-room-profile">
              <Hash
                size={40}
                style={{
                  color:
                    activeRoom.color ||
                    settings.accent,
                }}
              />

              <h3>{activeRoom.name}</h3>

              <p>
                {activeRoom.private
                  ? "Private Channel (Demo)"
                  : "Public Channel"}
              </p>

              <button
                onClick={() =>
                  openSettings("room")
                }
                className="sc-room-settings-button"
              >
                <Settings size={16} />

                ตั้งค่าห้องสนทนา
              </button>
            </div>

            <section>
              <h4>About Channel</h4>

              <p>
                {activeRoom.description ||
                  "ยังไม่ได้เพิ่มรายละเอียดห้อง"}
              </p>
            </section>

            <section>
              <h4>Messages</h4>

              <p>
                {currentMessages.length} ข้อความ
              </p>
            </section>

            <section>
              <h4>Room Status</h4>

              <p>
                {activeRoom.archived
                  ? "Archived"
                  : "Active"}
              </p>

              <p>
                {activeRoom.muted
                  ? "Muted"
                  : "Notifications Enabled"}
              </p>
            </section>

            <section>
              <h4>Members</h4>

              <p>
                รอเชื่อมต่อฐานข้อมูลสมาชิก
              </p>
            </section>

            <section>
              <h4>Shared Files</h4>

              <p>ยังไม่เปิดใช้งาน</p>
            </section>
          </aside>
        )}
      </div>

      {/* =========================
          SETTINGS WINDOW
      ========================= */}

      {showSettings && (
        <ChatSettings
          settings={settings}
          setSettings={setSettings}
          activeRoom={activeRoom}
          initialTab={settingsTab}
          onUpdateRoom={updateRoomSettings}
          onDeleteRoom={deleteActiveRoom}
          onClose={() => {
            setShowSettings(false);

            if (activeRoom?.archived) {
              closeRoom();
            }
          }}
        />
      )}
    </div>
  );
}