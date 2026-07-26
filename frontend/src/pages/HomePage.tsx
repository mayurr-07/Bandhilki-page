import { motion, useInView, useMotionValue, useSpring, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Award,
  Bolt,
  Camera,
  Crown,
  FileSpreadsheet,
  Menu,
  QrCode,
  Radio,
  Sparkles,
  TicketCheck,
  Users,
  Video,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
// No imports from BandhilkiUI used in this premium variant.

const NAV_ITEMS = ["Experience", "Journey", "Community", "Access"];

const FEATURES = [
  { title: "Creator Meetups", copy: "Intimate, high-energy fan gatherings curated exclusively for the legend's community.", icon: Users, color: "from-rose-500 to-red-600", shadow: "shadow-rose-500/20" },
  { title: "Exclusive Event Access", copy: "Not everyone gets in. Premium passes for those who truly belong.", icon: Crown, color: "from-amber-500 to-orange-600", shadow: "shadow-amber-500/20" },
  { title: "QR Entry Experience", copy: "Seamless check-in with unique digital passes. No chaos, pure energy.", icon: QrCode, color: "from-fuchsia-500 to-purple-600", shadow: "shadow-fuchsia-500/20" },
  { title: "Real-Time Attendance", copy: "Watch the community grow live. Every scan is a story.", icon: Radio, color: "from-emerald-500 to-teal-600", shadow: "shadow-emerald-500/20" },
  { title: "Fan Experiences", copy: "Creator-fan moments that become legends. This is bigger than content.", icon: Video, color: "from-sky-500 to-blue-600", shadow: "shadow-sky-500/20" },
  { title: "Instant Registrations", copy: "Sign up, get selected, walk in. The fastest creator event pipeline ever built.", icon: Zap, color: "from-violet-500 to-indigo-600", shadow: "shadow-violet-500/20" },
];

const JOURNEY_STEPS = [
  { label: "Register", sub: "Join the movement", icon: FileSpreadsheet },
  { label: "Get QR Pass", sub: "Your digital key", icon: QrCode },
  { label: "Enter Event", sub: "Walk in like a legend", icon: TicketCheck },
  { label: "Meet The Community", sub: "Pure energy", icon: Camera },
  { label: "Be Part Of The Legend", sub: "This is just the beginning", icon: Sparkles },
];

const SOCIAL_PROOF = [
  { value: 7000, suffix: "+", label: "Community Members" },
  { value: 300, suffix: "+", label: "Creator Events" },
  { value: 100, suffix: "%", label: "QR Verified Entry" },
  { value: 24, suffix: "/7", label: "Live Event Control" },
];

/**
 * REFINED IMMERSIVE LIGHT FIELD
 * Improved particle depth, mouse-interactivity, and cinematic easing.
 */
function ImmersiveLightField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let frame = 0;
    let disposed = false;
    let cleanup = () => {};

    async function init() {
      const canvas = canvasRef.current;
      if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const THREE = await import("three");
      if (disposed || !canvasRef.current) return;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 100);
      camera.position.z = 8;

      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

      // Main cinematic particle field
      const mainGeo = new THREE.BufferGeometry();
      const mainCount = window.innerWidth < 768 ? 800 : 2200;
      const mainPos = new Float32Array(mainCount * 3);
      const mainCol = new Float32Array(mainCount * 3);

      for (let i = 0; i < mainCount; i++) {
        mainPos[i * 3] = (Math.random() - 0.5) * 24;
        mainPos[i * 3 + 1] = (Math.random() - 0.5) * 16;
        mainPos[i * 3 + 2] = (Math.random() - 0.5) * 14;

        const r = Math.random();
        if (r < 0.4) { mainCol[i * 3] = 0.96; mainCol[i * 3 + 1] = 0.25; mainCol[i * 3 + 2] = 0.37; } // Rose
        else if (r < 0.7) { mainCol[i * 3] = 0.85; mainCol[i * 3 + 1] = 0.27; mainCol[i * 3 + 2] = 0.94; } // Fuchsia
        else { mainCol[i * 3] = 0.96; mainCol[i * 3 + 1] = 0.62; mainCol[i * 3 + 2] = 0.04; } // Amber
      }
      mainGeo.setAttribute("position", new THREE.BufferAttribute(mainPos, 3));
      mainGeo.setAttribute("color", new THREE.BufferAttribute(mainCol, 3));

      const mainMat = new THREE.PointsMaterial({ 
        size: 0.045, 
        vertexColors: true, 
        transparent: true, 
        opacity: 0.9, 
        depthWrite: false, 
        blending: THREE.AdditiveBlending 
      });
      const mainParticles = new THREE.Points(mainGeo, mainMat);
      scene.add(mainParticles);

      // Gold dust particles for cinematic texture
      const goldGeo = new THREE.BufferGeometry();
      const goldCount = window.innerWidth < 768 ? 300 : 900;
      const goldPos = new Float32Array(goldCount * 3);
      for (let i = 0; i < goldCount; i++) {
        goldPos[i * 3] = (Math.random() - 0.5) * 20;
        goldPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
        goldPos[i * 3 + 2] = (Math.random() - 0.5) * 12;
      }
      goldGeo.setAttribute("position", new THREE.BufferAttribute(goldPos, 3));
      const goldMat = new THREE.PointsMaterial({ 
        color: new THREE.Color("#fbbf24"), 
        size: 0.02, 
        transparent: true, 
        opacity: 0.4, 
        depthWrite: false, 
        blending: THREE.AdditiveBlending 
      });
      const goldParticles = new THREE.Points(goldGeo, goldMat);
      scene.add(goldParticles);

      const resize = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };

      // Mouse Parallax Logic
      const mouse = { x: 0, y: 0 };
      const targetMouse = { x: 0, y: 0 };
      const onMouseMove = (e: MouseEvent) => {
        targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        targetMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
      };
      window.addEventListener("mousemove", onMouseMove);

      let t = 0;
      const animate = () => {
        t += 0.0005;
        
        // Smooth mouse damping
        mouse.x += (targetMouse.x - mouse.x) * 0.04;
        mouse.y += (targetMouse.y - mouse.y) * 0.04;

        mainParticles.rotation.y = t * 0.5 + mouse.x * 0.12;
        mainParticles.rotation.x = mouse.y * 0.08;
        
        goldParticles.rotation.y = -t * 0.3 - mouse.x * 0.08;
        goldParticles.rotation.x = -mouse.y * 0.05;

        frame = window.requestAnimationFrame(animate);
        renderer.render(scene, camera);
      };

      resize();
      animate();
      window.addEventListener("resize", resize);
      cleanup = () => {
        window.cancelAnimationFrame(frame);
        window.removeEventListener("resize", resize);
        window.removeEventListener("mousemove", onMouseMove);
        mainGeo.dispose(); mainMat.dispose();
        goldGeo.dispose(); goldMat.dispose();
        renderer.dispose();
      };
    }

    void init();
    return () => { disposed = true; cleanup(); };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-60" aria-hidden="true" />;
}

function AnimatedCounter({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const count = useMotionValue(0);
  const spring = useSpring(count, { stiffness: 45, damping: 15 });
  const [display, setDisplay] = useState("0");

  useEffect(() => {
    const unsub = spring.on("change", (latest) => setDisplay(Math.round(latest).toLocaleString()));
    return unsub;
  }, [spring]);

  useEffect(() => { if (inView) count.set(value); }, [count, inView, value]);

  return <span ref={ref} className="bg-gradient-to-b from-white to-zinc-500 bg-clip-text text-transparent">{display}{suffix}</span>;
}

function MobileNav({ isOpen, onClose, hubRoute, isAuthenticated }: { isOpen: boolean; onClose: () => void; hubRoute: string; isAuthenticated: boolean }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          exit={{ opacity: 0 }} 
          className="fixed inset-0 z-[100] bg-black/90 p-4 backdrop-blur-3xl lg:hidden" 
          onClick={onClose}
        >
          <motion.div 
            initial={{ y: -30, opacity: 0, scale: 0.95 }} 
            animate={{ y: 0, opacity: 1, scale: 1 }} 
            exit={{ y: -20, opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="mx-auto mt-20 max-w-sm rounded-[34px] border border-white/10 bg-zinc-950/90 p-6 shadow-[0_0_80px_rgba(244,63,94,0.15)]" 
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-8 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10">
                  <Crown className="h-6 w-6 text-rose-300" />
                </div>
                <p className="text-xl font-bold tracking-tight text-white">BANDHILKI</p>
              </div>
              <button className="rounded-2xl border border-white/10 p-2.5 text-zinc-300 hover:bg-white/5" onClick={onClose}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-3">
              {NAV_ITEMS.map((item) => (
                <a key={item} href={`#${item.toLowerCase()}`} onClick={onClose} className="group flex items-center justify-between rounded-2xl border border-white/8 bg-white/[0.03] px-5 py-4 text-sm font-medium text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white">
                  {item}
                  <ArrowRight className="h-4 w-4 opacity-0 transition-all group-hover:translate-x-1 group-hover:opacity-100" />
                </a>
              ))}
              <Link to={hubRoute} onClick={onClose} className="mt-4 rounded-2xl bg-gradient-to-r from-rose-600 via-red-500 to-fuchsia-600 px-5 py-4 text-center text-sm font-bold text-white shadow-[0_0_35px_rgba(244,63,94,0.3)]">
                {isAuthenticated ? "Enter the Hub" : "Join the Movement"}
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function HomePage() {
  const { isAuthenticated, admin, isHydrated } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const hubRoute = useMemo(() => {
    if (!isHydrated) return "/"; // Keep on home while hydrating
    if (!isAuthenticated) return "/login";
    return admin?.role === "scanner" ? "/scanner" : "/dashboard";
  }, [isHydrated, isAuthenticated, admin]);
  const journeyRef = useRef<HTMLDivElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);

  const heroWords = useMemo(() => ["Join", "the", "legend.", "Be", "part", "of", "the", "experience."], []);

  const handleMenuToggle = useCallback(() => setMobileOpen(prev => !prev), []);

  useEffect(() => {
    let cleanup = () => {};
    async function animate() {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger")
      ]);
      gsap.registerPlugin(ScrollTrigger);
      const ctx = gsap.context(() => {
        // REFINED HERO ENTRANCE
        gsap.fromTo(".gsap-hero", 
          { y: 40, opacity: 0, filter: "blur(10px)" }, 
          { y: 0, opacity: 1, filter: "blur(0px)", duration: 1.4, stagger: 0.12, ease: "expo.out" as any }
        );

        // REFINED FEATURES STAGGER
        gsap.fromTo(".gsap-features", 
          { y: 50, opacity: 0 }, 
          { 
            y: 0, opacity: 1, duration: 0.9, stagger: 0.1, ease: "power4.out",
            scrollTrigger: { trigger: "#experience", start: "top 80%" } 
          }
        );

        // JOURNEY FLOW
        gsap.fromTo(".journey-card", 
          { y: 40, opacity: 0, scale: 0.95 }, 
          { 
            y: 0, opacity: 1, scale: 1, duration: 0.8, stagger: 0.15, ease: "back.out(1.4)",
            scrollTrigger: { trigger: journeyRef.current, start: "top 75%" } 
          }
        );

        // FINAL CTA PULSE
        gsap.fromTo(".gsap-cta", 
          { y: 30, opacity: 0, scale: 0.98 }, 
          { 
            y: 0, opacity: 1, scale: 1, duration: 1.1, stagger: 0.12, ease: "power3.out",
            scrollTrigger: { trigger: ctaRef.current, start: "top 80%" } 
          }
        );
      });
      cleanup = () => ctx.revert();
    }
    void animate();
    return () => cleanup();
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#030304] text-white">
      <ImmersiveLightField />
      
      {/* ATMOSPHERIC DEPTH LAYERS */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_25%,rgba(244,63,94,0.12),transparent_35%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(245,158,11,0.08),transparent_25%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_100%,rgba(168,85,247,0.06),transparent_40%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,3,4,0.1),#030304_95%)]" />
      </div>

      <MobileNav 
        isOpen={mobileOpen} 
        onClose={() => setMobileOpen(false)} 
        hubRoute={hubRoute}
        isAuthenticated={isAuthenticated}
      />

      {/* REFINED NAVIGATION */}
      <header className="fixed left-0 right-0 top-0 z-50 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between rounded-[28px] border border-white/10 bg-black/40 px-5 py-3.5 backdrop-blur-3xl shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
          <Link to="/" className="flex items-center gap-3.5 group">
            <div className="flex h-12 w-auto shrink-0 items-center justify-center transition-all duration-300 group-hover:scale-105">
              <img 
                src="/logo.png?v=2" 
                alt="BANDHILKI" 
                className="h-full w-auto object-contain drop-shadow-[0_0_20px_rgba(244,63,94,0.3)]" 
              />
            </div>
            <div className="hidden min-w-0 flex-col sm:flex">
              <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-zinc-500">Official Platform</p>
            </div>
          </Link>
          
          <nav className="hidden items-center gap-9 text-xs font-bold uppercase tracking-[0.15em] text-zinc-400 lg:flex">
            {NAV_ITEMS.map(item => (
              <a key={item} href={`#${item.toLowerCase()}`} className="relative transition hover:text-white group">
                {item}
                <span className="absolute -bottom-1.5 left-0 h-0.5 w-0 bg-rose-500 transition-all group-hover:w-full" />
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-4 lg:flex">
            <Link 
              to={hubRoute} 
              className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-zinc-300 transition hover:bg-white/[0.09] hover:text-white"
            >
              Admin Hub
            </Link>
            <Link 
              to={hubRoute} 
              className="rounded-2xl bg-gradient-to-r from-rose-600 via-red-500 to-fuchsia-600 px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-white shadow-[0_0_25px_rgba(244,63,94,0.3)] transition hover:shadow-[0_0_45px_rgba(244,63,94,0.45)] hover:-translate-y-0.5"
            >
              {isAuthenticated ? "Enter Hub" : "Enter Now"}
            </Link>
          </div>

          <button className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-zinc-200 transition active:scale-90 lg:hidden" onClick={handleMenuToggle}>
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="relative z-10">
        {/* REFINED HERO SECTION */}
        <section className="flex min-h-screen items-center justify-center px-4 pb-20 pt-40 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl text-center">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
              className="gsap-hero mb-8 inline-flex items-center gap-2.5 rounded-full border border-amber-500/30 bg-amber-500/[0.07] px-6 py-2.5 text-[10px] font-black uppercase tracking-[0.3em] text-amber-200 shadow-[0_0_30px_rgba(245,158,11,0.1)]"
            >
              <Award className="h-4 w-4" /> THE LEGEND LAUNCHES SOMETHING BIG
            </motion.div>

            <h1 className="gsap-hero max-w-5xl text-[clamp(4.2rem,16vw,14rem)] font-black uppercase leading-[0.8] tracking-[-0.08em] filter drop-shadow-[0_20px_30px_rgba(0,0,0,0.6)]">
              <span className="bg-gradient-to-b from-white via-amber-200 to-rose-600 bg-clip-text text-transparent">BANDHILKI</span>
            </h1>

            <div className="gsap-hero mt-8 flex flex-wrap justify-center items-center gap-x-4 gap-y-2 text-[clamp(1.8rem,6vw,5rem)] font-black leading-none tracking-[-0.06em] text-[#f4f4f5]/90">
              {heroWords.map((word, idx) => (
                <span 
                  key={`${word}-${idx}`} 
                  className={`inline-block py-4 -my-4 ${word === "legend." ? "bg-gradient-to-b from-[#fef3c7] via-[#fbbf24] to-[#fb7185] bg-clip-text text-transparent filter drop-shadow-[0_4px_12px_rgba(251,113,133,0.15)]" : ""}`}
                >
                  {word}
                </span>
              ))}
            </div>

            <p className="gsap-hero mx-auto mt-10 max-w-2xl text-lg font-medium leading-relaxed text-zinc-400/90 sm:text-xl lg:text-2xl">
              The definitive community platform built for Shreeman Legend. Exclusive events, seamless QR entry, and pure legendary energy.
            </p>

            <div className="gsap-hero mt-14 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link to={hubRoute} className="group relative inline-flex h-16 items-center justify-center gap-3 rounded-[24px] bg-gradient-to-r from-rose-600 via-red-500 to-fuchsia-600 px-10 font-black uppercase tracking-widest text-white shadow-[0_0_50px_rgba(244,63,94,0.35)] transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_0_80px_rgba(244,63,94,0.5)]">
                {isAuthenticated ? "Enter Hub" : "Start Journey"} <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1.5" />
              </Link>
              <Link to={hubRoute} className="inline-flex h-16 items-center justify-center rounded-[24px] border border-white/10 bg-white/[0.05] px-10 font-bold uppercase tracking-widest text-white backdrop-blur-xl transition-all duration-500 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.1]">
                Creator Access
              </Link>
            </div>

            <div className="gsap-hero mt-20 grid grid-cols-3 gap-4 max-w-lg mx-auto">
              {[{ n: "7,000+", l: "Loyalists" }, { n: "300+", l: "Gatherings" }, { n: "100%", l: "Verified" }].map((s) => (
                <div key={s.l} className="rounded-3xl border border-white/[0.08] bg-white/[0.02] py-5 backdrop-blur-md">
                  <p className="text-3xl font-black tracking-tighter text-white sm:text-4xl">{s.n}</p>
                  <p className="mt-1 text-[9px] font-black uppercase tracking-[0.2em] text-zinc-500">{s.l}</p>
                </div>
              ))}
            </div>

            {/* PREMIUM SIGNATURE SECTION */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, ease: [0.19, 1, 0.22, 1], delay: 0.2 }}
              className="relative mx-auto mt-[64px] mb-[40px] flex max-w-[760px] flex-col items-center justify-center text-center"
            >
              {/* Background Glow */}
              <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(255,232,168,0.04)_0%,transparent_60%)] blur-2xl" />

              {/* Small Heading */}
              <h3 className="text-[12px] font-normal uppercase tracking-[8px] text-[#D8B66A]/65 sm:text-[14px]">
                Developed By
              </h3>

              {/* Main Title */}
              <motion.h2 
                whileHover={{ scale: 1.01 }}
                className="mt-3 text-3xl font-black uppercase tracking-wide text-transparent bg-clip-text filter drop-shadow-[0_0_15px_rgba(255,211,124,0.15)] hover:drop-shadow-[0_0_25px_rgba(255,211,124,0.25)] sm:text-4xl lg:text-[40px] transition-all duration-300"
                style={{ backgroundImage: 'linear-gradient(to bottom, #FFE8A8, #FFD37C, #FFB35C, #FF8A5C)' }}
              >
                Team PM Production
              </motion.h2>

              {/* Divider */}
              <div className="my-8 flex items-center justify-center gap-4">
                <div className="h-[1px] w-12 bg-gradient-to-r from-transparent to-[#D8B66A]/30 sm:w-20" />
                <span className="text-[10px] text-[#D8B66A]/40">✦</span>
                <div className="h-[1px] w-12 bg-gradient-to-l from-transparent to-[#D8B66A]/30 sm:w-20" />
              </div>

              {/* Contributors */}
              <div className="flex flex-col items-center justify-center gap-8 sm:flex-row sm:gap-12">
                
                {/* Contributor 1 */}
                <motion.div 
                  whileHover={{ scale: 1.02 }}
                  className="group relative flex flex-col items-center gap-1 transition-all duration-300"
                >
                  <p className="text-[20px] font-bold text-[#F7F5F2] drop-shadow-[0_0_10px_rgba(247,245,242,0.1)] sm:text-[24px]">
                    Mayur Rayphale
                  </p>
                  <p className="text-[10px] font-medium uppercase tracking-[2px] text-[#D8B66A]/70 sm:text-[11px]">
                    Developer
                  </p>
                  <div className="absolute -bottom-2 left-1/2 h-[1px] w-0 -translate-x-1/2 bg-[#F7F5F2]/30 transition-all duration-300 group-hover:w-full" />
                </motion.div>

                {/* Separator */}
                <div className="hidden h-10 w-[1px] bg-[#D8B66A]/20 sm:block" />

                {/* Contributor 2 */}
                <motion.div 
                  whileHover={{ scale: 1.02 }}
                  className="group relative flex flex-col items-center gap-1 transition-all duration-300"
                >
                  <p className="text-[20px] font-bold text-[#F7F5F2] drop-shadow-[0_0_10px_rgba(247,245,242,0.1)] sm:text-[24px]">
                    Kiran Kshirsagar
                  </p>
                  <p className="text-[10px] font-medium uppercase tracking-[2px] text-[#D8B66A]/70 sm:text-[11px]">
                    Guidance & Leadership
                  </p>
                  <div className="absolute -bottom-2 left-1/2 h-[1px] w-0 -translate-x-1/2 bg-[#F7F5F2]/30 transition-all duration-300 group-hover:w-full" />
                </motion.div>

              </div>
            </motion.div>
          </div>
        </section>

        {/* FEATURES (EXPERIENCE) */}
        <section id="experience" className="relative px-4 py-32 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-20 max-w-3xl">
              <p className="text-[11px] font-black uppercase tracking-[0.4em] text-rose-500">The Legend Experience</p>
              <h2 className="mt-4 text-5xl font-black tracking-tight text-white sm:text-7xl lg:text-8xl leading-[0.85]">Pure. Exclusive.<br />Evolved.</h2>
            </div>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {FEATURES.map((f, i) => {
                const Icon = f.icon;
                return (
                  <motion.div 
                    key={f.title} 
                    initial={{ opacity: 0, y: 30 }} 
                    whileInView={{ opacity: 1, y: 0 }} 
                    viewport={{ once: true, margin: "-60px" }} 
                    transition={{ duration: 0.7, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                    className="gsap-features group relative overflow-hidden rounded-[40px] border border-white/[0.07] bg-white/[0.02] p-8 transition-all duration-700 hover:-translate-y-2 hover:border-white/[0.15] hover:bg-white/[0.05]"
                  >
                    <div className={`mb-8 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br ${f.color} text-white shadow-2xl ${f.shadow} group-hover:scale-110 transition-transform duration-500`}><Icon className="h-7 w-7" /></div>
                    <h3 className="text-2xl font-bold tracking-tight text-white">{f.title}</h3>
                    <p className="mt-4 text-base leading-relaxed text-zinc-400 group-hover:text-zinc-300 transition-colors">{f.copy}</p>
                    <div className={`absolute inset-0 bg-gradient-to-br ${f.color} opacity-0 transition-opacity duration-700 group-hover:opacity-[0.03]`} />
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* COMMUNITY DEPTH SECTION */}
        <section id="community" className="px-4 py-32 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl rounded-[50px] border border-white/[0.08] bg-[radial-gradient(circle_at_top,rgba(244,63,94,0.1),transparent_50%),rgba(255,255,255,0.015)] p-8 sm:p-14 backdrop-blur-2xl shadow-2xl">
            <div className="grid items-center gap-16 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="space-y-8">
                <p className="text-[11px] font-black uppercase tracking-[0.4em] text-amber-500">Invitation Only</p>
                <h2 className="text-5xl font-black tracking-tight text-white sm:text-7xl leading-[0.85]">This is higher<br />tier community.</h2>
                <p className="text-lg font-medium leading-relaxed text-zinc-400">Bandhilki isn't for everyone. It's a curated ecosystem for the selected few. Premium entry, legendary encounters, zero friction.</p>
                
                <div className="grid grid-cols-2 gap-5 pt-4 sm:grid-cols-3">
                  {[
                    { icon: Crown, label: "Legend Tier", desc: "Premium Access" },
                    { icon: Users, label: "Outer Circle", desc: "Core Community" },
                    { icon: Bolt, label: "No Lag", desc: "Instant Verification" },
                  ].map((c) => (
                    <div key={c.label} className="group rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 hover:bg-white/[0.07] transition-all">
                      <div className="h-10 w-10 flex items-center justify-center rounded-2xl bg-white/5 mb-4 group-hover:scale-110 transition-transform">
                        <c.icon className="h-5 w-5 text-amber-400" />
                      </div>
                      <p className="text-sm font-black uppercase tracking-wider text-white">{c.label}</p>
                      <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-zinc-500">{c.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="relative">
                <div className="absolute -inset-20 rounded-full bg-rose-600/10 blur-[120px] opacity-50" />
                <div className="relative grid gap-5 sm:grid-cols-2">
                  {[
                    { title: "7,000+", sub: "Verified Members", color: "from-rose-500/30" },
                    { title: "300+", sub: "Premium Gatherings", color: "from-fuchsia-600/30" },
                    { title: "100%", sub: "Accuracy Rate", color: "from-amber-600/30" },
                    { title: "24/7", sub: "Live Analytics", color: "from-emerald-600/30" },
                  ].map((card) => (
                    <div key={card.title} className={`rounded-[40px] border border-white/[0.08] bg-gradient-to-br ${card.color} bg-white/[0.02] p-8 backdrop-blur-xl shadow-xl hover:translate-y-[-4px] transition-transform duration-500`}>
                      <p className="text-4xl font-black tracking-tighter text-white sm:text-5xl">{card.title}</p>
                      <p className="mt-3 text-xs font-black uppercase tracking-[0.2em] text-zinc-500">{card.sub}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* REFINED JOURNEY FLOW */}
        <section id="journey" className="px-4 py-32 sm:px-6 lg:px-8">
          <div ref={journeyRef} className="mx-auto max-w-7xl">
            <div className="mb-20 max-w-3xl">
              <p className="text-[11px] font-black uppercase tracking-[0.4em] text-fuchsia-500">The Workflow</p>
              <h2 className="mt-4 text-5xl font-black tracking-tight text-white sm:text-7xl leading-[0.85]">The Legend's Path.<br />Step by Step.</h2>
            </div>
            <div className="grid gap-5 md:grid-cols-5">
              {JOURNEY_STEPS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <div key={step.label} className="journey-card group relative rounded-[34px] border border-white/[0.08] bg-white/[0.02] p-7 transition-all duration-500 hover:-translate-y-2 hover:border-white/[0.15] hover:bg-white/[0.06]">
                    <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-rose-500/20 to-fuchsia-600/15 text-rose-300 shadow-lg group-hover:scale-110 transition-transform"><Icon className="h-6 w-6" /></div>
                    <p className="text-lg font-bold tracking-tight text-white">{step.label}</p>
                    <p className="mt-3 text-sm font-medium text-zinc-500 group-hover:text-zinc-400 transition-colors">{step.sub}</p>
                    <div className="mt-6 flex items-center gap-3">
                       <span className="h-px flex-1 bg-white/5 group-hover:bg-rose-500/30 transition-colors" />
                       <p className="text-[9px] font-black uppercase tracking-[0.3em] text-zinc-700">0{i + 1}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* REFINED SOCIAL PROOF */}
        <section className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="rounded-[50px] border border-white/[0.08] bg-white/[0.02] p-8 sm:p-16 text-center relative overflow-hidden">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 h-px w-2/3 bg-gradient-to-r from-transparent via-rose-500/50 to-transparent" />
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-rose-500">Live Statistics</p>
              <h2 className="mt-6 text-4xl font-black tracking-tight text-white sm:text-6xl">The Scale of Legend.</h2>
              
              <div className="mt-20 grid gap-8 md:grid-cols-2 xl:grid-cols-4">
                {SOCIAL_PROOF.map((s) => (
                  <div key={s.label} className="relative group">
                    <p className="text-4xl font-black tracking-tighter text-white sm:text-6xl lg:text-7xl">
                      <AnimatedCounter value={s.value} suffix={s.suffix} />
                    </p>
                    <p className="mt-6 text-xs font-black uppercase tracking-[0.3em] text-zinc-500 group-hover:text-zinc-300 transition-colors">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CINEMATIC FINAL CTA */}
        <section id="access" ref={ctaRef} className="px-4 py-40 sm:px-6 lg:px-8 relative">
          <div className="absolute inset-0 z-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] bg-rose-600/5 rounded-full blur-[140px]" />
          </div>

          <div className="gsap-cta mx-auto max-w-6xl rounded-[60px] border border-white/[0.1] bg-[radial-gradient(circle_at_center,rgba(244,63,94,0.22),transparent_60%),rgba(255,255,255,0.035)] p-10 text-center shadow-2xl sm:p-24 backdrop-blur-3xl">
            <div className="mb-8 inline-flex items-center gap-3 rounded-full border border-amber-500/40 bg-amber-500/[0.1] px-6 py-3 text-[10px] font-black uppercase tracking-[0.3em] text-amber-300">
              <Crown className="h-4 w-4" /> Final Selection Window Open
            </div>
            <h2 className="text-6xl font-black tracking-tighter text-white sm:text-8xl lg:text-9xl leading-[0.8]">Join the<br />Legends.</h2>
            <p className="mx-auto mt-10 max-w-2xl text-xl font-medium leading-relaxed text-zinc-400">Unlock exclusive entry. Mark your attendance. Experience the movement live with Shreeman Legend. This is the next level.</p>
            
            <div className="mt-16 flex flex-col items-center gap-5 sm:flex-row sm:justify-center">
              <Link 
                to={hubRoute} 
                className="group relative inline-flex h-18 items-center justify-center gap-4 rounded-[30px] bg-gradient-to-r from-rose-600 via-red-500 to-fuchsia-600 px-12 font-black uppercase tracking-widest text-white shadow-[0_0_60px_rgba(244,63,94,0.4)] transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_0_90px_rgba(244,63,94,0.6)]"
              >
                {isAuthenticated ? "Enter the Hub" : "Secure Your Spot"} 
                <ArrowRight className="h-6 w-6 transition-transform group-hover:translate-x-2" />
              </Link>
              <Link 
                to={hubRoute} 
                className="inline-flex h-18 items-center justify-center rounded-[30px] border border-white/10 bg-white/[0.06] px-12 font-bold uppercase tracking-widest text-white backdrop-blur-xl transition-all duration-500 hover:-translate-y-1.5 hover:border-white/20 hover:bg-white/[0.12]"
              >
                Creator Hub
              </Link>
            </div>
          </div>
        </section>

        {/* CINEMATIC FOOTER */}
        <footer className="px-4 pb-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl rounded-[34px] border border-white/[0.08] bg-white/[0.03] px-10 py-8 text-xs font-bold uppercase tracking-[0.2em] text-zinc-500 backdrop-blur-2xl">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <Crown className="h-5 w-5 text-rose-500" />
                <p>© 2026 BANDHILKI HUB. Shreeman Legend Universe.</p>
              </div>
              <div className="flex gap-8">
                <a href="#" className="hover:text-white transition-colors">Privacy</a>
                <a href="#" className="hover:text-white transition-colors">Terms</a>
                <a href="#" className="hover:text-white transition-colors">Contact</a>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
