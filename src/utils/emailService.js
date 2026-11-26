// src/utils/emailService.js
const nodemailer = require('nodemailer');

// Configure mail transporter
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
 * Send email when an owner assigns or updates a role for a member
 */
const sendRoleUpdateEmail = async ({
  to,
  recipientName = 'Member',
  workspaceName = 'WorkSphere',
  newRole = 'Member',
  oldRole = null,
  assignedBy = 'Workspace Owner',
  isInvite = false,
}) => {
  try {
    const transporter = createTransporter();
    const clientUrl = process.env.CLIENT_URL || 'https://work-sphere-frontend-nine.vercel.app';

    const subject = isInvite
      ? `You have been added to ${workspaceName} as ${newRole} - WorkSphere`
      : `Your role in ${workspaceName} was updated to ${newRole} - WorkSphere`;

    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; padding: 40px 20px; color: #1e293b;">
        <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
          
          <!-- Header Banner -->
          <div style="background: linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #7c3aed 100%); padding: 32px 30px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">WorkSphere</h1>
            <p style="color: #e0e7ff; margin: 6px 0 0 0; font-size: 13px;">Project & Team Workspace Platform</p>
          </div>

          <!-- Body Content -->
          <div style="padding: 32px 30px;">
            <h2 style="font-size: 18px; color: #0f172a; margin: 0 0 14px 0; font-weight: 600;">
              Hello ${recipientName},
            </h2>
            <p style="font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 20px 0;">
              ${
                isInvite
                  ? `<strong>${assignedBy}</strong> has added you to the workspace <strong>"${workspaceName}"</strong>.`
                  : `<strong>${assignedBy}</strong> has updated your membership role in the workspace <strong>"${workspaceName}"</strong>.`
              }
            </p>

            <!-- Role Badge Box -->
            <div style="background-color: #f1f5f9; border-radius: 12px; padding: 20px; margin-bottom: 24px; border: 1px solid #e2e8f0;">
              <table style="width: 100%; font-size: 13px;">
                <tr>
                  <td style="color: #64748b; padding: 6px 0; width: 40%;">Workspace:</td>
                  <td style="color: #0f172a; font-weight: 600; padding: 6px 0;">${workspaceName}</td>
                </tr>
                <tr>
                  <td style="color: #64748b; padding: 6px 0;">Assigned Role:</td>
                  <td style="color: #4f46e5; font-weight: 700; padding: 6px 0;">
                    <span style="background: #e0e7ff; color: #4338ca; padding: 3px 10px; border-radius: 6px; display: inline-block;">
                      ${newRole}
                    </span>
                  </td>
                </tr>
                ${
                  oldRole && oldRole !== newRole
                    ? `<tr>
                        <td style="color: #64748b; padding: 6px 0;">Previous Role:</td>
                        <td style="color: #94a3b8; padding: 6px 0; text-decoration: line-through;">${oldRole}</td>
                      </tr>`
                    : ''
                }
                <tr>
                  <td style="color: #64748b; padding: 6px 0;">Assigned By:</td>
                  <td style="color: #334155; font-weight: 500; padding: 6px 0;">${assignedBy}</td>
                </tr>
              </table>
            </div>

            <p style="font-size: 13px; line-height: 1.5; color: #64748b; margin: 0 0 24px 0;">
              You can now access the projects, tasks, and team resources corresponding to your <strong>${newRole}</strong> permissions.
            </p>

            <!-- Action Button -->
            <div style="text-align: center; margin: 28px 0 10px 0;">
              <a href="${clientUrl}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%); color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 32px; border-radius: 10px; box-shadow: 0 2px 4px rgba(79, 70, 229, 0.25);">
                Open WorkSphere
              </a>
            </div>
          </div>

          <!-- Footer -->
          <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 30px; text-align: center;">
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
              This notification was automatically sent to <strong>${to}</strong> regarding your WorkSphere account.
            </p>
          </div>
        </div>
      </div>
    `;

    const textContent = `WorkSphere Notification:
Hello ${recipientName},

${
  isInvite
    ? `${assignedBy} has added you to the workspace "${workspaceName}" as ${newRole}.`
    : `${assignedBy} has updated your role in workspace "${workspaceName}" from ${oldRole || 'Member'} to ${newRole}.`
}

Workspace: ${workspaceName}
Assigned Role: ${newRole}
Assigned By: ${assignedBy}

Open WorkSphere: ${clientUrl}

---
This notification was sent regarding your WorkSphere account.
WorkSphere Platform: ${clientUrl}`;

    if (!transporter) {
      console.log(`[Email Service Simulation] Mail to: ${to} | Subject: "${subject}" | (Add EMAIL_USER & EMAIL_PASS in Vercel to send via Gmail SMTP)`);
      return { simulated: true, to, subject };
    }

    const senderEmail = process.env.EMAIL_USER || process.env.GMAIL_USER;

    const info = await transporter.sendMail({
      from: `"WorkSphere Team" <${senderEmail}>`,
      to,
      replyTo: senderEmail,
      subject,
      text: textContent,
      html: htmlContent,
      headers: {
        'X-Priority': '1',
        'X-MSMail-Priority': 'High',
        'Importance': 'high',
        'X-Mailer': 'WorkSphere Platform Mailer v1.0',
      },
    });

    console.log(`[Email Service] Role email sent to ${to}: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`[Email Service Error] Failed to send email to ${to}:`, error.message);
    return null;
  }
};

module.exports = {
  sendRoleUpdateEmail,
};
