import type { Metadata } from "next";
import { privateMeta } from "@/source/lib/seo";
import ProfilePage from "@/source/components/profile/ProfilePage";
import UserProvider from "@/source/components/providers/UserProvider";

export const metadata: Metadata = privateMeta("Your profile");

export default function Page() {
  return (
    <UserProvider skeleton="form">
      <ProfilePage />
    </UserProvider>
  );
}
