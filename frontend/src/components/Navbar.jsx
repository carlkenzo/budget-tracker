import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path;
  };

  const navLinkClass = (path) => {
    const baseClass = "px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200";
    return isActive(path)
      ? `${baseClass} bg-jpcs-blue text-white shadow-tech`
      : `${baseClass} text-jpcs-blue-100 hover:bg-jpcs-gray hover:text-white`;
  };

  return (
    <nav className="bg-gradient-to-r from-jpcs-gray-dark to-jpcs-gray shadow-tech">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20">
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center gap-3">
              <div className="h-14 w-14 rounded-full overflow-hidden shadow-tech ring-2 ring-jpcs-blue-light bg-white">
                <img 
                  src="/bsit-logo.png" 
                  alt="BSIT Logo" 
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    // Fallback to text if image fails to load
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = '<span class="text-2xl font-bold text-jpcs-blue flex items-center justify-center h-full">BSIT</span>';
                  }}
                />
              </div>
              <div>
                <h1 className="text-white text-xl font-bold tracking-tight">Budget Tracker</h1>
                <p className="text-jpcs-blue-light text-xs font-medium">BSIT - St. Anne College of Lucena</p>
              </div>
            </div>
            <div className="hidden md:ml-12 md:flex md:space-x-2">
              <Link to="/" className={navLinkClass('/')}>
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  Dashboard
                </div>
              </Link>
              <Link to="/students" className={navLinkClass('/students')}>
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                  Students
                </div>
              </Link>
              <Link to="/payments" className={navLinkClass('/payments')}>
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Payments
                </div>
              </Link>
              <Link to="/payment-events" className={navLinkClass('/payment-events')}>
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Payment Events
                </div>
              </Link>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            {user && (
              <div className="hidden md:flex items-center space-x-3">
                <div className="text-right">
                  <p className="text-sm font-semibold text-white">{user.username}</p>
                  <p className="text-xs text-jpcs-blue-light">{user.email}</p>
                </div>
                <div className="h-11 w-11 rounded-full bg-jpcs-blue flex items-center justify-center shadow-tech ring-2 ring-jpcs-blue-light">
                  <span className="text-white font-bold text-base">
                    {user.username.charAt(0).toUpperCase()}
                  </span>
                </div>
              </div>
            )}
            <button
              onClick={logout}
              className="bg-jpcs-blue text-white hover:bg-jpcs-blue-dark px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 shadow-tech hover:shadow-xl"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <div className="md:hidden border-t border-jpcs-gray">
        <div className="px-2 pt-2 pb-3 space-y-1">
          <Link
            to="/"
            className={`block ${isActive('/') ? 'bg-jpcs-blue text-white' : 'text-jpcs-blue-100 hover:bg-jpcs-gray'} px-3 py-2 rounded-lg text-base font-medium transition-colors`}
          >
            Dashboard
          </Link>
          <Link
            to="/students"
            className={`block ${isActive('/students') ? 'bg-jpcs-blue text-white' : 'text-jpcs-blue-100 hover:bg-jpcs-gray'} px-3 py-2 rounded-lg text-base font-medium transition-colors`}
          >
            Students
          </Link>
          <Link
            to="/payments"
            className={`block ${isActive('/payments') ? 'bg-jpcs-blue text-white' : 'text-jpcs-blue-100 hover:bg-jpcs-gray'} px-3 py-2 rounded-lg text-base font-medium transition-colors`}
          >
            Payments
          </Link>
          <Link
            to="/payment-events"
            className={`block ${isActive('/payment-events') ? 'bg-jpcs-blue text-white' : 'text-jpcs-blue-100 hover:bg-jpcs-gray'} px-3 py-2 rounded-lg text-base font-medium transition-colors`}
          >
            Payment Events
          </Link>
        </div>
        {user && (
          <div className="border-t border-jpcs-gray px-5 py-3 bg-jpcs-gray-dark">
            <p className="text-sm font-semibold text-white">{user.username}</p>
            <p className="text-xs text-jpcs-blue-light">{user.email}</p>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
