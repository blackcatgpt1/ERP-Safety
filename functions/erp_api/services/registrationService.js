"use strict";

const pool = require("../config/postgres");

const { hashPassword, validatePassword } = require("../utils/password");

function createError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function validateRegistration(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw createError("VALIDATION_ERROR", "Invalid registration data");
  }

  const firstName = String(data.firstName || "").trim();
  const lastName = String(data.lastName || "").trim();
  const email = String(data.email || "")
    .trim()
    .toLowerCase();
  const username = String(data.username || "")
    .trim()
    .toLowerCase();

  const phone = String(data.phone || "").trim();
  const department = String(data.department || "").trim();
  const position = String(data.position || "").trim();

  if (!firstName || !lastName || !email || !username) {
    throw createError("VALIDATION_ERROR", "กรุณากรอกข้อมูลที่จำเป็นให้ครบ");
  }

  if (firstName.length > 100 || lastName.length > 100) {
    throw createError("VALIDATION_ERROR", "ชื่อและนามสกุลยาวเกินกำหนด");
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError("VALIDATION_ERROR", "รูปแบบ Email ไม่ถูกต้อง");
  }

  if (!/^[a-z0-9_.-]{3,64}$/.test(username)) {
    throw createError("VALIDATION_ERROR", "Username ต้องมี 3-64 ตัวอักษร");
  }

  if (phone.length > 30 || department.length > 120 || position.length > 120) {
    throw createError("VALIDATION_ERROR", "ข้อมูลมีความยาวเกินกำหนด");
  }

  try {
    validatePassword(data.password);
  } catch (error) {
    throw createError("VALIDATION_ERROR", error.message);
  }

  if (data.password !== data.confirmPassword) {
    throw createError("VALIDATION_ERROR", "รหัสผ่านไม่ตรงกัน");
  }

  return {
    firstName,
    lastName,
    email,
    username,
    phone: phone || null,
    department: department || null,
    position: position || null,
    password: data.password,
  };
}

async function register(data) {
  const user = validateRegistration(data);

  const passwordHash = await hashPassword(user.password);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const lockKeys = [
      `register-email:${user.email}`,
      `register-username:${user.username}`,
    ].sort();

    for (const key of lockKeys) {
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1)::bigint)", [
        key,
      ]);
    }

    const duplicate = await client.query(
      `
            SELECT id
            FROM auth.users
            WHERE LOWER(email) = $1
               OR LOWER(username) = $2
            LIMIT 1
        `,
      [user.email, user.username],
    );

    if (duplicate.rowCount > 0) {
      throw createError(
        "DUPLICATE_USER",
        "Email หรือ Username นี้ถูกใช้งานแล้ว",
      );
    }

    const userResult = await client.query(
      `
            INSERT INTO auth.users (
                staff_id,
                email,
                username,
                password_hash,
                first_name,
                last_name,
                is_active,
                is_verified,
                must_change_password,
                password_changed_at
            )
            VALUES (
    NULL, $1, $2, $3, $4, $5,
    TRUE, TRUE, FALSE, NOW()
)
            RETURNING
                id,
                email,
                username,
                first_name,
                last_name
        `,
      [user.email, user.username, passwordHash, user.firstName, user.lastName],
    );

    const newUser = userResult.rows[0];

    await client.query(
      `
    INSERT INTO auth.registration_requests (
        user_id,
        phone,
        department,
        position_title,
        status,
        reviewed_at
    )
    VALUES ($1, $2, $3, $4, 'approved', NOW())
`,
      [newUser.id, user.phone, user.department, user.position],
    );

    await client.query("COMMIT");

    return {
      id: newUser.id,
      email: newUser.email,
      username: newUser.username,
      firstName: newUser.first_name,
      lastName: newUser.last_name,
      status: "pending",
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    if (error.code === "23505") {
      throw createError(
        "DUPLICATE_USER",
        "Email หรือ Username นี้ถูกใช้งานแล้ว",
      );
    }

    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  register,
  validateRegistration,
};
