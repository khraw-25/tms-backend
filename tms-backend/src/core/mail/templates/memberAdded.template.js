import { baseTemplate } from "./base.template.js";

export const memberAddedTemplate = ({
  inviterName,
  organizationName,
  resourceLabel, // e.g. "the workspace 'Acme'" or "the project 'TeamLab API'"
  actionUrl,
}) => {
  return baseTemplate({
    title: `${inviterName} added you to ${resourceLabel}`,
    subtitle: `You have new access on TeamLab in ${organizationName}.`,
    content: `
      <p style="font-size:14px; color:#172B4D; margin: 0 0 16px;">
        Jump straight in — your teammates are already there.
      </p>
      <div style="text-align:center; margin: 24px 0;">
        <a
          href="${actionUrl}"
          style="
            display:inline-block;
            padding: 12px 24px;
            background:#0052CC;
            color:#ffffff;
            border-radius: 6px;
            text-decoration:none;
            font-weight:600;
            font-size: 14px;
          "
        >
          Open in TeamLab
        </a>
      </div>
      <p style="font-size:13px; color:#42526E; margin: 16px 0 0;">
        Or copy and paste this link into your browser:
        <br />
        <a href="${actionUrl}" style="color:#0052CC; word-break:break-all;">${actionUrl}</a>
      </p>
    `,
    footer:
      "You received this because someone added you to a workspace, project, or task on TeamLab. Manage notifications from your profile settings.",
  });
};
