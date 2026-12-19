import { useEffect, useState } from "react";

import {
    KeyRound,
    Plus,
    ShieldCheck,
    Usb,
    RefreshCw,
    Info,
    X,
} from "lucide-react";

import passkeyService from "../../services/passkeyService";

import "./SecurityKeys.css";

const enabled =
    import.meta.env.VITE_WEBAUTHN_ENABLED === "true";

export default function SecurityKeys() {

    const [keys, setKeys] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [deviceName, setDeviceName] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    async function loadKeys() {

        if (!enabled) return;

        setLoading(true);
        setError("");

        try {

            const result =
                await passkeyService.getSecurityKeys();

            setKeys(Array.isArray(result) ? result : []);

        } catch {

            setError("ไม่สามารถเรียกข้อมูล Security Key ได้");

        } finally {

            setLoading(false);

        }

    }

    useEffect(() => {
        loadKeys();
    }, []);

    function closeForm() {
        setShowForm(false);
        setPassword("");
        setDeviceName("");
    }

    async function registerKey(event) {

        event.preventDefault();

        if (!enabled || loading) return;

        setLoading(true);
        setError("");
        setMessage("");

        try {

            await passkeyService.registerSecurityKey(
                password,
                deviceName.trim() || "Security Key"
            );

            closeForm();

            setMessage(
                "ลงทะเบียน Security Key สำเร็จ"
            );

            await loadKeys();

        } catch (err) {

            if (err.name === "NotAllowedError") {

                setError(
                    "ยกเลิกการลงทะเบียนหรือไม่พบอุปกรณ์"
                );

            } else {

                setError(
                    err.message ||
                    "ไม่สามารถลงทะเบียน Security Key ได้"
                );

            }

        } finally {

            setPassword("");
            setLoading(false);

        }

    }

    return (

        <section className="sk-page">

            <div className="sk-header">

                <div className="sk-heading">

                    <div className="sk-icon">
                        <KeyRound size={26} />
                    </div>

                    <div>
                        <h2>Security Keys</h2>
                        <p>
                            จัดการอุปกรณ์ FIDO2 สำหรับเข้าสู่ระบบ
                        </p>
                    </div>

                </div>

                <button
                    className="sk-primary"
                    disabled={!enabled || loading}
                    onClick={() => setShowForm(true)}
                >
                    <Plus size={18} />
                    Add Security Key
                </button>

            </div>

            {!enabled && (

                <div className="sk-notice">

                    <Info size={19} />

                    ระบบ Security Key ยังไม่เปิดใช้งาน

                </div>

            )}

            {error && (
                <div className="sk-error" role="alert">
                    {error}
                </div>
            )}

            {message && (
                <div className="sk-success" role="status">
                    {message}
                </div>
            )}

            {showForm && enabled && (

                <form
                    className="sk-panel"
                    onSubmit={registerKey}
                >

                    <div className="sk-panel-header">

                        <h3>Register Security Key</h3>

                        <button
                            type="button"
                            className="sk-icon-button"
                            onClick={closeForm}
                            disabled={loading}
                            aria-label="Close registration"
                        >
                            <X size={20} />
                        </button>

                    </div>

                    <div className="sk-instruction">

                        <Usb size={32} />

                        <div>
                            <strong>Connect your Security Key</strong>

                            <p>
                                เชื่อมต่ออุปกรณ์ FIDO2 ผ่าน USB
                                หรือ NFC ที่รองรับ
                            </p>
                        </div>

                    </div>

                    <div className="sk-form-grid">

                        <label>
                            Device Name

                            <input
                                value={deviceName}
                                onChange={(event) =>
                                    setDeviceName(event.target.value)
                                }
                                placeholder="My Security Key"
                                maxLength={150}
                                disabled={loading}
                                required
                            />
                        </label>

                        <label>
                            Current Password

                            <input
                                type="password"
                                autoComplete="current-password"
                                value={password}
                                onChange={(event) =>
                                    setPassword(event.target.value)
                                }
                                placeholder="Confirm your password"
                                disabled={loading}
                                required
                            />
                        </label>

                    </div>

                    <div className="sk-form-actions">

                        <button
                            className="sk-secondary"
                            type="button"
                            onClick={closeForm}
                            disabled={loading}
                        >
                            Cancel
                        </button>

                        <button
                            className="sk-primary"
                            type="submit"
                            disabled={loading}
                        >
                            <ShieldCheck size={18} />

                            {loading
                                ? "Processing..."
                                : "Register Security Key"}
                        </button>

                    </div>

                </form>

            )}

            <div className="sk-panel">

                <div className="sk-panel-header">

                    <h3>Registered Security Keys</h3>

                    <button
                        className="sk-icon-button"
                        onClick={loadKeys}
                        disabled={!enabled || loading}
                        aria-label="Refresh security keys"
                    >
                        <RefreshCw size={18} />
                    </button>

                </div>

                {!enabled || !keys.length ? (

                    <div className="sk-empty">

                        <KeyRound size={44} strokeWidth={1.3} />

                        <h3>
                            {enabled
                                ? "No Security Keys"
                                : "Security Keys Unavailable"}
                        </h3>

                        <p>
                            {enabled
                                ? "ยังไม่มีรายการอุปกรณ์ที่ลงทะเบียน"
                                : "เปิดใช้งานระบบก่อนลงทะเบียนอุปกรณ์"}
                        </p>

                    </div>

                ) : (

                    <div className="sk-list">

                        {keys.map((key) => (

                            <div className="sk-key-row" key={key.id}>

                                <div className="sk-device-icon">
                                    <Usb size={23} />
                                </div>

                                <div className="sk-device-info">

                                    <strong>{key.device_name}</strong>

                                    <small>
                                        Registered:{" "}
                                        {new Date(key.created_at)
                                            .toLocaleDateString("th-TH")}
                                    </small>

                                    <small>
                                        Last used:{" "}
                                        {key.last_used_at
                                            ? new Date(key.last_used_at)
                                                .toLocaleString("th-TH")
                                            : "Never"}
                                    </small>

                                </div>

                                <span className={
                                    key.is_active &&
                                    key.hardware_verified &&
                                    !key.revoked_at
                                        ? "sk-badge active"
                                        : "sk-badge inactive"
                                }>
                                    {key.is_active &&
                                    key.hardware_verified &&
                                    !key.revoked_at
                                        ? "Verified"
                                        : "Inactive / Unverified"}
                                </span>

                            </div>

                        ))}

                    </div>

                )}

            </div>

        </section>

    );
}