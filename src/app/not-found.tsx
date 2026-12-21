import Link from "next/link";

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "40px 24px",
        background: "var(--night)",
        color: "var(--white)",
        textAlign: "center",
      }}
    >
      <div style={{ maxWidth: 520 }}>
        <p style={{ color: "var(--red)", fontWeight: 700, fontSize: 15, marginBottom: 12 }}>404</p>
        <h1 className="t-xl" style={{ color: "var(--white)", marginBottom: 16 }}>
          Page not found
        </h1>
        <p style={{ color: "rgba(255,255,255,0.75)", marginBottom: 28 }}>
          The page you are looking for might have moved or doesn&apos;t exist.
        </p>
        <Link href="/" className="btn">
          Back to home
        </Link>
      </div>
    </main>
  );
}
