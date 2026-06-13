import {
  createOrganizationMember,
  findOrganizationMemberById,
  updateOrganizationMemberRoleById,
  findUserByEmail,
  findOrganizationMembers,
  countOrganizationMembers,
} from "./organizationMember.repository.js";

import {
  deleteOrganizationMemberById,
  findOrganizationMember,
  findOrganizationById,
} from "../core/organization.repository.js";

import { ApiError } from "../../../core/utils/index.js";
import {
  createActivityService,
  ACTIVITY_TYPES,
  buildChanges,
} from "../../../core/activity/index.js";

import {
  getPagination,
  buildPaginationMeta,
} from "../../../core/pagination/pagination.utils.js";

import {
  mapOrganizationMemberList,
  sanitizeOrganizationMember,
} from "./organizationMember.helper.js";

import { sendMail, dispatchMail } from "../../../core/mail/mail.service.js";
import { invitationTemplate } from "../../../core/mail/templates/invitation.template.js";
import { memberAddedTemplate } from "../../../core/mail/templates/memberAdded.template.js";
import { findUserById } from "../core/organization.repository.js";

// ! ADD ORGANIZATION MEMBER SERVICE
export const addOrganizationMemberService = async ({
  organizationId,
  email,
  role,
  actorId,
}) => {
  // 1️⃣ Find user by email
  const user = await findUserByEmail(email);

  if (!user) {
    // User does not exist yet — send invitation email to register and join
    const [organization, inviter] = await Promise.all([
      findOrganizationById(organizationId),
      findUserById(actorId),
    ]);

    const inviterName = inviter
      ? `${inviter.firstName} ${inviter.lastName}`.trim() || inviter.username
      : "Someone";

    const orgName = organization?.name ?? "a TeamLab workspace";

    const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    const inviteUrl = `${baseUrl}/register?invite=${encodeURIComponent(
      email
    )}&workspace=${encodeURIComponent(orgName)}`;

    try {
      dispatchMail({
        to: email,
        subject: `${inviterName} invited you to join ${orgName} on TeamLab`,
        html: invitationTemplate({
          inviterName,
          organizationName: orgName,
          inviteUrl,
        }),
      });
    } catch (err) {
      throw new ApiError(
        502,
        `User has no TeamLab account yet and the invitation email failed: ${err.message}`
      );
    }

    return {
      pending: true,
      email,
      message: "Invitation email queued. The user will join after registering.",
    };
  }

  // 2️⃣ Check membership
  const existing = await findOrganizationMember(user.id, organizationId);

  if (existing) {
    throw new ApiError(409, "User is already a member of this organization");
  }

  // 3️⃣ Create membership
  const member = await createOrganizationMember({
    organizationId,
    userId: user.id,
    role,
  });

  // 4️⃣ Log activity
  await createActivityService({
    actorId,

    type: ACTIVITY_TYPES.ORGANIZATION_MEMBER_ADDED,

    organizationId,

    entity: {
      id: user.id,

      type: "USER",

      title: user.username,
    },

    extra: {
      role,
    },
  });

  // 5️⃣ Notify the user by email with a deep link to the workspace
  try {
    const [organization, inviter] = await Promise.all([
      findOrganizationById(organizationId),
      findUserById(actorId),
    ]);
    const inviterName = inviter
      ? `${inviter.firstName} ${inviter.lastName}`.trim() || inviter.username
      : "A teammate";
    const orgName = organization?.name ?? "your workspace";
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    const actionUrl = `${baseUrl}/organizations/${organizationId}`;

    dispatchMail({
      to: user.email,
      subject: `${inviterName} added you to ${orgName} on TeamLab`,
      html: memberAddedTemplate({
        inviterName,
        organizationName: orgName,
        resourceLabel: `the workspace "${orgName}"`,
        actionUrl,
      }),
    });
  } catch (err) {
    // Non-fatal: membership is created even if the email enqueue fails.
    console.warn(
      `[mail] failed to enqueue org-member-added email for ${user.email}: ${err.message}`
    );
  }

  return sanitizeOrganizationMember(member);
};

// ! LIST ORGANIZATION MEMBERS SERVICE
export const listOrganizationMembersService = async (organizationId, query) => {
  // 1️⃣ Normalize
  const pagination = getPagination(query);

  // 2️⃣ Query
  const [members, total] = await Promise.all([
    findOrganizationMembers({
      organizationId,
      skip: pagination.skip,
      limit: pagination.limit,
    }),

    countOrganizationMembers(organizationId),
  ]);

  // 3️⃣ Return
  return {
    members: mapOrganizationMemberList(members),

    pagination: buildPaginationMeta({
      total,
      page: pagination.page,
      limit: pagination.limit,
    }),
  };
};

// ! UPDATE ORGANIZATION MEMBER ROLE SERVICE
export const updateOrganizationMemberRoleService = async (
  organizationId,
  memberId,
  newRole,
  actorId
) => {
  // 1️⃣ Fetch actor membership to check permissions
  const actor = await findOrganizationMember(actorId, organizationId);

  if (!actor) {
    throw new ApiError(403, "You do not have access to this organization");
  }

  // 2️⃣ Fetch target membership
  const target = await findOrganizationMemberById(memberId);

  if (!target || target.organizationId !== organizationId) {
    throw new ApiError(404, "Member not found in this organization");
  }

  // 3️⃣ Prevent changing own role
  if (target.role === "OWNER") {
    throw new ApiError(403, "Cannot modify organization owner");
  }

  // 4️⃣ ADMIN restrictions
  if (actor.role === "ADMIN" && target.role !== "MEMBER") {
    throw new ApiError(403, "Admin can only modify member roles");
  }

  // 5️⃣ Prevent redundent db call
  if (target.role === newRole) {
    throw new ApiError(400, "Member already has this role");
  }

  // 6️⃣ Update role
  const updated = await updateOrganizationMemberRoleById(memberId, newRole);

  // 7️⃣ Log activity
  await createActivityService({
    actorId,

    type: ACTIVITY_TYPES.ORGANIZATION_MEMBER_ROLE_UPDATED,

    organizationId,

    entity: {
      id: target.userId,

      type: "USER",
    },

    changes: buildChanges(
      {
        role: target.role,
      },

      {
        role: newRole,
      }
    ),
  });

  return sanitizeOrganizationMember(updated);
};

// ! REMOVE ORGANIZATION MEMBER SERVICE
export const removeOrganizationMemberService = async ({
  organizationId,
  memberId,
  actorId,
}) => {
  // 1️⃣ Fetch actor membership
  const actor = await findOrganizationMember(actorId, organizationId);

  if (!actor) {
    throw new ApiError(403, "You do not have access to this organization");
  }

  // 2️⃣ Fetch target membership
  const target = await findOrganizationMemberById(memberId);

  if (!target || target.organizationId !== organizationId) {
    throw new ApiError(404, "Member not found in this organization");
  }

  // 3️⃣ Prevent removing own membership
  if (target.role === "OWNER") {
    throw new ApiError(403, "Cannot remove organization owner");
  }

  // 4️⃣ Prevent owner removing themselves
  if (actorId === target.userId) {
    throw new ApiError(
      403,
      "Owner cannot remove themselves from the organization"
    );
  }

  // 5️⃣ ADMIN restrictions
  if (actor.role === "ADMIN" && target.role !== "MEMBER") {
    throw new ApiError(403, "Admin can only remove members");
  }

  // 6️⃣ Remove membership
  await deleteOrganizationMemberById(target.id);

  // 7️⃣ Log activity
  await createActivityService({
    actorId,

    type: ACTIVITY_TYPES.ORGANIZATION_MEMBER_REMOVED,

    organizationId,

    entity: {
      id: target.userId,

      type: "USER",
    },

    extra: {
      role: target.role,
    },
  });
};
