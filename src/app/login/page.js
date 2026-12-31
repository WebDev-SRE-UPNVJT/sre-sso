import { redirect } from "next/navigation";
import { getActiveSsoUser } from "@/lib/session";
import LoginClient from "./LoginClient";

export const dynamic = "force-dynamic";

export default async function SsoLoginPage({ searchParams }) {
  const user = await getActiveSsoUser();
  if (user) {
    const resolvedParams = await searchParams;
    const nextParam = typeof resolvedParams?.next === "string" ? resolvedParams.next : "/";
    const safeNext =
      nextParam.startsWith("/") && !nextParam.startsWith("//") && !nextParam.startsWith("/login")
        ? nextParam
        : "/";
    redirect(safeNext);
  }

  return <LoginClient />;
}
