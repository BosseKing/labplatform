import { Link } from "react-router-dom";
import { Empty } from "@/components/ui";

export default function NotFound() {
  return (
    <Empty
      title="Cette page n'existe pas"
      action={
        <Link to="/" className="text-[14px] font-medium text-pine hover:underline">
          Revenir au tableau de bord
        </Link>
      }
    >
      Le lien est peut-être ancien ou l'élément a été supprimé.
    </Empty>
  );
}
