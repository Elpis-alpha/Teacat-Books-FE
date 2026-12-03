"use client";
import { PencilSimpleLineIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { Button } from "@/source/components/ui";
import { useAppSelector } from "@/source/store/hooks";

/** Shown only when the viewer is looking at their own public profile. */
export default function EditOwnProfileButton({ userId }: { userId: string }) {
  const me = useAppSelector((s) => s.user.data?._id);
  if (me !== userId) return null;
  return (
    <Button asChild size="sm" leftIcon={<PencilSimpleLineIcon />}>
      <Link href="/profile">Edit profile</Link>
    </Button>
  );
}
