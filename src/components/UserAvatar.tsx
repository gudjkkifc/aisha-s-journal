import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useSignedUrls } from "@/lib/journal";
import { cn } from "@/lib/utils";

export function UserAvatar({
  path,
  name,
  className,
  expandable = false,
}: {
  path: string | null | undefined;
  name: string | null | undefined;
  className?: string;
  expandable?: boolean;
}) {
  const { data, isError } = useSignedUrls(path ? [path] : []);
  const url = path ? data?.[path] : undefined;
  const initial = (name || "?").trim().charAt(0).toUpperCase() || "?";
  const avatar = (
    <Avatar className={cn("border-2 border-blush", className)}>
      {url && <AvatarImage src={url} alt={name ?? "Avatar"} className="object-cover" />}
      <AvatarFallback className="bg-secondary font-display text-secondary-foreground">
        {initial}
      </AvatarFallback>
    </Avatar>
  );
  if (!expandable) return avatar;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" className="h-auto shrink-0 rounded-full p-0" aria-label={`View ${name || "user"}'s profile picture`}>
          {avatar}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogTitle className="break-words">{name || "User"}'s profile picture</DialogTitle>
        <DialogDescription className="sr-only">Full profile picture</DialogDescription>
        {url ? (
          <img src={url} alt={`${name || "User"}'s full profile picture`} className="max-h-[70dvh] w-full object-contain" />
        ) : !path || isError ? (
          <p className="py-12 text-center text-muted-foreground">{isError ? "Couldn't load this picture." : "No profile picture yet."}</p>
        ) : <Skeleton className="aspect-square w-full" />}
      </DialogContent>
    </Dialog>
  );
}
