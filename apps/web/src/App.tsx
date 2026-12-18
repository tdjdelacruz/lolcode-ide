import { useState } from "react";
import type { Page } from "./app/navigation";
import { Header } from "./components/layout/Header";
import { DocsPage } from "./pages/DocsPage";
import { IDEPage } from "./pages/IDEPage";
import "./styles.css";

export default function App() {
  const [page, setPageState] = useState<Page>("ide");
  const setPage = (next: Page) => {
    setPageState(next);
    window.scrollTo({ top: 0 });
  };
  return (
    <div className="app-shell">
      <Header activePage={page} onNavigate={setPage} />
      {page === "ide" ? (
        <IDEPage />
      ) : (
        <DocsPage onOpenPlayground={() => setPage("ide")} />
      )}
    </div>
  );
}
