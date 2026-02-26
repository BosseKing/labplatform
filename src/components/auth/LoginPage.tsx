import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { Icon } from "@/components/icons/Icons";
import { MOCK_USERS } from "@/constants/mockData";
import { ROLES } from "@/constants/roles";

export function LoginPage() {
  const { login, loading } = useAuth();
  const { dark } = useTheme();

  const [email, setEmail] = useState("");
  const [pw, setPw]       = useState("");
  const [err, setErr]     = useState("");
  const [showDemo, setShowDemo] = useState(false);

  const t = dark;
  const C = {
    bg:     t ? "#080810"   : "#f4f4f8",
    card:   t ? "#0e0e1a"   : "#ffffff",
    border: t ? "#1c1c30"   : "#e2e2ec",
    inp:    t ? "#13131f"   : "#f0f0f6",
    text:   t ? "#f0f0fc"   : "#0c0c1a",
    muted:  t ? "#5a5a7a"   : "#6b6b8a",
  };

  const submit = async () => {
    if (!email || !pw) { setErr("Veuillez remplir tous les champs."); return; }
    setErr("");
    try {
      await login({ email, password: pw });
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Erreur de connexion.");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") submit();
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", background: t
      ? "radial-gradient(ellipse 100% 60% at 50% -5%, #1e1b4b60 0%, transparent 70%), #080810"
      : "#f4f4f8"
    }}>

      {/* ── Hero panel (left) ── */}
      <div
        className="hidden lg:flex"
        style={{
          width: "42%", flexShrink: 0, flexDirection: "column", position: "relative", overflow: "hidden",
          background: "linear-gradient(145deg, #0f0b2d 0%, #1e1b4b 40%, #1a3a8f 100%)",
        }}
      >
        {/* Background grid pattern */}
        <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(#ffffff0d 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
        {/* Glow blobs */}
        <div style={{ position: "absolute", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, #4f46e540, transparent 70%)", top: "10%", left: "-10%", filter: "blur(50px)" }} />
        <div style={{ position: "absolute", width: 300, height: 300, borderRadius: "50%", background: "radial-gradient(circle, #818cf830, transparent 70%)", bottom: "15%", right: "5%", filter: "blur(40px)" }} />

        <div style={{ position: "relative", zIndex: 1, padding: "2.5rem 3rem", display: "flex", flexDirection: "column", height: "100%", gap: 0 }}>
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: "rgba(255,255,255,.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, backdropFilter: "blur(8px)", border: "1px solid rgba(255,255,255,.15)" }}>🔬</div>
            <div>
              <div style={{ color: "white", fontWeight: 800, fontSize: 16, letterSpacing: "-0.02em" }}>LRIA Lab</div>
              <div style={{ color: "rgba(255,255,255,.4)", fontSize: 12 }}>Laboratoire de Recherche en IA</div>
            </div>
          </div>

          {/* Hero text */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <h1 style={{ color: "white", fontSize: 44, fontWeight: 900, lineHeight: 1.12, letterSpacing: "-0.04em", marginBottom: 20, fontFamily: "'DM Serif Display', Georgia, serif" }}>
              Plateforme de Gestion du Laboratoire
            </h1>
            <p style={{ color: "rgba(255,255,255,.55)", fontSize: 15.5, lineHeight: 1.7, maxWidth: 380, marginBottom: 40 }}>
              Centralisez la gestion de vos projets, publications et équipes de recherche en un seul espace sécurisé.
            </p>

            {/* Feature chips */}
            {[
              "Gestion de projets de recherche",
              "Suivi des publications scientifiques",
              "Planification et réservation de salles",
              "Tableaux de bord par rôle",
            ].map((f) => (
              <div key={f} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                <div style={{ width: 20, height: 20, borderRadius: 6, background: "rgba(99,102,241,.4)", border: "1px solid rgba(99,102,241,.5)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <svg width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </div>
                <span style={{ color: "rgba(255,255,255,.7)", fontSize: 13.5 }}>{f}</span>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div style={{ fontSize: 12, color: "rgba(255,255,255,.25)" }}>
            © 2025 LRIA Lab — Université USTHB, Alger
          </div>
        </div>
      </div>

      {/* ── Login form (right) ── */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
        <div style={{ width: "100%", maxWidth: 400 }}>

          {/* Mobile logo */}
          <div className="flex lg:hidden" style={{ alignItems: "center", gap: 10, marginBottom: 32 }}>
            <div style={{ width: 38, height: 38, borderRadius: 11, background: "linear-gradient(135deg,#4f46e5,#818cf8)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🔬</div>
            <div style={{ fontWeight: 900, fontSize: 15, color: C.text }}>LRIA Lab</div>
          </div>

          <div className="animate-fade-up">
            <h2 style={{ fontSize: 28, fontWeight: 900, color: C.text, letterSpacing: "-0.035em", marginBottom: 6, fontFamily: "'DM Serif Display', Georgia, serif" }}>
              Connexion
            </h2>
            <p style={{ fontSize: 13.5, color: C.muted, marginBottom: 32 }}>
              Accédez à votre espace de travail
            </p>

            {/* Form */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <Field label="Adresse e-mail" C={C}>
                <input
                  type="email"
                  placeholder="prenom.nom@labo.dz"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={handleKeyDown}
                  style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: `1px solid ${C.border}`, background: C.inp, color: C.text, fontSize: 13.5 }}
                />
              </Field>

              <Field label="Mot de passe" C={C}>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  onKeyDown={handleKeyDown}
                  style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: `1px solid ${C.border}`, background: C.inp, color: C.text, fontSize: 13.5 }}
                />
              </Field>

              {err && (
                <div style={{ padding: "10px 14px", borderRadius: 10, background: "#f43f5e12", border: "1px solid #f43f5e30", color: "#f43f5e", fontSize: 13 }}>
                  {err}
                </div>
              )}

              <button
                onClick={submit}
                disabled={loading}
                style={{
                  marginTop: 4, padding: "12px 24px", borderRadius: 12, border: "none", cursor: loading ? "not-allowed" : "pointer",
                  background: "linear-gradient(135deg,#4f46e5,#6366f1)", color: "white", fontSize: 14, fontWeight: 800,
                  boxShadow: "0 4px 20px rgba(99,102,241,.4)", opacity: loading ? 0.7 : 1, transition: "opacity .15s, transform .1s",
                }}
                onMouseDown={(e) => { if (!loading) e.currentTarget.style.transform = "scale(.99)"; }}
                onMouseUp={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
              >
                {loading ? "Vérification en cours…" : "Se connecter →"}
              </button>
            </div>

            {/* Demo quick access */}
            <div style={{ marginTop: 28 }}>
              <button
                onClick={() => setShowDemo((s) => !s)}
                style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, fontSize: 12.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}
              >
                <Icon name={showDemo ? "chevUp" : "chevDown"} size={13} />
                Accès rapide — démo
              </button>

              {showDemo && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }} className="animate-fade-up">
                  {MOCK_USERS.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => { setEmail(u.email); setPw(u.password ?? ""); }}
                      style={{ textAlign: "left", padding: "10px 12px", borderRadius: 10, border: `1px solid ${C.border}`, background: C.inp, cursor: "pointer", transition: "all .15s" }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = ROLES[u.role]?.g1 ?? "#6366f1"; e.currentTarget.style.transform = "scale(1.02)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.transform = "scale(1)"; }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 800, color: ROLES[u.role]?.g1, marginBottom: 3 }}>{ROLES[u.role]?.label}</div>
                      <div style={{ fontSize: 11, color: C.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.email}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Field wrapper ────────────────────────────────────────────────────────────

function Field({ label, C, children }: { label: string; C: { text: string; muted: string }; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: "block", fontSize: 12.5, fontWeight: 700, color: C.muted, marginBottom: 6, letterSpacing: "0.02em" }}>
        {label.toUpperCase()}
      </label>
      {children}
    </div>
  );
}
