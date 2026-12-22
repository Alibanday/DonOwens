"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Boxes,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  ShoppingBag,
  Users,
} from "lucide-react";

const LOGO_URL = "https://www.donowensfitness.com/wp-content/uploads/2021/02/don-owens-logo-1.png";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Invalid email or password.");
        return;
      }
      // Only follow "next" to a real admin page, never back to the login page itself.
      const safeNext =
        nextPath.startsWith("/admin") && !nextPath.startsWith("/admin/login") ? nextPath : "/admin";
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="login-email">Email address</label>
        <div className="login-input">
          <Mail className="lead" size={18} />
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@donowensfitness.com"
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="login-password">Password</label>
        <div className="login-input">
          <Lock className="lead" size={18} />
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
          />
          <button
            type="button"
            className="login-eye"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>

      <button className="login-submit" type="submit" disabled={loading}>
        {loading ? (
          <>
            <Loader2 className="login-spin" size={18} /> Signing in...
          </>
        ) : (
          <>
            Sign in <ArrowRight size={18} />
          </>
        )}
      </button>

      {error && (
        <div className="form-alert error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}
    </form>
  );
}

export default function AdminLoginPage() {
  return (
    <main className="login-shell">
      <aside className="login-visual" aria-hidden="true">
        <img className="login-photo" src="/images/don-owens.jpg" alt="" />
        <div className="login-brand">
          <img src={LOGO_URL} alt="" />
        </div>
        <div>
          <h2>
            Run the studio from <span>one place.</span>
          </h2>
          <p>Clients, orders, inventory, courses and the website, all in your Don Owens Fitness dashboard.</p>
          <div className="login-chips">
            <span>
              <Users size={15} /> Client logs
            </span>
            <span>
              <ShoppingBag size={15} /> Orders
            </span>
            <span>
              <Boxes size={15} /> Inventory
            </span>
          </div>
        </div>
      </aside>

      <section className="login-panel">
        <div className="login-card">
          <div className="login-mobile-brand">
            <img src={LOGO_URL} alt="Don Owens Fitness" />
          </div>
          <span className="login-eyebrow">
            <ShieldCheck size={14} /> Admin area
          </span>
          <h1>Welcome back</h1>
          <p className="login-sub">Sign in to manage clients, orders, inventory, courses and the website.</p>

          <Suspense fallback={<p className="login-sub">Loading...</p>}>
            <LoginForm />
          </Suspense>

          <div className="login-foot">
            <Link href="/">
              <ArrowLeft size={15} /> Back to website
            </Link>
            <span>Authorised staff only</span>
          </div>
        </div>
      </section>
    </main>
  );
}
