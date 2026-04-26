import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROLE } from '../shared';

const ROLE_LOGIN_PATH = {
  [ROLE.SUPER_ADMIN]: '/admin/login/super-admin',
  [ROLE.OFFICE_MANAGER]: '/admin/login/office-manager',
  [ROLE.TEAM_LEADER]: '/admin/login/team-leader',
  [ROLE.AGENT]: '/admin/login/agent',
};

const ICON_PROPS = {
  width: 12,
  height: 12,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};
function CopyIcon() {
  return (
    <svg {...ICON_PROPS}>
      <rect x="9" y="9" width="11" height="11" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg {...ICON_PROPS}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function EyeIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function EyeOffIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a19.77 19.77 0 0 1 4.22-5.22" />
      <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 7 11 7a19.86 19.86 0 0 1-3.17 4.19" />
      <path d="M14.12 14.12A3 3 0 1 1 9.88 9.88" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}
function LogoutIcon({ size = 14 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="aax-logout-svg"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function getInitials(name) {
  if (!name) return '?';
  const parts = String(name).trim().split(/\s+/);
  const letters = parts.map((p) => p[0] || '').join('');
  return (letters || name[0] || '?').slice(0, 2).toUpperCase();
}

export function UserChrome({ user, data }) {
  const [open, setOpen] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [copied, setCopied] = useState('');

  const office = useMemo(
    () => (user?.officeId ? (data?.offices || []).find((o) => o.id === user.officeId) : null),
    [user, data]
  );
  const team = useMemo(
    () => (user?.teamId ? (data?.teams || []).find((t) => t.id === user.teamId) : null),
    [user, data]
  );

  if (!user) return null;

  const loginPath = ROLE_LOGIN_PATH[user.role] || '/admin';
  const initials = getInitials(user.name);

  const copy = (text, key) => {
    if (!text) return;
    try {
      navigator.clipboard.writeText(text);
    } catch (_) {
      /* clipboard unavailable; ignore */
    }
    setCopied(key);
    setTimeout(() => setCopied((c) => (c === key ? '' : c)), 1400);
  };

  const closeModal = () => {
    setOpen(false);
    setShowPwd(false);
  };

  return (
    <>
      <div className="aax-user-chrome">
        <button
          type="button"
          className="aax-user-chip"
          onClick={() => setOpen(true)}
          title="View profile"
        >
          <span className="aax-user-chip-avatar" aria-hidden="true">{initials}</span>
          <span className="aax-user-chip-text">
            <span className="aax-user-chip-name">{user.name}</span>
            <span className="aax-user-chip-role">{user.role}</span>
          </span>
        </button>
        <Link to={loginPath} className="aax-logout-btn" title="Sign out">
          <span className="aax-logout-icon" aria-hidden="true">
            <LogoutIcon size={14} />
          </span>
          <span className="aax-logout-label">Logout</span>
        </Link>
      </div>

      {open && (
        <div
          className="aax-profile-overlay"
          onClick={closeModal}
          role="presentation"
        >
          <div
            className="aax-profile-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`${user.name} profile`}
          >
            <div className="aax-profile-header">
              <div className="aax-profile-avatar">{initials}</div>
              <div className="aax-profile-id">
                <h3>{user.name}</h3>
                <span className="aax-profile-role">{user.role}</span>
              </div>
              <button
                type="button"
                className="aax-profile-close"
                onClick={closeModal}
                aria-label="Close profile"
              >
                ✕
              </button>
            </div>

            <div className="aax-profile-body">
              <ProfileRow label="Email" value={user.email || '—'}>
                {user.email && (
                  <button
                    type="button"
                    className="aax-profile-copy"
                    onClick={() => copy(user.email, 'email')}
                    title="Copy email"
                    aria-label="Copy email"
                  >
                    {copied === 'email' ? <CheckIcon /> : <CopyIcon />}
                  </button>
                )}
              </ProfileRow>

              {office && <ProfileRow label="Office" value={office.name} />}
              {team && <ProfileRow label="Team" value={team.name} />}

              <ProfileRow
                label="Password"
                value={showPwd ? (user.password || '—') : '••••••••'}
                mono
              >
                <button
                  type="button"
                  className="aax-profile-copy"
                  onClick={() => setShowPwd((v) => !v)}
                  title={showPwd ? 'Hide password' : 'Show password'}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                >
                  {showPwd ? <EyeOffIcon /> : <EyeIcon />}
                </button>
                {user.password && (
                  <button
                    type="button"
                    className="aax-profile-copy"
                    onClick={() => copy(user.password, 'pwd')}
                    title="Copy password"
                    aria-label="Copy password"
                  >
                    {copied === 'pwd' ? <CheckIcon /> : <CopyIcon />}
                  </button>
                )}
              </ProfileRow>

              {user.loginLink && (
                <ProfileRow label="Login link" value={user.loginLink} mono link>
                  <button
                    type="button"
                    className="aax-profile-copy"
                    onClick={() => copy(user.loginLink, 'link')}
                    title="Copy login link"
                    aria-label="Copy login link"
                  >
                    {copied === 'link' ? <CheckIcon /> : <CopyIcon />}
                  </button>
                </ProfileRow>
              )}

              <ProfileRow
                label="Status"
                value={
                  <>
                    <span
                      className={
                        'aax-profile-status ' + (user.isLoggedIn ? 'is-online' : 'is-offline')
                      }
                    />
                    {user.isLoggedIn ? 'Online' : 'Offline'}
                  </>
                }
              />
            </div>

            <div className="aax-profile-footer">
              <button
                type="button"
                className="aax-profile-secondary"
                onClick={closeModal}
              >
                Close
              </button>
              <Link
                to={loginPath}
                className="aax-profile-logout"
                onClick={closeModal}
              >
                <LogoutIcon size={14} />
                <span>Logout</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ProfileRow({ label, value, mono, link, children }) {
  return (
    <div className="aax-profile-row">
      <span className="aax-profile-label">{label}</span>
      <span
        className={
          'aax-profile-value' +
          (mono ? ' aax-profile-mono' : '') +
          (link ? ' aax-profile-link' : '')
        }
      >
        {value}
      </span>
      {children}
    </div>
  );
}

/**
 * SearchAutocomplete
 * A typeahead-style search input. The parent owns the value (so all existing
 * filtering logic keeps working unchanged); we only add a small floating list
 * of matching suggestions while typing. Picking a suggestion sets the value
 * to its `value` field and closes the dropdown.
 *
 * Props:
 *   value, onChange, placeholder, className, style, autoComplete
 *   buildSuggestions(query) -> Array<{ value, label, meta?, key? }>
 *   maxSuggestions (default 8)
 *   inputProps (extra props forwarded to the <input>)
 */
export function SearchAutocomplete({
  value,
  onChange,
  placeholder,
  className = 'aax-super-admin-input',
  style,
  autoComplete = 'off',
  buildSuggestions,
  maxSuggestions = 8,
  inputProps = {},
}) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const wrapRef = useRef(null);

  const suggestions = useMemo(() => {
    const q = (value || '').trim();
    if (!q || !buildSuggestions) return [];
    let list = [];
    try {
      list = buildSuggestions(q) || [];
    } catch (_) {
      list = [];
    }
    return list.slice(0, maxSuggestions);
  }, [value, buildSuggestions, maxSuggestions]);

  useEffect(() => {
    function onClickOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Keep highlight in range when the suggestion list shrinks/grows.
  useEffect(() => {
    if (highlight >= suggestions.length) setHighlight(-1);
  }, [suggestions, highlight]);

  const showDropdown = open && suggestions.length > 0;

  const pick = (s) => {
    if (!s) return;
    onChange(s.value);
    setOpen(false);
    setHighlight(-1);
  };

  return (
    <div
      ref={wrapRef}
      className="aax-search-autocomplete"
      style={{
        position: 'relative',
        flex: style?.flex,
        minWidth: style?.minWidth,
        maxWidth: style?.maxWidth,
        width: style?.width,
      }}
    >
      <input
        {...inputProps}
        className={className}
        placeholder={placeholder}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setHighlight(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && suggestions.length > 0) {
            e.preventDefault();
            setOpen(true);
            setHighlight((h) => Math.min(h + 1, suggestions.length - 1));
          } else if (e.key === 'ArrowUp' && suggestions.length > 0) {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
          } else if (e.key === 'Enter') {
            if (showDropdown && highlight >= 0) {
              e.preventDefault();
              pick(suggestions[highlight]);
            }
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
          if (inputProps.onKeyDown) inputProps.onKeyDown(e);
        }}
        style={{ ...style, width: '100%' }}
      />
      {showDropdown && (
        <div className="aax-search-suggest" role="listbox">
          {suggestions.map((s, i) => (
            <button
              type="button"
              key={s.key != null ? s.key : `${s.value}-${i}`}
              role="option"
              aria-selected={i === highlight}
              className={
                'aax-search-suggest-item' + (i === highlight ? ' is-active' : '')
              }
              onMouseEnter={() => setHighlight(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(s);
              }}
            >
              <span className="aax-search-suggest-label">{s.label}</span>
              {s.meta != null && s.meta !== '' && (
                <span className="aax-search-suggest-meta">{s.meta}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default UserChrome;
