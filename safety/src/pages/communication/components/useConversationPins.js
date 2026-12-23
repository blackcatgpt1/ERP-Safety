import { useCallback, useEffect, useState } from "react";

export function conversationPinKey(kind, id) {
  return kind + ":" + String(id);
}

export function togglePinKey(keys, key) {
  return keys.includes(key) ? keys.filter(item => item !== key) : [...keys, key];
}

function readPins(key) {
  if (!key) return [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(saved)
      ? [...new Set(saved.filter(item => typeof item === "string" && /^(dm|group):.+$/.test(item)))]
      : [];
  } catch { return []; }
}

// ChatWorkspace is keyed by accountId, so account changes reset this state.
export function useConversationPins(accountId) {
  const key = accountId == null ? null : "safety-chat-pins-v1:" + String(accountId);
  const [pins, setPins] = useState(() => readPins(key));

  useEffect(() => {
    if (!key) return;
    try { localStorage.setItem(key, JSON.stringify(pins)); }
    catch { /* storage unavailable: pins still work during this session */ }
  }, [key, pins]);

  // Sync pin changes between browser tabs of the same account.
  useEffect(() => {
    if (!key) return;
    function sync(event) {
      if (event.key === key || event.key === null) setPins(readPins(key));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);

  const toggle = useCallback((kind, id) => {
    if (!key || !["dm", "group"].includes(kind) || id == null) return;
    setPins(previous => togglePinKey(previous, conversationPinKey(kind, id)));
  }, [key]);

  return { pins, toggle };
}
