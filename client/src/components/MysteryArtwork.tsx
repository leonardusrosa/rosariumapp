import { useEffect, useState } from "react";
import type { MysteryArtwork as Artwork } from "@/lib/mysteryArtwork";

type ConnectionHint = { saveData?: boolean; effectiveType?: string };

export default function MysteryArtwork({ artwork, next, title }: {
  artwork: Artwork;
  next?: Artwork;
  title: string;
}) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  // Only request the next painting after the current one has loaded.
  // Never compete with it, prefetch a whole series, or ignore Data Saver.
  useEffect(() => {
    if (status !== "ready" || !next) return;
    const connection = (navigator as Navigator & { connection?: ConnectionHint }).connection;
    if (connection?.saveData || /^(slow-2g|2g)$/.test(connection?.effectiveType || "")) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let preloaded: HTMLImageElement | undefined;
    function cancelTimer() {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    }
    function schedule() {
      cancelTimer();
      if (document.hidden || preloaded) return;
      timer = setTimeout(() => {
        timer = undefined;
        if (document.hidden || navigator.onLine === false) return;
        preloaded = new Image();
        preloaded.setAttribute("fetchpriority", "low");
        preloaded.decoding = "async";
        preloaded.src = next!.src;
      }, 250);
    }
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("online", schedule);
    schedule();
    return () => {
      cancelTimer();
      document.removeEventListener("visibilitychange", schedule);
      window.removeEventListener("online", schedule);
    };
  }, [status, next]);

  const ratio = artwork.width / artwork.height;
  return (
    <figure className="mystery-artwork-container mt-6 mb-4 flex justify-center -mx-4 sm:mx-0">
      <div
        className="relative overflow-hidden rounded-lg shadow-lg bg-cathedral-shadow/30"
        style={{
          width: `min(100%, ${artwork.width}px, calc(var(--mystery-height-limit) * ${ratio}))`,
          aspectRatio: `${artwork.width} / ${artwork.height}`,
        }}
      >
        {status !== "error" ? (
          <img
            src={artwork.src}
            alt={title}
            width={artwork.width}
            height={artwork.height}
            loading="eager"
            decoding="async"
            {...{ fetchpriority: "high" }}
            className="block h-full w-full object-contain"
            onLoad={() => setStatus("ready")}
            onError={() => setStatus("error")}
          />
        ) : (
          <div role="status" className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-parchment/60">
            Imagem indisponível.
          </div>
        )}
      </div>
    </figure>
  );
}
