const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,

    auth: {
        user: process.env.EMAIL_USER,  //contains your sender email.
        pass: process.env.EMAIL_PASS    //contains your Gmail app password.
    }
});

// Check SMTP connection
transporter.verify((error, success) => {
    if (error) {
        console.error("SMTP CONNECTION FAILED:", error);
    } else {
        console.log("SMTP SERVER READY:", success);
    }
});

module.exports = transporter;
