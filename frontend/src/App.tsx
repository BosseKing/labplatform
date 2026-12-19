import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Loading } from "./components/ui";
import { useAuth } from "./lib/auth";
import type { Role } from "./lib/types";
import Agenda from "./pages/Agenda";
import Budget from "./pages/Budget";
import Courses from "./pages/Courses";
import Dashboard from "./pages/Dashboard";
import Documents from "./pages/Documents";
import Login from "./pages/Login";
import MemberDetail from "./pages/MemberDetail";
import Members from "./pages/Members";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";
import ProjectDetail from "./pages/ProjectDetail";
import Projects from "./pages/Projects";
import Publications from "./pages/Publications";
import Reports from "./pages/Reports";
import Resources from "./pages/Resources";
import Rooms from "./pages/Rooms";
import SettingsPage from "./pages/Settings";
import Teams from "./pages/Teams";

function Protected() {
  const { user, ready } = useAuth();
  if (!ready) return <Loading label="Ouverture de la session" />;
  if (!user) return <Navigate to="/connexion" replace />;
  return <Layout />;
}

function OnlyFor({ roles, children }: { roles: Role[]; children: JSX.Element }) {
  const { can } = useAuth();
  return can(...roles) ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<Login />} />
      <Route element={<Protected />}>
        <Route index element={<Dashboard />} />
        <Route path="membres" element={<Members />} />
        <Route path="membres/:id" element={<MemberDetail />} />
        <Route path="equipes" element={<Teams />} />
        <Route path="agenda" element={<Agenda />} />
        <Route path="projets" element={<Projects />} />
        <Route path="projets/:id" element={<ProjectDetail />} />
        <Route path="publications" element={<Publications />} />
        <Route path="ressources" element={<Resources />} />
        <Route path="salles" element={<Rooms />} />
        <Route path="cours" element={<Courses />} />
        <Route path="documents" element={<Documents />} />
        <Route path="profil" element={<Profile />} />
        <Route
          path="budget"
          element={
            <OnlyFor roles={["admin", "labhead"]}>
              <Budget />
            </OnlyFor>
          }
        />
        <Route
          path="rapports"
          element={
            <OnlyFor roles={["admin", "labhead"]}>
              <Reports />
            </OnlyFor>
          }
        />
        <Route
          path="parametres"
          element={
            <OnlyFor roles={["admin", "labhead"]}>
              <SettingsPage />
            </OnlyFor>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
