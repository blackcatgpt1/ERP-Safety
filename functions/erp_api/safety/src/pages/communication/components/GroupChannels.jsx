export function ChannelList({
    groups,
    error,
    search,
    selected,
    onSelect,
    onCreate
}) {
    const [unread, setUnread] = useState({});

    useEffect(() => {
        let alive = true;
        let timer;

        async function loadUnread() {
            try {
                const data = await request("/channels/unread");

                if (!alive) return;

                const counts = Object.fromEntries(
                    data.map(item => [
                        String(item.channelId),
                        Number(item.count) || 0
                    ])
                );

                setUnread(counts);

            } catch (error) {
                console.error("Group unread:", error.message);
            } finally {
                if (alive) {
                    timer = setTimeout(loadUnread, 4000);
                }
            }
        }

        loadUnread();

        return () => {
            alive = false;
            clearTimeout(timer);
        };
    }, []);

    const rows = groups.filter(g =>
        g.name.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <section className="sc-list-section gc-list">

            <h4>
                <Users size={15} />
                กลุ่มสนทนา

                <button
                    type="button"
                    title="สร้างกลุ่ม"
                    onClick={onCreate}
                >
                    <Plus size={15} />
                </button>
            </h4>

            {error && (
                <p className="sc-small-note gc-list-error">
                    {error}
                </p>
            )}

            {!rows.length && !error && (
                <p className="sc-small-note">
                    ยังไม่มีกลุ่ม
                </p>
            )}

            {rows.map(g => {
                const count = unread[String(g.id)] || 0;

                return (
                    <button
                        type="button"
                        key={g.id}
                        className={
                            "sc-room " +
                            (selected === g.id
                                ? "sc-room-active"
                                : "") +
                            (count > 0
                                ? " gc-room-unread"
                                : "")
                        }
                        onClick={() => onSelect(g)}
                        title={g.name}
                    >
                        {g.scope === "team"
                            ? <Lock size={15} />
                            : <Hash size={15} />
                        }

                        <span className="gc-room-name">
                            {g.name}
                        </span>

                        {count > 0 && (
                            <span className="gc-unread-badge">
                                {count > 99 ? "99+" : count}
                            </span>
                        )}
                    </button>
                );
            })}
        </section>
    );
}