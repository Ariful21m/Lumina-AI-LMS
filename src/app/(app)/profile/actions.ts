"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function updateProfileAction(formData: FormData) {
  const user = await requireUser();
  const name = String(formData.get("name") || "").trim();
  const bio = String(formData.get("bio") || "").trim();
  const avatarUrl = String(formData.get("avatarUrl") || "").trim() || null;
  await db.user.update({
    where: { id: user.id },
    data: { name: name || user.name, bio, avatarUrl },
  });
  revalidatePath("/profile");
}

/** Turn the gamification UI (XP, levels, badges) on or off for the current user. */
export async function toggleGamificationAction() {
  const user = await requireUser();
  await db.user.update({
    where: { id: user.id },
    data: { gamification: !user.gamification },
  });
  revalidatePath("/profile");
  revalidatePath("/dashboard");
}
