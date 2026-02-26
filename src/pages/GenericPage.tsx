import type { ThemeColors, User } from "@/types";

interface GenericPageProps {
  id: string;
  C: ThemeColors;
  user: User;
}

export default function GenericPage({ id, C, user }: GenericPageProps) {
  return (
    <div style={{ color: C.text, padding: 40, textAlign: 'center' }}>
      <h2 style={{ fontSize: 32, fontWeight: 800 }}>Page: {id}</h2>
      <p style={{ color: C.muted, marginTop: 12 }}>Bienvenue, {user.name} !</p>
      <p style={{ marginTop: 24 }}>Cette page n'est pas encore implémentée.</p>
    </div>
  );
}
