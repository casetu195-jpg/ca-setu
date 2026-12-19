import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Menu, X, Briefcase, User, LogOut, ChevronDown, PlusCircle, ShieldCheck } from 'lucide-react';

export default function Header() {
  const { user, isAuthenticated, logout, isStudent, isEmployer, isAdmin } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setUserDropdownOpen(false);
    navigate('/');
  };

  const getDashboardLink = () => {
    if (isAdmin) return '/admin/dashboard';
    if (isEmployer) return '/employer/dashboard';
    return '/student/dashboard';
  };

  const navLinks = [
    { label: 'Articleship', path: '/articleship' },
    { label: 'Industrial Training', path: '/industrial-training' },
    { label: 'CA Jobs', path: '/ca-jobs' },
    { label: 'Companies', path: '/companies' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#D9E2EC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Logo & Main Navigation */}
          <div className="flex items-center gap-4 lg:gap-8 min-w-0">
            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-9 h-9 rounded-lg bg-[#102A43] flex items-center justify-center text-white font-bold text-base border border-[#D6B25E]/40 group-hover:bg-[#176B87] transition-colors">
                CD
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-xl tracking-tight text-[#102A43] leading-none">
                  CA Dwar
                </span>
                <span className="text-[10px] uppercase font-semibold tracking-wider text-[#176B87] mt-0.5">
                  CA Career Marketplace
                </span>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'text-[#102A43] bg-[#EEF4F8] font-semibold'
                        : 'text-[#52616B] hover:text-[#102A43] hover:bg-[#F7F8FA]'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Right Action buttons for Desktop */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <Link
              to={isAdmin || isEmployer ? '/employer/post-job' : '/login'}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium rounded-lg text-[#176B87] border border-[#176B87]/35 hover:bg-[#EEF4F8] transition-colors whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4 text-[#176B87]" />
              <span>Post a Vacancy</span>
            </Link>

            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg border border-[#D9E2EC] hover:bg-[#F7F8FA] text-sm font-medium text-[#102A43] transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-[#176B87] text-white flex items-center justify-center font-semibold text-xs">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <span className="max-w-[120px] truncate">{user?.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#52616B]" />
                </button>

                {userDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-md border border-[#D9E2EC] py-2 z-50"
                    onMouseLeave={() => setUserDropdownOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-[#D9E2EC]">
                      <p className="text-xs font-medium text-[#52616B]">Signed in as</p>
                      <p className="text-sm font-semibold text-[#102A43] truncate">{user.email}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-bold rounded-full uppercase bg-[#EEF4F8] text-[#176B87]">
                        {user.role} Account
                      </span>
                    </div>

                    <Link
                      to={getDashboardLink()}
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#102A43] hover:bg-[#EEF4F8] hover:text-[#176B87]"
                    >
                      <Briefcase className="w-4 h-4" />
                      <span>{user.role === 'admin' ? 'Admin Panel' : 'Dashboard'}</span>
                    </Link>

                    {isStudent && (
                      <Link
                        to="/student/profile"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#102A43] hover:bg-[#EEF4F8] hover:text-[#176B87]"
                      >
                        <User className="w-4 h-4" />
                        <span>My CA Profile</span>
                      </Link>
                    )}

                    {isEmployer && (
                      <Link
                        to="/employer/company"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#102A43] hover:bg-[#EEF4F8] hover:text-[#176B87]"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Company Verification</span>
                      </Link>
                    )}

                    <div className="border-t border-[#D9E2EC] mt-1 pt-1">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 text-sm font-medium text-[#102A43] hover:text-[#176B87] transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-1.5 text-sm font-semibold text-white bg-[#102A43] hover:bg-[#176B87] rounded-lg transition-colors"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile & Tablet hamburger button */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-[#52616B] hover:text-[#102A43] hover:bg-[#F7F8FA]"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#D9E2EC] bg-white px-4 pt-3 pb-6 space-y-3">
          <nav className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-lg text-base font-medium ${
                    isActive ? 'text-[#102A43] bg-[#EEF4F8] font-semibold' : 'text-[#52616B] hover:bg-[#F7F8FA] hover:text-[#102A43]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="pt-3 border-t border-[#D9E2EC] flex flex-col gap-2">
            <Link
              to={isAdmin || isEmployer ? '/employer/post-job' : '/login'}
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#176B87] bg-[#EEF4F8] rounded-lg"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Post a Vacancy</span>
            </Link>

            {isAuthenticated ? (
              <>
                <Link
                  to={getDashboardLink()}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#102A43] rounded-lg"
                >
                  <Briefcase className="w-4 h-4" />
                  <span>Go to {user.role === 'admin' ? 'Admin Panel' : 'Dashboard'}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full py-2 text-sm text-rose-600 font-medium hover:bg-rose-50 rounded-lg"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center py-2 text-sm font-medium border border-[#D9E2EC] text-[#102A43] rounded-lg"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center py-2 text-sm font-semibold text-white bg-[#102A43] rounded-lg"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
