// src/utils/emailService.js
const nodemailer = require('nodemailer');

const createTransporter = () => {
  const user = process.env.EMAIL_USER || process.env.GMAIL_USER;
  const pass = process.env.EMAIL_PASS || process.env.GMAIL_PASS;

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user,
      pass,
    },
  });
};

/**
 * Send clean, direct notification email when owner assigns or updates a member's role
 */
const sendRoleUpdateEmail = async ({
  to,
  recipientName = 'Member',
  workspaceName = 'WorkSphere',
  newRole = 'Member',
  oldRole = null,
  assignedBy = 'Usman Ali',
  isInvite = false,
}) => {
  try {
    const transporter = createTransporter();
    const clientUrl = process.env.CLIENT_URL || 'https://work-sphere-frontend-nine.vercel.app';

    const subject = isInvite
      ? `WorkSphere: ${assignedBy} added you to ${workspaceName} as ${newRole}`
      : `WorkSphere: ${assignedBy} assigned you the ${newRole} role`;

    const actionLine = isInvite
      ? `${assignedBy} has added you to the "${workspaceName}" workspace with the "${newRole}" role.`
      : `${assignedBy} has updated your role in "${workspaceName}"${oldRole ? ` from ${oldRole}` : ''} to ${newRole}.`;

    const textContent = `Hi ${recipientName},

${actionLine}

Workspace: ${workspaceName}
Assigned Role: ${newRole}
Assigned By: ${assignedBy}

Open WorkSphere: ${clientUrl}

Regards,
${assignedBy}`;

    const htmlContent = `<div style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.6; color: #1e293b;">
  <p>Hi ${recipientName},</p>
  <p>${actionLine}</p>
  <p>
    <strong>Workspace:</strong> ${workspaceName}<br/>
    <strong>Assigned Role:</strong> ${newRole}<br/>
    <strong>Assigned By:</strong> ${assignedBy}
  </p>
  <p>Open WorkSphere: <a href="${clientUrl}">${clientUrl}</a></p>
  <p>Regards,<br/>${assignedBy}</p>
</div>`;

    if (!transporter) {
      return { simulated: true, to, subject };
    }

    const senderEmail = process.env.EMAIL_USER || process.env.GMAIL_USER;

    const info = await transporter.sendMail({
      from: senderEmail,
      to,
      replyTo: senderEmail,
      subject,
      text: textContent,
      html: htmlContent,
    });

    return info;
  } catch (error) {
    console.error(`[Email Service Error] Failed to send email to ${to}:`, error.message);
    return null;
  }
};

module.exports = {
  sendRoleUpdateEmail,
};
