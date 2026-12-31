"use server";

import { requireAdmin } from "../common/require-admin";
import prisma from "@repo/db/client";

import { Member, MemberInput } from "../common/types";
import { deleteContactAudience, updateContactAudience } from "../common/resend";
import { saveMember } from "../common/members";

export async function importMembers(members: MemberInput[]) {
  await requireAdmin();

  let imported = 0;
  let failed = 0;
  const errors: string[] = [];

  // Import each row independently so one bad row can't abort the whole import
  for (const member of members) {
    try {
      await saveMember(member);
      imported++;
    } catch (error) {
      failed++;
      const message = error instanceof Error ? error.message : "Unknown error";
      errors.push(`${member.email}: ${message}`);
      console.error(`Error importing member ${member.email}:`, error);
    }
  }

  return {
    success: true,
    imported,
    failed,
    errors,
    count: imported, // backward-compatible with callers reading response.count
  };
}

export async function totalMembers() {
  await requireAdmin();
  const members = await prisma.member.count();
  return members;
}

export async function createMember(member: Member) {
  await requireAdmin();
  return saveMember(member);
}

export async function deleteMember(id: string) {
  await requireAdmin();
  try {
    const existingMember = await prisma.member.findUnique({
      where: { id },
    });
    if (existingMember) {
      if (existingMember.resendContactId) {
        const { error } = await deleteContactAudience(
          existingMember.resendContactId,
        );
        if (error) {
          throw new Error(error);
        }
      }
      await prisma.member.delete({
        where: { id },
      });
    }
  } catch (error) {
    console.error("Error deleting member:", error);
    throw error;
  }
}

export interface MemberFilters {
  name?: { operator: string; value: string };
  email?: { operator: string; value: string };
  subscriptionStatus?: "subscribed" | "unsubscribed";
  location?: { operator: string; value: string };
  createdAt?: { operator: string; value: string };
}

// Helper to build text filter condition based on operator
function buildTextFilter(
  operator: string,
  value: string,
):
  | {
      contains?: string;
      startsWith?: string;
      endsWith?: string;
      equals?: string;
      not?: { contains: string };
    }
  | undefined {
  if (!value) return undefined;

  switch (operator) {
    case "contains":
      return { contains: value };
    case "does not contain":
      return { not: { contains: value } };
    case "starts with":
      return { startsWith: value };
    case "ends with":
      return { endsWith: value };
    case "is":
      return { equals: value };
    default:
      return { contains: value };
  }
}

// Helper to build date filter condition based on operator
function buildDateFilter(
  operator: string,
  value: string,
): { equals?: Date; lt?: Date; gt?: Date; lte?: Date; gte?: Date } | undefined {
  if (!value) return undefined;

  const date = new Date(value);
  if (isNaN(date.getTime())) return undefined;

  // Set time to start of day for comparison
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  switch (operator) {
    case "is":
      return { gte: startOfDay, lte: endOfDay };
    case "is before":
      return { lt: startOfDay };
    case "is after":
      return { gt: endOfDay };
    case "is on or before":
      return { lte: endOfDay };
    case "is on or after":
      return { gte: startOfDay };
    default:
      return undefined;
  }
}

export async function fetchMembers({
  pageNumber,
  pageSize,
  search,
  filters,
}: {
  pageNumber: number;
  pageSize: number;
  search: string;
  filters?: MemberFilters;
}) {
  await requireAdmin();

  const offset = pageNumber * pageSize;

  try {
    // Build the where clause
    const whereConditions: Record<string, unknown>[] = [];

    // Search across name and email
    if (search) {
      whereConditions.push({
        OR: [
          { firstName: { contains: search, mode: "insensitive" } },
          { lastName: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
        ],
      });
    }

    // Apply filters if provided
    if (filters) {
      // Name filter (searches both firstName and lastName)
      if (filters.name?.value) {
        const textFilter = buildTextFilter(
          filters.name.operator,
          filters.name.value,
        );
        if (textFilter) {
          whereConditions.push({
            OR: [{ firstName: textFilter }, { lastName: textFilter }],
          });
        }
      }

      // Email filter
      if (filters.email?.value) {
        const textFilter = buildTextFilter(
          filters.email.operator,
          filters.email.value,
        );
        if (textFilter) {
          whereConditions.push({ email: textFilter });
        }
      }

      // Subscription status filter (boolean)
      if (filters.subscriptionStatus) {
        const isUnsubscribed = filters.subscriptionStatus === "unsubscribed";
        whereConditions.push({ unsubscribed: isUnsubscribed });
      }

      // Location filter
      if (filters.location?.value) {
        const textFilter = buildTextFilter(
          filters.location.operator,
          filters.location.value,
        );
        if (textFilter) {
          whereConditions.push({ location: textFilter });
        }
      }

      // Created date filter
      if (filters.createdAt?.value) {
        const dateFilter = buildDateFilter(
          filters.createdAt.operator,
          filters.createdAt.value,
        );
        if (dateFilter) {
          whereConditions.push({ createdAt: dateFilter });
        }
      }
    }

    const members = await prisma.member.findMany({
      skip: offset,
      take: pageSize,
      where: whereConditions.length > 0 ? { AND: whereConditions } : undefined,
      orderBy: { createdAt: "desc" },
    });

    return members as Member[];
  } catch (error) {
    console.error("Error fetching members:", error);
    throw error;
  }
}

// Also add a count function that respects filters
export async function countFilteredMembers({
  search,
  filters,
}: {
  search: string;
  filters?: MemberFilters;
}): Promise<number> {
  await requireAdmin();

  try {
    const whereConditions: Record<string, unknown>[] = [];

    if (search) {
      whereConditions.push({
        OR: [
          { firstName: { contains: search, mode: "insensitive" } },
          { lastName: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
        ],
      });
    }

    if (filters) {
      if (filters.name?.value) {
        const textFilter = buildTextFilter(
          filters.name.operator,
          filters.name.value,
        );
        if (textFilter) {
          whereConditions.push({
            OR: [{ firstName: textFilter }, { lastName: textFilter }],
          });
        }
      }

      if (filters.email?.value) {
        const textFilter = buildTextFilter(
          filters.email.operator,
          filters.email.value,
        );
        if (textFilter) {
          whereConditions.push({ email: textFilter });
        }
      }

      if (filters.subscriptionStatus) {
        const isUnsubscribed = filters.subscriptionStatus === "unsubscribed";
        whereConditions.push({ unsubscribed: isUnsubscribed });
      }

      if (filters.location?.value) {
        const textFilter = buildTextFilter(
          filters.location.operator,
          filters.location.value,
        );
        if (textFilter) {
          whereConditions.push({ location: textFilter });
        }
      }

      if (filters.createdAt?.value) {
        const dateFilter = buildDateFilter(
          filters.createdAt.operator,
          filters.createdAt.value,
        );
        if (dateFilter) {
          whereConditions.push({ createdAt: dateFilter });
        }
      }
    }

    const count = await prisma.member.count({
      where: whereConditions.length > 0 ? { AND: whereConditions } : undefined,
    });

    return count;
  } catch (error) {
    console.error("Error counting members:", error);
    throw error;
  }
}

export async function fetchMemberDetails(id: string): Promise<Member | null> {
  await requireAdmin();
  try {
    const member = await prisma.member.findUnique({
      where: { id },
    });
    if (!member) {
      return null;
    }
    return member as unknown as Member;
  } catch (error) {
    console.error("Error fetching member details:", error);
    throw error;
  }
}

export async function updateMember(id: string, member: Member) {
  await requireAdmin();
  try {
    await prisma.member.update({
      where: { id },
      data: {
        firstName: member.firstName,
        lastName: member.lastName,
        email: member.email,
        note: member.note,
        unsubscribed: member.unsubscribed,
      },
    });

    if (member.resendContactId) {
      await updateContactAudience({
        id: member.resendContactId,
        firstName: member.firstName,
        lastName: member.lastName,
        unsubscribed: member.unsubscribed,
      });
    }
  } catch (error) {
    console.error("Error updating member:", error);
    throw error;
  }
}
