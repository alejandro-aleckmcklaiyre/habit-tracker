"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function resetPassword(formData: FormData) {
  const password = formData.get("password");
  const confirmPassword = formData.get("confirmPassword");

  if (
    typeof password !== "string" ||
    typeof confirmPassword !== "string" ||
    password.length < 8
  ) {
    return redirect(
      "/reset-password?error=Password must be at least 8 characters.",
    );
  }

  if (password !== confirmPassword) {
    return redirect("/reset-password?error=Passwords don't match.");
  }

  const supabase = await createClient();

  // Requires an active recovery session, established by the code
  // exchange in /auth/callback after the user clicks the email link.
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return redirect(
      "/forgot-password?error=" +
        encodeURIComponent(
          "Your reset link has expired. Please request a new one.",
        ),
    );
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return redirect(
      `/reset-password?error=${encodeURIComponent(error.message)}`,
    );
  }

  // Sign out the recovery session so the user lands on a clean login
  // screen and confirms their new password works.
  await supabase.auth.signOut();

  redirect(
    "/login?message=" +
      encodeURIComponent("Your password has been reset. Please log in."),
  );
}
