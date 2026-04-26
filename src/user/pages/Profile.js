import React, { useContext, useState } from 'react';
import { DataContext } from '../contexts/DataContext';
import { ChangeNameModal, ChangeEmailModal, KycModal } from '../components/Modals';

const Profile = () => {
    const { userSettingsState, currentUser } = useContext(DataContext);
    const [activeModal, setActiveModal] = useState(null);
    const { name, email } = userSettingsState;

    const getInitials = (n) => {
        if (!n) return '?';
        return n.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    };

    const kycStatus = currentUser?.kycStatus || 'Not Submitted';
    const kycBadgeClass = kycStatus === 'Verified' ? 'active' : (kycStatus === 'Pending' || kycStatus === 'Under Review') ? 'pending' : 'inactive';

    const memberSince = currentUser?.registeredDate || currentUser?.createdAt || null;
    const memberSinceLabel = memberSince
        ? new Date(memberSince).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
        : 'Unknown';
    const memberDays = memberSince
        ? Math.floor((Date.now() - new Date(memberSince).getTime()) / (1000 * 60 * 60 * 24))
        : null;

    const userId = currentUser?.id ? `#${currentUser.id.slice(-5).toUpperCase()}` : '#—';

    return (
        <div id="profile-page" className="page-content active">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="table-container p-6 lg:col-span-full">
                    <div className="text-center mb-6">
                        <div className="relative w-32 h-32 mx-auto mb-4">
                            <div id="profile-avatar-container" className="w-full h-full bg-gray-800 rounded-full flex items-center justify-center">
                                <span className="text-4xl font-bold" id="profile-avatar-initials">{getInitials(name)}</span>
                            </div>
                            <button className="absolute bottom-0 right-0 w-10 h-10 bg-accent-yellow rounded-full flex items-center justify-center shadow-lg hover:bg-yellow-500 transition-colors">
                                <i className="fas fa-camera text-black"></i>
                            </button>
                        </div>
                        <h2 className="text-xl font-bold mb-1" id="profile-full-name">{name || '—'}</h2>
                        <p className="text-text-secondary mb-4">ID: {userId}</p>
                    </div>
                    <div className="space-y-4">
                        <div className="p-4 bg-gray-800 rounded-lg">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-sm text-text-secondary">Full Name</div>
                                    <div className="font-semibold" id="profile-display-name">{name || '—'}</div>
                                </div>
                                <button
                                    className="btn-action btn-secondary ml-auto"
                                    id="change-name-btn"
                                    style={{ padding: '8px 16px', fontSize: '0.875rem', borderRadius: '8px', flex: '0 0 auto' }}
                                    onClick={() => setActiveModal('change-name-modal')}
                                >
                                    Change
                                </button>
                            </div>
                        </div>

                        <div className="p-4 bg-gray-800 rounded-lg">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-sm text-text-secondary">Email Address</div>
                                    <div className="font-semibold" id="profile-display-email">{email || '—'}</div>
                                </div>
                                <button
                                    className="btn-action btn-secondary ml-auto"
                                    id="change-email-btn"
                                    style={{ padding: '8px 16px', fontSize: '0.875rem', borderRadius: '8px', flex: '0 0 auto' }}
                                    onClick={() => setActiveModal('change-email-modal')}
                                >
                                    Change
                                </button>
                            </div>
                        </div>

                        <div className="p-4 bg-gray-800 rounded-lg">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-sm text-text-secondary">KYC Status</div>
                                    <div className={`status-badge ${kycBadgeClass} inline-block mt-1`}>{kycStatus}</div>
                                </div>
                                <button
                                    id="start-kyc-btn"
                                    className="btn-action ml-auto"
                                    style={{ padding: '8px 16px', fontSize: '0.875rem', borderRadius: '8px', flex: '0 0 auto' }}
                                    onClick={() => setActiveModal('kyc-modal')}
                                >
                                    {kycStatus === 'Verified' ? 'View' : 'Submit KYC'}
                                </button>
                            </div>
                        </div>

                        <div className="p-4 bg-gray-800 rounded-lg">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-sm text-text-secondary">Member Since</div>
                                    <div className="font-semibold">{memberSinceLabel}</div>
                                </div>
                                {memberDays !== null && (
                                    <div className="text-sm text-accent-yellow">{memberDays} day{memberDays !== 1 ? 's' : ''}</div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <ChangeNameModal activeModal={activeModal} setActiveModal={setActiveModal} />
            <ChangeEmailModal activeModal={activeModal} setActiveModal={setActiveModal} />
            <KycModal activeModal={activeModal} setActiveModal={setActiveModal} />
        </div>
    );
};

export default Profile;
