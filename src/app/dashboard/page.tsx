import Dashboard from "@/components/Dashboard";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!verifyAuthToken(token)) redirect("/login");

  return (
    <main className="container">
      <Dashboard />
    </main>
  );
}
