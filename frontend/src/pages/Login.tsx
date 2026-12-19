import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { OrionConstellation, OrionMark } from "@/components/Orion";
import { useLab } from "@/components/Layout";
import { Button, ErrorNote, Field, Input } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const DEMO_ACCOUNTS = [
  { label: "Direction", email: "leila.mansouri@orion-lab.example" },
  { label: "Chercheur", email: "karim.haddad@orion-lab.example" },
  { label: "Enseignant", email: "hedi.gharbi@orion-lab.example" },
  { label: "Doctorante", email: "amina.kabore@orion-lab.example" },
  { label: "Secrétariat", email: "nadia.belkacem@orion-lab.example" },
  { label: "Administration", email: "samir.ouali@orion-lab.example" },
];
const DEMO_PASSWORD = "demo1234";

export default function Login() {
  const { user, login } = useAuth();
  const { data: lab } = useLab();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(errorMessage(err, "Connexion impossible."));
    } finally {
      setLoading(false);
    }
  };

  const stats = lab
    ? [
        { value: lab.stats.members, label: "membres" },
        { value: lab.stats.teams, label: "équipes" },
        { value: lab.stats.projects, label: "projets en cours" },
        { value: lab.stats.publications, label: "publications" },
      ]
    : [];

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-ink px-14 py-14 text-white lg:flex lg:flex-col">
        <div className="flex items-center gap-3">
          <OrionMark className="h-8 w-8 text-white" />
          <span className="text-[14px] text-[#C9D0DB]">{lab?.institution}</span>
        </div>

        <div className="mt-auto grid grid-cols-[minmax(0,1fr)_220px] items-end gap-10">
          <div>
            <h1 className="font-serif text-[64px] font-normal leading-[0.95] tracking-[-0.02em] xl:text-[76px]">
              {lab?.name ?? "Laboratoire"}
            </h1>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[#C9D0DB]">{lab?.full_name}</p>
          </div>
          <OrionConstellation className="w-full" />
        </div>

        <dl className="mt-14 grid grid-cols-4 gap-6 border-t border-white/10 pt-6">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="sr-only">{s.label}</dt>
              <dd className="font-serif text-[34px] leading-none tabular">{s.value}</dd>
              <dd className="mt-1.5 text-[13px] text-ink-muted">{s.label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <OrionMark className="h-9 w-9 text-ink" />
            <span className="font-serif text-[24px]">{lab?.name ?? "Laboratoire"}</span>
          </div>
          <h2 className="font-serif text-[30px] font-medium">Connexion</h2>
          <p className="mt-1 text-[15px] text-slate-450">Accédez à l'espace des membres du laboratoire.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {error && <ErrorNote>{error}</ErrorNote>}
            <Field label="Adresse e-mail">
              <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Mot de passe">
              <Input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <Button type="submit" loading={loading} className="h-10 w-full">
              Se connecter
            </Button>
          </form>

          <div className="mt-10 rounded-md border border-line bg-white p-4">
            <p className="text-[14px] font-medium">Comptes de démonstration</p>
            <p className="mt-0.5 text-[13px] text-slate-450">
              Ce laboratoire est fictif. Choisissez un profil pour remplir le formulaire.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((a) => (
                <button
                  key={a.email}
                  type="button"
                  onClick={() => {
                    setEmail(a.email);
                    setPassword(DEMO_PASSWORD);
                    setError("");
                  }}
                  className={`rounded border px-2.5 py-1 text-[13px] transition-colors ${
                    email === a.email ? "border-pine bg-pine-light text-pine-dark" : "border-line hover:border-ink-muted"
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
