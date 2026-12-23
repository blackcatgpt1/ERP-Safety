import { useCallback, useEffect, useState } from "react";

const empty = () => ({ tabs: [], selected: { dm: null, group: null }, mode: "chat" });

function readTabs(key) {
  if (!key) return empty();
  try {
    const data = JSON.parse(sessionStorage.getItem(key) || "null");
    if (!Array.isArray(data?.tabs)) return empty();
    const tabs = data.tabs.filter(t =>
      ["dm", "group"].includes(t?.kind) &&
      t.room?.id != null && typeof t.room.name === "string" &&
      t.key === t.kind + ":" + String(t.room.id)
    );
    const selected = {};
    for (const kind of ["dm", "group"]) {
      selected[kind] = tabs.some(t=>t.kind===kind && t.key===data.selected?.[kind])
        ? data.selected[kind] : null;
    }
    return {tabs,selected,mode:["chat","channels","users"].includes(data.mode)?data.mode:"chat"};
  } catch {
    return empty();
  }
}

export function useChatTabs(accountId) {
  const key = accountId == null ? null : "safety-chat-tabs-v1:" + String(accountId);
  const [state,setState] = useState(()=>readTabs(key));
  useEffect(()=>{
    if (!key) return;
    try { sessionStorage.setItem(key,JSON.stringify(state)); } catch { /* storage unavailable */ }
  },[key,state]);

  const open = useCallback((kind,room)=>{
    if (!["dm","group"].includes(kind) || room?.id == null) return;
    const tabKey = kind + ":" + String(room.id);
    // Save only directory metadata, not chat messages or attachments.
    const entry = {kind,key:tabKey,room:{
      id:room.id,name:room.name,username:room.username,
      scope:room.scope,description:room.description,memberCount:room.memberCount,
      ownerId:room.ownerId,createdBy:room.createdBy,
    }};
    setState(old=>{
      const tabs=old.tabs.some(t=>t.key===tabKey)
        ? old.tabs.map(t=>t.key===tabKey?entry:t)
        : [...old.tabs,entry];
      return {...old,tabs,selected:{...old.selected,[kind]:tabKey}};
    });
  },[]);

  const close = useCallback(tabKey=>{
    setState(old=>{
      const closed=old.tabs.find(t=>t.key===tabKey);
      if (!closed) return old;
      const tabs=old.tabs.filter(t=>t.key!==tabKey);
      const selected={...old.selected};
      if(selected[closed.kind]===tabKey) {
        selected[closed.kind]=tabs.filter(t=>t.kind===closed.kind).at(-1)?.key || null;
      }
      return {...old,tabs,selected};
    });
  },[]);

  const clearSelection = useCallback(kind=>{
    setState(old=>({...old,selected:{...old.selected,[kind]:null}}));
  },[]);
  const rememberMode = useCallback(mode=>{
    if(["chat","channels","users"].includes(mode)) {
      setState(old=>old.mode===mode?old:{...old,mode});
    }
  },[]);

  return {tabs:state.tabs,selected:state.selected,savedMode:state.mode,open,close,clearSelection,rememberMode};
}
