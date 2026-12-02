import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthentication } from '../context/AuthenticationContext';
import { UserAvatar } from './UserAvatar';

const ROLE_LABELS = { STUDENT: 'Student', INSTRUCTOR: 'Instructor', ADMIN: 'Administrator' } as const;

/**
 * The top bar only shows the user's picture. Clicking it opens this menu with the name, e-mail, role, Settings and Sign out.
 * (On phones the same content is simply shown inside the hamburger menu.)
 */
export function UserMenu({ onSignOut }: { onSignOut: () => void }) {
  const { currentUser } = useAuthentication();
  const [isOpen, setIsOpen] = useState(false);
  const menuContainerReference = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const closeWhenClickingElsewhere = (pointerEvent: PointerEvent) => {
      if (!menuContainerReference.current?.contains(pointerEvent.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('pointerdown', closeWhenClickingElsewhere);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeWhenClickingElsewhere);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  if (!currentUser) return null;

  return (
    <div className={`user-menu${isOpen ? ' user-menu--open' : ''}`} ref={menuContainerReference}>
      <button
        type="button"
        className="user-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Account menu for ${currentUser.fullName}`}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
      >
        <UserAvatar user={currentUser} />
      </button>

      <div className="user-menu__popover" role="menu" onClick={() => setIsOpen(false)}>
        <div className="user-menu__identity">
          <UserAvatar user={currentUser} />
          <div className="user-menu__identity-text">
            <strong>{currentUser.fullName}</strong>
            <span className="muted-text user-menu__email">{currentUser.emailAddress}</span>
            <span className="badge badge--neutral">{ROLE_LABELS[currentUser.userRole]}</span>
          </div>
        </div>
        <Link to="/settings" className="user-menu__item" role="menuitem">
          <span aria-hidden="true">⚙️</span> Settings
        </Link>
        <button type="button" className="user-menu__item user-menu__item--danger" role="menuitem" onClick={onSignOut}>
          <span aria-hidden="true">↩</span> Sign out
        </button>
      </div>
    </div>
  );
}
