import type { Metadata } from "next";
import ProfilePage from "@/source/components/profile/ProfilePage";
import UserProvider from "@/source/components/providers/UserProvider";

export const metadata: Metadata = {
  title: "Your profile",
  robots: { index: false },
};

export default function Page() {
  return (
    <UserProvider skeleton="form">
      <ProfilePage />
    </UserProvider>
  );
}
