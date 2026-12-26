import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Footer } from "./components/layout/Footer";
import { MinimalFooter } from "./components/layout/MinimalFooter";
import { Navbar } from "./components/layout/Navbar";
import { CustomCursor } from "./components/motion/CustomCursor";
import { ContributorsPage } from "./pages/ContributorsPage";
import { DynamicGeneratorPage } from "./pages/DynamicGeneratorPage";
import { ErrorPage } from "./pages/ErrorPage";
import { LandingPage } from "./pages/LandingPage";
import { CookiePolicyPage, PrivacyPolicyPage, TermsPage } from "./pages/LegalPages";
import { MyQRsPage } from "./pages/MyQRsPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ShortLinkRedirect } from "./pages/ShortLinkRedirect";
import { SignInPage } from "./pages/SignInPage";
import { StaticGeneratorPage } from "./pages/StaticGeneratorPage";
import { AuthProvider, useAuth } from "./services/auth";
import { ThemeProvider } from "./services/theme";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Route guard: when signed in, /signin redirects to home. */
function RequireAnon({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 });
  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-accent"
      style={{ scaleX }}
    />
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  // Backend OAuth/resolver failures redirect to `{FRONTEND_URL}/?error=...`.
  const queryError = new URLSearchParams(location.search).get("error");

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname + location.search}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        {queryError ? (
          <ErrorPage code={queryError} />
        ) : (
          <Routes location={location}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/signin" element={<RequireAnon><SignInPage /></RequireAnon>} />
            <Route path="/create/static" element={<StaticGeneratorPage />} />
            <Route path="/create/dynamic" element={<DynamicGeneratorPage />} />
            <Route path="/contributors" element={<ContributorsPage />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/cookies" element={<CookiePolicyPage />} />
            <Route path="/my-qrs" element={<MyQRsPage />} />
            <Route path="/r/:slug" element={<ShortLinkRedirect />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

function SiteFooter() {
  const { pathname } = useLocation();
  return pathname === "/" ? <Footer /> : <MinimalFooter />;
}

const SITE_ORIGIN = "https://qr.inovuslabs.org";

const ROUTE_META: Record<string, { title: string; canonical: string }> = {
  "/": { title: "INOQR — Free Static & Dynamic QR Generator", canonical: `${SITE_ORIGIN}/` },
  "/create/static": { title: "Create a Static QR — INOQR", canonical: `${SITE_ORIGIN}/create/static` },
  "/create/dynamic": { title: "Create a Dynamic QR — INOQR", canonical: `${SITE_ORIGIN}/create/dynamic` },
  "/contributors": { title: "Contributors — INOQR", canonical: `${SITE_ORIGIN}/contributors` },
  "/privacy": { title: "Privacy Policy — INOQR", canonical: `${SITE_ORIGIN}/privacy` },
  "/terms": { title: "Terms of Service — INOQR", canonical: `${SITE_ORIGIN}/terms` },
  "/cookies": { title: "Cookie Policy — INOQR", canonical: `${SITE_ORIGIN}/cookies` },
  "/signin": { title: "Sign in — INOQR", canonical: `${SITE_ORIGIN}/signin` },
  "/my-qrs": { title: "My QRs — INOQR", canonical: `${SITE_ORIGIN}/my-qrs` },
};

/** Keeps <title> and <link rel="canonical"> aligned with the active route. */
function RouteMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const key = pathname.replace(/\/+$/, "") || "/";
    const meta = ROUTE_META[key];
    if (!meta) return;
    document.title = meta.title;
    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = meta.canonical;
  }, [pathname]);
  return null;
}

function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <CustomCursor />
      <ScrollProgress />
      <ScrollToTop />
      <RouteMeta />
      <Navbar />
      <main className="flex-1 pt-[72px]">
        <AnimatedRoutes />
      </main>
      <SiteFooter />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
