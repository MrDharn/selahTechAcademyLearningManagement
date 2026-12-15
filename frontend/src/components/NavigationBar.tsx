import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuthentication } from '../context/AuthenticationContext';
import { NotificationBell } from './NotificationBell';
import { ThemeToggleButton } from './ThemeToggleButton';
import { UserMenu } from './UserMenu';

export function NavigationBar() {
  const { currentUser, signOut } = useAuthentication();
  const navigateToPage = useNavigate();
  const currentLocation = useLocation();
  const [isPageScrolled, setIsPageScrolled] = useState(false);

  // The same bar is used on every page; it gains a shadow as soon as the page is scrolled.
  useEffect(() => {
    const updateScrolledState = () => setIsPageScrolled(window.scrollY > 4);
    updateScrolledState();
    window.addEventListener('scroll', updateScrolledState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrolledState);
  }, []);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigationBarReference = useRef<HTMLElement>(null);

  // Close the menu whenever the page (or the #section on the landing page) changes.
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [currentLocation.pathname, currentLocation.hash]);

  // Escape closes the menu, as keyboard users expect.
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleEscapeKeyPress = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleEscapeKeyPress);
    return () => window.removeEventListener('keydown', handleEscapeKeyPress);
  }, [isMobileMenuOpen]);

  // Clicking or tapping anywhere outside the navigation bar collapses the open menu.
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const closeWhenClickingOutside = (pointerEvent: PointerEvent) => {
      if (!navigationBarReference.current?.contains(pointerEvent.target as Node)) setIsMobileMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeWhenClickingOutside);
    return () => document.removeEventListener('pointerdown', closeWhenClickingOutside);
  }, [isMobileMenuOpen]);

  // Tapping any link or button inside the menu (including #section anchors and Sign out) closes it.
  const handleMenuItemClick = (clickEvent: MouseEvent<HTMLDivElement>) => {
    if ((clickEvent.target as HTMLElement).closest('a, button')) setIsMobileMenuOpen(false);
  };

  const handleSignOutClick = () => {
    signOut();
    navigateToPage('/');
  };

  return (
    <header ref={navigationBarReference} className={`navigation-bar${isPageScrolled ? ' navigation-bar--scrolled' : ''}${isMobileMenuOpen ? ' navigation-bar--menu-open' : ''}`}>
      <div className="navigation-bar__inner">
        <Link to="/" className="navigation-bar__brand">
          <span className="navigation-bar__logo">
            <img src="/selah-logo.jpg" alt="" width="44" height="44" />
          </span>
          <span className="navigation-bar__brand-name">Selah Tech Academy</span>
        </Link>

        {/* On phones the bell stays visible in the bar; on desktop it sits next to the avatar (see the account area below). */}
        <NotificationBell placement="bar" />

        <button
          type="button"
          className="navigation-bar__menu-toggle"
          aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isMobileMenuOpen}
          aria-controls="main-navigation-menu"
          onClick={() => setIsMobileMenuOpen((wasOpen) => !wasOpen)}
        >
          <span className="navigation-bar__menu-toggle-bar" />
          <span className="navigation-bar__menu-toggle-bar" />
          <span className="navigation-bar__menu-toggle-bar" />
        </button>

        <div id="main-navigation-menu" className="navigation-bar__menu" onClick={handleMenuItemClick}>
        <nav className="navigation-bar__links">
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/courses">All Courses</NavLink>
          {/* About and Contact are sections of the home page: from any other page these links take you there and scroll to the section. */}
          <Link to={{ pathname: '/', hash: '#about' }}>About</Link>
          <Link to={{ pathname: '/', hash: '#contact' }}>Contact</Link>
          {currentUser?.userRole === 'STUDENT' && (
            <>
              <NavLink to="/my-learning">My Learning</NavLink>
              <NavLink to="/my-certificates">Certificates</NavLink>
            </>
          )}
          {(currentUser?.userRole === 'INSTRUCTOR' || currentUser?.userRole === 'ADMIN') && (
            <NavLink to="/instructor">Instructor Studio</NavLink>
          )}
          {currentUser?.userRole === 'ADMIN' && <NavLink to="/admin">Admin</NavLink>}
        </nav>

        <div className="navigation-bar__account">
          <ThemeToggleButton />
          {currentUser ? (
            <>
              <NotificationBell placement="menu" />
              <UserMenu onSignOut={handleSignOutClick} />
            </>
          ) : (
            <>
              <Link to="/login" className="button button--secondary button--small">
                Sign in
              </Link>
              <Link to="/register" className="button button--primary button--small">
                Sign up
              </Link>
            </>
          )}
        </div>
        </div>
      </div>
    </header>
  );
}
