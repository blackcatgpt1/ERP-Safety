import { useState, useEffect, useRef } from "react";

import { useNavigate } from "react-router-dom";
import UserAvatar from "../UserAvatar";
import AvatarEditor from "./AvatarEditor";

import {
  UserRound,
  Settings,
  LockKeyhole,
  LogOut,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";

import "./UserProfile.css";

export default function UserProfile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  if (!user) return null;

  const fullName =
    `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
    user.username ||
    "User";

  const roleName = user.isSuperAdmin
    ? "Super Admin"
    : user.roles?.[0]?.role_name || "Employee";

  const initials = fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0))
    .join("")
    .toUpperCase();

  async function handleLogout() {
    setLoading(true);
    setError("");

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      setError("ไม่สามารถออกจากระบบได้ กรุณาลองใหม่");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="erp-user-profile" ref={dropdownRef}>
      <button
        className="erp-profile-trigger"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        type="button"
      >
        <UserAvatar userId={user.id} name={fullName} size={38} />

        <div className="erp-profile-info">
          <strong>{fullName}</strong>
          <small>{roleName}</small>
        </div>

        <ChevronDown size={16} />
      </button>

      {open && (
        <div className="erp-profile-dropdown">
          <div className="erp-profile-header">
            <div className="erp-profile-avatar large">
              <UserAvatar
                userId={user.id}
                name={fullName}
                size={64}
            />
            </div>

            <strong>{fullName}</strong>
            <span>{user.email}</span>

            <div className="erp-profile-role">
              <ShieldCheck size={14} />
              {roleName}
            </div>
          </div>

          <div className="erp-profile-menu">
            <button
    type="button"
    onClick={() => {
        setOpen(false);
        setAvatarOpen(true);
    }}
>
    <UserRound size={17} />
    Change Profile Picture
</button>
            <button
              onClick={() => {
                navigate("/profile");
                setOpen(false);
              }}
            >
              <UserRound size={17} />
              My Profile
            </button>

            <button
              onClick={() => {
                navigate("/profile?tab=settings");
                setOpen(false);
              }}
            >
              <Settings size={17} />
              Account Settings
            </button>

            <button
              onClick={() => {
                navigate("/profile?tab=password");
                setOpen(false);
              }}
            >
              <LockKeyhole size={17} />
              Change Password
            </button>
          </div>

          <div className="erp-profile-bottom">
            {error && <p className="erp-profile-error">{error}</p>}

            <button
              className="erp-profile-logout"
              onClick={handleLogout}
              disabled={loading}
            >
              <LogOut size={17} />

              {loading ? "Signing out..." : "Sign Out"}
            </button>
          </div>
        </div>
      )}


{/* Avatar Editor */}
      {avatarOpen && (
        <AvatarEditor
          onClose={() => setAvatarOpen(false)}
        />
      )}

    </div>
  );
}
