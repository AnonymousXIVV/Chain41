import React, { useState, useContext } from 'react';
import { DataContext, NotificationContext } from '../../App';

const staffRoles = ['Super Admin', 'Office Manager', 'Team Leader', 'Agent'];

const SettingCard = ({ title, description, children }) => (
  <section className="aax-settings-card">
    <div className="aax-settings-card-header">
      <h3>{title}</h3>
      {description && <p>{description}</p>}
    </div>
    {children}
  </section>
);

const Field = ({ label, hint, children, wide = false }) => (
  <div className={`aax-settings-field ${wide ? 'aax-settings-field-wide' : ''}`}>
    <label>{label}</label>
    {children}
    {hint && <small>{hint}</small>}
  </div>
);

const ToggleField = ({ label, hint, id, name, checked, onChange }) => (
  <div className="aax-settings-toggle-row">
    <div>
      <label htmlFor={id}>{label}</label>
      {hint && <small>{hint}</small>}
    </div>
    <input type="checkbox" id={id} name={name} checked={checked} onChange={onChange} />
  </div>
);

const ColorField = ({ id, label, value, onChange, onSave, hint }) => (
  <Field label={label} hint={hint}>
    <div className="aax-settings-color-row">
      <input type="color" id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} picker`} />
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder="#F0B90B" />
      <span className="aax-settings-color-swatch" style={{ backgroundColor: value }} title={value} />
      <button type="button" className="aax-btn-binance-secondary" onClick={onSave}>Save</button>
    </div>
  </Field>
);

const Settings = () => {
  const {
    platformSettingsState: platformSettings,
    setPlatformSettingsState: setPlatformSettings,
    userFees,
    setUserFees,
    clientSpecificFees,
    setClientSpecificFees,
    leads,
    logAdminAction,
  } = useContext(DataContext);
  const showNotification = useContext(NotificationContext);

  const [tempSettings, setTempSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('chainiq_platform_settings');
      return saved ? { ...platformSettings, ...JSON.parse(saved) } : platformSettings;
    } catch {
      return platformSettings;
    }
  });

  const [tempUserFees, setTempUserFees] = useState(() => {
    try {
      const saved = localStorage.getItem('chainiq_user_fees');
      return saved ? { ...userFees, ...JSON.parse(saved) } : userFees;
    } catch {
      return userFees;
    }
  });

  const [tempClientSpecificFees, setTempClientSpecificFees] = useState(() => {
    try {
      const saved = localStorage.getItem('chainiq_client_fees');
      return saved ? JSON.parse(saved) : clientSpecificFees;
    } catch {
      return clientSpecificFees;
    }
  });

  const [selectedLeadId, setSelectedLeadId] = useState('');

  const leadAccounts = leads.filter((lead) => !staffRoles.includes(lead.role));

  // Sync tempSettings when platformSettings context changes
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem('chainiq_platform_settings');
      const fromStorage = saved ? JSON.parse(saved) : {};
      const merged = { ...platformSettings, ...fromStorage };
      if (JSON.stringify(merged) !== JSON.stringify(tempSettings)) {
        setTempSettings(merged);
      }
    } catch (err) {
      console.warn('Error syncing platform settings:', err);
    }
  }, [platformSettings]);

  const handleSettingChange = (e) => {
    const { name, value, type, checked } = e.target;
    setTempSettings((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleFeeChange = (e) => {
    const { name, value } = e.target;
    setTempUserFees((prev) => ({ ...prev, [name]: value === '' ? '' : parseFloat(value) }));
  };

  const handleClientFeeChange = (e) => {
    const { name, value } = e.target;
    setTempClientSpecificFees((prev) => ({
      ...prev,
      [selectedLeadId]: {
        ...prev[selectedLeadId],
        [name]: value === '' ? '' : parseFloat(value),
      },
    }));
  };

  const handleClientSelection = (leadId) => {
    setSelectedLeadId(leadId);
    if (leadId && !tempClientSpecificFees[leadId]) {
      setTempClientSpecificFees((prev) => ({ ...prev, [leadId]: {} }));
    }
  };

  const getEffectiveFee = (feeType, clientId = null) => {
    if (clientId && tempClientSpecificFees[clientId] && tempClientSpecificFees[clientId][feeType] !== undefined && tempClientSpecificFees[clientId][feeType] !== '') {
      return tempClientSpecificFees[clientId][feeType];
    }
    return tempUserFees[feeType];
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    const settingsToSave = { 
      ...tempSettings, 
      cardBrandName: tempSettings.cardBrandName || tempSettings.platformName || 'Chain-IQ' 
    };
    setPlatformSettings(settingsToSave);
    setUserFees(tempUserFees);
    setClientSpecificFees(tempClientSpecificFees);
    try {
      localStorage.setItem('chainiq_platform_settings', JSON.stringify(settingsToSave));
      localStorage.setItem('chainiq_user_fees', JSON.stringify(tempUserFees));
      localStorage.setItem('chainiq_client_fees', JSON.stringify(tempClientSpecificFees));
    } catch (err) {
      console.warn('Failed to persist settings to localStorage:', err);
    }
    logAdminAction('Admin', 'Update Platform Settings', 'Updated platform configuration, branding, global fees, and lead-specific fees.');
    showNotification('Platform settings, branding, and fees updated and saved successfully.', 'success');
  };

  const handleRevertToDefaults = () => {
    const defaultColors = {
      primaryColor: '#1f2937',
      secondaryColor: '#8E8E93',
      accentColor: '#fbbf24',
      buttonColor: '#fbbf24',
      backgroundColor: '#111827',
      textColor: '#f9fafb',
    };
    setTempSettings((prev) => ({ ...prev, ...defaultColors }));
    setPlatformSettings((prev) => ({ ...prev, ...defaultColors }));
    logAdminAction('Admin', 'Revert Color Settings', 'Reverted all colors to default theme');
    showNotification('All colors reverted to default theme successfully.', 'success');
  };

  const parseColor = (colorString) => {
    if (!colorString) return '#000000';
    const normalized = colorString.trim().toLowerCase();
    if (/^#[0-9a-f]{3,8}$/i.test(normalized)) return normalized;
    const rgbMatch = normalized.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*[\d.]+)?\s*\)$/);
    if (rgbMatch) {
      const r = parseInt(rgbMatch[1], 10);
      const g = parseInt(rgbMatch[2], 10);
      const b = parseInt(rgbMatch[3], 10);
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }
    const namedColors = {
      black: '#000000',
      white: '#ffffff',
      red: '#ff0000',
      green: '#008000',
      blue: '#0000ff',
      yellow: '#ffff00',
      gray: '#808080',
      grey: '#808080',
      orange: '#ffa500',
      purple: '#800080',
    };
    return namedColors[normalized] || colorString;
  };

  const handleColorChange = (colorName, value) => {
    setTempSettings((prev) => ({ ...prev, [colorName]: parseColor(value) }));
  };

  const handleSaveColor = (colorName) => {
    setPlatformSettings((prev) => ({ ...prev, [colorName]: tempSettings[colorName] }));
    try {
      const saved = localStorage.getItem('chainiq_platform_settings');
      const existing = saved ? JSON.parse(saved) : {};
      localStorage.setItem('chainiq_platform_settings', JSON.stringify({ ...existing, [colorName]: tempSettings[colorName] }));
    } catch (err) {
      console.warn('Failed to persist color to localStorage:', err);
    }
    logAdminAction('Admin', 'Update Color Setting', `Updated ${colorName} to ${tempSettings[colorName]}`);
    showNotification(`${colorName.replace('Color', ' color')} updated successfully.`, 'success');
  };

  return (
    <div id="settings-section" className="aax-admin-section aax-settings-page-redesign">
      <div className="aax-settings-page-header">
        <div>
          <h2>Platform Settings</h2>
          <p>Configure platform identity, security, and fee rules with compact Binance-style controls.</p>
        </div>
        <button type="button" className="aax-btn-binance-secondary" onClick={handleRevertToDefaults}>Revert Colors</button>
      </div>

      <form className="aax-settings-form" onSubmit={handleSaveSettings}>
        <SettingCard title="General Settings" description="Basic platform configuration and account controls.">
          <div className="aax-settings-grid aax-settings-grid-two">
            <Field label="Platform Name" hint="The name displayed throughout the platform interface.">
              <input type="text" id="platform-name" name="platformName" value={tempSettings.platformName || ''} onChange={handleSettingChange} />
            </Field>
            <Field label="Base Currency" hint="Primary currency for transactions and displays.">
              <input type="text" id="base-currency" name="baseCurrency" value={tempSettings.baseCurrency || ''} onChange={handleSettingChange} />
            </Field>
            <Field label="Support Email" hint="Email address for user support inquiries.">
              <input type="email" id="support-email" name="supportEmail" value={tempSettings.supportEmail || ''} onChange={handleSettingChange} />
            </Field>
            <ToggleField label="Registration Enabled" hint="Allow new leads to create accounts." id="registration-enabled" name="registrationEnabled" checked={!!tempSettings.registrationEnabled} onChange={handleSettingChange} />
            <ToggleField label="KYC Required for Withdrawals" hint="Require verification before allowing fund withdrawals." id="kyc-required" name="kycRequiredForWithdrawals" checked={!!tempSettings.kycRequiredForWithdrawals} onChange={handleSettingChange} />
          </div>
        </SettingCard>

        <SettingCard title="Branding & Appearance" description="Platform identity, contact information, hero content, and color controls.">
          <div className="aax-settings-subsection">
            <h4>Platform Identity</h4>
            <div className="aax-settings-grid aax-settings-grid-three">
              <Field label="Platform Name">
                <input type="text" id="platform-name-branding" name="platformName" value={tempSettings.platformName || ''} onChange={handleSettingChange} />
              </Field>
              <Field label="Platform Abbreviation">
                <input type="text" id="platform-abbreviation" name="platformAbbreviation" value={tempSettings.platformAbbreviation || ''} onChange={handleSettingChange} maxLength="5" />
              </Field>
              <Field label="Card Brand Name" hint="Name displayed on credit cards.">
                <input type="text" id="card-brand-name" name="cardBrandName" value={tempSettings.cardBrandName || ''} onChange={handleSettingChange} />
              </Field>
              <Field label="Platform Year">
                <input type="text" id="platform-year" name="platformYear" value={tempSettings.platformYear || ''} onChange={handleSettingChange} />
              </Field>
            </div>
          </div>

          <div className="aax-settings-subsection">
            <h4>Contact Information</h4>
            <div className="aax-settings-grid aax-settings-grid-two">
              <Field label="Phone Number">
                <input type="tel" id="platform-phone" name="platformPhone" value={tempSettings.platformPhone || ''} onChange={handleSettingChange} />
              </Field>
              <Field label="Support Email">
                <input type="email" id="support-email-branding" name="supportEmail" value={tempSettings.supportEmail || ''} onChange={handleSettingChange} />
              </Field>
              <Field label="Business Address" wide>
                <textarea id="platform-address" name="platformAddress" rows="3" value={tempSettings.platformAddress || ''} onChange={handleSettingChange} />
              </Field>
            </div>
          </div>

          <div className="aax-settings-subsection">
            <h4>Hero Content</h4>
            <div className="aax-settings-grid aax-settings-grid-one">
              <Field label="Hero Header">
                <input type="text" id="hero-header" name="heroHeader" value={tempSettings.heroHeader || ''} onChange={handleSettingChange} />
              </Field>
              <Field label="Hero Statement">
                <textarea id="hero-statement" name="heroStatement" rows="4" value={tempSettings.heroStatement || ''} onChange={handleSettingChange} />
              </Field>
            </div>
          </div>

          <div className="aax-settings-subsection">
            <h4>Color Scheme</h4>
            <div className="aax-settings-grid aax-settings-grid-two">
              <ColorField id="primary-color" label="Primary Color" value={tempSettings.primaryColor || '#000000'} onChange={(value) => handleColorChange('primaryColor', value)} onSave={() => handleSaveColor('primaryColor')} hint="Main brand color for headers and primary buttons." />
              <ColorField id="secondary-color" label="Secondary Color" value={tempSettings.secondaryColor || '#000000'} onChange={(value) => handleColorChange('secondaryColor', value)} onSave={() => handleSaveColor('secondaryColor')} hint="Secondary color for cards and surfaces." />
              <ColorField id="accent-color" label="Accent Color" value={tempSettings.accentColor || '#000000'} onChange={(value) => handleColorChange('accentColor', value)} onSave={() => handleSaveColor('accentColor')} hint="Accent color for highlights and calls to action." />
              <ColorField id="button-color" label="Button Color" value={tempSettings.buttonColor || tempSettings.accentColor || '#000000'} onChange={(value) => handleColorChange('buttonColor', value)} onSave={() => handleSaveColor('buttonColor')} hint="Primary button color for calls to action." />
              <ColorField id="background-color" label="Background Color" value={tempSettings.backgroundColor || '#000000'} onChange={(value) => handleColorChange('backgroundColor', value)} onSave={() => handleSaveColor('backgroundColor')} hint="Main background color for the application." />
              <ColorField id="text-color" label="Text Color" value={tempSettings.textColor || '#ffffff'} onChange={(value) => handleColorChange('textColor', value)} onSave={() => handleSaveColor('textColor')} hint="Primary text color for readability." />
            </div>
          </div>
        </SettingCard>

        <SettingCard title="Security Settings" description="Authentication and account protection rules.">
          <div className="aax-settings-grid aax-settings-grid-two">
            <ToggleField label="2FA Enforcement" hint="Require two-factor authentication for all user logins." id="2fa-enabled" name="twoFactorAuthEnabled" checked={!!tempSettings.twoFactorAuthEnabled} onChange={handleSettingChange} />
            <Field label="Session Timeout" hint="Maximum inactive time before automatic logout.">
              <input type="number" id="session-timeout" name="sessionTimeoutMinutes" value={tempSettings.sessionTimeoutMinutes || ''} onChange={handleSettingChange} />
            </Field>
            <Field label="Max Failed Login Attempts" hint="Incorrect login attempts before account lockout." wide>
              <input type="number" id="failed-login-attempts" name="maxFailedLoginAttempts" value={tempSettings.maxFailedLoginAttempts || ''} onChange={handleSettingChange} />
            </Field>
          </div>
        </SettingCard>

        <SettingCard title="Lead Fees" description="Global percentage and fixed fee rules.">
          <div className="aax-settings-grid aax-settings-grid-four">
            <Field label="Deposit Fee (%)">
              <input type="number" step="0.01" id="deposit-fee" name="depositFee" value={tempUserFees.depositFee ?? ''} onChange={handleFeeChange} />
            </Field>
            <Field label="Withdrawal Fee (%)">
              <input type="number" step="0.01" id="withdrawal-fee" name="withdrawalFee" value={tempUserFees.withdrawalFee ?? ''} onChange={handleFeeChange} />
            </Field>
            <Field label="Trading Fee (%)">
              <input type="number" step="0.01" id="trading-fee" name="tradingFee" value={tempUserFees.tradingFee ?? ''} onChange={handleFeeChange} />
            </Field>
            <Field label="Card Issuance Fee (USD)">
              <input type="number" step="0.01" id="card-issuance-fee" name="cardIssuanceFee" value={tempUserFees.cardIssuanceFee ?? ''} onChange={handleFeeChange} />
            </Field>
            <Field label="Card Maintenance Fee (USD/month)" wide>
              <input type="number" step="0.01" id="card-maintenance-fee" name="cardMaintenanceFee" value={tempUserFees.cardMaintenanceFee ?? ''} onChange={handleFeeChange} />
            </Field>
          </div>
        </SettingCard>

        <SettingCard title="Lead-Specific Fees" description="Override global fees for individual leads.">
          <Field label="Select Lead" hint="Select a lead to view or modify their specific fees." wide>
            <select id="lead-select" value={selectedLeadId} onChange={(e) => handleClientSelection(e.target.value)}>
              <option value="">Choose a lead...</option>
              {leadAccounts.map((lead) => (
                <option key={lead.id} value={lead.id}>{lead.name} ({lead.email}){tempClientSpecificFees[lead.id] ? ' - Custom Fees' : ''}</option>
              ))}
            </select>
          </Field>

          {selectedLeadId && (
            <div className="aax-settings-subsection aax-settings-client-fees">
              <h4>Custom Fees for {leadAccounts.find((lead) => lead.id === selectedLeadId)?.name}</h4>
              <p>Leave fields empty to use global fees. Only set values that should override defaults.</p>
              <div className="aax-settings-grid aax-settings-grid-four">
                <Field label="Deposit Fee (%)" hint={`Effective: ${getEffectiveFee('depositFee', selectedLeadId)}%`}>
                  <input type="number" step="0.01" id="lead-deposit-fee" name="depositFee" value={tempClientSpecificFees[selectedLeadId]?.depositFee ?? ''} onChange={handleClientFeeChange} placeholder={`Global: ${tempUserFees.depositFee}%`} />
                </Field>
                <Field label="Withdrawal Fee (%)" hint={`Effective: ${getEffectiveFee('withdrawalFee', selectedLeadId)}%`}>
                  <input type="number" step="0.01" id="lead-withdrawal-fee" name="withdrawalFee" value={tempClientSpecificFees[selectedLeadId]?.withdrawalFee ?? ''} onChange={handleClientFeeChange} placeholder={`Global: ${tempUserFees.withdrawalFee}%`} />
                </Field>
                <Field label="Trading Fee (%)" hint={`Effective: ${getEffectiveFee('tradingFee', selectedLeadId)}%`}>
                  <input type="number" step="0.01" id="lead-trading-fee" name="tradingFee" value={tempClientSpecificFees[selectedLeadId]?.tradingFee ?? ''} onChange={handleClientFeeChange} placeholder={`Global: ${tempUserFees.tradingFee}%`} />
                </Field>
                <Field label="Card Issuance Fee (USD)" hint={`Effective: $${getEffectiveFee('cardIssuanceFee', selectedLeadId)}`}>
                  <input type="number" step="0.01" id="lead-card-issuance-fee" name="cardIssuanceFee" value={tempClientSpecificFees[selectedLeadId]?.cardIssuanceFee ?? ''} onChange={handleClientFeeChange} placeholder={`Global: $${tempUserFees.cardIssuanceFee}`} />
                </Field>
                <Field label="Card Maintenance Fee (USD/month)" hint={`Effective: $${getEffectiveFee('cardMaintenanceFee', selectedLeadId)}`} wide>
                  <input type="number" step="0.01" id="lead-card-maintenance-fee" name="cardMaintenanceFee" value={tempClientSpecificFees[selectedLeadId]?.cardMaintenanceFee ?? ''} onChange={handleClientFeeChange} placeholder={`Global: $${tempUserFees.cardMaintenanceFee}`} />
                </Field>
              </div>
            </div>
          )}

          {Object.keys(tempClientSpecificFees).length > 0 && (
            <div className="aax-settings-custom-fee-list">
              <h5>Leads with Custom Fees</h5>
              {Object.keys(tempClientSpecificFees).map((clientId) => {
                const lead = leadAccounts.find((item) => item.id === clientId);
                if (!lead) return null;
                const customFees = Object.keys(tempClientSpecificFees[clientId]).filter((key) => tempClientSpecificFees[clientId][key] !== undefined && tempClientSpecificFees[clientId][key] !== '');
                return <div key={clientId}>{lead.name}: {customFees.length ? customFees.join(', ') : 'No active overrides'}</div>;
              })}
            </div>
          )}
        </SettingCard>

        <div className="aax-settings-actions">
          <button type="submit" className="aax-btn-binance-primary">Save All Settings</button>
        </div>
      </form>
    </div>
  );
};

export default Settings;
