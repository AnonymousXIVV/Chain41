import React, { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import { DataContext } from './contexts/DataContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

const Sidebar = ({ navItems, isActive, onClose }) => {
    const { cryptoDataState, cardDataState, platformSettingsState } = useContext(DataContext);

    const totalCryptoBalance = cryptoDataState.reduce((acc, asset) => acc + (asset.balance * asset.price), 0);
    const totalFiatBalance = cardDataState.reduce((acc, card) => acc + card.balance, 0);

    const platformName = platformSettingsState.platformName || 'Chain-IQ';
    const platformAbbr = platformSettingsState.platformAbbreviation
        || platformName.split(' ').map(word => word[0]).join('').toUpperCase();

    return (
        <aside className={`sidebar${isActive ? ' active' : ''}`} id="sidebar">
            <div className="sidebar-header">
                <div className="logo-container">
                    <div className="logo-img">{platformAbbr}</div>
                    <span className="logo-text">{platformName}</span>
                </div>
                <button className="sidebar-close-btn" onClick={onClose} aria-label="Close menu">
                    <i className="fas fa-times"></i>
                </button>
            </div>

            <div className="sidebar-content">
                <div className="account-card">
                    <div className="account-header">
                        <span className="account-title">Account Balance</span>
                    </div>
                    <div className="balance-item">
                        <div className="balance-label">
                            <i className="fas fa-dollar-sign"></i>
                            <span>Fiat</span>
                        </div>
                        <div className="balance-value">${totalFiatBalance.toFixed(2)}</div>
                    </div>
                    <div className="balance-item">
                        <div className="balance-label">
                            <i className="fas fa-coins"></i>
                            <span>Crypto</span>
                        </div>
                        <div className="balance-value">${totalCryptoBalance.toFixed(2)}</div>
                    </div>
                    <NavLink to="/dashboard/crypto-assets" className="account-card-tag" onClick={onClose}>
                        <i className="fas fa-wallet"></i>
                        <span>Wallet</span>
                        <i className="fas fa-arrow-right account-card-tag-arrow"></i>
                    </NavLink>
                </div>

                <div className="menu-section">
                    <h3 className="menu-title">Main Menu</h3>
                    <ul className="menu-list">
                        {navItems.mainMenu.map(item => (
                            <li key={item.id}>
                                <NavLink
                                    to={item.path}
                                    end={item.id === 'dashboard'}
                                    className="menu-link"
                                    onClick={onClose}
                                >
                                    <FontAwesomeIcon icon={item.icon} className="menu-icon" />
                                    <span className="menu-text">{item.text}</span>
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="menu-section">
                    <h3 className="menu-title">Account</h3>
                    <ul className="menu-list">
                        {navItems.accountSettings.map(item => (
                            <li key={item.id}>
                                <NavLink
                                    to={item.path}
                                    className="menu-link"
                                    onClick={onClose}
                                >
                                    <FontAwesomeIcon icon={item.icon} className="menu-icon" />
                                    <span className="menu-text">{item.text}</span>
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            <div className="logout-section">
                <NavLink to={navItems.logout.path} className="logout-link" onClick={onClose}>
                    <FontAwesomeIcon icon={navItems.logout.icon} className="menu-icon" />
                    <span className="menu-text">{navItems.logout.text}</span>
                </NavLink>
            </div>
        </aside>
    );
};

export default Sidebar;
