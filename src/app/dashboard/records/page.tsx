import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "@/lib/auth";
import RecordsManager from "@/components/RecordsManager";

export const dynamic = "force-dynamic";

export default async function RecordsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!verifyAuthToken(token)) redirect("/login");
  return <RecordsManager />;
}
