import { notFound, redirect } from "next/navigation";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { getAdminData } from "@/lib/survey";
import { Header } from "../header";
import { AdminView } from "./admin-view";

export const dynamic = "force-dynamic";

// 관리자(김동민)만 볼 수 있다. 권한 확인은 서버에서 하므로 화면을 조작해도 데이터는 내려가지 않는다.
export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  if (!isAdmin(user)) notFound();
  const data = await getAdminData(getStore());
  return (
    <>
      <Header user={user} admin active="admin" />
      <AdminView data={data} />
    </>
  );
}
