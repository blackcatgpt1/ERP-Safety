"use strict";

const crypto = require("node:crypto");

const pool = require("../config/postgres");

const {
    generateRegistrationOptions,
    verifyRegistrationResponse,
    generateAuthenticationOptions,
    verifyAuthenticationResponse,
    MetadataService,
} = require("@simplewebauthn/server");

const {
    decodeAttestationObject,
    convertCertBufferToPEM,
    validateCertificatePath,
} = require("@simplewebauthn/server/helpers");

const {
    generateSessionToken,
    hashSessionToken,
    getSessionExpiry,
} = require("../utils/session");

const {
    getWebAuthnConfig,
} = require("../config/webauthn");

// =========================================
// ERROR HANDLING
// =========================================

function fail(code, statusCode = 400) {
    const error = new Error(code);
    error.statusCode = statusCode;
    throw error;
}

// =========================================
// FIDO METADATA SERVICE
// =========================================

let metadataPromise;

async function initializeMetadata() {
    if (!metadataPromise) {
        metadataPromise = MetadataService.initialize({
            verificationMode: "strict",
        }).catch((error) => {
            metadataPromise = null;
            throw error;
        });
    }

    await metadataPromise;
}

// =========================================
// APPROVED HARDWARE MODELS
// =========================================

function getAllowedAAGUIDs() {
    return (process.env.WEBAUTHN_ALLOWED_AAGUIDS || "")
        .split(",")
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean);
}

async function verifyHardware(info) {
    const allowed = getAllowedAAGUIDs();

    if (!allowed.length) {
        fail("HARDWARE_POLICY_NOT_CONFIGURED", 503);
    }

    if (!allowed.includes(info.aaguid.toLowerCase())) {
        fail("SECURITY_KEY_MODEL_NOT_ALLOWED", 403);
    }

    if (
        !info.userVerified ||
        info.credentialDeviceType !== "singleDevice" ||
        info.credentialBackedUp
    ) {
        fail("HARDWARE_SECURITY_REQUIREMENTS_NOT_MET", 403);
    }

    // รุ่นแรกจะรองรับ Packed Attestation
    // ที่มีใบรับรองจากผู้ผลิตเท่านั้น

    if (info.fmt !== "packed") {
        fail("UNSUPPORTED_ATTESTATION_FORMAT", 403);
    }

    const attestation = decodeAttestationObject(
        info.attestationObject
    );

    const certificates = attestation
        .get("attStmt")
        ?.get("x5c");

    if (!certificates?.length) {
        fail("ATTESTATION_CERTIFICATE_REQUIRED", 403);
    }

    const metadata = await MetadataService.getStatement(
        info.aaguid
    );

    if (!metadata?.attestationRootCertificates?.length) {
        fail("TRUSTED_METADATA_REQUIRED", 403);
    }

    const hardwareProtection =
        metadata.keyProtection?.some((type) =>
            ["hardware", "secure_element"].includes(type)
        );

    if (!hardwareProtection) {
        fail("HARDWARE_KEY_PROTECTION_REQUIRED", 403);
    }

    const chain = certificates.map((certificate) =>
        convertCertBufferToPEM(certificate)
    );

    const roots = metadata.attestationRootCertificates.map(
        (certificate) =>
            convertCertBufferToPEM(
                Buffer.from(certificate, "base64")
            )
    );

    const trusted = await validateCertificatePath(
        chain,
        roots
    );

    if (!trusted) {
        fail("UNTRUSTED_HARDWARE_CERTIFICATE", 403);
    }
}

// =========================================
// GET WEBAUTHN USER
// =========================================

async function getWebAuthnUser(userId, rpID) {
    const handle = crypto
        .randomBytes(32)
        .toString("base64url");

    const result = await pool.query(`
        INSERT INTO auth.webauthn_users (
            user_id,
            rp_id,
            user_handle
        )
        VALUES ($1, $2, $3)

        ON CONFLICT (user_id, rp_id)
        DO UPDATE SET
            user_handle = auth.webauthn_users.user_handle

        RETURNING user_handle
    `, [userId, rpID, handle]);

    return result.rows[0].user_handle;
}

// =========================================
// CHALLENGE MANAGEMENT
// =========================================

async function saveChallenge(
    type,
    challenge,
    userId = null,
    sessionId = null
) {
    const { rpID, origin } = getWebAuthnConfig();

    const result = await pool.query(`
        INSERT INTO auth.webauthn_challenges (
            user_id,
            session_id,
            challenge,
            challenge_type,
            rp_id,
            origin
        )
        VALUES ($1, $2, $3, $4, $5, $6)

        RETURNING id
    `, [
        userId,
        sessionId,
        challenge,
        type,
        rpID,
        origin,
    ]);

    return result.rows[0].id;
}

async function consumeChallenge(
    challengeId,
    type,
    userId = null,
    sessionId = null
) {
    const { rpID, origin } = getWebAuthnConfig();

    const result = await pool.query(`
        UPDATE auth.webauthn_challenges

        SET consumed_at = NOW()

        WHERE id = $1
          AND challenge_type = $2
          AND user_id IS NOT DISTINCT FROM $3::bigint
          AND session_id IS NOT DISTINCT FROM $4::bigint
          AND rp_id = $5
          AND origin = $6
          AND consumed_at IS NULL
          AND expires_at > NOW()

        RETURNING challenge
    `, [
        challengeId,
        type,
        userId,
        sessionId,
        rpID,
        origin,
    ]);

    if (!result.rows.length) {
        fail("INVALID_OR_EXPIRED_CHALLENGE");
    }

    return result.rows[0].challenge;
}

// =========================================
// REGISTRATION OPTIONS
// =========================================

async function registrationOptions(user, sessionId) {
    const config = getWebAuthnConfig();

    if (!user?.id || !sessionId) {
        fail("AUTHENTICATION_REQUIRED", 401);
    }

    if (!getAllowedAAGUIDs().length) {
        fail("HARDWARE_POLICY_NOT_CONFIGURED", 503);
    }

    const userHandle = await getWebAuthnUser(
        user.id,
        config.rpID
    );

    const existing = await pool.query(`
        SELECT credential_id, transports
        FROM auth.passkeys
        WHERE user_id = $1 AND rp_id = $2
    `, [user.id, config.rpID]);

    const options = await generateRegistrationOptions({
        rpName: config.rpName,
        rpID: config.rpID,

        userID: Buffer.from(userHandle, "base64url"),
        userName: user.email || user.username,

        userDisplayName:
            [user.first_name, user.last_name]
                .filter(Boolean)
                .join(" ") ||
            user.email ||
            user.username,

        timeout: config.challengeTimeout,
        attestationType: "direct",

        excludeCredentials: existing.rows.map((key) => ({
            id: key.credential_id,
            transports: key.transports || [],
        })),

        authenticatorSelection: {
            authenticatorAttachment: "cross-platform",
            residentKey: "required",
            userVerification: "required",
        },
    });

    const challengeId = await saveChallenge(
        "registration",
        options.challenge,
        user.id,
        sessionId
    );

    return { challengeId, options };
}

// =========================================
// VERIFY REGISTRATION
// =========================================

async function registerSecurityKey(
    user,
    sessionId,
    challengeId,
    response,
    deviceName
) {
    if (!user?.id || !sessionId) {
        fail("AUTHENTICATION_REQUIRED", 401);
    }

    const config = getWebAuthnConfig();

    const challenge = await consumeChallenge(
        challengeId,
        "registration",
        user.id,
        sessionId
    );

    await initializeMetadata();

    const verification = await verifyRegistrationResponse({
        response,
        expectedChallenge: challenge,
        expectedOrigin: config.origin,
        expectedRPID: config.rpID,
        requireUserVerification: true,
    });

    if (!verification.verified) {
        fail("REGISTRATION_VERIFICATION_FAILED", 403);
    }

    const info = verification.registrationInfo;

    await verifyHardware(info);

    const credential = info.credential;

    const result = await pool.query(`
        INSERT INTO auth.passkeys (
            user_id,
            rp_id,
            credential_id,
            public_key,
            counter,
            device_name,
            device_type,
            transports,
            aaguid,
            attestation_format,
            hardware_verified,
            backed_up
        )

        SELECT
            $1, $2, $3, $4, $5,
            $6, $7, $8, $9, $10,
            TRUE, FALSE

        FROM auth.sessions s
        JOIN auth.users u ON u.id = s.user_id

        WHERE s.id = $11
          AND s.user_id = $1
          AND s.revoked_at IS NULL
          AND s.expires_at > NOW()
          AND u.is_active = TRUE
          AND u.is_verified = TRUE
          AND u.must_change_password = FALSE

        RETURNING id, device_name, created_at
    `, [
        user.id,
        config.rpID,
        credential.id,
        Buffer.from(credential.publicKey),
        credential.counter,
        String(deviceName || "Security Key").slice(0, 150),
        info.credentialDeviceType,
        credential.transports || [],
        info.aaguid,
        info.fmt,
        sessionId,
    ]);

    if (!result.rows.length) {
        fail("SESSION_INVALID", 401);
    }

    return result.rows[0];
}

// =========================================
// AUTHENTICATION OPTIONS
// =========================================

async function authenticationOptions() {
    const config = getWebAuthnConfig();

    const options = await generateAuthenticationOptions({
        rpID: config.rpID,
        timeout: config.challengeTimeout,
        userVerification: "required",
    });

    const challengeId = await saveChallenge(
        "authentication",
        options.challenge
    );

    return { challengeId, options };
}

// =========================================
// VERIFY LOGIN
// =========================================

async function authenticateSecurityKey(
    challengeId,
    response,
    metadata = {}
) {
    const config = getWebAuthnConfig();

    const challenge = await consumeChallenge(
        challengeId,
        "authentication"
    );

    await initializeMetadata();

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const result = await client.query(`
            SELECT
                p.*,
                w.user_handle,
                u.email

            FROM auth.passkeys p

            JOIN auth.webauthn_users w
              ON w.user_id = p.user_id
             AND w.rp_id = p.rp_id

            JOIN auth.users u
              ON u.id = p.user_id

            WHERE p.credential_id = $1
              AND p.rp_id = $2
              AND p.hardware_verified = TRUE
              AND p.is_active = TRUE
              AND p.revoked_at IS NULL
              AND u.is_active = TRUE
              AND u.is_verified = TRUE
              AND u.must_change_password = FALSE
              AND (
                  u.locked_until IS NULL
                  OR u.locked_until <= NOW()
              )

            FOR UPDATE OF p, u
        `, [response?.id, config.rpID]);

        const key = result.rows[0];

        if (!key) {
            fail("AUTHENTICATION_FAILED", 401);
        }

        if (
            response.response?.userHandle !== key.user_handle ||
            !getAllowedAAGUIDs().includes(
                String(key.aaguid).toLowerCase()
            )
        ) {
            fail("AUTHENTICATION_FAILED", 401);
        }

        const statement = await MetadataService.getStatement(
            key.aaguid
        );

        if (!statement) {
            fail("AUTHENTICATION_FAILED", 401);
        }

        const verification =
            await verifyAuthenticationResponse({
                response,
                expectedChallenge: challenge,
                expectedOrigin: config.origin,
                expectedRPID: config.rpID,

                credential: {
                    id: key.credential_id,
                    publicKey: new Uint8Array(key.public_key),
                    counter: Number(key.counter),
                    transports: key.transports || [],
                },

                requireUserVerification: true,
            });

        if (
            !verification.verified ||
            !verification.authenticationInfo.userVerified ||
            verification.authenticationInfo.credentialDeviceType
                !== "singleDevice" ||
            verification.authenticationInfo.credentialBackedUp
        ) {
            fail("AUTHENTICATION_FAILED", 401);
        }

        await client.query(`
            UPDATE auth.passkeys
            SET counter = $1,
                last_used_at = NOW()
            WHERE id = $2
        `, [
            verification.authenticationInfo.newCounter,
            key.id,
        ]);

        const token = generateSessionToken();
        const tokenHash = hashSessionToken(token);
        const expiresAt = getSessionExpiry();

        await client.query(`
            INSERT INTO auth.sessions (
                user_id,
                session_token_hash,
                ip_address,
                user_agent,
                expires_at
            )
            VALUES ($1, $2, $3, $4, $5)
        `, [
            key.user_id,
            tokenHash,
            metadata.ip || null,
            metadata.userAgent || null,
            expiresAt,
        ]);

        await client.query(`
            UPDATE auth.users

            SET last_login_at = NOW(),
                failed_login_attempts = 0,
                locked_until = NULL,
                updated_at = NOW()

            WHERE id = $1
        `, [key.user_id]);

        await client.query(`
            INSERT INTO auth.login_history (
                user_id,
                login_identifier,
                ip_address,
                user_agent,
                is_success,
                failure_reason
            )
            VALUES ($1, $2, $3, $4, TRUE, NULL)
        `, [
            key.user_id,
            key.email,
            metadata.ip || null,
            metadata.userAgent || null,
        ]);

        await client.query("COMMIT");

        return {
            success: true,
            token,
            expiresAt,
        };

    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;

    } finally {
        client.release();
    }
}

// =========================================
// LIST SECURITY KEYS
// =========================================

async function getSecurityKeys(userId) {
    const { rpID } = getWebAuthnConfig();

    const result = await pool.query(`
        SELECT
            id,
            device_name,
            device_type,
            transports,
            aaguid,
            hardware_verified,
            is_active,
            created_at,
            last_used_at,
            revoked_at

        FROM auth.passkeys

        WHERE user_id = $1 AND rp_id = $2

        ORDER BY created_at DESC
    `, [userId, rpID]);

    return result.rows;
}

module.exports = {
    registrationOptions,
    registerSecurityKey,
    authenticationOptions,
    authenticateSecurityKey,
    getSecurityKeys,
};