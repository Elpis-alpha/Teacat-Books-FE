"use client";
import { DotsThreeIcon, UserMinusIcon, UserIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import {
  Avatar,
  ConfirmDialog,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  IconButton,
} from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { dur, ease } from "@/source/lib/motion";
import { notify } from "@/source/lib/notify";
import type { SimpleUser } from "@/source/types/states";

export const AUTHOR_ROW = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto]";

/** One author: avatar, name, bio, and an actions menu. Removes itself with an exit animation. */
export default function AuthorToManage({ author, onRemoved }: { author: SimpleUser; onRemoved: (id: string) => void }) {
  const booksCount = (author as { booksCount?: number }).booksCount;
  const [confirm, setConfirm] = useState(false);
  const router = useRouter();

  const remove = async () => {
    const res = await postApiJson(routes.user.removeAuthorStatus, { userID: author._id });
    if (res.error) throw new Error(res.errorMessage || "We could not remove author status. Try again.");
    notify.success(`${author.name} is no longer an author`);
    onRemoved(author._id);
  };

  return (
    <motion.li
      layout="position"
      initial={false}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: dur[3], ease: ease.out }}
      className="overflow-hidden border-b border-line last:border-b-0"
    >
      <div className={cn(AUTHOR_ROW, "px-4 py-3")}>
        <div className="flex min-w-0 items-center gap-3">
          <Avatar src={author.avatar} name={author.name} size={40} />
          <div className="flex min-w-0 flex-col">
            <Link href={`/profile/${author._id}`} className="min-w-0 truncate text-sm font-semibold text-ink underline-offset-4 hover:underline">
              {author.name}
            </Link>
            {typeof booksCount === "number" && (
              <span className="text-xs tabular-nums text-ink-3">{booksCount === 1 ? "1 book" : `${booksCount} books`}</span>
            )}
          </div>
        </div>
        <p className="col-span-2 col-start-1 row-start-2 mt-1 line-clamp-1 text-sm text-ink-2 md:col-span-1 md:col-start-2 md:row-start-1 md:mt-0">
          {author.bio?.trim() || <span className="text-ink-3">No bio yet.</span>}
        </p>
        <div className="col-start-2 row-start-1 md:col-start-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton label={`Actions for ${author.name}`} icon={<DotsThreeIcon weight="bold" />} variant="ghost" size="sm" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem icon={<UserIcon />} onSelect={() => router.push(`/profile/${author._id}`)}>
              View profile
            </DropdownMenuItem>
            <DropdownMenuItem icon={<UserMinusIcon />} tone="danger" onSelect={() => setConfirm(true)}>
              Remove author status…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Remove author status from ${author.name}?`}
        description="They can no longer upload books or ask for changes. Their books stay in the catalogue and readers who own them keep access. They can apply to publish again."
        confirmLabel="Remove author status"
        loadingLabel="Removing…"
        onConfirm={remove}
      />
    </motion.li>
  );
}
