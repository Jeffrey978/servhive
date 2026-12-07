"use server";

import { getSessionUser, AuthError } from "@/lib/auth";
import { run, type ActionResult } from "@/lib/action";
import { DomainError } from "@/server/escrow";
import { deleteAccount } from "@/server/account";

/**
 * Delete the signed-in account. The caller must send confirm=DELETE, so a
 * stray request can't wipe an account. Open to users who never finished
 * onboarding too: anyone who signed up must be able to leave.
 */
export async function deleteAccountAction(_: unknown, fd: FormData): Promise<ActionResult> {
  return run(async () => {
    const user = await getSessionUser();
    if (!user) throw new AuthError("You need to sign in first.");
    if (String(fd.get("confirm") ?? "").trim() !== "DELETE") throw new DomainError('Type DELETE to confirm.');
    await deleteAccount(user);
    return undefined;
  }, "Your account has been deleted.");
}
