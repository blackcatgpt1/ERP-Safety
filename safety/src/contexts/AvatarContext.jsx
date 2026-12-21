import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react";

import { API_BASE } from "../config/api";
import { useAuth } from "./AuthContext";

const AvatarContext = createContext(null);

async function request(path, options = {}) {
    const response = await fetch(API_BASE + path, {
        ...options,
        credentials: "include",
        cache: "no-store",
        headers: {
            Accept: "application/json",
            ...(options.body
                ? { "Content-Type": "application/json" }
                : {}),
        },
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(
            result.message || "Profile request failed"
        );
    }

    return result.data;
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            resolve(String(reader.result).split(",")[1]);
        };

        reader.onerror = () => {
            reject(new Error("Unable to read image"));
        };

        reader.readAsDataURL(file);
    });
}

function AvatarSession({ userId, children }) {

    const [versions, setVersions] = useState({});
    const cache = useRef(new Map());
    const sequence = useRef(0);

    // โหลดข้อมูลเวอร์ชันรูปโปรไฟล์

    const refresh = useCallback(async () => {

        if (!userId) return;

        const current = ++sequence.current;

        const rows = await request(
            "/profile/avatars/versions"
        );

        if (current !== sequence.current) return;

        const next = Object.fromEntries(
            rows.map(row => [
                String(row.userId),
                row
            ])
        );

        setVersions(next);

    }, [userId]);

    // ตรวจสอบการเปลี่ยนรูปทุก 10 วินาที

    useEffect(() => {

        if (!userId) return;

        let alive = true;
        let timer;

        async function load() {
            try {
                await refresh();
            } catch (error) {
                console.error(
                    "Avatar sync:",
                    error.message
                );
            } finally {
                if (alive) {
                    timer = setTimeout(load, 10000);
                }
            }
        }

        load();

        return () => {
            alive = false;
            sequence.current++;
            clearTimeout(timer);
        };

    }, [userId, refresh]);

    // โหลดรูปจาก API และ Cache ในหน่วยความจำ

    const getAvatar = useCallback((id, version) => {

        const key = `${id}:${version}`;

        const existing = cache.current.get(key);

        if (existing) return existing.promise;

        const entry = {
            url: null,
            promise: null,
        };

        cache.current.set(key, entry);

        entry.promise = fetch(
            `${API_BASE}/profile/avatars/${id}?v=${version}`,
            {
                credentials: "include",
                cache: "no-store",
            }
        )
            .then(response => {
                if (!response.ok) {
                    throw new Error("Avatar unavailable");
                }

                return response.blob();
            })
            .then(blob => {

                if (cache.current.get(key) !== entry) {
                    return null;
                }

                entry.url = URL.createObjectURL(blob);

                return entry.url;
            })
            .catch(() => {

                if (cache.current.get(key) === entry) {
                    cache.current.delete(key);
                }

                return null;
            });

        return entry.promise;

    }, []);

    // ล้าง Cache รูปเก่า

    useEffect(() => {

        const valid = new Set(
            Object.values(versions)
                .filter(row => row.hasAvatar)
                .map(row =>
                    `${row.userId}:${row.version}`
                )
        );

        for (const [key, entry] of cache.current) {

            if (!valid.has(key)) {

                if (entry.url) {
                    URL.revokeObjectURL(entry.url);
                }

                cache.current.delete(key);
            }
        }

    }, [versions]);

    useEffect(() => {
        return () => {

            for (const entry of cache.current.values()) {

                if (entry.url) {
                    URL.revokeObjectURL(entry.url);
                }
            }

            cache.current.clear();
        };
    }, []);

    // เปลี่ยนรูปโปรไฟล์ของตัวเอง

    const updateAvatar = useCallback(async (file) => {

        if (!userId) {
            throw new Error("Please login");
        }

        if (file && file.size > 2 * 1024 * 1024) {
            throw new Error("รูปภาพต้องไม่เกิน 2 MB");
        }

        const payload = file
            ? {
                action: "upload",
                image: await fileToBase64(file),
            }
            : {
                action: "remove",
            };

        const result = await request(
            "/profile/avatar",
            {
                method: "POST",
                body: JSON.stringify(payload),
            }
        );

        sequence.current++;

        setVersions(previous => ({
            ...previous,
            [String(result.userId)]: result,
        }));

        return result;

    }, [userId]);

    return (
        <AvatarContext.Provider
            value={{
                versions,
                refresh,
                getAvatar,
                updateAvatar,
            }}
        >
            {children}
        </AvatarContext.Provider>
    );
}

export function AvatarProvider({ children }) {

    const { user } = useAuth();

    return (
        <AvatarSession
            key={user?.id || "guest"}
            userId={user?.id}
        >
            {children}
        </AvatarSession>
    );
}

export function useAvatar() {

    const context = useContext(AvatarContext);

    if (!context) {
        throw new Error(
            "useAvatar must be used inside AvatarProvider"
        );
    }

    return context;
}