import { Navigation } from "@/components/landing/navigation";
import QmlProgram from "./QmlProgram";

export default function WinterSchoolPage() {
  return (
    <main className="relative min-h-screen overflow-x-clip noise-overlay">
      <Navigation />
      <div className="pt-20">
        <QmlProgram />
      </div>
    </main>
  );
}
