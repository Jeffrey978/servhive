import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { deletePrivateDoc, deletePublicImage, isDataUrl } from "@/lib/blob";
import { DomainError } from "@/server/escrow";
import type { User } from "@/generated/prisma/client";

/** Jobs with money still held in escrow. An account can't go while one is open. */
const OPEN_ESCROW = ["FUNDED", "AWAITING_RELEASE", "DISPUTED"] as const;

/**
 * Delete a user's account at their request (Google Play's account-deletion
 * policy; Privacy Policy). Personal data is erased, the sign-in is removed
 * from Clerk, and the person can never sign back into it.
 *
 * The User row itself is anonymised rather than deleted: deleting it would
 * cascade into escrow jobs and receipts that the OTHER party (and Servhive's
 * accounting) must keep. What remains is the money record with no name,
 * contact details or address attached.
 */
export async function deleteAccount(user: User) {
  if (user.role === "ADMIN") {
    throw new DomainError("Admin accounts can't be deleted here. Ask another admin to remove your admin access first.");
  }

  const provider = await db.provider.findUnique({
    where: { userId: user.id },
    include: { workPhotos: { select: { url: true } }, documents: { select: { fileUrl: true } } },
  });

  const open = await db.escrowJob.findMany({
    where: {
      status: { in: [...OPEN_ESCROW] },
      OR: [{ clientId: user.id }, ...(provider ? [{ providerId: provider.id }] : [])],
    },
    select: { ref: true },
    take: 3,
  });
  if (open.length) {
    throw new DomainError(
      `You still have money in escrow (${open.map((j) => j.ref).join(", ")}). Release, finish or settle those jobs first, then delete your account.`,
    );
  }

  await db.$transaction(async (tx) => {
    // As a client.
    await tx.quoteRequest.updateMany({ where: { clientId: user.id, status: { in: ["PENDING", "QUOTED"] } }, data: { status: "CANCELLED" } });
    await tx.quoteRequest.updateMany({ where: { clientId: user.id }, data: { address: "Removed", details: "Removed" } });
    await tx.escrowJob.updateMany({ where: { clientId: user.id }, data: { address: "Removed" } });
    await tx.review.updateMany({ where: { authorId: user.id }, data: { authorId: null, authorName: "Former client" } });
    await tx.savedProvider.deleteMany({ where: { userId: user.id } });
    await tx.conversation.deleteMany({ where: { clientId: user.id } }); // and their messages
    await tx.message.deleteMany({ where: { senderId: user.id } });
    await tx.pushToken.deleteMany({ where: { userId: user.id } });

    // As an artisan: off the marketplace, profile emptied, bank and ID details gone.
    if (provider) {
      await tx.quoteRequest.updateMany({ where: { providerId: provider.id, status: { in: ["PENDING", "QUOTED"] } }, data: { status: "DECLINED" } });
      await tx.service.deleteMany({ where: { providerId: provider.id } });
      await tx.workPhoto.deleteMany({ where: { providerId: provider.id } });
      await tx.verificationDocument.deleteMany({ where: { providerId: provider.id } });
      await tx.payoutAccount.deleteMany({ where: { providerId: provider.id } });
      await tx.provider.update({
        where: { id: provider.id },
        data: {
          userId: null,
          status: "SUSPENDED",
          rejectionReason: "Account deleted by its owner.",
          ownerName: "Former artisan",
          phone: null,
          bio: "",
          imageUrl: null,
          boostedUntil: null,
          lat: null,
          lng: null,
        },
      });
    }

    await tx.user.update({
      where: { id: user.id },
      data: {
        clerkId: `deleted:${user.id}`,
        name: "Deleted user",
        email: null,
        phone: null,
        avatarUrl: null,
        area: null,
        onboarded: false,
      },
    });
  });

  // Stored files: best effort, after the data no longer points at them.
  if (provider) {
    const images = [provider.imageUrl, ...provider.workPhotos.map((p) => p.url)].filter((u): u is string => !!u && !isDataUrl(u));
    await Promise.all(images.map((u) => deletePublicImage(u)));
    await Promise.all(provider.documents.filter((d) => !isDataUrl(d.fileUrl)).map((d) => deletePrivateDoc(d.fileUrl)));
  }

  // Remove the sign-in itself (email, phone, password, sessions).
  try {
    const clerk = await clerkClient();
    await clerk.users.deleteUser(user.clerkId);
  } catch (e) {
    // The data above is already gone; signing in again would only create a new, empty account.
    console.error("deleteAccount: Clerk user not deleted", user.id, e);
  }
}
