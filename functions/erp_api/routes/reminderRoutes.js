'use strict';
const pool=require('../config/postgres');
const {authenticateSession}=require('../middleware/sessionMiddleware');
const {hasPermission}=require('../middleware/permissionMiddleware');
const {randomUUID}=require('node:crypto');
const fields='id,peer_id::text AS "peerId",title,note,due_at AS "dueAt",repeat_rule AS "repeat",completed_at AS "completedAt"';
const fail=(status,message)=>Object.assign(new Error(message),{status});
const validId=v=>typeof v==='string'&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=9223372036854775807n;
async function body(req){
 if(String(req.headers['content-type']||'').split(';')[0].trim()!=='application/json')throw fail(415,'JSON required');
 let n=0;const chunks=[];for await(const c of req){n+=c.length;if(n>16000)throw fail(413,'Request too large');chunks.push(c);}
 try{return JSON.parse(Buffer.concat(chunks).toString());}catch{throw fail(400,'Invalid JSON');}
}
module.exports=async function(req,res,path){
 if(!/^\/communication\/reminders(?:\/|$)/.test(path))return false;
 const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 try{
  const auth=await authenticateSession(req);if(!auth.success)throw fail(401,'Authentication required');
  if(!hasPermission(auth.user,'communication.view'))throw fail(403,'Permission denied');
  const me=String(auth.user.id), base='/communication/reminders';
  if(req.method==='GET'&&path===base){
   const q=new URL(req.url,'http://localhost').searchParams,peer=q.get('peer'),due=q.get('due')==='1';
   if(peer!==null&&!validId(peer))throw fail(400,'Invalid peer');
   const r=await pool.query(`SELECT ${fields} FROM communication.chat_reminders WHERE owner_id=$1 AND ($2::bigint IS NULL OR peer_id=$2) AND (NOT $3::boolean OR (completed_at IS NULL AND due_at<=NOW())) ORDER BY completed_at NULLS FIRST,due_at LIMIT 500`,[me,peer,due]);
   send(200,{success:true,data:r.rows});return true;
  }
  if(req.method!=='POST')throw fail(404,'Endpoint not found');
  const origins=(process.env.AUTH_ALLOWED_ORIGINS||'http://127.0.0.1:3001,http://localhost:3001').split(',').map(x=>x.trim());
  if(!origins.includes(req.headers.origin))throw fail(403,'Origin not allowed');
  const b=await body(req);let r;
  if(path===base||path===base+'/edit'){
   if(!hasPermission(auth.user,'communication.create'))throw fail(403,'Permission denied');
   const title=typeof b.title==='string'?b.title.trim():'',note=typeof b.note==='string'?b.note:'',date=new Date(b.dueAt);
   if(!title||title.length>200||note.length>2000||!Number.isFinite(+date)||+date<=Date.now()||!['none','daily','weekly','monthly'].includes(b.repeat))throw fail(400,'ข้อมูลหรือเวลาไม่ถูกต้อง');
   if(path===base){
    if(!validId(b.peerId)||b.peerId===me)throw fail(400,'Invalid peer');
    r=await pool.query(`INSERT INTO communication.chat_reminders(id,owner_id,peer_id,title,note,due_at,repeat_rule) SELECT $1,$2,id,$4,$5,$6,$7 FROM auth.users WHERE id=$3 AND is_active AND is_verified RETURNING ${fields}`,[randomUUID(),me,b.peerId,title,note,date,b.repeat]);
   }else r=await pool.query(`UPDATE communication.chat_reminders SET title=$3,note=$4,due_at=$5,repeat_rule=$6 WHERE owner_id=$1 AND id=$2 AND completed_at IS NULL RETURNING ${fields}`,[me,b.id,title,note,date,b.repeat]);
  }else if(path===base+'/delete')r=await pool.query('DELETE FROM communication.chat_reminders WHERE owner_id=$1 AND id=$2 RETURNING id',[me,b.id]);
  else if(path===base+'/snooze'){
   if(![5,10,15,30].includes(b.minutes))throw fail(400,'Invalid snooze');
   r=await pool.query(`UPDATE communication.chat_reminders SET due_at=NOW()+$3::int*INTERVAL '1 minute' WHERE owner_id=$1 AND id=$2 AND completed_at IS NULL AND due_at=$4 RETURNING ${fields}`,[me,b.id,b.minutes,b.dueAt]);
  }else if(path===base+'/done'){
   r=await pool.query(`UPDATE communication.chat_reminders SET completed_at=CASE WHEN repeat_rule='none' THEN NOW() ELSE NULL END,due_at=CASE repeat_rule WHEN 'daily' THEN GREATEST(due_at+INTERVAL '1 day',NOW()+INTERVAL '1 day') WHEN 'weekly' THEN GREATEST(due_at+INTERVAL '1 week',NOW()+INTERVAL '1 week') WHEN 'monthly' THEN GREATEST(due_at+INTERVAL '1 month',NOW()+INTERVAL '1 month') ELSE due_at END WHERE owner_id=$1 AND id=$2 AND completed_at IS NULL AND due_at=$3 RETURNING ${fields}`,[me,b.id,b.dueAt]);
  }else throw fail(404,'Endpoint not found');
  if(!r.rowCount)throw fail(404,'ไม่พบรายการหรือรายการถูกเปลี่ยนแล้ว');
  send(200,{success:true,data:r.rows[0]});
 }catch(e){const status=e.status||(['42P01','42501'].includes(e.code)?503:e.code==='22P02'?400:500);send(status,{success:false,message:status===503?'Reminder database migration or permission required':status===500?'Reminder service unavailable':e.message});}return true;
};
