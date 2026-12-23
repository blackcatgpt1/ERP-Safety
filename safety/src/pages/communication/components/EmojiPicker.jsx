import { useEffect, useMemo, useState } from "react";
import { Clock, Smile, Hand, Heart, PawPrint, Utensils, Trophy, Car, Lightbulb, Flag, Search, X } from "lucide-react";
import "./EmojiPicker.css";

const categories = [
  { id:"faces", label:"อารมณ์", icon:Smile, words:"faces smile emotion happy sad angry หน้า ยิ้ม อารมณ์", items:"😀 😃 😄 😁 😆 😅 😂 🤣 🥲 ☺️ 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥸 🤩 🥳 😏 😒 😞 😔 😟 😕 🙁 ☹️ 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🫣 🤭 🫢 🫡 🤫 🤥 😶 😐 😑 😬 🙄 😯 😦 😧 😮 😲 🥱 😴 🤤 😪 😵 🤐 🥴 🤢 🤮 🤧 😷 🤒 🤕 🤑 🤠 😈 👿 👹 👺 🤡 💩 👻 💀 ☠️ 👽 👾 🤖" },
  { id:"people", label:"ผู้คนและท่าทาง", icon:Hand, words:"people hand gesture body person คน มือ ท่าทาง", items:"👋 🤚 🖐️ ✋ 🖖 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 🖕 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 🫶 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪 🦾 🦵 🦿 🦶 👂 👃 🧠 🫀 🫁 🦷 🦴 👀 👁️ 👅 👄 👶 🧒 👦 👧 🧑 👨 👩 🧔 👴 👵 🙍 🙎 🙅 🙆 💁 🙋 🧏 🙇 🤦 🤷 👮 👷 💂 🕵️ 👩‍⚕️ 👨‍⚕️ 👩‍🍳 👨‍🍳 👩‍💻 👨‍💻 👩‍🏫 👨‍🏫 👩‍🔧 👨‍🔧 🧑‍🚒 🧑‍🚀 🧑‍🎨 🧑‍🌾 🧑‍🎓 🧑‍💼 💃 🕺 👯 🧘 🛌 🚶 🏃 👥" },
  { id:"hearts", label:"ความรู้สึกและหัวใจ", icon:Heart, words:"love heart emotion feelings หัวใจ รัก ความรู้สึก", items:"❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 🩷 🩵 🩶 💔 ❤️‍🔥 ❤️‍🩹 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 💌 💋 💯 💢 💥 💫 💦 💨 🕳️ 💬 💭 💤 ✨ 🔥 🎉 🎊 🎈 🥳 🫂" },
  { id:"nature", label:"สัตว์และธรรมชาติ", icon:PawPrint, words:"animals nature plants weather สัตว์ ธรรมชาติ พืช อากาศ", items:"🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐒 🐔 🐧 🐦 🐤 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🪲 🦋 🐌 🐞 🐜 🦟 🦗 🕷️ 🦂 🐢 🐍 🦎 🦖 🦕 🐙 🦑 🦐 🦞 🦀 🐡 🐠 🐟 🐬 🐳 🐋 🦈 🐊 🐘 🦛 🦏 🐪 🦒 🦘 🦬 🐃 🐄 🐎 🐖 🐏 🐑 🦙 🐐 🦌 🐕 🐈 🦮 🐩 🐇 🦔 🦝 🦦 🦥 🐿️ 🦨 🦡 🐾 🐉 🐲 🌵 🎄 🌲 🌳 🌴 🪴 🌱 🌿 🍀 🎍 🍃 🍂 🍁 🍄 🪨 🌾 💐 🌷 🌹 🌺 🌸 🌼 🌻 🪷 🌍 🌎 🌏 🌙 ⭐ 🌟 ☀️ 🌤️ ⛅ 🌧️ ⛈️ 🌩️ ❄️ ☃️ 🌈 ☁️ 💧 🌊" },
  { id:"food", label:"อาหารและเครื่องดื่ม", icon:Utensils, words:"food drink fruit meal อาหาร ผลไม้ เครื่องดื่ม", items:"🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🥬 🥒 🌶️ 🫑 🌽 🥕 🧄 🧅 🥔 🍠 🫘 🥜 🌰 🍞 🥐 🥖 🥨 🥯 🥞 🧇 🧀 🍗 🍖 🥩 🥓 🍔 🍟 🍕 🌭 🥪 🌮 🌯 🫔 🥙 🍳 🥘 🍲 🥗 🍿 🧈 🧂 🍱 🍘 🍙 🍚 🍛 🍜 🍝 🍢 🍣 🍤 🍥 🥟 🥠 🥡 🍦 🍧 🍨 🍩 🍪 🎂 🍰 🧁 🍫 🍬 🍭 🍮 🍯 🍼 🥛 ☕ 🍵 🧃 🥤 🧋 🍶 🍷 🍸 🍹 🍺 🍻 🥂 🥃 🧊 🍴 🥄 🥢" },
  { id:"activity", label:"กิจกรรมและกีฬา", icon:Trophy, words:"activity sports games celebration กีฬา กิจกรรม เกม", items:"⚽ 🏀 🏈 ⚾ 🥎 🎾 🏐 🏉 🎱 🪀 🏓 🏸 🏒 🏑 🏏 🥅 ⛳ 🪁 🏹 🎣 🤿 🥊 🥋 🎽 🛹 🛼 🛷 ⛸️ 🥌 🎿 ⛷️ 🏂 🏋️ 🤼 🤸 ⛹️ 🤺 🤾 🏌️ 🏇 🧘 🏄 🏊 🤽 🚣 🧗 🚴 🚵 🏆 🥇 🥈 🥉 🏅 🎖️ 🏵️ 🎗️ 🎫 🎟️ 🎪 🤹 🎭 🩰 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🎻 🎮 🕹️ 🎲 🧩 ♟️ 🃏 🎯 🎳 🎁 🎀 🎄 🎃 🎆 🎇 🥳 🎉 🎊" },
  { id:"travel", label:"เดินทางและสถานที่", icon:Car, words:"travel vehicle transport places travel รถ เดินทาง สถานที่", items:"🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🦽 🦼 🛵 🏍️ 🛺 🚲 🛴 🚨 🚔 🚍 🚘 🚖 🚡 🚠 🚟 🚃 🚋 🚞 🚝 🚄 🚅 🚈 🚂 🚆 🚇 🚊 🚉 ✈️ 🛫 🛬 🛩️ 💺 🚁 🚀 🛸 🛰️ ⛵ 🚤 🛥️ 🛳️ ⛴️ 🚢 ⚓ 🪝 ⛽ 🚧 🚦 🚥 🗺️ 🗿 🗽 🗼 🏰 🏯 🏟️ 🎡 🎢 🎠 ⛲ ⛱️ 🏖️ 🏝️ 🏜️ 🏔️ ⛰️ 🌋 🏕️ ⛺ 🛖 🏠 🏡 🏘️ 🏚️ 🏗️ 🏭 🏢 🏬 🏣 🏤 🏥 🏦 🏨 🏪 🏫 🏩 💒 🏛️ ⛪ 🕌 🕍 🛕 🕋 ⛩️ 🛤️ 🛣️ 🗾" },
  { id:"objects", label:"สิ่งของและการทำงาน", icon:Lightbulb, words:"objects work tools office สิ่งของ งาน อุปกรณ์", items:"⌚ 📱 📲 💻 ⌨️ 🖥️ 🖨️ 🖱️ 🖲️ 💽 💾 💿 📀 📷 📸 📹 🎥 📽️ 📞 ☎️ 📟 📠 📺 📻 🎙️ 🎚️ 🎛️ 🧭 ⏱️ ⏲️ ⏰ 🕰️ ⌛ ⏳ 📡 🔋 🪫 🔌 💡 🔦 🕯️ 🪔 🧯 🛢️ 💸 💵 💴 💶 💷 🪙 💰 💳 💎 ⚖️ 🪜 🧰 🪛 🔧 🔨 ⚒️ 🛠️ ⛏️ ⚙️ 🪚 🔩 ⛓️ 🧱 🪤 🧲 🛡️ 🔑 🗝️ 🔒 🔓 🔐 🚪 🪑 🛋️ 🛏️ 🛁 🚿 🚽 🪠 🧴 🧹 🧺 🧻 🧼 🪥 🪒 🧽 🪣 🧊 🛒 🛍️ 🎒 🧳 👓 🕶️ 🥽 🦺 ⛑️ 👟 🥾 👔 👕 👖 🧤 🧢 👑 💍 💄 💼 📁 📂 🗂️ 📅 📆 🗓️ 📇 📈 📉 📊 📋 📌 📍 📎 🖇️ 📏 📐 ✂️ 🖊️ 🖋️ ✏️ 📝 📚 📒 📓 📔 📕 📗 📘 📙 📖 🔖 🧾 📦 ✉️ 📩 📨 📧 💌 📮 🔔 📣 📢" },
  { id:"symbols", label:"สัญลักษณ์และประเทศ", icon:Flag, words:"symbols flags signs country สัญลักษณ์ ธง ประเทศ", items:"✅ ☑️ ✔️ ❌ ❎ ➕ ➖ ➗ ✖️ 🟰 ❗ ❕ ❓ ❔ ‼️ ⁉️ ⚠️ 🚸 ⛔ 🚫 🔞 🚭 ♻️ 🔱 ⚜️ 🔰 🆗 🆕 🆙 🆒 🆓 ℹ️ 🅿️ 🆘 🛑 🔴 🟠 🟡 🟢 🔵 🟣 🟤 ⚫ ⚪ 🟥 🟧 🟨 🟩 🟦 🟪 🟫 ⬛ ⬜ 🔶 🔷 🔸 🔹 🔺 🔻 ⬆️ ⬇️ ⬅️ ➡️ ↗️ ↘️ ↙️ ↖️ ↔️ ↕️ 🔄 🔃 🔁 🔂 ▶️ ⏸️ ⏹️ ⏭️ ⏮️ ⏩ ⏪ 🔀 🔊 🔉 🔈 🔇 🔘 🔲 🔳 ⚛️ ☮️ ☯️ ♀️ ♂️ ♾️ ©️ ®️ ™️ #️⃣ *️⃣ 0️⃣ 1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣ 8️⃣ 9️⃣ 🔟 🏁 🚩 🎌 🏴 🏳️ 🏳️‍🌈 🇹🇭 🇺🇸 🇬🇧 🇯🇵 🇨🇳 🇰🇷 🇸🇬 🇻🇳 🇲🇾 🇮🇩 🇵🇭 🇮🇳 🇦🇺 🇳🇿 🇩🇪 🇫🇷 🇮🇹 🇪🇸 🇨🇦 🇧🇷 🇲🇽 🇨🇭 🇳🇱 🇸🇪 🇳🇴 🇫🇮 🇩🇰 🇦🇪 🇸🇦 🇿🇦" }
].map(category=>({...category,items:[...new Set(category.items.split(" "))]}));

const names = {
  "😀":"grinning happy smile ยิ้ม ดีใจ","😂":"laugh tears หัวเราะ น้ำตา","🤣":"laugh rofl ขำ","😊":"smile blush ยิ้ม เขิน","😍":"love heart eyes รัก ปลื้ม","🥰":"love hearts รัก","😢":"sad cry เศร้า ร้องไห้","😭":"cry sob ร้องไห้","😡":"angry โกรธ","😎":"cool sunglasses เท่ แว่น","🤔":"think thinking คิด สงสัย","🥺":"pleading ขอร้อง","😴":"sleep ง่วง นอน","😱":"shock fear ตกใจ","👍":"thumbs up like ok ชอบ ดี","👎":"thumbs down dislike ไม่ชอบ","🙏":"pray thanks thank you ไหว้ ขอบคุณ ขอร้อง","👋":"wave greeting hello สวัสดี บ๊ายบาย","👏":"clap applause ปรบมือ","❤️":"red heart love หัวใจ รัก","💔":"broken heart อกหัก","🔥":"fire hot ไฟ ร้อน","🎉":"party celebration ยินดี ฉลอง","✅":"check done success ถูก สำเร็จ ผ่าน","❌":"cross wrong no ผิด ไม่","💯":"hundred perfect เต็มร้อย","👷":"worker engineer ช่าง วิศวกร","🏭":"factory โรงงาน","📦":"box package กล่อง พัสดุ","🚚":"truck รถบรรทุก","💻":"computer laptop คอมพิวเตอร์","📅":"calendar ปฏิทิน","☕":"coffee กาแฟ","🍕":"pizza พิซซ่า","🐶":"dog หมา สุนัข","🐱":"cat แมว","🇹🇭":"thailand thai ไทย ธงไทย"
};

const catalog = new Set(categories.flatMap(category=>category.items));
export const EMOJI_COUNT=catalog.size;
export function isSingleEmoji(text){return catalog.has(text);}
function readRecent(key){
  try{
    const items=JSON.parse(localStorage.getItem(key)||"[]");
    return Array.isArray(items)?[...new Set(items.filter(item=>catalog.has(item)))].slice(0,32):[];
  }catch{return [];}
}

export default function EmojiPicker({accountId, onSelect, onClose, disabled=false}){
  const key="safety-emoji-recent-v1:"+String(accountId||"guest");
  const [recent,setRecent]=useState(()=>readRecent(key));
  const [categoryId,setCategoryId]=useState("faces");
  const [query,setQuery]=useState("");
  const needle=query.trim().toLowerCase();
  const results=useMemo(()=>{
    if(!needle)return null;
    return categories.map(category=>({...category,items:category.items.filter(emoji=>[emoji,names[emoji]||"",category.label,category.words].join(" ").toLowerCase().includes(needle))})).filter(category=>category.items.length);
  },[needle]);
  useEffect(()=>{
    function escape(e){if(e.key==="Escape"){e.preventDefault();e.stopPropagation();onClose();}}
    document.addEventListener("keydown",escape,true);
    return ()=>document.removeEventListener("keydown",escape,true);
  },[onClose]);
  function choose(emoji){
    if(disabled)return;
    const next=[emoji,...recent.filter(item=>item!==emoji)].slice(0,32);
    setRecent(next);
    try{localStorage.setItem(key,JSON.stringify(next));}catch{}
    onSelect(emoji);
  }
  const visible=results|| (categoryId==="recent"?[{id:"recent",label:"ใช้ล่าสุด",items:recent}]:categories.filter(category=>category.id===categoryId));
  const count=visible.reduce((sum,category)=>sum+category.items.length,0);
  return <section className="safety-emoji-panel" aria-label="เลือกอิโมจิ">
    <header className="safety-emoji-header"><strong>อิโมจิ</strong><button type="button" aria-label="ปิดอิโมจิ" title="ปิด" onClick={onClose}><X size={18}/></button></header>
    <label className="safety-emoji-search"><Search size={16}/><input value={query} placeholder="ค้นหาอิโมจิหรือหมวดหมู่" aria-label="ค้นหาอิโมจิ" onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")e.preventDefault();}}/>{query&&<button type="button" title="ล้างคำค้นหา" onClick={()=>setQuery("")}><X size={15}/></button>}</label>
    <nav className="safety-emoji-categories" aria-label="หมวดหมู่อิโมจิ">
      {[{id:"recent",label:"ใช้ล่าสุด",icon:Clock},...categories].map(({id,label,icon:Icon})=><button type="button" key={id} title={label} aria-label={label} aria-pressed={!needle&&categoryId===id} onClick={()=>{setQuery("");setCategoryId(id);}}><Icon size={17}/></button>)}
    </nav>
    <div className="safety-emoji-scroll">
      {count?visible.map(category=><section key={category.id}><h4>{category.label}</h4><div className="safety-emoji-grid">{category.items.map(emoji=><button type="button" key={emoji} disabled={disabled} title={names[emoji]||emoji} aria-label={emoji+" "+(names[emoji]||category.label)} onClick={()=>choose(emoji)}>{emoji}</button>)}</div></section>):<p className="safety-emoji-empty">{needle?"ไม่พบอิโมจิ ลองค้นหาด้วยหมวดหมู่":"ยังไม่มีอิโมจิที่ใช้ล่าสุด"}</p>}
    </div>
    <footer><span>เลือกหลายอิโมจิได้</span><span>{count} รายการ</span></footer>
  </section>;
}
