import { baseTemplate } from "./base.template.js";

export const invitationTemplate = ({ inviterName, organizationName, inviteUrl }) => {
  return baseTemplate({
    title: `${inviterName} invited you to TeamLab`,
    subtitle: `You've been invited to join the workspace "${organizationName}" on TeamLab.`,
    content: `
      <div style="text-align:center; margin: 24px 0;">
        <a
          href="${inviteUrl}"
          style="
            display:inline-block;
            padding: 12px 24px;
            background:#0052CC;
            color:#ffffff;
            border-radius: 4px;
            text-decoration:none;
            font-weight:600;
            font-size: 14px;
          "
        >
          Join workspace
        </a>
      </div>
      <p style="font-size:13px; color:#42526E; margin: 16px 0;">
        Or copy and paste this link into your browser:
        <br />
        <a href="${inviteUrl}" style="color:#0052CC; word-break:break-all;">${inviteUrl}</a>
      </p>
    `,
    footer:
      "If you didn't expect this invitation, you can safely ignore this email. This link will expire in 7 days.",
  });
};
