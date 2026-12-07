import { Skeleton } from "@/components/ui/skeleton";
import { useSignedUrls } from "@/lib/journal";
import { cn } from "@/lib/utils";

export function VideoGallery({ paths, className }: { paths: string[]; className?: string }) {
  const { data, isError } = useSignedUrls(paths);
  if (!paths.length) return null;
  return (
    <div className={cn("grid gap-4", className)}>
      {paths.map((path, i) => (
        data?.[path] ? (
          <video key={path} src={data[path]} controls playsInline preload="metadata" aria-label={`Video ${i + 1}`} className="aspect-video max-h-[65dvh] w-full rounded-lg bg-muted object-contain" />
        ) : isError ? (
          <p key={path} className="text-sm text-muted-foreground">Couldn't load video {i + 1}.</p>
        ) : <Skeleton key={path} className="aspect-video w-full rounded-lg" />
      ))}
    </div>
  );
}