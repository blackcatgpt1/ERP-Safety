import {createContext,useCallback,useContext,useMemo,useState} from "react";
import {useAuth} from "./AuthContext";

const Context=createContext({counts:{},total:0,updateUnread:()=>{},markThrough:()=>{}});
export function ChatUnreadProvider({children}) {
    const {user}=useAuth();
    const account=String(user?.id??"");
    const [snapshot,setSnapshot]=useState({account:"",rows:[]});
    const updateUnread=useCallback(rows=>{
        if(!account||!Array.isArray(rows))return;
        setSnapshot({account,rows});
    },[account]);
    const markThrough=useCallback((peer,through)=>{
        if(!account)return;
        setSnapshot(old=>old.account!==account?old:{...old,rows:old.rows.filter(row=>String(row.senderId)!==String(peer)||BigInt(row.latestId)>BigInt(through))});
    },[account]);
    const rows=snapshot.account===account?snapshot.rows:[];
    const counts=useMemo(()=>Object.fromEntries(rows.map(row=>[String(row.senderId),Number(row.count)||0])),[rows]);
    const total=Object.values(counts).reduce((sum,n)=>sum+n,0);
    return <Context.Provider value={{counts,total,updateUnread,markThrough}}>{children}</Context.Provider>;
}
export function useChatUnread(){return useContext(Context);}
export function UnreadBadge({count,className=""}) {
    return count>0?<span className={"sc-unread-badge "+className} aria-label={count+" unread messages"}>{count>99?"99+":count}</span>:null;
}
