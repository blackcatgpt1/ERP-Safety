import { useEffect, useRef, useState } from "react";
import { Camera, X, Trash2, Upload } from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { useAvatar } from "../../contexts/AvatarContext";

import UserAvatar from "../UserAvatar";

import "./AvatarEditor.css";

export default function AvatarEditor({ onClose }) {

    const { user } = useAuth();

    const { updateAvatar, versions } = useAvatar();

    const dialogRef = useRef(null);
    const inputRef = useRef(null);

    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const fullName =
        `${user?.first_name || ""} ${user?.last_name || ""}`.trim()
        || user?.username
        || "User";

    const hasAvatar =
        versions[String(user?.id)]?.hasAvatar;

    useEffect(() => {

        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

    }, []);

    useEffect(() => {

        if (!file) {
            setPreview("");
            return;
        }

        const url = URL.createObjectURL(file);

        setPreview(url);

        return () => {
            URL.revokeObjectURL(url);
        };

    }, [file]);

    function selectFile(event) {

        const selected = event.target.files?.[0];

        event.target.value = "";

        if (!selected) return;

        setError("");

        if (
            !["image/jpeg", "image/png", "image/webp"]
                .includes(selected.type)
        ) {
            setError("รองรับไฟล์ JPG, PNG และ WebP เท่านั้น");
            return;
        }

        if (selected.size > 2 * 1024 * 1024) {
            setError("รูปภาพต้องมีขนาดไม่เกิน 2 MB");
            return;
        }

        setFile(selected);
    }

    async function saveAvatar() {

        if (!file || saving) return;

        setSaving(true);
        setError("");

        try {

            await updateAvatar(file);

            onClose();

        } catch (error) {

            setError(
                error.message || "ไม่สามารถบันทึกรูปได้"
            );

        } finally {
            setSaving(false);
        }
    }

    async function removeAvatar() {

        if (saving) return;

        if (!window.confirm("ยืนยันลบรูปโปรไฟล์?")) {
            return;
        }

        setSaving(true);
        setError("");

        try {

            await updateAvatar(null);

            onClose();

        } catch (error) {

            setError(error.message);

        } finally {
            setSaving(false);
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="avatar-editor"
            onCancel={event => {
                event.preventDefault();
                if (!saving) onClose();
            }}
        >

            <div className="avatar-editor-header">
                <h2>เปลี่ยนรูปโปรไฟล์</h2>

                <button
                    type="button"
                    onClick={onClose}
                    disabled={saving}
                    aria-label="ปิด"
                >
                    <X size={21} />
                </button>
            </div>

            <div className="avatar-editor-body">

                <div className="avatar-preview">

                    {preview ? (
                        <img
                            className="avatar-preview-image"
                            src={preview}
                            alt="ตัวอย่างรูปโปรไฟล์"
                        />
                    ) : (
                        <UserAvatar
                            userId={user?.id}
                            name={fullName}
                            size={112}
                        />
                    )}

                    <button
                        type="button"
                        className="avatar-camera-button"
                        disabled={saving}
                        onClick={() => inputRef.current?.click()}
                        aria-label="เลือกรูปโปรไฟล์"
                    >
                        <Camera size={18} />
                    </button>

                </div>

                <strong>{fullName}</strong>

                <small>@{user?.username}</small>

                <input
                    ref={inputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={selectFile}
                    hidden
                />

                <button
                    type="button"
                    className="avatar-upload-button"
                    disabled={saving}
                    onClick={() => inputRef.current?.click()}
                >
                    <Upload size={17} />
                    เลือกรูปภาพ
                </button>

                <p className="avatar-upload-note">
                    JPG, PNG หรือ WebP ขนาดไม่เกิน 2 MB
                </p>

                {hasAvatar && (
                    <button
                        type="button"
                        className="avatar-remove-button"
                        disabled={saving}
                        onClick={removeAvatar}
                    >
                        <Trash2 size={16} />
                        ลบรูปโปรไฟล์
                    </button>
                )}

                {error && (
                    <p className="avatar-error" role="alert">
                        {error}
                    </p>
                )}

            </div>

            <div className="avatar-editor-footer">

                <button
                    type="button"
                    className="avatar-cancel"
                    disabled={saving}
                    onClick={onClose}
                >
                    ยกเลิก
                </button>

                <button
                    type="button"
                    className="avatar-save"
                    onClick={saveAvatar}
                    disabled={!file || saving}
                >
                    {saving ? "กำลังบันทึก..." : "บันทึกรูปโปรไฟล์"}
                </button>

            </div>

        </dialog>
    );
}