"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export async function signup(formData: FormData) {
  const email = formData.get("email");
  const password = formData.get("password");
  const displayName = formData.get("displayName");

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    typeof displayName !== "string"
  ) {
    return redirect("/signup?error=Invalid form submission");
  }

  const supabase = await createClient();

  // `origin` (the Origin header) is unreliable on same-origin Server
  // Action requests behind Vercel's edge network — it's frequently
  // absent, which previously produced an invalid "null/auth/callback"
  // redirect URL. Derive the origin from the Host header instead, which
  // is always present, with an explicit site URL env var taking
  // priority when set (recommended for custom domains/previews).
  const headersList = await headers();
  const host = headersList.get("host");
  const protocol = host?.startsWith("localhost") ? "http" : "https";
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ??
    headersList.get("origin") ??
    (host ? `${protocol}://${host}` : null);

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: displayName },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return redirect(`/signup?error=${encodeURIComponent(error.message)}`);
  }

  // If email confirmation is disabled on the project, Supabase returns a
  // session immediately and the user is already signed in.
  if (data.session) {
    return redirect("/dashboard");
  }

  redirect(
    "/signup?message=" +
      encodeURIComponent("Check your email to confirm your account."),
  );
}
