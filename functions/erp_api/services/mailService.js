"use strict";

const { Resend } = require("resend");

async function sendMail({ to, cc, bcc, subject, body }) {
    const apiKey = process.env.RESEND_API_KEY;
    const sender = process.env.MAIL_FROM;

    if (!apiKey || !sender) {
        throw new Error("MAIL_CONFIGURATION_MISSING");
    }

    const resend = new Resend(apiKey);

    const payload = {
        from: sender,
        to,
        subject: subject || "(No subject)",
        text: body || " "
    };

    if (cc.length) payload.cc = cc;
    if (bcc.length) payload.bcc = bcc;

    const { data, error } = await resend.emails.send(payload);

    if (error || !data?.id) {
        throw new Error("MAIL_PROVIDER_ERROR");
    }

    return {
        id: data.id,
        sender
    };
}

module.exports = { sendMail };