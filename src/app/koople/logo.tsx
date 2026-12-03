import { cn } from "@/lib/utils";

/** Een koepel: Koople is de koepel (de SVR) plus zoeken. */
export function Koepel({ className, donker = false }: { className?: string; donker?: boolean }) {
  const blauw = donker ? "#FFFFFF" : "#0A2A5E";
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className}>
      {/* lantaarn met spits */}
      <path d="M24 2.5v4" stroke="#F6C400" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="20.5" y="7" width="7" height="5.5" rx="1.2" fill={blauw} />
      {/* de koepel */}
      <path d="M7 31a17 17 0 0 1 34 0z" fill={blauw} />
      <path d="M15.5 30.5a8.5 15 0 0 1 8.5-16.5a8.5 15 0 0 1 8.5 16.5" fill="none" stroke="#F6C400" strokeWidth="2" />
      <path d="M24 14v16.5" stroke="#F6C400" strokeWidth="2" />
      {/* trommel met zuilen */}
      <rect x="5" y="31" width="38" height="3.5" rx="1" fill="#F6C400" />
      <path d="M10 35v7.5M17 35v7.5M24 35v7.5M31 35v7.5M38 35v7.5" stroke={blauw} strokeWidth="3" />
      <rect x="4" y="42.5" width="40" height="3.5" rx="1" fill={blauw} />
    </svg>
  );
}

export function KoopleLogo({
  groot = false,
  donker = false,
  ondertitel = true,
  className,
}: {
  groot?: boolean;
  donker?: boolean;
  ondertitel?: boolean;
  className?: string;
}) {
  const tekst = donker ? "text-white" : "text-[#0A2A5E]";
  return (
    <span className={cn("inline-flex items-center", groot ? "gap-3 sm:gap-4" : "gap-2.5", className)}>
      <Koepel donker={donker} className={groot ? "size-14 sm:size-20" : "size-9"} />
      <span className="flex flex-col">
        <span
          className={cn(
            "font-semibold leading-none tracking-tight",
            groot ? "text-5xl sm:text-7xl" : "text-xl",
            tekst,
          )}
        >
          K<span className="text-[#F6C400]">o</span>
          <span className={donker ? "text-[#CFE2F3]" : "text-[#3A6EA5]"}>o</span>ple
        </span>
        {ondertitel ? (
          <span
            className={cn(
              groot ? "mt-1.5 text-sm sm:text-base" : "mt-0.5 text-[0.7rem]",
              donker ? "text-[#CFE2F3]" : "text-muted-foreground",
            )}
          >
            de kennisbank van de SVR
          </span>
        ) : null}
      </span>
    </span>
  );
}
