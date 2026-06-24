export default function Topbar({ title, description }: { title: string; description?: string }) {
  return (
    <header className="admin-topbar">
      <div>
        <h1 className="admin-topbar__title">{title}</h1>
        {description && <p className="admin-topbar__description">{description}</p>}
      </div>

      <div className="admin-topbar__user">
        <div className="admin-topbar__avatar">M</div>
        <div>
          <p className="admin-topbar__user-name">Mehedi</p>
          <p className="admin-topbar__user-role">Admin</p>
        </div>
      </div>
    </header>
  );
}
