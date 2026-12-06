import { NavLink } from "react-router-dom";


const destinations = [
  ["/", "Command center"], ["/chat", "Chat"], ["/library", "Document library"], ["/account-tasks", "Account tasks"],
];

export function WorkspaceNav() {
  return <header className="edition-header">
    <NavLink to="/" aria-label="ENMA home" className="edition-brand"><img src={import.meta.env.BASE_URL + "enma-logo.svg"} alt="" width={28} height={28} /> ENMA</NavLink>
    <nav aria-label="Workspace navigation">{destinations.map(([to, label]) =>
      <NavLink key={to} to={to} end>{label}</NavLink>)}</nav>
  </header>;
}

export function GlassCore() {
  return <div className="glass-core" aria-hidden="true"><i/><i/><i/></div>;
}
