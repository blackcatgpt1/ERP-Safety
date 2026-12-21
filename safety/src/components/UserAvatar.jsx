import { useEffect, useState } from "react";
import { useAvatar } from "../contexts/AvatarContext";
import { useAuth } from "../contexts/AuthContext";

export default function UserAvatar({

    userId,
    name = "User",
    size = 40,
    className = "",

}) {

    const { versions, getAvatar } = useAvatar();

    const id = String(userId || "");

    const meta = versions[id];

    const version = meta?.hasAvatar
        ? meta.version
        : null;

    const [loaded, setLoaded] = useState(null);

    useEffect(() => {

        let alive = true;

        if (!id || !version) {
            setLoaded(null);
            return;
        }

        getAvatar(id, version).then(url => {

            if (alive) {
                setLoaded({
                    id,
                    version,
                    url,
                });
            }

        });

        return () => {
            alive = false;
        };

    }, [id, version, getAvatar]);

    const src =
        loaded?.id === id &&
        loaded?.version === version
            ? loaded.url
            : null;

    const initial =
        String(name || "User")
            .trim()
            .slice(0, 1)
            .toUpperCase() || "U";

    return (
        <span
            className={className}
            title={name}
            style={{
                width: size,
                height: size,
                minWidth: size,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "50%",
                background: "#dbeafe",
                color: "#2563eb",
                fontWeight: 700,
                fontSize: size * 0.38,
                overflow: "hidden",
                flexShrink: 0,
            }}
        >
            {src ? (
                <img
                    src={src}
                    alt={name}
                    onError={() => setLoaded(null)}
                    style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                    }}
                />
            ) : (
                initial
            )}
        </span>
    );
}

export function CurrentUserAvatar({ size = 40, className = "" }) {

    const { user } = useAuth();

    const fullName =
        `${user?.first_name || ""} ${user?.last_name || ""}`.trim()
        || user?.username
        || "User";

    return (
        <UserAvatar
            userId={user?.id}
            name={fullName}
            size={size}
            className={className}
        />
    );
}