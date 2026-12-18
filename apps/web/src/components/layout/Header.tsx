import { BookOpen, Braces, Code2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Page } from "../../app/navigation";

const NAV_ITEMS: { page: Page; label: string; icon: LucideIcon }[] = [
  { page: "ide", label: "Playground", icon: Code2 },
  { page: "docs", label: "Language guide", icon: BookOpen },
];

interface HeaderProps {
  activePage: Page;
  onNavigate: (page: Page) => void;
}

export function Header({ activePage, onNavigate }: HeaderProps) {
  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={() => onNavigate("ide")}>
        <span className="brand-mark">
          <Braces size={21} />
        </span>
        <span>
          LOLCODE <strong>Studio</strong>
        </span>
        <span className="version-pill">1.3</span>
      </button>
      <nav className="topnav" aria-label="Main">
        {NAV_ITEMS.map(({ page, label, icon: Icon }) => (
          <button
            key={page}
            type="button"
            className={activePage === page ? "nav-link active" : "nav-link"}
            aria-current={activePage === page ? "page" : undefined}
            onClick={() => onNavigate(page)}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </nav>
    </header>
  );
}
