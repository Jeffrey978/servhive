"use client";

import { useActionState, useState } from "react";
import { useClerk } from "@clerk/nextjs";
import type { ActionResult } from "@/lib/action";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/pro/form-bits";
import { deleteAccountAction } from "@/server/account-actions";

/** Type DELETE, then delete. On success the (now deleted) session is signed out. */
export function DeleteAccountForm() {
  const { signOut } = useClerk();
  const [confirm, setConfirm] = useState("");
  const [state, formAction, pending] = useActionState(async (prev: ActionResult | null, fd: FormData) => {
    const res = await deleteAccountAction(prev, fd);
    if (res.ok) await signOut({ redirectUrl: "/?account=deleted" });
    return res;
  }, null);

  return (
    <form action={formAction} className="max-w-md space-y-4">
      <Field label="Type DELETE to confirm" htmlFor="confirm-delete">
        <Input
          id="confirm-delete"
          name="confirm"
          autoComplete="off"
          autoCapitalize="characters"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </Field>
      <Button type="submit" variant="danger" disabled={pending || confirm.trim() !== "DELETE"}>
        {pending ? "Deleting…" : "Delete my account"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
