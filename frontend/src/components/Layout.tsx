import { Link, useLocation } from 'react-router-dom';

export function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();

  const navItem = (to: string, label: string) => (
    <Link
      to={to}
      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
        pathname === to
          ? 'bg-indigo-700 text-white'
          : 'text-indigo-100 hover:bg-indigo-700 hover:text-white'
      }`}
    >
      {label}
    </Link>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-indigo-600 shadow-md">
        <div className="max-w-6xl mx-auto px-4 flex items-center gap-4 h-14">
          <Link to="/" className="text-white font-bold text-lg tracking-tight mr-4">
            MeetingTracker
          </Link>
          {navItem('/', 'Meetings')}
          {navItem('/dashboard', 'Action Dashboard')}
        </div>
      </nav>
      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
