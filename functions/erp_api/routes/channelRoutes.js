"use strict";
const pool = require("../config/postgres");
const attachments = require("../services/directAttachmentService");
const { authenticateSession } = require("../middleware/sessionMiddleware");
const { hasPermission } = require("../middleware/permissionMiddleware");
const validId = (v) =>
  typeof v === "string" &&
  /^[1-9][0-9]{0,18}$/.test(v) &&
  BigInt(v) <= 9223372036854775807n;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const fail = (status, message) => Object.assign(new Error(message), { status });
function send(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(JSON.stringify(data));
}
async function body(req, maxBytes=32768) {
  if (
    String(req.headers["content-type"] || "")
      .split(";")[0]
      .trim()
      .toLowerCase() !== "application/json"
  )
    throw fail(415, "JSON required");
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    const b = Buffer.from(chunk);
    size += b.length;
    if (size > maxBytes) throw fail(413, "Request too large");
    chunks.push(b);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw fail(400, "Invalid JSON");
  }
}
const fields = `c.id::text AS id,c.name,c.description,c.scope,c.owner_id::text AS "ownerId",c.created_at AS "createdAt",
 (CASE WHEN c.scope='organization' THEN (SELECT COUNT(*) FROM auth.users WHERE is_active AND is_verified)
 ELSE (SELECT COUNT(*) FROM communication.channel_members cm JOIN auth.users u ON u.id=cm.user_id WHERE cm.channel_id=c.id AND u.is_active AND u.is_verified) END)::int AS "memberCount"`;
const access = `(c.scope='organization' OR EXISTS (SELECT 1 FROM communication.channel_members cm WHERE cm.channel_id=c.id AND cm.user_id=$1))`;
const msgFields = `m.id::text AS id,m.sender_id::text AS "senderId",m.body AS text,m.created_at AS "createdAt",COALESCE(NULLIF(TRIM(CONCAT_WS(' ',u.first_name,u.last_name)),''),u.username) AS "senderName"`;
const mediaFields=msgFields+`, CASE WHEN a.message_id IS NULL THEN NULL ELSE json_build_object('id',a.message_id::text,'name',a.file_name,'mime',a.mime_type,'size',a.size_bytes) END AS attachment`;
function createChannelRoutes(db = pool, authenticate = authenticateSession) {
  return async function channelRoutes(req, res, path) {
    if (!/^\/communication\/channels(?:\/|$)/.test(path)) return false;
    const match =
      /^\/communication\/channels\/([0-9]+)\/(messages|members|details|media|read|manage|file|files(?:\/[0-9]+)?)$/.exec(
        path,
      );
    const list = path === "/communication/channels";
    const unread = path === "/communication/channels/unread";
    try {
      if (
        !(unread && req.method === "GET") &&
        !(list && ["GET", "POST"].includes(req.method)) &&
        !(
          match &&
          ((req.method === "GET" && (["messages","members","details","files","media"].includes(match[2]) || match[2].startsWith("files/"))) ||
            (["messages", "read", "manage", "file"].includes(match[2]) &&
              req.method === "POST"))
        )
      ) {
        throw fail(404, "Channel endpoint not found");
      }
      const auth = await authenticate(req);
      if (!auth.success)
        throw fail(auth.statusCode || 401, "Authentication required");
      if (!hasPermission(auth.user, "communication.view") ||
          (req.method === "POST" && (list || ["messages","file"].includes(match?.[2])) && !hasPermission(auth.user, "communication.create"))) {
        throw fail(403, "Permission denied");
      }
      const me = String(auth.user.id);
      if (!validId(me)) throw fail(401, "Authentication required");
      const active = await db.query(
        "SELECT 1 FROM auth.users WHERE id=$1 AND is_active AND is_verified",
        [me],
      );
      if (!active.rowCount) throw fail(403, "Account unavailable");
      if (req.method === "POST") {
        const origins = (
          process.env.AUTH_ALLOWED_ORIGINS ||
          "http://127.0.0.1:3001,http://localhost:3001"
        )
          .split(",")
          .map((v) => v.trim());
        if (!origins.includes(req.headers.origin))
          throw fail(403, "Origin not allowed");
      }
      if (unread && req.method === "GET") {
        const result = await db.query(
          `
        SELECT
            c.id::text AS "channelId",
            c.name AS "channelName",
            COUNT(m.id)::int AS count,
            MAX(m.id)::text AS "latestId"

        FROM communication.channels c

        LEFT JOIN communication.channel_reads cr
            ON cr.channel_id = c.id
            AND cr.user_id = $1

        JOIN communication.channel_messages m
            ON m.channel_id = c.id

        WHERE ${access}

            AND m.sender_id <> $1

            AND m.id > COALESCE(
                cr.last_read_message_id, 0
            )

        GROUP BY c.id, c.name

        ORDER BY MAX(m.id) DESC
    `,
          [me],
        );

        const total = result.rows.reduce(
          (sum, row) => sum + Number(row.count),
          0,
        );

        send(res, 200, {
          success: true,
          data: result.rows,
          total,
        });

        return true;
      }
      if (list && req.method === "GET") {
        const result = await db.query(
          `SELECT ${fields} FROM communication.channels c WHERE ${access} ORDER BY LOWER(c.name),c.id`,
          [me],
        );
        send(res, 200, { success: true, data: result.rows });
        return true;
      }
      if (list) {
        const input = await body(req);
        const name = typeof input?.name === "string" ? input.name.trim() : "";
        const description =
          typeof input?.description === "string"
            ? input.description.trim()
            : "";
        const scope = input?.scope;
        const members = input?.members;
        if (
          !name ||
          [...name].length > 100 ||
          /[<>"|@#\x00-\x1f]/.test(name) ||
          [...description].length > 500 ||
          !["team", "organization"].includes(scope) ||
          !Array.isArray(members) ||
          members.length > 100 ||
          !members.every(validId)
        )
          throw fail(400, "Invalid channel name, scope or members");
        const ids = [...new Set(members.filter((id) => id !== me))];
        if (scope === "team" && !ids.length)
          throw fail(400, "Select at least one member");
        if (scope === "organization" && ids.length)
          throw fail(400, "Organization channels are open to all active users");
        const client = await db.connect();
        let created;
        try {
          await client.query("BEGIN");
          const eligible = await client.query(
            "SELECT id FROM auth.users WHERE id=ANY($1::bigint[]) AND is_active AND is_verified",
            [[me, ...ids]],
          );
          if (eligible.rowCount !== ids.length + 1)
            throw fail(400, "A selected member is unavailable");
          const inserted = await client.query(
            "INSERT INTO communication.channels(name,description,scope,owner_id) VALUES($1,$2,$3,$4) RETURNING id::text AS id",
            [name, description, scope, me],
          );
          const id = inserted.rows[0].id;
          await client.query(
            "INSERT INTO communication.channel_members(channel_id,user_id) SELECT $1,unnest($2::bigint[])",
            [id, [me, ...ids]],
          );
          created = (
            await client.query(
              `SELECT ${fields} FROM communication.channels c WHERE c.id=$1`,
              [id],
            )
          ).rows[0];
          await client.query("COMMIT");
        } catch (e) {
          await client.query("ROLLBACK");
          throw e;
        } finally {
          client.release();
        }
        send(res, 201, { success: true, data: created });
        return true;
      }
      const id = match[1];
      if (!validId(id)) throw fail(400, "Invalid channel identifier");
      const allowed = await db.query(
        `SELECT c.scope FROM communication.channels c WHERE c.id=$2 AND ${access}`,
        [me, id],
      );
      if (!allowed.rowCount) throw fail(404, "Channel unavailable");

      if (match[2] === "details") {
        const result = await db.query(
          `SELECT ${fields}, COALESCE(NULLIF(TRIM(CONCAT_WS(' ',o.first_name,o.last_name)),''),o.username) AS "ownerName"
           FROM communication.channels c LEFT JOIN auth.users o ON o.id=c.owner_id
           WHERE c.id=$2 AND ${access}`, [me,id]);
        if (!result.rowCount) throw fail(404, "Channel unavailable");
        const group = result.rows[0];
        send(res,200,{success:true,data:{...group,canEdit:group.ownerId===me && hasPermission(auth.user,"communication.edit")}});
        return true;
      }
      if (match[2] === "media") {
        const before = new URL(req.url,"http://localhost").searchParams.get("before");
        if (before !== null && !validId(before)) throw fail(400,"Invalid media cursor");
        const result = await db.query(
          `SELECT ${mediaFields} FROM communication.channel_messages m
           JOIN auth.users u ON u.id=m.sender_id
           JOIN communication.channels c ON c.id=m.channel_id
           LEFT JOIN communication.channel_attachments a ON a.message_id=m.id
           WHERE m.channel_id=$2 AND ${access}
             AND ($3::bigint IS NULL OR m.id < $3)
             AND (a.message_id IS NOT NULL OR m.body ~* 'https?://')
           ORDER BY m.id DESC LIMIT 51`, [me,id,before]);
        const rows = result.rows.slice(0,50);
        send(res,200,{success:true,data:{rows,nextCursor:result.rows.length>50 ? rows[49].id : null}});
        return true;
      }
      if (match[2] === "files") {
        const params = new URL(req.url,"http://localhost").searchParams;
        const before = params.get("before");
        const q = (params.get("q") || "").trim();
        const type = params.get("type") || "all";
        if ((before !== null && !validId(before)) || q.length > 200 || !["all","image","video","document"].includes(type))
          throw fail(400,"Invalid file filter");
        const result = await db.query(
          `SELECT m.id::text AS id,a.file_name AS name,a.mime_type AS mime,a.size_bytes AS size,
                  m.created_at AS "createdAt",COALESCE(NULLIF(TRIM(CONCAT_WS(' ',u.first_name,u.last_name)),''),u.username) AS "senderName"
           FROM communication.channel_attachments a JOIN communication.channel_messages m ON m.id=a.message_id
           JOIN communication.channels c ON c.id=m.channel_id LEFT JOIN auth.users u ON u.id=m.sender_id
           WHERE m.channel_id=$2 AND ${access}
             AND ($3::bigint IS NULL OR m.id < $3)
             AND ($4='' OR strpos(lower(a.file_name),lower($4))>0)
             AND ($5='all' OR ($5='image' AND a.mime_type LIKE 'image/%')
               OR ($5='video' AND a.mime_type LIKE 'video/%')
               OR ($5='document' AND a.mime_type NOT LIKE 'image/%' AND a.mime_type NOT LIKE 'video/%'))
           ORDER BY m.id DESC LIMIT 41`, [me,id,before,q,type]);
        const files=result.rows.slice(0,40);
        send(res,200,{success:true,data:{files,nextCursor:result.rows.length>40 ? files[39].id : null}});
        return true;
      }
      if(match[2].startsWith("files/")){
        const messageId=match[2].split("/")[1];
        if(!validId(messageId))throw fail(400,"Invalid file identifier");
        const result=await db.query(`SELECT a.file_name,a.mime_type,a.size_bytes,a.file_data FROM communication.channel_attachments a
          JOIN communication.channel_messages m ON m.id=a.message_id JOIN communication.channels c ON c.id=m.channel_id
          WHERE m.channel_id=$2 AND m.id=$3 AND ${access}`,[me,id,messageId]);
        if(!result.rowCount)throw fail(404,"File unavailable");
        attachments.sendAttachment(req,res,result.rows[0]);return true;
      }
      if(match[2]==="file"){
        const f=attachments.parseAttachment(await body(req,attachments.MAX_FILE_REQUEST));
        await db.query(`WITH new_message AS (
          INSERT INTO communication.channel_messages(channel_id,sender_id,body,client_id)
          SELECT c.id,$1,$3,$4 FROM communication.channels c WHERE c.id=$2 AND ${access}
          ON CONFLICT(channel_id,sender_id,client_id) DO NOTHING RETURNING id
          ) INSERT INTO communication.channel_attachments(message_id,file_name,mime_type,size_bytes,file_data)
          SELECT id,$5,$6,$7,$8 FROM new_message`,[me,id,f.text,f.clientId,f.name,f.mime,f.bytes.length,f.bytes]);
        const result=await db.query(`SELECT ${mediaFields} FROM communication.channel_messages m JOIN auth.users u ON u.id=m.sender_id
          JOIN communication.channels c ON c.id=m.channel_id JOIN communication.channel_attachments a ON a.message_id=m.id
          WHERE m.channel_id=$2 AND m.sender_id=$1 AND m.client_id=$3 AND m.body=$4 AND a.file_name=$5 AND a.file_data=$6 AND ${access}`,[me,id,f.clientId,f.text,f.name,f.bytes]);
        if(!result.rowCount)throw fail(409,"File not saved; please try again");
        send(res,200,{success:true,data:result.rows[0]});return true;
      }
      // ========================================
      // GROUP MANAGEMENT
      // ========================================

      if (match[2] === "manage") {
        if (req.method !== "POST") {
          throw fail(405, "Method not allowed");
        }

        const input = await body(req);
        const action = input?.action;
        if (action === "delete" && !hasPermission(auth.user, "communication.delete")) throw fail(403, "Permission denied");
        if (["add", "remove", "update", "restrict"].includes(action) && !hasPermission(auth.user, "communication.edit")) throw fail(403, "Permission denied");
        const userId = String(input?.userId || "");

        if (!["add", "remove", "delete", "update", "restrict"].includes(action)) {
          throw fail(400, "Invalid action");
        }

        const client = await db.connect();

        try {
          await client.query("BEGIN");

          // ตรวจสอบเจ้าของกลุ่ม
          const result = await client.query(
            `
            SELECT
                id,
                scope,
                owner_id::text AS "ownerId"
            FROM communication.channels
            WHERE id = $1
            FOR UPDATE
        `,
            [id],
          );

          const channel = result.rows[0];

          if (!channel) {
            throw fail(404, "Channel unavailable");
          }

          if (channel.ownerId !== me) {
            throw fail(403, "Only the group owner can manage this group");
          }

          // ลบกลุ่ม
          if (action === "restrict") {
            if (channel.scope === "organization") {
              // Preserve access for existing verified accounts before switching scope.
              await client.query(
                `INSERT INTO communication.channel_members(channel_id,user_id)
                 SELECT $1,id FROM auth.users WHERE is_active AND is_verified
                 ON CONFLICT (channel_id,user_id) DO NOTHING`, [id]);
              await client.query(
                `DELETE FROM communication.channel_members cm WHERE cm.channel_id=$1
                 AND NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id=cm.user_id AND u.is_active AND u.is_verified)`, [id]);
              await client.query("UPDATE communication.channels SET scope='team' WHERE id=$1",[id]);
            }
          }
          if (action === "update") {
            const name = typeof input.name === "string" ? input.name.trim() : "";
            const description = typeof input.description === "string" ? input.description.trim() : "";
            if (!name || [...name].length>100 || /[<>"|@#\x00-\x1f]/.test(name) || [...description].length>500)
              throw fail(400,"Invalid channel name or description");
            await client.query("UPDATE communication.channels SET name=$1, description=$2 WHERE id=$3",[name,description,id]);
          }
          if (action === "delete") {
            await client.query(
              `
                DELETE FROM communication.channel_reads
                WHERE channel_id = $1
            `,
              [id],
            );

            await client.query(
              `
                DELETE FROM communication.channel_messages
                WHERE channel_id = $1
            `,
              [id],
            );

            await client.query(
              `
                DELETE FROM communication.channel_members
                WHERE channel_id = $1
            `,
              [id],
            );

            await client.query(
              `
                DELETE FROM communication.channels
                WHERE id = $1
            `,
              [id],
            );
          }

          // เพิ่มหรือถอดสมาชิก
          if (action === "add" || action === "remove") {
            if (channel.scope !== "team") {
              throw fail(
                400,
                "Organization members cannot be managed individually",
              );
            }

            if (!validId(userId)) {
              throw fail(400, "Invalid user identifier");
            }

            if (action === "add") {
              const user = await client.query(
                `
                    SELECT id
                    FROM auth.users
                    WHERE id = $1
                      AND is_active
                      AND is_verified
                `,
                [userId],
              );

              if (!user.rowCount) {
                throw fail(404, "User unavailable");
              }

              const inserted = await client.query(
                `
                    INSERT INTO communication.channel_members (
                        channel_id,
                        user_id
                    )
                    VALUES ($1, $2)
                    ON CONFLICT DO NOTHING
                    RETURNING user_id
                `,
                [id, userId],
              );

              // ไม่ให้ข้อความเก่าทั้งหมดขึ้นเป็น Unread
              if (inserted.rowCount) {
                await client.query(
                  `
                        INSERT INTO communication.channel_reads (
                            channel_id,
                            user_id,
                            last_read_message_id
                        )
                        SELECT
                            $1,
                            $2,
                            COALESCE(MAX(id), 0)
                        FROM communication.channel_messages
                        WHERE channel_id = $1
                        ON CONFLICT (channel_id, user_id)
                        DO UPDATE SET
                            last_read_message_id =
                                EXCLUDED.last_read_message_id,
                            updated_at = NOW()
                    `,
                  [id, userId],
                );
              }
            }

            if (action === "remove") {
              if (userId === channel.ownerId) {
                throw fail(400, "Cannot remove the group owner");
              }

              await client.query(
                `
                    DELETE FROM communication.channel_reads
                    WHERE channel_id = $1
                      AND user_id = $2
                `,
                [id, userId],
              );

              await client.query(
                `
                    DELETE FROM communication.channel_members
                    WHERE channel_id = $1
                      AND user_id = $2
                `,
                [id, userId],
              );
            }
          }

          await client.query("COMMIT");

          send(res, 200, {
            success: true,
            data: { action },
          });

          return true;
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        } finally {
          client.release();
        }
      }
      // Mark group messages as read
      if (match[2] === "read" && req.method === "POST") {
        const input = await body(req);
        const messageId = String(input?.messageId || "");

        if (!validId(messageId)) {
          throw fail(400, "Invalid message identifier");
        }

        const result = await db.query(
          `
        INSERT INTO communication.channel_reads (
            channel_id,
            user_id,
            last_read_message_id,
            updated_at
        )
        SELECT
            $2,
            $1,
            m.id,
            NOW()
        FROM communication.channel_messages m JOIN communication.channels c ON c.id=m.channel_id
        WHERE m.channel_id = $2
          AND m.id = $3 AND ${access}

        ON CONFLICT (channel_id, user_id)
        DO UPDATE SET
            last_read_message_id = GREATEST(
                communication.channel_reads.last_read_message_id,
                EXCLUDED.last_read_message_id
            ),
            updated_at = NOW()

        RETURNING last_read_message_id::text AS "lastReadId"
    `,
          [me, id, messageId],
        );

        if (!result.rowCount) {
          throw fail(404, "Message unavailable");
        }

        send(res, 200, {
          success: true,
          data: result.rows[0],
        });

        return true;
      }
      if (match[2] === "members") {
        const result = await db.query(
          `SELECT u.id::text AS id,u.username,COALESCE(NULLIF(TRIM(CONCAT_WS(' ',u.first_name,u.last_name)),''),u.username) AS name
              FROM auth.users u JOIN communication.channels c ON c.id=$2 WHERE ${access} AND u.is_active AND u.is_verified AND (c.scope='organization' OR EXISTS (SELECT 1 FROM communication.channel_members cm WHERE cm.channel_id=c.id AND cm.user_id=u.id)) ORDER BY name,u.id LIMIT 500`,
          [me,id],
        );
        send(res, 200, { success: true, data: result.rows });
        return true;
      }
      if (req.method === "GET") {
        const result = await db.query(
          `SELECT * FROM (SELECT ${mediaFields} FROM communication.channel_messages m JOIN auth.users u ON u.id=m.sender_id LEFT JOIN communication.channel_attachments a ON a.message_id=m.id JOIN communication.channels c ON c.id=m.channel_id WHERE m.channel_id=$2 AND ${access} ORDER BY m.id DESC LIMIT 100) t ORDER BY id::bigint`,
          [me,id],
        );
        send(res, 200, { success: true, data: result.rows });
        return true;
      }
      const input = await body(req),
        message = typeof input?.text === "string" ? input.text.trim() : "",
        clientId = input?.clientId;
      if (
        !message ||
        [...message].length > 4000 ||
        typeof clientId !== "string" ||
        !uuid.test(clientId)
      )
        throw fail(400, "Invalid message");
      await db.query(
        `INSERT INTO communication.channel_messages(channel_id,sender_id,body,client_id) SELECT c.id,$1,$3,$4 FROM communication.channels c WHERE c.id=$2 AND ${access} ON CONFLICT(channel_id,sender_id,client_id) DO NOTHING`,
        [me, id, message, clientId],
      );
      const result = await db.query(
        `SELECT ${msgFields} FROM communication.channel_messages m JOIN auth.users u ON u.id=m.sender_id JOIN communication.channels c ON c.id=m.channel_id WHERE m.channel_id=$2 AND m.sender_id=$1 AND m.client_id=$3 AND m.body=$4 AND ${access}`,
        [me, id, clientId, message],
      );
      if (!result.rowCount) throw fail(409, "Message not saved");
      send(res, 200, { success: true, data: result.rows[0] });
      return true;
    } catch (e) {
      const status =
        e.status || (["42P01", "3F000"].includes(e.code) ? 503 : 500);
      if (status >= 500) console.error("Channels API:", e.code || e.name);
      send(res, status, {
        success: false,
        message:
          status === 503
            ? "Channel database migration required"
            : status >= 500
              ? "Unable to process channel request"
              : e.message,
      });
      return true;
    }
  };
}
module.exports = createChannelRoutes();
module.exports.createChannelRoutes = createChannelRoutes;
