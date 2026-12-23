import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreVertical, Pin, PinOff } from "lucide-react";

export default function ConversationPinMenu({ name, pinned, onToggle }) {
  const trigger = useRef(null);
  const action = useRef(null);
  const [position, setPosition] = useState(null);
  const label = pinned ? "ถอนหมุด" : "ปักหมุด";

  function open(event) {
    event.stopPropagation();
    if (position) { setPosition(null); return; }
    const bounds = trigger.current.getBoundingClientRect();
    const width = Math.min(206, window.innerWidth - 16);
    setPosition({
      left: Math.max(8, Math.min(bounds.right - width, window.innerWidth - width - 8)),
      top: bounds.bottom + 50 <= window.innerHeight ? bounds.bottom + 4 : Math.max(8, bounds.top - 48),
      width,
    });
  }

  useEffect(() => {
    if (!position) return;
    action.current?.focus({ preventScroll: true });
    function dismiss(event) {
      if (!trigger.current?.contains(event.target) && !action.current?.contains(event.target)) setPosition(null);
    }
    function escape(event) {
      if (event.key === "Escape") { setPosition(null); trigger.current?.focus(); }
    }
    const close = () => setPosition(null);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [position]);

  const host = position ? trigger.current?.closest(".sc-app") : null;
  return <>
    <button ref={trigger} type="button" className={"sc-pin-trigger" + (position ? " sc-pin-trigger-open" : "")}
      aria-label={"เมนู " + name} aria-haspopup="menu" aria-expanded={!!position}
      title={"เมนู " + name} onClick={open}>
      {pinned && <Pin className="sc-pin-marker" size={12}/>}
      <MoreVertical size={16}/>
    </button>
    {host && createPortal(
      <div className="sc-pin-menu" role="menu" style={position}>
        <button ref={action} type="button" role="menuitem" onClick={event => {
          event.stopPropagation(); setPosition(null); onToggle();
        }}>
          {pinned ? <PinOff size={16}/> : <Pin size={16}/>} {label}การสนทนา
        </button>
      </div>, host
    )}
  </>;
}
