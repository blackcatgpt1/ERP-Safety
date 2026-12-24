"use strict";
const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_FILE_REQUEST = 6 * 1024 * 1024;
const imageTypes = { jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",gif:"image/gif",webp:"image/webp" };
const videoTypes = {webm:"video/webm",mp4:"video/mp4"};
const audioTypes = {weba:"audio/webm",m4a:"audio/mp4"};
const documentTypes = new Set(["pdf","doc","docx","xls","xlsx","ppt","pptx","txt","csv","zip","7z"]);
const attachmentFields = `CASE WHEN a.message_id IS NULL THEN NULL ELSE json_build_object(
 'id',a.message_id::text,'name',a.file_name,'mime',a.mime_type,'size',a.size_bytes) END AS attachment`;
const joinedMessageFields = `m.id::text AS id,m.sender_id::text AS "senderId",m.recipient_id::text AS "recipientId",
 m.body AS text,m.created_at AS "createdAt",${attachmentFields}`;
function invalid(message) { throw Object.assign(new Error(message),{status:400}); }
function detectImage(bytes, ext) {
    if (ext==="png") return bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    if (ext==="jpg"||ext==="jpeg") return bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
    if (ext==="gif") return ["GIF87a","GIF89a"].includes(bytes.subarray(0,6).toString("ascii"));
    if (ext==="webp") return bytes.length>=12&&bytes.subarray(0,4).toString("ascii")==="RIFF"&&bytes.subarray(8,12).toString("ascii")==="WEBP";
    return false;
}
function parseAttachment(body) {
    const name = typeof body?.name === "string" ? body.name.normalize("NFC").trim() : "";
    if (!name || [...name].length>200 || /[\u0000-\u001f\u007f/\\]/.test(name)) invalid("Invalid file name");
    const ext = name.split(".").pop()?.toLowerCase();
    if (!imageTypes[ext] && !videoTypes[ext] && !audioTypes[ext] && !documentTypes.has(ext)) invalid("Unsupported file type");
    const encoded = body?.base64;
    if (typeof encoded !== "string" || !encoded || encoded.length>Math.ceil(MAX_FILE_BYTES/3)*4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length%4!==0) invalid("Invalid file data or file exceeds 4 MB");
    const bytes=Buffer.from(encoded,"base64");
    if (!bytes.length || bytes.length>MAX_FILE_BYTES || bytes.toString("base64")!==encoded) invalid("Invalid file data or file exceeds 4 MB");
    const mime=imageTypes[ext]||videoTypes[ext]||audioTypes[ext]||"application/octet-stream";
    if (videoTypes[ext] && !(ext==="webm" ? bytes.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])) : bytes.length>=12 && bytes.subarray(4,8).toString("ascii")==="ftyp")) invalid("Invalid video file");
    if (audioTypes[ext] && !(ext==="weba" ? bytes.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])) : bytes.length>=12 && bytes.subarray(4,8).toString("ascii")==="ftyp")) invalid("Invalid audio file");
    if (imageTypes[ext] && !detectImage(bytes,ext)) invalid("Invalid image file");
    const clientId=body?.clientId;
    if(typeof clientId!=="string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(clientId)) invalid("Invalid message identifier");
    const caption=typeof body?.text==="string"?body.text.trim():"";
    if([...caption].length>4000) invalid("Caption is too long");
    return {name,mime,bytes,clientId,text:caption||("[File] "+name)};
}
async function saveAttachment(db,me,peer,body) {
    const f=parseAttachment(body);
    const result=await db.query(`
        WITH new_message AS (
            INSERT INTO communication.direct_messages(sender_id,recipient_id,body,client_id)
            SELECT $1,id,$3,$4 FROM auth.users WHERE id=$2 AND is_active=TRUE AND is_verified=TRUE
            ON CONFLICT (sender_id,client_id) DO NOTHING
            RETURNING *
        ), new_attachment AS (
            INSERT INTO communication.direct_attachments(message_id,file_name,mime_type,size_bytes,file_data)
            SELECT id,$5,$6,$7,$8 FROM new_message RETURNING message_id,file_name,mime_type,size_bytes
        )
        SELECT ${joinedMessageFields} FROM new_message m JOIN new_attachment a ON a.message_id=m.id
    `,[me,peer,f.text,f.clientId,f.name,f.mime,f.bytes.length,f.bytes]);
    if(result.rowCount) return {code:201,item:result.rows[0]};
    const existing=await db.query(`SELECT ${joinedMessageFields}
        FROM communication.direct_messages m JOIN communication.direct_attachments a ON a.message_id=m.id
        WHERE m.sender_id=$1 AND m.recipient_id=$2 AND m.client_id=$3 AND m.body=$4 AND a.file_name=$5 AND a.file_data=$6`,
        [me,peer,f.clientId,f.text,f.name,f.bytes]);
    return existing.rowCount ? {code:200,item:existing.rows[0]} : {code:409};
}
async function loadAttachment(db,me,id) {
    const result=await db.query(`SELECT a.file_name,a.mime_type,a.size_bytes,a.file_data
        FROM communication.direct_attachments a JOIN communication.direct_messages m ON m.id=a.message_id
        WHERE a.message_id=$1 AND (m.sender_id=$2 OR m.recipient_id=$2)`,[id,me]);
    return result.rows[0]||null;
}
function sendAttachment(req,res,file) {
    const download=new URL(req.url,"http://localhost").searchParams.has("download");
    const inline=!download&&[...Object.values(imageTypes),...Object.values(videoTypes),...Object.values(audioTypes)].includes(file.mime_type);
    const encoded=encodeURIComponent(file.file_name).replace(/['()*]/g,c=>"%"+c.charCodeAt(0).toString(16).toUpperCase());
    let data=file.file_data, status=200;
    const headers={};
    if(inline && [...Object.values(videoTypes),...Object.values(audioTypes)].includes(file.mime_type)){
        headers["Accept-Ranges"]="bytes";
        const range=req.headers.range;
        if(range){
            const m=/^bytes=(\d*)-(\d*)$/.exec(range);
            let start=m?.[1]?Number(m[1]):Math.max(0,data.length-Number(m?.[2]));
            let end=m?.[1]&&m[2]?Math.min(Number(m[2]),data.length-1):data.length-1;
            if(!m||(!m[1]&&!m[2])||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end||start>=data.length){
                res.writeHead(416,{"Content-Range":"bytes */"+data.length});res.end();return;
            }
            headers["Content-Range"]="bytes "+start+"-"+end+"/"+data.length;
            data=data.subarray(start,end+1);status=206;
        }
    }
    res.writeHead(status,{
        ...headers,
        "Content-Type":inline?file.mime_type:"application/octet-stream",
        "Content-Length":data.length,
        "Content-Disposition":(inline?"inline":"attachment")+"; filename=\"download\"; filename*=UTF-8''"+encoded,
        "Cache-Control":"private, no-store",
        "X-Content-Type-Options":"nosniff",
        "Content-Security-Policy":"sandbox; default-src 'none'",
        "Cross-Origin-Resource-Policy":"same-origin"
    });
    res.end(data);
}
module.exports={MAX_FILE_BYTES,MAX_FILE_REQUEST,joinedMessageFields,parseAttachment,saveAttachment,loadAttachment,sendAttachment};
