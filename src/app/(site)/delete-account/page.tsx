import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/marketing/page-intro";
import { DeleteAccountForm } from "@/components/account/delete-account-form";
import { buttonVariants } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Delete your account",
  description: "How to delete your Servhive account and what happens to your data.",
};

/**
 * Public account-deletion page. Google Play requires a web link where anyone
 * can find out how to delete their account without the app; signed-in
 * visitors can do it right here. The app has the same button in Account / More.
 */
export default async function DeleteAccountPage() {
  const user = await getSessionUser();

  return (
    <>
      <PageIntro
        eyebrow="Your account"
        title="Delete your Servhive account."
        lede="You can delete your account yourself, at any time, here or in the Servhive app (Account, or More for artisans, then Delete account)."
      />

      <section className="container-x grid gap-12 pb-24 md:grid-cols-2 md:pb-36">
        <div className="space-y-6 text-[0.9375rem] leading-relaxed">
          <div>
            <h2 className="mb-2 text-lg font-medium">What is deleted</h2>
            <ul className="list-disc space-y-1 pl-5 text-muted">
              <li>Your name, email address, phone number, photo and sign-in.</li>
              <li>Your messages, saved artisans, and the addresses on your requests and jobs.</li>
              <li>For artisans: your public profile, services, work photos, ID and licence documents, and payout bank details.</li>
              <li>Open quote requests are cancelled.</li>
            </ul>
          </div>
          <div>
            <h2 className="mb-2 text-lg font-medium">What we keep</h2>
            <p className="text-muted">
              Records of payments made through escrow (amount, date, job reference) and complaints, with your name and
              contact details removed, so the other party&rsquo;s records stay correct and we can meet our legal and
              accounting duties. Reviews you wrote stay up as &ldquo;Former client&rdquo;.
            </p>
          </div>
          <div>
            <h2 className="mb-2 text-lg font-medium">Before you delete</h2>
            <p className="text-muted">
              Any job with money still in escrow has to be released, finished or settled first. Deleting can&rsquo;t be
              undone.
            </p>
          </div>
        </div>

        <div>
          {user && !user.clerkId.startsWith("deleted:") ? (
            user.role === "ADMIN" ? (
              <p className="text-muted">Admin accounts can&rsquo;t be deleted here. Ask another admin to remove your admin access first.</p>
            ) : (
              <>
                <p className="mb-6">
                  Signed in as <strong>{user.email ?? user.name}</strong>.
                </p>
                <DeleteAccountForm />
              </>
            )
          ) : (
            <>
              <p className="mb-6 text-muted">Sign in to the account you want to delete.</p>
              <Link href="/sign-in?redirect_url=%2Fdelete-account" className={buttonVariants({ variant: "primary" })}>
                Sign in
              </Link>
            </>
          )}
        </div>
      </section>
    </>
  );
}
