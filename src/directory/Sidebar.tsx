import React from "react";
import {
  Box,
  ChartNoAxesCombined,
  CircleHelp,
  Globe,
  Layers,
  LayoutGrid,
  LogOut,
  Settings,
  Tags,
} from "lucide-react";

export const sections = [
  ["Products", Box],
  ["Widgets", LayoutGrid],
  ["Categories & tags", Tags],
  ["Performance", ChartNoAxesCombined],
  ["Directory", Globe],
  ["Settings", Settings],
  ["Help", CircleHelp],
] as const;

type Props = {
  page: string;
  nav: (name: string) => void;
  name: string;
  saving?: boolean;
  signOut: () => void;
};
export function Sidebar({ page, nav, name, saving, signOut }: Props) {
  return (
    <aside>
      <button
        className="brand"
        onClick={() => nav("Products")}
        aria-label="Automatic Affiliate Directory"
      >
        <i>
          <Layers />
        </i>
        <span>
          Automatic
          <br />
          Affiliate Directory
        </span>
      </button>
      <small>LIBRARY</small>
      {sections.map(([label, Icon]) => (
        <button
          key={label}
          title={label}
          className={page === label ? "active" : ""}
          onClick={() => nav(label)}
        >
          <Icon />
          <span>{label}</span>
        </button>
      ))}
      <div className="spacer" />{" "}
      <button title="Sign out" disabled={saving} onClick={signOut}>
        <LogOut />
        <span>Sign out</span>
      </button>
      <div className="user">
        <i>
          {(name || "Member")
            .split(/\s+/)
            .slice(0, 2)
            .map((x) => x[0])
            .join("")
            .toUpperCase()}
        </i>
        <span>
          {name || "Member"}
          <br />
          <em>Self-hosted</em>
        </span>
      </div>
    </aside>
  );
}
