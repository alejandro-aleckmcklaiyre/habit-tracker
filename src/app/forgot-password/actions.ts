"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export async function requestPasswordReset(formData: FormData) {
  const email = formData.get("email");

  if (typeof email !== "string" || email.trim().length === 0) {
    return redirect("/forgot-password?error=Please enter your email.");
  }

  const supabase = await createClient();

  // Same reasoning as signup: the Origin header is unreliable on
  // same-origin Server Action requests behind Vercel's edge network, so
  // derive the origin from the Host header instead, with an explicit
  // site URL env var taking priority when set.
  const headersList = await headers();
  const host = headersList.get("host");
  const protocol = host?.startsWith("localhost") ? "http" : "https";
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ??
    headersList.get("origin") ??
    (host ? `${protocol}://${host}` : null);

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return redirect(
      `/forgot-password?error=${encodeURIComponent(error.message)}`,
    );
  }

  // Always show the same success message whether or not the email
  // exists, so this can't be used to enumerate registered accounts.
  redirect(
    "/forgot-password?message=" +
      encodeURIComponent(
        "If an account exists for that email, we've sent a link to reset your password.",
      ),
  );
}
