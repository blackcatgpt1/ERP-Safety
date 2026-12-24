require("dotenv").config();

const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

async function sendTestMail() {
    try {
        const recipient = process.argv[2];

        if (!recipient) {
            throw new Error("กรุณาระบุอีเมลผู้รับ");
        }

        const { data, error } = await resend.emails.send({
            from: process.env.MAIL_FROM,
            to: [recipient],
            subject: "Safety ERP - Email Test",
            html: `
                <h2>Safety Mail</h2>
                <p>ทดสอบระบบส่งอีเมลจาก Safety ERP</p>
                <p>ส่งผ่าน Resend API</p>
            `
        });

        if (error) {
            console.error("Send failed:", error);
            process.exitCode = 1;
            return;
        }

        console.log("Email accepted:", data);

    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}

sendTestMail();