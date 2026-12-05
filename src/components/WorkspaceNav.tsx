import { NavLink } from "react-router-dom";
import "./workspace-nav.css";

const destinations = [
  ["/", "Command center"], ["/chat", "Chat"], ["/library", "Document library"], ["/account-tasks", "Account tasks"],
];

export function WorkspaceNav() {
  return <header className="edition-header">
    <NavLink to="/" aria-label="ENMA home" className="edition-brand"><i aria-hidden="true"/> ENMA</NavLink>
    <nav aria-label="Workspace navigation">{destinations.map(([to, label]) =>
      <NavLink key={to} to={to} end>{label}</NavLink>)}</nav>
  </header>;
}

export function SilverFold() {
  return <div className="silver-fold" aria-hidden="true">
    {Array.from({ length: 25 }, (_, i) => <i key={i} style={{ transform: `translate(-50%, -50%) rotate(${i * 5 - 60}deg) scaleX(${0.63 + i / 75})` }} />)}
  </div>;
}
