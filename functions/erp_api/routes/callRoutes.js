"use strict";
const pool=require("../config/postgres");
const {authenticateSession}=require("../middleware/sessionMiddleware");
const {hasPermission}=require("../middleware/permissionMiddleware");
const {createHmac}=require("node:crypto");
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const userId=v=>typeof v==="string"&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=9223372036854775807n;
const fail=(status,message)=>Object.assign(new Error(message),{status});
function send(res,status,data){res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(JSON.stringify(data));}
async function body(req){
 if(String(req.headers["content-type"]||"").split(";")[0].trim().toLowerCase()!=="application/json")throw fail(415,"JSON required");
 let size=0;const chunks=[];
 for await(const c of req){const b=Buffer.from(c);size+=b.length;if(size>100000)throw fail(413,"Request too large");chunks.push(b);}
 try{return JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{throw fail(400,"Invalid JSON");}
}
function sdp(v){return typeof v==="string"&&v.startsWith("v=0")&&Buffer.byteLength(v)<=65536;}
function iceConfig(me){
 const stun=(process.env.CALL_STUN_URLS||"stun:stun.l.google.com:19302").split(",").map(s=>s.trim()).filter(s=>/^stuns?:/.test(s));
 const turn=(process.env.CALL_TURN_URLS||"").split(",").map(s=>s.trim()).filter(s=>/^turns?:/.test(s));
 const iceServers=stun.length?[{urls:stun}]:[];
 if(turn.length&&process.env.CALL_TURN_SECRET){
  const username=Math.floor(Date.now()/1000+28800)+":"+me;
  const credential=createHmac("sha1",process.env.CALL_TURN_SECRET).update(username).digest("base64");
  iceServers.push({urls:turn,username,credential});
 }
 return {iceServers,hasTurn:iceServers.some(s=>s.credential)};
}
const expireSql=`UPDATE communication.direct_calls SET status=CASE WHEN status='ringing' THEN 'missed' ELSE 'ended' END,
 ended_at=NOW(),offer=NULL,answer=NULL
 WHERE (caller_id=ANY($1::bigint[]) OR callee_id=ANY($1::bigint[]))
 AND ((status='ringing' AND (created_at<NOW()-INTERVAL '75 seconds' OR caller_seen<NOW()-INTERVAL '50 seconds'))
 OR (status='accepted' AND (caller_seen<NOW()-INTERVAL '50 seconds' OR callee_seen<NOW()-INTERVAL '50 seconds')))`;
const activeSql=`status IN ('ringing','accepted')`;
const fields=`c.id::text AS id,c.kind,c.status,c.caller_id::text AS "callerId",c.callee_id::text AS "calleeId",
 COALESCE(NULLIF(TRIM(CONCAT_WS(' ',a.first_name,a.last_name)),''),a.username) AS "callerName",
 COALESCE(NULLIF(TRIM(CONCAT_WS(' ',b.first_name,b.last_name)),''),b.username) AS "calleeName",
 CASE WHEN c.callee_id=$1 AND c.status='ringing' THEN c.offer END AS offer,
 CASE WHEN c.caller_id=$1 AND c.status='accepted' THEN c.answer END AS answer`;
const deviceAccess=`((c.caller_id=$1 AND c.caller_device=$2) OR (c.callee_id=$1 AND (c.callee_device=$2 OR c.callee_device IS NULL)))`;
function createCallRoutes(db=pool,authSession=authenticateSession){
 return async function callRoutes(req,res,path){
  if(!/^\/communication\/calls(?:\/|$)/.test(path))return false;
  try{
   const history=/^\/communication\/calls\/history\/([0-9]+)$/.exec(path);
   const action=history?"history":path.split("/").at(-1);
   if(history ? req.method!=="GET" : (req.method!=="POST"||!["config","invite","poll","accept","decline","end"].includes(action)||path!=="/communication/calls/"+action))throw fail(404,"Call endpoint not found");
   const auth=await authSession(req);
   if(!auth.success)throw fail(auth.statusCode||401,"Authentication required");
   if(!hasPermission(auth.user,"communication.view")||(action==="invite"&&!hasPermission(auth.user,"communication.create")))throw fail(403,"Permission denied");
   const me=String(auth.user.id);
   if(!userId(me))throw fail(401,"Authentication required");
   const origins=(process.env.AUTH_ALLOWED_ORIGINS||"http://127.0.0.1:3001,http://localhost:3001").split(",").map(v=>v.trim());
   if(!history&&!origins.includes(req.headers.origin))throw fail(403,"Origin not allowed");
   if(!(await db.query("SELECT 1 FROM auth.users WHERE id=$1 AND is_active AND is_verified",[me])).rowCount)throw fail(403,"Account unavailable");
   if(history){
    const peer=history[1];
    if(!userId(peer)||peer===me)throw fail(400,"Invalid recipient");
    const result=await db.query(`SELECT id::text AS id,kind,status,caller_id::text AS "callerId",
      callee_id::text AS "calleeId",created_at AS "createdAt",accepted_at AS "acceptedAt",ended_at AS "endedAt",
      CASE WHEN accepted_at IS NOT NULL THEN GREATEST(0,FLOOR(EXTRACT(EPOCH FROM (ended_at-accepted_at))))::bigint END AS "durationSeconds"
      FROM communication.direct_calls
      WHERE ((caller_id=$1 AND callee_id=$2) OR (caller_id=$2 AND callee_id=$1))
        AND status IN ('ended','declined','missed') AND ended_at IS NOT NULL
      ORDER BY ended_at DESC,id DESC LIMIT 100`,[me,peer]);
    send(res,200,{success:true,data:result.rows});return true;
   }
   const input=await body(req);
   const device=input?.device, id=input?.id;
   if(!uuid.test(device||""))throw fail(400,"Invalid device");
   if(action==="config"){send(res,200,{success:true,data:iceConfig(me)});return true;}
   if(action==="invite"){
    const peer=input.peerId;
    if(!userId(peer)||peer===me||!uuid.test(id||"")||!["voice","video"].includes(input.kind)||!sdp(input.offer))throw fail(400,"Invalid call");
    const client=await db.connect();
    try{
     await client.query("BEGIN");
     for(const uid of [me,peer].sort((a,b)=>BigInt(a)<BigInt(b)?-1:1))
       await client.query("SELECT pg_advisory_xact_lock(hashtextextended('safety-call:'||$1::text,0))",[uid]);
     if(!(await client.query("SELECT 1 FROM auth.users WHERE id=$1 AND is_active AND is_verified",[peer])).rowCount)throw fail(404,"Recipient unavailable");
     await client.query(expireSql,[[me,peer]]);
     // A retry with the same UUID is safe and will not start another call.
     const duplicate=await client.query("SELECT 1 FROM communication.direct_calls WHERE id=$1 AND caller_id=$2 AND callee_id=$3 AND caller_device=$4 AND status='ringing'",[id,me,peer,device]);
     if(!duplicate.rowCount){
      const busy=await client.query(`SELECT 1 FROM communication.direct_calls WHERE ${activeSql} AND (caller_id=ANY($1::bigint[]) OR callee_id=ANY($1::bigint[])) LIMIT 1`,[[me,peer]]);
      if(busy.rowCount)throw fail(409,"ผู้ใช้อยู่ระหว่างการโทร");
      const limit=await client.query("SELECT COUNT(*)::int AS count FROM communication.direct_calls WHERE caller_id=$1 AND created_at>NOW()-INTERVAL '1 minute'",[me]);
      if(limit.rows[0].count>=6)throw fail(429,"โทรถี่เกินไป กรุณารอสักครู่");
      await client.query("INSERT INTO communication.direct_calls(id,caller_id,callee_id,caller_device,kind,offer) VALUES($1,$2,$3,$4,$5,$6)",[id,me,peer,device,input.kind,input.offer]);
     }
     await client.query("COMMIT");
    }catch(e){await client.query("ROLLBACK");throw e;}finally{client.release();}
    send(res,201,{success:true,data:{id}});return true;
   }
   if(action==="poll"){
    if(id!=null&&!uuid.test(id))throw fail(400,"Invalid call identifier");
    await db.query(expireSql,[[me]]);
    await db.query(`UPDATE communication.direct_calls SET
     caller_seen=CASE WHEN caller_id=$1 AND caller_device=$2 THEN NOW() ELSE caller_seen END,
     callee_seen=CASE WHEN callee_id=$1 AND callee_device=$2 THEN NOW() ELSE callee_seen END
     WHERE ${activeSql} AND ((caller_id=$1 AND caller_device=$2) OR (callee_id=$1 AND callee_device=$2))
     AND (caller_seen<NOW()-INTERVAL '4 seconds' OR callee_seen<NOW()-INTERVAL '4 seconds')`,[me,device]);
    const r=await db.query(`SELECT ${fields} FROM communication.direct_calls c JOIN auth.users a ON a.id=c.caller_id JOIN auth.users b ON b.id=c.callee_id
      WHERE ${deviceAccess} AND (($3::uuid IS NOT NULL AND c.id=$3) OR ($3::uuid IS NULL AND c.callee_id=$1 AND c.status='ringing'))
      ORDER BY c.created_at DESC LIMIT 1`,[me,device,id||null]);
    send(res,200,{success:true,data:r.rows[0]||null});return true;
   }
   if(!uuid.test(id||""))throw fail(400,"Invalid call identifier");
   await db.query(expireSql,[[me]]);
   let r;
   if(action==="accept"){
    if(!sdp(input.answer))throw fail(400,"Invalid answer");
    r=await db.query(`UPDATE communication.direct_calls SET status='accepted',answer=$4,accepted_at=NOW(),callee_seen=NOW(),callee_device=$3
     WHERE id=$1 AND callee_id=$2 AND status='ringing' RETURNING id`,[id,me,device,input.answer]);
   }else if(action==="decline"){
    r=await db.query(`UPDATE communication.direct_calls SET status='declined',ended_at=NOW(),offer=NULL,answer=NULL,callee_device=$3
     WHERE id=$1 AND callee_id=$2 AND status='ringing' RETURNING id`,[id,me,device]);
   }else{
    r=await db.query(`UPDATE communication.direct_calls SET status='ended',ended_at=NOW(),offer=NULL,answer=NULL
      WHERE id=$1 AND ${activeSql} AND ((caller_id=$2 AND caller_device=$3) OR (callee_id=$2 AND callee_device=$3)) RETURNING id`,[id,me,device]);
   }
   if(!r.rowCount)throw fail(409,"สายนี้ไม่สามารถดำเนินการได้แล้ว");
   send(res,200,{success:true,data:{id}});return true;
  }catch(e){
   const status=e.status||(e.code==="42P01"||e.code==="3F000"?503:e.code==="23505"?409:500);
   if(status>=500)console.error("Call API:",e.code||e.name);
   send(res,status,{success:false,message:status===503?"Call database migration required":status>=500?"Call service unavailable":e.message||"Call request failed"});return true;
  }
 };
}
module.exports=createCallRoutes();
module.exports.createCallRoutes=createCallRoutes;
