import { ADMIN_ID, MEMBERS } from "@/data/members";
import { demoLoginEnabled, getCurrentUser, isAdmin } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { getMySurvey } from "@/lib/survey";
import { Header } from "./header";
import { LoginPicker } from "./login-picker";
import { SurveyForm } from "./survey-form";

export const dynamic = "force-dynamic";

export default async function Page() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <>
        <Header user={null} admin={false} active="form" />
        {demoLoginEnabled() ? (
          <LoginPicker members={MEMBERS} adminId={ADMIN_ID} />
        ) : (
          <main className="login"><p className="status">imimms에 로그인한 뒤 다시 열어 주세요.</p></main>
        )}
      </>
    );
  }
  const mine = await getMySurvey(getStore(), user);
  return (
    <>
      <Header user={user} admin={isAdmin(user)} active="form" />
      <SurveyForm me={user} members={MEMBERS.filter((m) => m.id !== user)} initial={mine} />
    </>
  );
}
