import { AnimatePresence, motion } from "framer-motion";
import { type ReactNode, useState, useEffect } from "react";
import { Sidebar, Topbar } from "../components/BandhilkiUI";
import { useAuthStore } from "../store/useAuthStore";
import { cn } from "../utils/cn";

export function DashboardLayout({
  title,
  subtitle,
  children,
  rightPanel,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  rightPanel?: ReactNode;
}) {
  const admin = useAuthStore((state) => state.admin);
  if (!admin) return null;

  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window !== "undefined") {
      return window.matchMedia("(min-width: 1280px)").matches;
    }
    return true;
  });

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1280px)");
    const listener = (e: MediaQueryListEvent) => {
      setIsDesktop(e.matches);
    };
    if (media.addEventListener) {
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    } else {
      media.addListener(listener);
      return () => media.removeListener(listener);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#09090b] text-white">
      {/* Background gradients */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_10%_20%,rgba(244,63,94,0.08),transparent_26%),radial-gradient(circle_at_90%_10%,rgba(139,92,246,0.08),transparent_24%),radial-gradient(circle_at_55%_70%,rgba(249,115,22,0.05),transparent_22%)]" />
      
      <div className="relative mx-auto max-w-[1920px] px-3 py-4 sm:px-5 lg:px-6 lg:py-6">
        {/* Desktop Layout (XL+) */}
        {isDesktop && (
          <div className={cn(
            "hidden xl:grid xl:gap-5 2xl:gap-6",
            rightPanel 
              ? "xl:grid-cols-[280px_minmax(0,1fr)_360px] 2xl:grid-cols-[300px_minmax(0,1fr)_400px]" 
              : "xl:grid-cols-[280px_minmax(0,1fr)] 2xl:grid-cols-[300px_minmax(0,1fr)]"
          )}>
            <Sidebar admin={admin} />
            <div className="min-w-0">
              <Topbar admin={admin} title={title} subtitle={subtitle} />
              <motion.main 
                initial={{ opacity: 0, y: 12 }} 
                animate={{ opacity: 1, y: 0 }} 
                transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                className="min-h-[calc(100vh-12rem)]"
              >
                {children}
              </motion.main>
            </div>
            {rightPanel && <div className="min-w-0 h-fit sticky top-6">{rightPanel}</div>}
          </div>
        )}

        {/* Tablet/Mobile Layout (<XL) */}
        {!isDesktop && (
          <div className="xl:hidden flex flex-col gap-5 min-w-0">
            <Topbar
              admin={admin}
              title={title}
              subtitle={subtitle}
              onMenuClick={() => setIsMobileOpen(true)}
            />
            <motion.main
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
              className="flex flex-col gap-5 min-w-0"
            >
              <div className="min-w-0">{children}</div>
              {rightPanel && <div className="min-w-0">{rightPanel}</div>}
            </motion.main>
          </div>
        )}
      </div>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isMobileOpen ? (
          <div className="fixed inset-0 z-[110] xl:hidden">
            <motion.div
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileOpen(false)}
            />
            <motion.div
              className="relative h-full w-[280px] max-w-[85vw]"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-full p-4">
                <Sidebar admin={admin} />
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
