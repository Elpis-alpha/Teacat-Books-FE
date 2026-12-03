"use client";
import { MotionConfig } from "motion/react";
import NextTopLoader from "nextjs-toploader";
import { usePathname } from "next/navigation";
import { ReactNode, useEffect } from "react";
import { Provider } from "react-redux";
import { CommandSearch } from "@/source/components/general/CommandSearch";
import { CookieNotice } from "@/source/components/general/CookieNotice";
import FetchAppData from "@/source/components/general/FetchAppData";
import Footer from "@/source/components/general/Footer";
import { MobileTabBar } from "@/source/components/general/MobileTabBar";
import { TopBar } from "@/source/components/general/TopBar";
import ModalsContainer from "@/source/components/modals/ModalsContainer";
import { ConfirmProvider } from "@/source/components/ui/ConfirmDialog";
import { Toaster } from "@/source/components/ui/Toaster";
import { TooltipProvider } from "@/source/components/ui/Tooltip";
import { ThemeProvider } from "@/source/lib/theme";
import { notifyRouteRendered } from "@/source/lib/viewTransition";
import store from "@/source/store/store";

/** Resolves a pending cover-morph view transition once the new route rendered. */
function ViewTransitionSync() {
  const pathname = usePathname();
  useEffect(() => {
    notifyRouteRendered(pathname);
  }, [pathname]);
  return null;
}

/**
 * The store as the server rendered it (nothing has been dispatched yet when this
 * module loads). react-redux uses it as the `useSyncExternalStore` server
 * snapshot, so a subtree that hydrates late (a page behind a Suspense/loading
 * boundary) still hydrates against this state even if the session restore has
 * already updated the store, then re-renders with the live state. Without it,
 * signed-in or signed-out UI hydrates against the "loading" HTML and React
 * throws a hydration mismatch.
 */
const serverState = store.getState();

const AppProvider = ({ children }: { children: ReactNode }) => {
  return (
    <Provider store={store} serverState={serverState}>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <TooltipProvider>
            <ConfirmProvider>
              <NextTopLoader color="var(--leaf)" height={2} showSpinner={false} shadow={false} zIndex={1600} />
              <TopBar />
              {children}
              <Footer />
              <MobileTabBar />
              <ModalsContainer />
              <CookieNotice />
              <CommandSearch />
              <Toaster />
              <FetchAppData />
              <ViewTransitionSync />
            </ConfirmProvider>
          </TooltipProvider>
        </MotionConfig>
      </ThemeProvider>
    </Provider>
  );
};
export default AppProvider;
