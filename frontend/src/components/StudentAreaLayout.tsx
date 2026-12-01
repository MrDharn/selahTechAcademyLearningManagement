import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuthentication } from '../context/AuthenticationContext';
import { UserAvatar } from './UserAvatar';

const STUDENT_AREA_LINKS = [
  { destination: '/my-learning', icon: '📚', label: 'My learning' },
  { destination: '/courses', icon: '🔎', label: 'Browse' },
  { destination: '/my-certificates', icon: '🎓', label: 'Certificates' },
  { destination: '/settings', icon: '⚙️', label: 'Settings' },
];

/**
 * Students get a side menu on computers and a bottom tab bar on phones, so the pages they use every day are one tap away.
 * Anyone who is not a student just sees the page itself.
 */
export function StudentAreaLayout({ children }: { children: ReactNode }) {
  const { currentUser } = useAuthentication();
  if (currentUser?.userRole !== 'STUDENT') return <>{children}</>;

  return (
    <div className="student-area">
      <nav className="student-sidebar" aria-label="Student menu">
        <div className="student-sidebar__profile">
          <UserAvatar user={currentUser} />
          <div>
            <strong>{currentUser.fullName}</strong>
            <span className="muted-text">Student</span>
          </div>
        </div>
        {STUDENT_AREA_LINKS.map((link) => (
          <NavLink key={link.destination} to={link.destination} className="student-sidebar__link" end={link.destination === '/courses'}>
            <span className="student-sidebar__icon" aria-hidden="true">
              {link.icon}
            </span>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="student-area__content">{children}</div>
    </div>
  );
}
