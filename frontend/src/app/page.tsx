"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { authApi } from "@/lib/api";
import { saveAuth, isAuthenticated } from "@/lib/auth";
import {
  TrendingUp,
  Shield,
  Brain,
  BarChart3,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";

const features = [
  { icon: Brain, label: "AI Summaries", desc: "LLM-generated executive insights" },
  { icon: TrendingUp, label: "Revenue Trends", desc: "Interactive financial charts" },
  { icon: Shield, label: "Anomaly Detection", desc: "Isolation Forest ML engine" },
  { icon: BarChart3, label: "Metrics Engine", desc: "Liquidity, debt & stress scores" },
];

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [form, setForm] = useState({ username: "", email: "", password: "" });

  useEffect(() => {
    if (isAuthenticated()) router.replace("/dashboard");
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let res;
      if (mode === "signup") {
        res = await authApi.signup(form.username, form.email, form.password);
      } else {
        res = await authApi.login(form.username, form.password);
      }
      saveAuth(res.data.access_token, res.data.user);
      toast.success(`Welcome, ${res.data.user.username}!`);
      router.push("/dashboard");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex">
      {/* Left — Branding */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-40 left-20 w-72 h-72 bg-brand-blue/10 rounded-full blur-3xl" />
        <div className="absolute bottom-40 right-10 w-56 h-56 bg-brand-purple/10 rounded-full blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-gradient-to-br from-brand-blue to-brand-purple rounded-xl flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-bold gradient-text">FinTelligence</span>
          </div>
          <p className="text-gray-500 text-sm">AI Financial Analysis Platform</p>
        </div>

        <div className="relative z-10 space-y-4">
          <h1 className="text-4xl font-bold text-white leading-tight">
            AI-powered financial
            <br />
            <span className="gradient-text">intelligence locally.</span>
          </h1>
          <p className="text-gray-400 text-lg max-w-sm">
            Upload SEC filings, CSV exports, or scanned reports. Get instant anomaly
            detection, metrics, and executive summaries — all 100% local.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-4">
          {features.map(({ icon: Icon, label, desc }) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-bg-card border border-white/5 rounded-xl p-4"
            >
              <Icon className="w-5 h-5 text-brand-blue mb-2" />
              <p className="text-sm font-semibold text-white">{label}</p>
              <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Right — Auth form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="w-9 h-9 bg-gradient-to-br from-brand-blue to-brand-purple rounded-xl flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
            <span className="text-xl font-bold gradient-text">FinTelligence</span>
          </div>

          <div className="card glow-blue">
            {/* Tabs */}
            <div className="flex bg-bg-secondary rounded-xl p-1 mb-6">
              {(["login", "signup"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200 capitalize ${
                    mode === m
                      ? "bg-brand-blue text-white shadow-md"
                      : "text-gray-400 hover:text-gray-200"
                  }`}
                >
                  {m === "login" ? "Sign In" : "Create Account"}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.form
                key={mode}
                initial={{ opacity: 0, x: mode === "signup" ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleSubmit}
                className="space-y-4"
              >
                <div>
                  <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Username
                  </label>
                  <input
                    className="input mt-1.5"
                    type="text"
                    placeholder="your_username"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    required
                    autoComplete="username"
                  />
                </div>

                {mode === "signup" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Email
                    </label>
                    <input
                      className="input mt-1.5"
                      type="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </motion.div>
                )}

                <div>
                  <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      className="input pr-12"
                      type={showPass ? "text" : "password"}
                      placeholder="••••••••"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full flex items-center justify-center gap-2 mt-2"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : null}
                  {loading ? "Processing…" : mode === "login" ? "Sign In" : "Create Account"}
                </button>
              </motion.form>
            </AnimatePresence>

            <p className="text-center text-xs text-gray-600 mt-6">
              All data stays local. No external APIs. Powered by Ollama.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
