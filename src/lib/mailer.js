const nodemailer = require("nodemailer");
const { config } = require("./config");
const logger = require("./logger");
const { buildEmail, buildSubject } = require("./emailTemplate");

let transport = null;

function getTransport() {
  if (!transport) {
    transport = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth:
        config.smtp.user && config.smtp.pass
          ? { user: config.smtp.user, pass: config.smtp.pass }
          : undefined
    });
  }

  return transport;
}

async function sendSummaryEmail({ to, cc = [], subject, body }) {
  if (to.length === 0) {
    return { sent: false, reason: "no recipients" };
  }

  if (!config.mail.enabled || config.dryRun) {
    logger.info("mail disabled, not sending", { to, cc, subject });

    return { sent: false, reason: "mail disabled" };
  }

  const info = await getTransport().sendMail({
    from: config.mail.from,
    to: to.join(", "),
    cc: cc.length > 0 ? cc.join(", ") : undefined,
    replyTo: config.mail.replyTo || undefined,
    subject,
    text: body.text,
    html: body.html
  });

  // parsed: To and Cc as nodemailer understood them, which is who the mail server
  // was asked to deliver to. An address it cannot read is missing here.
  return {
    sent: true,
    messageId: info.messageId,
    parsed: info.envelope?.to || [],
    accepted: info.accepted || [],
    rejected: info.rejected || []
  };
}

module.exports = { buildEmail, buildSubject, sendSummaryEmail };
