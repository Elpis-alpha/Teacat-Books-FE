"use client";
import { CheckCircleIcon, InfoIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Toaster as HotToaster } from "react-hot-toast";
import { useIsMobile } from "@/source/lib/hooks/useMediaQuery";
import { Spinner } from "./Spinner";

/**
 * The one themed toaster (mounted in AppProvider). Call sites use `notify` from
 * `@/source/lib/notify`. Bottom-left on desktop, top-centre on mobile.
 */
export function Toaster() {
  const isMobile = useIsMobile();
  return (
    <HotToaster
      position={isMobile ? "top-center" : "bottom-left"}
      gutter={10}
      containerStyle={isMobile ? { top: 12 } : { bottom: 24, left: 24 }}
      toastOptions={{
        duration: 4000,
        className:
          "!rounded-[12px] !bg-raised !text-ink !shadow-lift !border !border-line !px-3.5 !py-2.5 !text-sm !max-w-[min(420px,calc(100vw-24px))] !font-sans",
        success: { icon: <CheckCircleIcon weight="fill" className="size-5 shrink-0 text-leaf" /> },
        error: { icon: <WarningCircleIcon weight="fill" className="size-5 shrink-0 text-stamp" /> },
        loading: { icon: <Spinner size={18} className="text-ink-3" /> },
        blank: { icon: <InfoIcon weight="fill" className="size-5 shrink-0 text-sky" /> },
      }}
    />
  );
}

export default Toaster;
