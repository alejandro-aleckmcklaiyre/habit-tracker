import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TopNav } from "@/components/TopNav";

/**
 * Shared layout for the authenticated app section: /dashboard,
 * /dashboard/habits, /dashboard/stats. Applies to all nested routes
 * automatically since it's a folder-level layout, no route group or
 * file moves required. Handles the auth check once here instead of
 * per-page.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex flex-1 flex-col">
      <TopNav />
      {children}
    </div>
  );
}
