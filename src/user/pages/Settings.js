import React, { useContext, useState } from 'react';
import { DataContext } from '../contexts/DataContext';

const getPasswordStrength = (pwd) => {
  let score = 0;
  const checks = {
    length: pwd.length >= 8,
    upper: /[A-Z]/.test(pwd),
    number: /[0-9]/.test(pwd),
    special: /[^A-Za-z0-9]/.test(pwd),
  };
  score = Object.values(checks).filter(Boolean).length;
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['', '#ef4444', '#f97316', '#eab308', '#22c55e'];
  return { score, checks, label: labels[score] || '', color: colors[score] || '' };
};

const daysSince = (isoDate) => {
  if (!isoDate) return null;
  const ms = Date.now() - new Date(isoDate).getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
};

const Settings = () => {
  const { userSettingsState, currentUser, changePassword, logoutEverywhere, platformSettingsState, setPlatformSettingsState } = useContext(DataContext);

  // "Sign out of all devices" — calls server-side revocation, then the
  // dashboard route guard bounces us to /login as soon as currentUser flips
  // to null. Confirmation gate is local-only (no modal library needed).
  const [revokeConfirm, setRevokeConfirm] = useState(false);
  const [revokeLoading, setRevokeLoading] = useState(false);
  const [revokeError, setRevokeError] = useState('');

  const handleLogoutEverywhere = async () => {
    setRevokeError('');
    setRevokeLoading(true);
    try {
      await logoutEverywhere();
      // No success toast / navigate: clearing currentUser unmounts this whole
      // dashboard subtree and the route guard sends us to /login automatically.
    } catch (err) {
      setRevokeError(err?.message || 'Could not sign out of all devices.');
      setRevokeLoading(false);
      setRevokeConfirm(false);
    }
  };

  const timezones = Intl.supportedValuesOf('timeZone');

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  // Platform Identity state
  const [platformName, setPlatformName] = useState(platformSettingsState.platformName || 'Chain-IQ');
  const [platformAbbreviation, setPlatformAbbreviation] = useState(platformSettingsState.platformAbbreviation || 'CIQ');
  const [cardBrandName, setCardBrandName] = useState(platformSettingsState.cardBrandName || platformSettingsState.platformName || 'Chain-IQ');
  const [heroHeader, setHeroHeader] = useState(platformSettingsState.heroHeader || 'The next-gen');
  const [heroStatement, setHeroStatement] = useState(platformSettingsState.heroStatement || 'Real-time market analytics, DeFi tools, and seamless cross-chain swaps in one non-custodial wallet.');
  const [platformYear, setPlatformYear] = useState(platformSettingsState.platformYear || '2025');
  const [primaryColor, setPrimaryColor] = useState(platformSettingsState.primaryColor || '#F0B90B');
  const [buttonColor, setButtonColor] = useState(platformSettingsState.buttonColor || '#F0B90B');
  const [backgroundColor, setBackgroundColor] = useState(platformSettingsState.backgroundColor || '#0a0a0f');
  const [platformIdentityLoading, setPlatformIdentityLoading] = useState(false);
  const [platformIdentitySuccess, setPlatformIdentitySuccess] = useState('');
  const [platformIdentityError, setPlatformIdentityError] = useState('');

  const strength = getPasswordStrength(newPwd);
  const pwdDaysAgo = daysSince(currentUser?.passwordLastChanged);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (!currentPwd) { setPwError('Please enter your current password.'); return; }
    if (newPwd.length < 8) { setPwError('New password must be at least 8 characters.'); return; }
    if (newPwd !== confirmPwd) { setPwError('New passwords do not match.'); return; }
    if (newPwd === currentPwd) { setPwError('New password must be different from the current one.'); return; }

    setPwLoading(true);
    try {
      await changePassword(currentPwd, newPwd);
      setPwSuccess('Password updated successfully.');
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
    } catch (err) {
      setPwError(err.message || 'Failed to update password.');
    } finally {
      setPwLoading(false);
    }
  };

  const handlePlatformIdentitySubmit = async (e) => {
    e.preventDefault();
    setPlatformIdentityError('');
    setPlatformIdentitySuccess('');

    setPlatformIdentityLoading(true);
    try {
      const updatedSettings = {
        ...platformSettingsState,
        platformName,
        platformAbbreviation,
        cardBrandName,
        heroHeader,
        heroStatement,
        platformYear,
        primaryColor,
        buttonColor,
        backgroundColor,
      };
      setPlatformSettingsState(updatedSettings);
      localStorage.setItem('chainiq_platform_settings', JSON.stringify(updatedSettings));
      setPlatformIdentitySuccess('Platform identity updated successfully.');
    } catch (err) {
      setPlatformIdentityError('Failed to update platform identity.');
    } finally {
      setPlatformIdentityLoading(false);
    }
  };

  return (
    <div id="settings-page" className="page-content active">
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="table-container p-6">
            <h3 className="text-xl font-bold mb-4">Account Settings</h3>
            <div className="space-y-4">
              <div className="p-4 bg-gray-800 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold">Time Zone</div>
                    <div className="text-sm text-gray-400">Set your local time zone</div>
                  </div>
                  <select className="form-select w-48" id="timezone-select" defaultValue={userSettingsState.timezone}>
                    {timezones.map(tz => <option key={tz} value={tz}>{tz}</option>)}
                  </select>
                </div>
              </div>
              <div className="p-4 bg-gray-800 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold">Currency Display</div>
                    <div className="text-sm text-gray-400">Default currency for display</div>
                  </div>
                  <select className="form-select w-32" id="currency-select" defaultValue={userSettingsState.currency}>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="CAD">CAD</option>
                    <option value="AUD">AUD</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="table-container p-6">
            <h3 className="text-xl font-bold mb-4">Privacy Settings</h3>
            <div className="space-y-4">
              <div className="p-4 bg-gray-800 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold">Activity Status</div>
                    <div className="text-sm text-gray-400">Show when you're active</div>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" id="activity-status-toggle" defaultChecked={userSettingsState.onlineStatus} />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>
              <div className="p-4 bg-gray-800 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold">Balance Display</div>
                    <div className="text-sm text-gray-400">Show balance on cards</div>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" id="balance-display-toggle" defaultChecked={userSettingsState.showCardBalance} />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="table-container p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold">Security Settings</h3>
              <p className="text-sm text-gray-400 mt-1">Manage your account security preferences</p>
            </div>
            <div className="w-10 h-10 bg-yellow-900/20 rounded-full flex items-center justify-center">
              <i className="fas fa-shield-alt text-accent-yellow text-xl"></i>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Security Status Card */}
            <div className="p-4 bg-gray-800 rounded-lg">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-green-900/20 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-check-circle text-accent-green text-xl"></i>
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Security Status</h4>
                  <p className="text-sm text-gray-400">
                    {currentUser?.password ? 'Password set' : 'No password configured'}
                  </p>
                  <div className="flex items-center gap-4 mt-3 flex-wrap">
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <i className={`fas fa-${currentUser?.password && currentUser.password.length >= 8 ? 'check-circle text-green-400' : 'times-circle text-red-400'}`}></i>
                      {currentUser?.password && currentUser.password.length >= 8 ? 'Password set' : 'Weak password'}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <i className="fas fa-times-circle text-gray-500"></i>
                      2FA not available
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Last Password Change */}
            <div className="p-4 bg-gray-800 rounded-lg">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-blue-900/20 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-clock text-accent-blue text-xl"></i>
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Last Password Change</h4>
                  <p className="text-sm text-gray-400">
                    {pwdDaysAgo !== null
                      ? `${pwdDaysAgo === 0 ? 'Today' : `${pwdDaysAgo} day${pwdDaysAgo !== 1 ? 's' : ''} ago`}`
                      : 'Never changed'}
                  </p>
                  <div className="text-xs text-gray-400 mt-3">
                    <i className="fas fa-info-circle mr-1"></i>
                    {pwdDaysAgo !== null && pwdDaysAgo > 90
                      ? 'Your password is overdue for a change.'
                      : 'We recommend changing your password every 90 days.'}
                  </div>
                </div>
              </div>
            </div>

            {/* Password Change Form */}
            <div className="lg:col-span-2 mt-2">
              <div className="bg-gray-800 rounded-lg p-6">
                <h4 className="font-semibold mb-4 flex items-center gap-2">
                  <i className="fas fa-key text-accent-yellow"></i>
                  Change Password
                </h4>

                {pwSuccess && (
                  <div className="mb-4 p-3 bg-green-900/20 border border-green-700/30 rounded-lg text-green-400 text-sm flex items-center gap-2">
                    <i className="fas fa-check-circle"></i> {pwSuccess}
                  </div>
                )}
                {pwError && (
                  <div className="mb-4 p-3 bg-red-900/20 border border-red-700/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
                    <i className="fas fa-exclamation-circle"></i> {pwError}
                  </div>
                )}

                <form id="change-password-form" className="space-y-4" onSubmit={handlePasswordSubmit}>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="form-group">
                      <label htmlFor="current-password" className="form-label flex items-center gap-2">
                        <span>Current Password</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showCurrent ? 'text' : 'password'}
                          id="current-password"
                          className="form-input pr-10"
                          value={currentPwd}
                          onChange={e => { setCurrentPwd(e.target.value); setPwError(''); setPwSuccess(''); }}
                          required
                        />
                        <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-accent-yellow" onClick={() => setShowCurrent(v => !v)}>
                          <i className={`fas fa-${showCurrent ? 'eye-slash' : 'eye'}`}></i>
                        </button>
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="new-password" className="form-label">New Password</label>
                      <div className="relative">
                        <input
                          type={showNew ? 'text' : 'password'}
                          id="new-password"
                          className="form-input pr-10"
                          value={newPwd}
                          onChange={e => { setNewPwd(e.target.value); setPwError(''); setPwSuccess(''); }}
                          required
                          minLength="8"
                        />
                        <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-accent-yellow" onClick={() => setShowNew(v => !v)}>
                          <i className={`fas fa-${showNew ? 'eye-slash' : 'eye'}`}></i>
                        </button>
                      </div>
                    </div>

                    <div className="form-group lg:col-span-2">
                      <label htmlFor="confirm-password" className="form-label">Confirm New Password</label>
                      <div className="relative">
                        <input
                          type={showConfirm ? 'text' : 'password'}
                          id="confirm-password"
                          className="form-input pr-10"
                          value={confirmPwd}
                          onChange={e => { setConfirmPwd(e.target.value); setPwError(''); setPwSuccess(''); }}
                          required
                        />
                        <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-accent-yellow" onClick={() => setShowConfirm(v => !v)}>
                          <i className={`fas fa-${showConfirm ? 'eye-slash' : 'eye'}`}></i>
                        </button>
                      </div>

                      {newPwd.length > 0 && (
                        <div id="password-strength" className="mt-4">
                          <div className="flex items-center justify-between mb-2">
                            <div className="text-sm font-semibold text-gray-400">Password Strength:</div>
                            <div className="text-sm font-medium" style={{ color: strength.color }}>{strength.label}</div>
                          </div>
                          <div className="h-2 bg-gray-700 rounded-full overflow-hidden mb-3">
                            <div className="h-full transition-all duration-300 rounded-full" style={{ width: `${(strength.score / 4) * 100}%`, background: strength.color }}></div>
                          </div>
                          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                            {[
                              { key: 'length', label: '8+ characters' },
                              { key: 'upper', label: 'Uppercase letter' },
                              { key: 'number', label: 'Number' },
                              { key: 'special', label: 'Special character' },
                            ].map(({ key, label }) => (
                              <div key={key} className={`flex items-center gap-2 ${strength.checks[key] ? 'text-green-400' : 'text-gray-500'}`}>
                                <i className={`fas fa-${strength.checks[key] ? 'check-circle' : 'circle'}`}></i>
                                {label}
                              </div>
                            ))}
                          </div>
                          {confirmPwd.length > 0 && (
                            <div className={`mt-2 text-sm flex items-center gap-2 ${newPwd === confirmPwd ? 'text-green-400' : 'text-red-400'}`}>
                              <i className={`fas fa-${newPwd === confirmPwd ? 'check-circle' : 'times-circle'}`}></i>
                              {newPwd === confirmPwd ? 'Passwords match' : 'Passwords do not match'}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 pt-4">
                    <button type="submit" className="btn-action" disabled={pwLoading}>
                      <i className="fas fa-key mr-2"></i>
                      {pwLoading ? 'Updating...' : 'Update Password'}
                    </button>
                    <button type="button" className="btn-action btn-secondary" onClick={() => { setCurrentPwd(''); setNewPwd(''); setConfirmPwd(''); setPwError(''); setPwSuccess(''); }}>
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>

        {/* Active Sessions — server-side global revocation */}
        <div className="table-container p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold">Active Sessions</h3>
              <p className="text-sm text-gray-400 mt-1">Sign out of every browser and device that's currently signed in to your account.</p>
            </div>
            <div className="w-10 h-10 bg-red-900/20 rounded-full flex items-center justify-center">
              <i className="fas fa-sign-out-alt text-red-400 text-xl"></i>
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-5">
            <div className="flex items-start gap-3 mb-4">
              <i className="fas fa-shield-alt text-yellow-400 text-lg mt-1"></i>
              <div className="text-sm text-gray-300 leading-relaxed">
                If you've lost a device or suspect someone else has access to your account, sign out of all devices to revoke every existing session. You'll need to sign in again on this device too.
              </div>
            </div>

            {revokeError && (
              <div className="mb-4 p-3 bg-red-900/20 border border-red-700/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
                <i className="fas fa-exclamation-circle"></i> {revokeError}
              </div>
            )}

            {!revokeConfirm ? (
              <button
                type="button"
                className="btn-action"
                style={{ background: '#dc2626', color: '#fff' }}
                onClick={() => { setRevokeError(''); setRevokeConfirm(true); }}
                disabled={revokeLoading}
              >
                <i className="fas fa-sign-out-alt mr-2"></i>
                Sign out of all devices
              </button>
            ) : (
              <div>
                <div className="text-sm font-semibold text-yellow-300 mb-3">
                  This will end every active session — including this one. Continue?
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className="btn-action"
                    style={{ background: '#dc2626', color: '#fff' }}
                    onClick={handleLogoutEverywhere}
                    disabled={revokeLoading}
                  >
                    <i className="fas fa-check mr-2"></i>
                    {revokeLoading ? 'Signing out…' : 'Yes, sign out everywhere'}
                  </button>
                  <button
                    type="button"
                    className="btn-action btn-secondary"
                    onClick={() => setRevokeConfirm(false)}
                    disabled={revokeLoading}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Platform Identity Settings - Only for Super Admin */}
        {currentUser && currentUser.id === 'super1' && (
          <div className="table-container p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-bold">Platform Identity</h3>
                <p className="text-sm text-gray-400 mt-1">Customize the platform's branding and appearance</p>
              </div>
              <div className="w-10 h-10 bg-purple-900/20 rounded-full flex items-center justify-center">
                <i className="fas fa-palette text-accent-purple text-xl"></i>
              </div>
            </div>

            {platformIdentitySuccess && (
              <div className="mb-4 p-3 bg-green-900/20 border border-green-700/30 rounded-lg text-green-400 text-sm flex items-center gap-2">
                <i className="fas fa-check-circle"></i> {platformIdentitySuccess}
              </div>
            )}
            {platformIdentityError && (
              <div className="mb-4 p-3 bg-red-900/20 border border-red-700/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
                <i className="fas fa-exclamation-circle"></i> {platformIdentityError}
              </div>
            )}

            <form id="platform-identity-form" className="space-y-6" onSubmit={handlePlatformIdentitySubmit}>
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="form-group">
                  <label htmlFor="platform-name" className="form-label">Platform Name</label>
                  <input
                    type="text"
                    id="platform-name"
                    className="form-input"
                    value={platformName}
                    onChange={e => setPlatformName(e.target.value)}
                    placeholder="Chain-IQ"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="platform-abbreviation" className="form-label">Platform Abbreviation</label>
                  <input
                    type="text"
                    id="platform-abbreviation"
                    className="form-input"
                    value={platformAbbreviation}
                    onChange={e => setPlatformAbbreviation(e.target.value)}
                    placeholder="CIQ"
                    maxLength="5"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="card-brand-name" className="form-label">Card Brand Name</label>
                  <input
                    type="text"
                    id="card-brand-name"
                    className="form-input"
                    value={cardBrandName}
                    onChange={e => setCardBrandName(e.target.value)}
                    placeholder="Chain-IQ"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="platform-year" className="form-label">Footer Year</label>
                  <input
                    type="text"
                    id="platform-year"
                    className="form-input"
                    value={platformYear}
                    onChange={e => setPlatformYear(e.target.value)}
                    placeholder="2025"
                    required
                  />
                </div>

                <div className="form-group lg:col-span-2">
                  <label htmlFor="hero-header" className="form-label">Hero Header Text</label>
                  <input
                    type="text"
                    id="hero-header"
                    className="form-input"
                    value={heroHeader}
                    onChange={e => setHeroHeader(e.target.value)}
                    placeholder="The next-gen"
                    required
                  />
                </div>

                <div className="form-group lg:col-span-2">
                  <label htmlFor="hero-statement" className="form-label">Hero Statement</label>
                  <textarea
                    id="hero-statement"
                    className="form-input"
                    rows="3"
                    value={heroStatement}
                    onChange={e => setHeroStatement(e.target.value)}
                    placeholder="Real-time market analytics..."
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="primary-color" className="form-label">Primary Color</label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      id="primary-color"
                      className="form-input w-16 h-10 p-1 border-none"
                      value={primaryColor}
                      onChange={e => setPrimaryColor(e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-input flex-1"
                      value={primaryColor}
                      onChange={e => setPrimaryColor(e.target.value)}
                      placeholder="#F0B90B"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="button-color" className="form-label">Button Color</label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      id="button-color"
                      className="form-input w-16 h-10 p-1 border-none"
                      value={buttonColor}
                      onChange={e => setButtonColor(e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-input flex-1"
                      value={buttonColor}
                      onChange={e => setButtonColor(e.target.value)}
                      placeholder="#F0B90B"
                    />
                  </div>
                </div>

                <div className="form-group lg:col-span-2">
                  <label htmlFor="background-color" className="form-label">Background Color</label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      id="background-color"
                      className="form-input w-16 h-10 p-1 border-none"
                      value={backgroundColor}
                      onChange={e => setBackgroundColor(e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-input flex-1"
                      value={backgroundColor}
                      onChange={e => setBackgroundColor(e.target.value)}
                      placeholder="#0a0a0f"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 pt-4">
                <button type="submit" className="btn-action" disabled={platformIdentityLoading}>
                  <i className="fas fa-save mr-2"></i>
                  {platformIdentityLoading ? 'Saving...' : 'Save Changes'}
                </button>
                <button type="button" className="btn-action btn-secondary" onClick={() => {
                  setPlatformName(platformSettingsState.platformName || 'Chain-IQ');
                  setPlatformAbbreviation(platformSettingsState.platformAbbreviation || 'CIQ');
                  setCardBrandName(platformSettingsState.cardBrandName || platformSettingsState.platformName || 'Chain-IQ');
                  setHeroHeader(platformSettingsState.heroHeader || 'The next-gen');
                  setHeroStatement(platformSettingsState.heroStatement || 'Real-time market analytics, DeFi tools, and seamless cross-chain swaps in one non-custodial wallet.');
                  setPlatformYear(platformSettingsState.platformYear || '2025');
                  setPrimaryColor(platformSettingsState.primaryColor || '#F0B90B');
                  setButtonColor(platformSettingsState.buttonColor || '#F0B90B');
                  setBackgroundColor(platformSettingsState.backgroundColor || '#0a0a0f');
                  setPlatformIdentityError('');
                  setPlatformIdentitySuccess('');
                }}>
                  Revert to Saved
                </button>
              </div>
            </form>
          </div>
        )}

      </div>
    </div>
  );
};

export default Settings;
