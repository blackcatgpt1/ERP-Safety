import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { CurrentUserAvatar } from "../../components/UserAvatar";
import { useAuth } from "../../contexts/AuthContext";
import { useChatTabs } from "./components/useChatTabs";
import {
  useConversationPins,
  conversationPinKey,
} from "./components/useConversationPins";
import ConversationPinMenu from "./components/ConversationPinMenu";
import ProfilePanel from "./components/ProfilePanel";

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
  Bookmark,
  Reply,
  MessageCircle,
  Copy,
} from "lucide-react";

import ChatSettings, { defaultSettings } from "./settings/ChatSettings";

import "./Communication.css";
import DirectMessages, { Conversation } from "./components/DirectMessages";
import { CallProvider } from "./components/ChatCalls";
import {
  useChannels,
  useChannelUnread,
  ChannelList,
  CreateChannel,
  GroupConversation,
} from "./components/GroupChannels";
import { useChatUnread, UnreadBadge } from "../../contexts/ChatUnreadContext";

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
  { name: "Saved", icon: Bookmark, id: "saved" },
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
  const { user } = useAuth();
  return (
    <CallProvider key={String(user?.id || "signed-out")} accountId={user?.id}>
      <ChatWorkspace accountId={user?.id} />
    </CallProvider>
  );
}

function ChatWorkspace({ accountId }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { total: unreadTotal, counts: dmUnread } = useChatUnread();
  const { user } = useAuth();
  const {
    tabs: serverTabs,
    selected,
    open: openServerTab,
    close: closeServerTab,
    clearSelection,
    savedMode,
    rememberMode,
  } = useChatTabs(accountId);
  const groupUnread = useChannelUnread();
  const { pins, toggle: toggleConversationPin } =
    useConversationPins(accountId);
  const isPinned = (kind, id) => pins.includes(conversationPinKey(kind, id));
  const [directory, setDirectory] = useState([]);
  const [pinnedKey, setPinnedKey] = useState(null);
  const bottomRef = useRef(null);

  const settingsKey = `safety-chat-settings:${accountId ?? "guest"}`;
  const [settings, setSettings] = useState(() => ({
    ...defaultSettings,
    ...loadStorage(settingsKey, {}),
  }));

  const [rooms, setRooms] = useState(() =>
    loadStorage("safety-chat-rooms", initialRooms),
  );

  const [messages, setMessages] = useState(() =>
    loadStorage("safety-chat-messages", {}),
  );

  const [activeRoomId, setActiveRoomId] = useState(null);
  const [openTabs, setOpenTabs] = useState([]);
  const [replyTo, setReplyTo] = useState(null);
  const [saved, setSaved] = useState(() =>
    loadStorage("safety-chat-saved", []),
  );
  const [drafts, setDrafts] = useState({});
  const [jumpId, setJumpId] = useState(null);
  const composerRef = useRef(null);
  const [activeMenu, setActiveMenu] = useState(() =>
    ["dm", "inbox"].some((key) => new URLSearchParams(location.search).has(key))
      ? "users"
      : savedMode,
  );
  useEffect(() => {
    if (
      ["dm", "inbox"].some((key) =>
        new URLSearchParams(location.search).has(key),
      )
    ) {
      setActiveMenu("users");
      setShowDetails(false);
    }
  }, [location.key, location.search]);

  useEffect(() => {
    rememberMode(activeMenu);
  }, [activeMenu, rememberMode]);

  const [search, setSearch] = useState("");
  const [globalSearch, setGlobalSearch] = useState("");
  const message = drafts[activeRoomId] || "";
  function setMessage(value) {
    if (!activeRoomId) return;
    setDrafts((previous) => ({
      ...previous,
      [activeRoomId]:
        typeof value === "function"
          ? value(previous[activeRoomId] || "")
          : value,
    }));
  }

  const [showDetails, setShowDetails] = useState(false);
  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const {
    groups,
    error: channelError,
    refresh: refreshChannels,
  } = useChannels();
  const selectedChannel =
    serverTabs.find((t) => t.kind === "group" && t.key === selected.group)
      ?.room || null;
  const pinnedTab =
    activeMenu === "pinned"
      ? serverTabs.find((t) => t.key === pinnedKey)
      : null;
  const dmMode = activeMenu === "users" || pinnedTab?.kind === "dm";
  const groupMode =
    (!!selectedChannel && ["chat", "channels"].includes(activeMenu)) ||
    pinnedTab?.kind === "group";
  const activeServerKey =
    pinnedTab?.key ||
    (dmMode ? selected.dm : groupMode ? selected.group : null);
  const [windowKeys, setWindowKeys] = useState([]);
  const [minimized, setMinimized] = useState([]);
  const [maximized, setMaximized] = useState(null);
  const multi = settings.chatLayout === "multi" && Boolean(activeServerKey);
  useEffect(() => {
    if (!activeServerKey) return;
    setWindowKeys(previous => [...previous.filter(k => k !== activeServerKey), activeServerKey].slice(-3));
    setMinimized(previous => previous.filter(k => k !== activeServerKey));
    setMaximized(previous => previous === activeServerKey ? previous : null);
  }, [activeServerKey]);
  useEffect(() => {
    const toggle = event => {
      if (event.altKey && event.key === "Enter" && !event.repeat) {
        event.preventDefault();
        setSettings(previous => ({...previous, chatLayout: previous.chatLayout === "multi" ? "single" : "multi"}));
      }
    };
    window.addEventListener("keydown", toggle);
    return () => window.removeEventListener("keydown", toggle);
  }, []);
  const windowTabs = [...new Set([...windowKeys, activeServerKey])].slice(-3)
    .map(key => serverTabs.find(tab => tab.key === key)).filter(Boolean);
  const visibleWindows = windowTabs.filter(tab => !minimized.includes(tab.key));
  const expanded = visibleWindows.some(tab => tab.key === maximized) ? maximized : null;
  const legacyMode = !dmMode && !groupMode && activeMenu !== "pinned";
  const pinnedItems = pins
    .map((key) => {
      const separator = key.indexOf(":");
      const kind = key.slice(0, separator),
        id = key.slice(separator + 1);
      const room = (kind === "dm" ? directory : groups).find(
        (item) => String(item.id) === id,
      );
      return { key, kind, id, room };
    })
    .filter((item) =>
      item.room
        ? item.room.name.toLowerCase().includes(search.trim().toLowerCase())
        : !search.trim(),
    );

  function openPinned(kind, room) {
    openServerTab(kind, room);
    setPinnedKey(conversationPinKey(kind, room.id));
    setActiveMenu("pinned");
    setShowDetails(false);
    setShowSidebar(false);
    setGlobalSearch("");
  }
  function openChannel(group) {
    openServerTab("group", group);
    setActiveMenu("channels");
    setShowDetails(false);
    setShowSidebar(false);
    setGlobalSearch("");
  }
  const openDirect = useCallback(
    (person) => {
      openServerTab("dm", person);
      setActiveMenu("users");
      setShowDetails(false);
      setShowSidebar(false);
      setGlobalSearch("");
    },
    [openServerTab],
  );
  function closeConversation(tab) {
    closeServerTab(tab.key);
    setWindowKeys(previous => previous.filter(k => k !== tab.key));
    setMinimized(previous => previous.filter(k => k !== tab.key));
    setMaximized(previous => previous === tab.key ? null : previous);
    if (pinnedKey === tab.key) {
      setPinnedKey(null);
      setShowSidebar(true);
    }
    if (tab.kind === "group" && activeServerKey === tab.key)
      setShowSidebar(true);
  }
  function createdChannel(group) {
    setShowCreateChannel(false);
    openChannel(group);
    refreshChannels();
  }
  const [showEmoji, setShowEmoji] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [settingsTab, setSettingsTab] = useState("appearance");

  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
  );

  const activeRoom = rooms.find((room) => room.id === activeRoomId) || null;

  const currentMessages = activeRoom ? messages[activeRoom.id] || [] : [];

  const isLightTheme =
    settings.theme === "light" || (settings.theme === "system" && !systemDark);

  const profileInitial =
    settings.displayName?.trim().charAt(0).toUpperCase() || "S";

  const availableRooms = rooms.filter((room) => !room.archived);

  /* =========================
     STORAGE
  ========================= */

  useEffect(() => {
    saveStorage(settingsKey, settings);
  }, [settingsKey, settings]);

  useEffect(() => {
    saveStorage("safety-chat-rooms", rooms);
  }, [rooms]);

  useEffect(() => {
    saveStorage("safety-chat-messages", messages);
  }, [messages]);

  useEffect(() => {
    saveStorage("safety-chat-saved", saved);
  }, [saved]);

  useEffect(() => {
    if (!jumpId) return;
    document
      .getElementById("sc-msg-" + jumpId)
      ?.scrollIntoView({ block: "center" });
    const timer = setTimeout(() => setJumpId(null), 1600);
    return () => clearTimeout(timer);
  }, [jumpId, activeRoomId]);

  /* =========================
     SYSTEM THEME
  ========================= */

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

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
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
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

    clearSelection("group");
    setActiveMenu("chat");
    setActiveRoomId(room.id);
    setOpenTabs((previous) =>
      previous.includes(room.id) ? previous : [...previous, room.id],
    );
    setShowSidebar(false);
    setGlobalSearch("");
    setReplyTo(null);
    setShowEmoji(false);
  }

  function closeTab(roomId) {
    const remaining = openTabs.filter((id) => id !== roomId);
    setOpenTabs(remaining);
    if (activeRoomId === roomId) {
      setActiveRoomId(remaining.at(-1) || null);
      setReplyTo(null);
      setShowEmoji(false);
      setShowDetails(false);
    }
  }

  function closeRoom() {
    closeTab(activeRoomId);
  }

  function goToMessage(roomId, itemId) {
    const room = rooms.find((r) => r.id === roomId && !r.archived);
    if (!room) return;
    openRoom(room);
    setJumpId(itemId);
  }

  function toggleSaved(itemId) {
    if (!activeRoom) return;
    const key = activeRoom.id + ":" + itemId;
    setSaved((previous) =>
      previous.includes(key)
        ? previous.filter((value) => value !== key)
        : [...previous, key],
    );
  }

  function toggleReaction(itemId, emoji) {
    if (!activeRoom || activeRoom.archived) return;
    setMessages((previous) => ({
      ...previous,
      [activeRoom.id]: (previous[activeRoom.id] || []).map((item) => {
        if (item.id !== itemId) return item;
        const reactions = item.reactions || [];
        return {
          ...item,
          reactions: reactions.includes(emoji)
            ? reactions.filter((value) => value !== emoji)
            : [...reactions, emoji],
        };
      }),
    }));
  }

  function createRoom() {
    setShowCreateChannel(true);
  }

  function togglePin(roomId) {
    setRooms((previous) =>
      previous.map((room) =>
        room.id === roomId
          ? {
              ...room,
              pinned: !room.pinned,
            }
          : room,
      ),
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
          : room,
      ),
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
          : room,
      ),
    );
  }

  function deleteActiveRoom() {
    if (!activeRoom) return;

    const confirmed = window.confirm(
      `ต้องการลบห้อง "${activeRoom.name}" และข้อความทั้งหมดหรือไม่?`,
    );

    if (!confirmed) return;

    const roomId = activeRoom.id;

    setRooms((previous) => previous.filter((room) => room.id !== roomId));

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
      sender: settings.displayName?.trim() || "Safety ERP User",
      text: text.slice(0, 4000),
      createdAt: new Date().toISOString(),
      time: new Date().toLocaleTimeString("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      edited: false,
      replyTo: replyTo
        ? { id: replyTo.id, sender: replyTo.sender, text: replyTo.text }
        : null,
      reactions: [],
    };

    setMessages((previous) => ({
      ...previous,
      [activeRoom.id]: [...(previous[activeRoom.id] || []), item],
    }));

    setMessage("");
    setReplyTo(null);
    setShowEmoji(false);
    composerRef.current?.focus();
  }

  function editMessage(item) {
    if (!activeRoom || activeRoom.archived) return;

    const text = window.prompt("แก้ไขข้อความ", item.text);

    if (!text?.trim()) return;

    setMessages((previous) => ({
      ...previous,
      [activeRoom.id]: (previous[activeRoom.id] || []).map((msg) =>
        msg.id === item.id
          ? {
              ...msg,
              text: text.trim().slice(0, 4000),
              edited: true,
            }
          : msg,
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
      [activeRoom.id]: (previous[activeRoom.id] || []).filter(
        (item) => item.id !== id,
      ),
    }));
  }

  /* =========================
     SEARCH
  ========================= */

  const filteredRooms = availableRooms.filter((room) =>
    room.name.toLowerCase().includes(search.toLowerCase()),
  );

  const pinnedRooms = filteredRooms.filter((room) => room.pinned);

  const otherRooms = filteredRooms.filter((room) => !room.pinned);

  const archivedRooms = rooms.filter(
    (room) =>
      room.archived && room.name.toLowerCase().includes(search.toLowerCase()),
  );

  const globalResults = globalSearch.trim()
    ? availableRooms.filter((room) =>
        room.name.toLowerCase().includes(globalSearch.toLowerCase()),
      )
    : [];

  const savedResults = availableRooms.flatMap((room) =>
    (messages[room.id] || [])
      .filter((item) => saved.includes(room.id + ":" + item.id))
      .map((item) => ({ room, item })),
  );
  const messageResults = globalSearch.trim()
    ? availableRooms
        .flatMap((room) =>
          (messages[room.id] || [])
            .filter((item) =>
              (item.text || "")
                .toLowerCase()
                .includes(globalSearch.trim().toLowerCase()),
            )
            .map((item) => ({ room, item })),
        )
        .slice(0, 30)
    : [];

  /* =========================
     ROOM COMPONENT
  ========================= */

  function renderRoom(room) {
    return (
      <div className="sc-pin-row" key={room.id}>
        <button
          type="button"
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

          {room.muted && <BellOff size={13} className="sc-room-indicator" />}
        </button>
        <ConversationPinMenu
          name={room.name}
          pinned={room.pinned}
          onToggle={() => togglePin(room.id)}
        />
      </div>
    );
  }

  return (
    <div
      className={`sc-app ${isLightTheme ? "sc-light" : ""} ${
        settings.density === "compact" ? "sc-compact" : ""
      } ${activeMenu === "users" ? "sc-direct-mode" : ""}`}
      style={{
        "--sc-primary": settings.accent,
        ...(settings.topbar ? { "--sc-topbar": settings.topbar } : {}),
        ...(settings.rail ? { "--sc-rail": settings.rail } : {}),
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
          <strong>Communication</strong>
        </div>

        <div className="sc-global-search">
          <Search size={17} />

          <input
            id="scGlobalSearch"
            placeholder="ค้นหาแชนแนล (Ctrl + K)"
            value={globalSearch}
            onChange={(event) => setGlobalSearch(event.target.value)}
          />

          {globalSearch.trim() && (
            <div className="sc-search-results">
              {globalResults.length === 0 && messageResults.length === 0 && (
                <p>ไม่พบห้องสนทนา</p>
              )}

              {globalResults.map((room) => (
                <button key={room.id} onClick={() => openRoom(room)}>
                  <Hash size={16} />
                  {room.name}
                </button>
              ))}
              {messageResults.map(({ room, item }) => (
                <button
                  key={room.id + item.id}
                  className="sc-result-message"
                  onClick={() => goToMessage(room.id, item.id)}
                >
                  <MessageCircle size={16} />
                  <span>
                    <strong>
                      #{room.name} · {item.sender}
                    </strong>
                    <small>{item.text}</small>
                  </span>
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
              onClick={() => setShowProfile(!showProfile)}
              aria-label="โปรไฟล์"
            >
              <CurrentUserAvatar size={34} />

              <i
                className={`sc-status-dot sc-status-${(
                  settings.status || "Offline"
                ).toLowerCase()}`}
              />
            </button>

            {showProfile && (
              <ProfilePanel
                user={user}
                settings={settings}
                onClose={() => setShowProfile(false)}
                onSettings={openSettings}
                onStatus={updateProfileStatus}
                onBack={() => navigate("/")}
              />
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
            {navigation.map(({ id, name, icon: Icon }) => (
              <button
                key={id}
                className={activeMenu === id ? "sc-selected" : ""}
                onClick={() => {
                  setActiveMenu(id);
                  setShowSidebar(true);
                }}
                title={name}
              >
                <span className="sc-rail-icon">
                  <Icon size={19} />
                  {id === "users" && (
                    <UnreadBadge
                      count={unreadTotal}
                      className="sc-rail-badge"
                    />
                  )}
                </span>
                <span>{name}</span>
              </button>
            ))}
          </div>

          <div className="sc-rail-bottom">
            <button onClick={() => navigate("/")} title="กลับ ERP">
              <ArrowLeft size={19} />
              <span>ERP</span>
            </button>

            <button onClick={() => openSettings("appearance")} title="ตั้งค่า">
              <Settings size={19} />
              <span>ตั้งค่า</span>
            </button>
          </div>
        </nav>

        {/* =========================
            CHAT SIDEBAR
        ========================= */}

        <aside className={`sc-sidebar ${showSidebar ? "sc-sidebar-open" : ""}`}>
          <div className="sc-local-search">
            <Search size={15} />

            <input
              placeholder="ค้นหา"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="sc-quick-actions">
            <button onClick={createRoom} title="สร้างห้อง">
              <Plus size={16} />
            </button>

            <button onClick={() => setActiveMenu("pinned")} title="ปักหมุด">
              <Pin size={16} />
            </button>

            <button onClick={() => setActiveMenu("channels")} title="แชนแนล">
              <Hash size={16} />
            </button>

            <button onClick={() => setActiveMenu("users")} title="ผู้ติดต่อ">
              <Users size={16} />
            </button>
          </div>

          {["chat", "pinned", "channels"].includes(activeMenu) && (
            <>
              <section className="sc-list-section sc-pinned-list">
                <h4>
                  <Pin size={14} /> หมุดของฉัน
                </h4>
                {pinnedItems.map(({ key, kind, id, room }) => (
                  <div className="sc-pin-row" key={key}>
                    <button
                      type="button"
                      className={
                        "sc-room " +
                        (activeServerKey === key ? "sc-room-active" : "")
                      }
                      onClick={() => room && openPinned(kind, room)}
                      disabled={!room}
                      title={room?.name || "ไม่พบการสนทนาในรายชื่อ"}
                    >
                      {kind === "dm" ? (
                        <MessageCircle size={15} />
                      ) : room?.scope === "team" ? (
                        <Lock size={15} />
                      ) : (
                        <Hash size={15} />
                      )}
                      <span className="sc-pin-name">
                        {room?.name || "การสนทนาไม่พร้อมใช้งาน"}
                      </span>
                      {room && (
                        <UnreadBadge
                          count={(kind === "dm" ? dmUnread : groupUnread)[id]}
                        />
                      )}
                    </button>
                    <ConversationPinMenu
                      name={room?.name || "การสนทนา"}
                      pinned
                      onToggle={() => toggleConversationPin(kind, id)}
                    />
                  </div>
                ))}
                {!pinnedItems.length && (
                  <p className="sc-small-note">
                    {search.trim()
                      ? "ไม่พบหมุดที่ค้นหา"
                      : "ยังไม่มีหมุด — กด ⋮ ที่รายชื่อเพื่อปักหมุด"}
                  </p>
                )}
              </section>
              {activeMenu !== "pinned" && (
                <ChannelList
                  groups={groups}
                  error={channelError}
                  search={search}
                  selected={groupMode ? selectedChannel?.id : null}
                  unread={groupUnread}
                  onSelect={openChannel}
                  onCreate={createRoom}
                  isPinned={isPinned}
                  onTogglePin={toggleConversationPin}
                />
              )}
              {activeMenu !== "channels" && pinnedRooms.length > 0 && (
                <section className="sc-list-section">
                  <h4>
                    <ChevronDown size={14} /> แชนแนลเดิมที่ปักหมุด
                  </h4>
                  {pinnedRooms.map(renderRoom)}
                </section>
              )}

              {activeMenu !== "pinned" && (
                <section className="sc-list-section">
                  <h4>
                    <ChevronDown size={14} />
                    แชนแนล
                    <button onClick={createRoom} title="สร้างแชนแนล">
                      <Plus size={14} />
                    </button>
                  </h4>

                  {(activeMenu === "channels" ? filteredRooms : otherRooms).map(
                    renderRoom,
                  )}
                </section>
              )}
            </>
          )}

          {activeMenu === "saved" && (
            <section className="sc-list-section">
              <h4>
                <Bookmark size={14} /> Saved messages
              </h4>
              {!savedResults.length && (
                <p className="sc-small-note">No saved messages yet.</p>
              )}
              {savedResults.map(({ room, item }) => (
                <button
                  className="sc-saved-item"
                  key={room.id + item.id}
                  onClick={() => goToMessage(room.id, item.id)}
                >
                  <strong>#{room.name}</strong>
                  <span>{item.text}</span>
                </button>
              ))}
            </section>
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
                .filter((room) => messages[room.id]?.length)
                .map(renderRoom)}
            </section>
          )}

          {activeMenu === "files" && (
            <div className="sc-sidebar-note">
              <FileText size={25} />

              <p>ยังไม่ได้เปิดใช้งาน File Sharing</p>
            </div>
          )}

          {activeMenu === "archive" && (
            <section className="sc-list-section">
              <h4>
                <Archive size={14} />
                ห้องที่เก็บถาวร
              </h4>

              {archivedRooms.length === 0 && (
                <p className="sc-small-note">ไม่มีห้องที่เก็บถาวร</p>
              )}

              {archivedRooms.map((room) => (
                <div className="sc-archived-room" key={room.id}>
                  <Archive size={15} />

                  <span>{room.name}</span>

                  <button
                    title="เรียกคืนห้อง"
                    onClick={() => restoreRoom(room.id)}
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
          {(serverTabs.length > 0 || openTabs.length > 0) && (
            <div
              className="sc-tabs"
              role="tablist"
              aria-label="Open conversations"
            >
              {openTabs.map((id) => {
                const room = availableRooms.find((r) => r.id === id);
                if (!room) return null;
                return (
                  <div
                    className={
                      "sc-tab " +
                      (legacyMode && id === activeRoomId ? "sc-tab-active" : "")
                    }
                    key={id}
                  >
                    <button
                      role="tab"
                      aria-selected={legacyMode && id === activeRoomId}
                      onClick={() => openRoom(room)}
                    >
                      <Hash size={14} />
                      <span>{room.name}</span>
                    </button>
                    <button
                      title="Close tab"
                      aria-label={"Close " + room.name}
                      onClick={() => closeTab(id)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                );
              })}
              {serverTabs.map((tab) => {
                const room =
                  tab.kind === "group"
                    ? groups.find(
                        (g) => String(g.id) === String(tab.room.id),
                      ) || tab.room
                    : tab.room;
                const count =
                  (tab.kind === "dm" ? dmUnread : groupUnread)[
                    String(room.id)
                  ] || 0;
                const active = tab.key === activeServerKey;
                return (
                  <div
                    className={"sc-tab " + (active ? "sc-tab-active" : "")}
                    key={tab.key}
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={active}
                      title={room.name}
                      onClick={() => {
                        setMinimized(previous => previous.filter(k => k !== tab.key));
                        setMaximized(null);
                        if (activeMenu === "pinned") openPinned(tab.kind, room);
                        else if (tab.kind === "dm") openDirect(room);
                        else openChannel(room);
                      }}
                    >
                      {tab.kind === "dm" ? (
                        <MessageCircle size={14} />
                      ) : room.scope === "team" ? (
                        <Lock size={14} />
                      ) : (
                        <Hash size={14} />
                      )}
                      <span className="sc-tab-title">{room.name}</span>
                      <UnreadBadge count={count} />
                    </button>
                    <button
                      type="button"
                      title="ปิดแท็บ"
                      aria-label={"ปิด " + room.name}
                      onClick={() => closeConversation(tab)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                );
              })}
              <button
                className="sc-new-chat-tab"
                type="button"
                title="เปิดแชทใหม่"
                aria-label="เปิดแชทใหม่"
                onClick={() => {
                  clearSelection("dm");
                  setActiveMenu("users");
                  setShowDetails(false);
                }}
              >
                <Plus size={17} />
              </button>
            </div>
          )}
          <div className="sc-window-toolbar">
            <button type="button" aria-pressed={settings.chatLayout === "multi"}
              onClick={() => setSettings(previous => ({...previous, chatLayout: previous.chatLayout === "multi" ? "single" : "multi"}))}>
              {settings.chatLayout === "multi" ? "Multi Chat" : "Single Chat"} · Alt + Enter
            </button>
            {multi && windowTabs.filter(tab => minimized.includes(tab.key)).map(tab => (
              <button key={tab.key} type="button" onClick={() => {setMinimized(previous => previous.filter(k => k !== tab.key)); setMaximized(null);}}>
                เปิด {tab.room.name} <UnreadBadge count={(tab.kind === "dm" ? dmUnread : groupUnread)[String(tab.room.id)] || 0} />
              </button>
            ))}
          </div>
          {multi && <div className="sc-multi-windows">
            {windowTabs.map(tab => {
              const hidden = minimized.includes(tab.key) || Boolean(expanded && expanded !== tab.key);
              const room = (tab.kind === "dm" ? directory : groups).find(item => String(item.id) === String(tab.room.id)) || tab.room;
              return <section key={tab.key} className="sc-multi-window" hidden={hidden} style={{"--sc-window-width": expanded ? "100%" : `${100 / Math.max(1, visibleWindows.length)}%`}}>
                <header className="sc-window-title">
                  <strong>{room.name}</strong>
                  <UnreadBadge count={(tab.kind === "dm" ? dmUnread : groupUnread)[String(room.id)] || 0} />
                  <button type="button" title="ย่อหน้าต่าง" aria-label="ย่อหน้าต่าง" onClick={() => setMinimized(previous => [...previous, tab.key])}>−</button>
                  <button type="button" title="ขยายหรือคืนขนาด" aria-label="ขยายหรือคืนขนาด" onClick={() => setMaximized(previous => previous === tab.key ? null : tab.key)}>□</button>
                  <button type="button" title="ปิดหน้าต่าง" aria-label="ปิดหน้าต่าง" onClick={() => closeConversation(tab)}>×</button>
                </header>
                {tab.kind === "dm" ? <Conversation peer={room} me={String(user?.id)} active={!hidden} pinned={isPinned("dm", room.id)} onTogglePin={() => toggleConversationPin("dm", room.id)} onBack={() => closeConversation(tab)} />
                  : <GroupConversation group={room} active={!hidden} onBack={() => closeConversation(tab)} />}
              </section>;
            })}
            {!visibleWindows.length && <div className="sc-welcome">เลือกหน้าต่างที่ย่อไว้จากแถบด้านบน</div>}
          </div>}
          <div className="sc-chat-tab-panel" hidden={!dmMode || multi}>
            <DirectMessages
              active={dmMode && !multi}
              tabs={multi ? [] : serverTabs.filter((t) => t.kind === "dm")}
              selectedKey={
                pinnedTab?.kind === "dm" ? pinnedTab.key : selected.dm
              }
              onSelect={openDirect}
              onBack={() => {
                if (activeMenu === "pinned") {
                  setPinnedKey(null);
                  setShowSidebar(true);
                } else {
                  clearSelection("dm");
                }
              }}
              showDirectory={activeMenu === "users"}
              loadDirectory={
                activeMenu === "users" ||
                activeMenu === "pinned" ||
                ((activeMenu === "chat" || activeMenu === "channels") &&
                  pins.some((key) => key.startsWith("dm:")))
              }
              onContactsChange={setDirectory}
              isPinned={isPinned}
              onTogglePin={toggleConversationPin}
            />
          </div>
          {!multi && serverTabs
            .filter((t) => t.kind === "group")
            .map((tab) => (
              <div
                className="sc-chat-tab-panel"
                hidden={multi || tab.key !== activeServerKey}
                key={tab.key}
              >
                <GroupConversation
                  active={!multi && tab.key === activeServerKey}
                  group={
                    groups.find((g) => String(g.id) === String(tab.room.id)) ||
                    tab.room
                  }
                  onBack={() => closeConversation(tab)}
                />
              </div>
            ))}
          {dmMode || groupMode ? null : activeMenu === "pinned" ? (
            <div className="sc-welcome">
              <Pin size={48} strokeWidth={1.5} />
              <h1>หมุดของฉัน</h1>
              <span>เลือกการสนทนาที่ปักหมุดจากรายการด้านซ้าย</span>
            </div>
          ) : !activeRoom ? (
            <div className="sc-welcome">
              <MessageSquare size={65} strokeWidth={1} />

              <h1>Safety Chat</h1>

              <p>Enterprise Communication System</p>

              <span>เลือกห้องสนทนาเพื่อเริ่มต้นการสื่อสารภายในองค์กร</span>

              <button
                onClick={() =>
                  availableRooms.length
                    ? openRoom(availableRooms[0])
                    : createRoom()
                }
              >
                {availableRooms.length ? "เริ่มต้นสนทนา" : "สร้างห้องสนทนา"}
              </button>
            </div>
          ) : (
            <>
              {/* CHAT HEADER */}

              <header className="sc-chat-header">
                <div
                  className="sc-room-symbol"
                  style={{
                    color: activeRoom.color || settings.accent,
                  }}
                >
                  {activeRoom.private ? <Lock size={22} /> : <Hash size={22} />}
                </div>

                <div className="sc-chat-title">
                  <strong>
                    {activeRoom.name}

                    {activeRoom.muted && (
                      <BellOff size={14} className="sc-inline-icon" />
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
                  onClick={() => togglePin(activeRoom.id)}
                >
                  <Star
                    size={19}
                    fill={activeRoom.pinned ? "currentColor" : "none"}
                  />
                </button>

                <button
                  onClick={() => openSettings("room")}
                  title="ตั้งค่าห้องสนทนา"
                >
                  <Settings size={19} />
                </button>

                <button
                  onClick={() => setShowDetails(!showDetails)}
                  title="รายละเอียดห้อง"
                >
                  <Info size={20} />
                </button>

                <button onClick={closeRoom} title="ปิดห้องสนทนา">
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
                        color: activeRoom.color || settings.accent,
                      }}
                    />

                    <h2>Welcome to #{activeRoom.name}</h2>

                    <p>
                      {activeRoom.description || "เริ่มต้นการสนทนาในห้องนี้"}
                    </p>
                  </div>
                )}

                {currentMessages.map((item) => (
                  <article
                    key={item.id}
                    id={"sc-msg-" + item.id}
                    className={
                      "sc-message" +
                      (jumpId === item.id ? " sc-message-highlight" : "")
                    }
                  >
                    <div className="sc-avatar">
                      {item.sender?.charAt(0).toUpperCase() || "S"}
                    </div>

                    <div className="sc-message-content">
                      <div className="sc-message-meta">
                        <strong>{item.sender}</strong>

                        {settings.showTime && <small>{item.time}</small>}

                        {item.edited && <small>แก้ไขแล้ว</small>}
                      </div>

                      {item.replyTo && (
                        <button
                          className="sc-reply-quote"
                          type="button"
                          onClick={() =>
                            goToMessage(activeRoom.id, item.replyTo.id)
                          }
                        >
                          <strong>{item.replyTo.sender}</strong>
                          <span>{item.replyTo.text}</span>
                        </button>
                      )}
                      <div className="sc-message-text">{item.text}</div>
                      {!!item.reactions?.length && (
                        <div className="sc-reactions">
                          {item.reactions.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              className="sc-reaction-active"
                              onClick={() => toggleReaction(item.id, emoji)}
                            >
                              {emoji} 1
                            </button>
                          ))}
                        </div>
                      )}

                      {!activeRoom.archived && (
                        <div className="sc-message-actions">
                          <button
                            type="button"
                            title="Reply"
                            onClick={() => {
                              setReplyTo(item);
                              composerRef.current?.focus();
                            }}
                          >
                            <Reply size={15} />
                          </button>
                          <button
                            type="button"
                            title="Like"
                            onClick={() => toggleReaction(item.id, "👍")}
                          >
                            👍
                          </button>
                          <button
                            type="button"
                            title="Heart"
                            onClick={() => toggleReaction(item.id, "❤️")}
                          >
                            ❤️
                          </button>
                          <button
                            type="button"
                            title="Save message"
                            aria-pressed={saved.includes(
                              activeRoom.id + ":" + item.id,
                            )}
                            onClick={() => toggleSaved(item.id)}
                          >
                            <Bookmark
                              size={15}
                              fill={
                                saved.includes(activeRoom.id + ":" + item.id)
                                  ? "currentColor"
                                  : "none"
                              }
                            />
                          </button>
                          <button
                            type="button"
                            title="Copy message"
                            onClick={() =>
                              navigator.clipboard
                                .writeText(item.text)
                                .catch(() =>
                                  window.prompt("Copy message", item.text),
                                )
                            }
                          >
                            <Copy size={15} />
                          </button>
                          <button onClick={() => editMessage(item)}>
                            แก้ไข
                          </button>

                          <button onClick={() => deleteMessage(item.id)}>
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
                  <button onClick={() => restoreRoom(activeRoom.id)}>
                    เรียกคืนห้อง
                  </button>
                </div>
              ) : (
                <form className="sc-composer" onSubmit={sendMessage}>
                  {showEmoji && (
                    <div className="sc-emojis">
                      {["😀", "👍", "❤️", "🎉", "🙏", "✅"].map((emoji) => (
                        <button
                          type="button"
                          key={emoji}
                          onClick={() => {
                            setMessage((previous) =>
                              (previous + emoji).slice(0, 4000),
                            );

                            setShowEmoji(false);
                          }}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  {replyTo && (
                    <div className="sc-compose-reply">
                      <Reply size={17} />
                      <span>
                        <strong>Replying to {replyTo.sender}</strong>
                        <small>{replyTo.text}</small>
                      </span>
                      <button
                        type="button"
                        title="Cancel reply"
                        onClick={() => setReplyTo(null)}
                      >
                        <X size={17} />
                      </button>
                    </div>
                  )}
                  <div className="sc-input-box">
                    <textarea
                      ref={composerRef}
                      rows={2}
                      placeholder={`ส่งข้อความถึง #${activeRoom.name}`}
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      maxLength={4000}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          !event.shiftKey &&
                          settings.enterToSend &&
                          !event.nativeEvent.isComposing
                        ) {
                          event.preventDefault();
                          event.currentTarget.form?.requestSubmit();
                        }
                      }}
                    />

                    <button
                      type="button"
                      onClick={() => setShowEmoji(!showEmoji)}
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

        {legacyMode && showDetails && activeRoom && (
          <aside className="sc-details">
            <div className="sc-detail-header">
              <strong>Room Details</strong>

              <button onClick={() => setShowDetails(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="sc-room-profile">
              <Hash
                size={40}
                style={{
                  color: activeRoom.color || settings.accent,
                }}
              />

              <h3>{activeRoom.name}</h3>

              <p>
                {activeRoom.private
                  ? "Private Channel (Demo)"
                  : "Public Channel"}
              </p>

              <button
                onClick={() => openSettings("room")}
                className="sc-room-settings-button"
              >
                <Settings size={16} />
                ตั้งค่าห้องสนทนา
              </button>
            </div>

            <section>
              <h4>About Channel</h4>

              <p>{activeRoom.description || "ยังไม่ได้เพิ่มรายละเอียดห้อง"}</p>
            </section>

            <section>
              <h4>Messages</h4>

              <p>{currentMessages.length} ข้อความ</p>
            </section>

            <section>
              <h4>Room Status</h4>

              <p>{activeRoom.archived ? "Archived" : "Active"}</p>

              <p>{activeRoom.muted ? "Muted" : "Notifications Enabled"}</p>
            </section>

            <section>
              <h4>Members</h4>

              <p>รอเชื่อมต่อฐานข้อมูลสมาชิก</p>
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

      {showCreateChannel && (
        <CreateChannel
          onClose={() => setShowCreateChannel(false)}
          onCreated={createdChannel}
        />
      )}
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
