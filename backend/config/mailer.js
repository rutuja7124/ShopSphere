const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,        //	SMTP server address
  port: Number(process.env.SMTP_PORT),       //	SMTP server port
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: process.env.SMTP_USER,     
    pass: process.env.SMTP_PASS
  }
});

const sendEmail = async (to, subject, html) => {
  return transporter.sendMail({
    from: process.env.SMTP_USER,
    to,
    subject,
    html
  });
};

module.exports = sendEmail;