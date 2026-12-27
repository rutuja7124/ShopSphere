
require("dotenv").config();

const transporter = require("./config/email");

async function sendTestEmail() {
    try {
        console.log("Testing Gmail SMTP...");

        await transporter.verify();

        console.log("SMTP connection successful!");

        const info = await transporter.sendMail({
            from: `"AmazonClone" <${process.env.EMAIL_USER}>`,
            to: process.env.ADMIN_EMAIL,
            subject: "AmazonClone SMTP Test",
            text: "Congratulations! AmazonClone email notifications are working.",
            html: `
                <h2>Welcome to AmazonClone!</h2>
                <p>Your Gmail SMTP configuration is working successfully.</p>
            `
        });

        console.log("Test email sent successfully!");
        console.log("Message ID:", info.messageId);

    } catch (error) {
        console.error("Test email failed:", error);
    } finally {
        transporter.close();
    }
}

sendTestEmail();
