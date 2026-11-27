const nodemailer = require('nodemailer');

const createTransporter = () => {
  const user = process.env.EMAIL_USER || process.env.GMAIL_USER;
  const pass = process.env.EMAIL_PASS || process.env.GMAIL_PASS;
  if (!user || !pass) return null;
  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });
};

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
    const senderEmail = process.env.EMAIL_USER || process.env.GMAIL_USER;

    const subject = isInvite
      ? `You have been added to ${workspaceName} on WorkSphere`
      : `Your role in ${workspaceName} was updated to ${newRole} - WorkSphere`;

    const actionLine = isInvite
      ? `${assignedBy} has added you to the "${workspaceName}" workspace with the "${newRole}" role.`
      : `${assignedBy} has updated your role in "${workspaceName}"${oldRole ? ` from ${oldRole}` : ''} to ${newRole}.`;

    const textContent = `Hi ${recipientName},

${actionLine}

Workspace: ${workspaceName}
Your Role: ${newRole}
Updated by: ${assignedBy}

You can log in to WorkSphere here:
${clientUrl}

Regards,
The WorkSphere Team`;

    if (!transporter) {
      return { simulated: true, to, subject };
    }

    const info = await transporter.sendMail({
      from: `"WorkSphere" <${senderEmail}>`,
      to,
      subject,
      text: textContent,
    });

    return info;
  } catch (error) {
    console.error(`[Email] Failed to send to ${to}:`, error.message);
    return null;
  }
};

module.exports = { sendRoleUpdateEmail };
