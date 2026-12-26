import type { Metadata } from "next";
import { requireRole } from "@/features/auth/queries";
import { ProfileForm } from "@/features/studio/profile-form";
import { getOwnProfile } from "@/features/studio/queries";

export const metadata: Metadata = { title: "Your instructor profile" };

export default async function ProfilePage() {
  const viewer = await requireRole("instructor", "/studio/profile");
  const profile = await getOwnProfile(viewer);
  return (
    <div className="mx-auto max-w-180">
      <h1 className="text-h1">Your instructor profile</h1>
      <p className="mt-6 mb-6">Learners see this on each of your course pages.</p>
      <ProfileForm displayName={viewer.displayName} headline={profile.headline} bio={profile.bio} />
    </div>
  );
}
