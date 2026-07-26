import { motion } from "framer-motion";
import { ArrowRight, AlertCircle, LockKeyhole, Mail } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useEffect, FormEvent, useState } from "react";
import { Loader, PremiumButton } from "../components/BandhilkiUI";
import { useAuthStore } from "../store/useAuthStore";

export function LoginPage() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { login, isAuthenticated, isHydrated, admin } = useAuthStore();

  // After login, go back to where the user came from (or dashboard)
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? "/dashboard";

  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError]         = useState<string | null>(null);

  // ── Auto-redirect if already logged in ─────────────────────────────────────
  useEffect(() => {
    if (isHydrated && isAuthenticated) {
      let target = from;
      if (admin?.role === "scanner" && (from === "/dashboard" || from === "/")) {
        target = "/scanner";
      }
      navigate(target, { replace: true });
    }
  }, [isHydrated, isAuthenticated, admin, from, navigate]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const result = await login(email, password);
      if (result.ok) {
        const admin = useAuthStore.getState().admin;
        let target = from;
        if (admin?.role === "scanner" && (from === "/dashboard" || from === "/")) {
          target = "/scanner";
        }
        navigate(target, { replace: true });
      } else {
        setError(result.message ?? "Invalid email or password");
      }
    } catch {
      setError("Network error — please try again");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#09090b] p-6 text-white">
      {/* Background glows */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(239,68,68,0.18),transparent_25%),radial-gradient(circle_at_75%_18%,rgba(168,85,247,0.18),transparent_26%),radial-gradient(circle_at_50%_80%,rgba(249,115,22,0.08),transparent_24%)]" />

      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45 }}
        className="glass-panel relative z-10 w-full max-w-md rounded-[32px] p-8"
      >
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-20 w-auto items-center justify-center">
            <img 
              src="/logo.png?v=2" 
              alt="Bandhilki Logo" 
              className="h-full w-auto object-contain drop-shadow-[0_0_30px_rgba(251,113,133,0.3)]" 
            />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">Hub Login</h1>
          <p className="mt-3 text-sm leading-6 text-zinc-400">
            Enter your official <span className="font-semibold text-rose-400">@bandhilki.in</span> credentials to access the BANDHILKI premium dashboard and attendance control center.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email */}
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-zinc-300">Email Address</span>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                required
                autoComplete="email"
                className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] pl-11 pr-4 text-white outline-none placeholder:text-zinc-500 focus:border-fuchsia-500/40"
                placeholder="username@bandhilki.in"
              />
            </div>
            <p className="mt-1.5 text-xs text-zinc-500">Official domain: @bandhilki.in</p>
          </label>

          {/* Password */}
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-zinc-300">Password</span>
            <div className="relative">
              <LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                required
                autoComplete="current-password"
                className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] pl-11 pr-4 text-white outline-none placeholder:text-zinc-500 focus:border-fuchsia-500/40"
                placeholder="••••••••"
              />
            </div>
          </label>

          {/* Error message */}
          {error ? (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <p className="text-sm text-rose-300">{error}</p>
            </motion.div>
          ) : null}

          <PremiumButton type="submit" size="lg" className="w-full justify-center" disabled={isLoading}>
            {isLoading
              ? <Loader label="Authenticating" />
              : <><span>Login to Dashboard</span><ArrowRight className="h-4 w-4" /></>
            }
          </PremiumButton>
        </form>
      </motion.div>
    </div>
  );
}
