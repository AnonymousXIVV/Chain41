
import React, { useState, useContext } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { requestCard, deposit, withdraw } from '../../api';
import { DataContext } from '../contexts/DataContext';
import { globalAddressData } from '../data/cryptoAddresses';

export const isKycVerified = (status) => {
    const s = (status || '').toString().toLowerCase().trim();
    return s === 'verified' || s === 'approved';
};

export const WizardSteps = ({ steps, current }) => (
    <div className="wiz-steps">
        {steps.map((label, i) => {
            const idx = i + 1;
            const state = idx < current ? 'done' : idx === current ? 'active' : 'pending';
            return (
                <React.Fragment key={label}>
                    <div className={`wiz-step wiz-${state}`}>
                        <div className="wiz-step-bubble">
                            {state === 'done' ? <i className="fas fa-check"></i> : idx}
                        </div>
                        <div className="wiz-step-label">{label}</div>
                    </div>
                    {idx < steps.length && <div className={`wiz-step-line ${idx < current ? 'wiz-done' : ''}`}></div>}
                </React.Fragment>
            );
        })}
    </div>
);

export const KycGateNotice = ({ kycStatus, onStartKyc }) => {
    const s = (kycStatus || 'Not Submitted');
    const sub = s === 'Under Review' || s === 'Pending'
        ? 'Your verification is being reviewed. You will be able to complete this action once it is approved.'
        : s === 'Rejected'
            ? 'Your previous verification was rejected. Please resubmit your documents to continue.'
            : 'You need to verify your identity before performing this action. This protects your account and complies with regulations.';
    return (
        <div className="kyc-gate">
            <div className="kyc-gate-icon"><i className="fas fa-id-card-alt"></i></div>
            <h3 className="kyc-gate-title">Identity Verification Required</h3>
            <p className="kyc-gate-sub">{sub}</p>
            <div className="kyc-gate-status">
                <span className="kyc-gate-status-label">Current status</span>
                <span className={`kyc-gate-badge kyc-${s.replace(/\s+/g, '-').toLowerCase()}`}>{s}</span>
            </div>
            {(s !== 'Under Review' && s !== 'Pending') && (
                <button type="button" className="btn-submit-card kyc-gate-btn" onClick={onStartKyc}>
                    <i className="fas fa-shield-alt" style={{ marginRight: 6 }}></i>
                    {s === 'Rejected' ? 'Resubmit Verification' : 'Start Verification'}
                </button>
            )}
        </div>
    );
};

export const RequestCardModal = ({ activeModal, setActiveModal, userProfile, userKycStatus }) => {
    const { currentUser } = useContext(DataContext);
    const [step, setStep] = useState(1);
    const [tier, setTier] = useState('platinum');
    const [cardType, setCardType] = useState('virtual');
    const [fullName, setFullName] = useState(userProfile?.fullName || userProfile?.name || currentUser?.name || '');
    const [email, setEmail] = useState(userProfile?.email || currentUser?.email || '');
    const [phone, setPhone] = useState('');
    const [country, setCountry] = useState('');
    const [address, setAddress] = useState('');
    const [city, setCity] = useState('');
    const [state, setState] = useState('');
    const [zip, setZip] = useState('');
    const [agreed, setAgreed] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [success, setSuccess] = useState(false);

    const isOpen = activeModal === 'request-card-modal';
    const verified = isKycVerified(currentUser?.kycStatus)
        || userKycStatus?.status === 'verified'
        || userKycStatus?.isVerified === true;
    const kycStatusForDisplay = currentUser?.kycStatus || (verified ? 'Verified' : 'Not Submitted');

    React.useEffect(() => {
        if (!isOpen) {
            setStep(1); setIsSubmitting(false); setSubmitError(''); setSuccess(false);
        }
    }, [isOpen]);

    const tiers = [
        { id: 'platinum', name: 'Platinum', price: '$500/yr', icon: 'fas fa-crown', iconBg: 'rgba(240,185,11,0.15)', iconColor: '#F0B90B', features: ['$50,000 monthly limit', '5% crypto cashback', 'Priority support', 'Lounge access'] },
        { id: 'gold', name: 'Gold', price: '$200/yr', icon: 'fas fa-medal', iconBg: 'rgba(240,185,11,0.10)', iconColor: '#F0B90B', features: ['$25,000 monthly limit', '3% crypto cashback', '24/7 support', 'Travel insurance'] },
        { id: 'premium', name: 'Premium', price: '$50/yr', icon: 'fas fa-star', iconBg: 'rgba(132,142,156,0.15)', iconColor: '#848E9C', features: ['$10,000 monthly limit', '1% crypto cashback', 'Email support', 'Basic insurance'] },
    ];
    const tierData = tiers.find(t => t.id === tier);

    const stepLabels = ['Tier', 'Details', 'Shipping', 'Verify'];

    const canContinueStep2 = !!(fullName.trim() && email.trim() && phone.trim() && country);
    const canContinueStep3 = (cardType === 'virtual' || (address.trim() && city.trim() && state.trim() && zip.trim())) && agreed;

    const goNext = () => {
        if (step === 2 && !canContinueStep2) { setSubmitError('Please fill in all required fields.'); return; }
        if (step === 3 && !canContinueStep3) {
            setSubmitError(cardType === 'physical' && !agreed ? 'Please complete the shipping address and accept the terms.' : 'Please accept the Terms & Conditions to continue.');
            return;
        }
        setSubmitError('');
        setStep(step + 1);
    };

    const handleFinalSubmit = async () => {
        if (!verified) return;
        const userId = userProfile?.id || currentUser?.id;
        if (!userId) { setSubmitError('Please sign in to request a card.'); return; }
        setIsSubmitting(true);
        setSubmitError('');
        try {
            const cardDetails = { tier, cardType, fullName, email, phone, country, address, city, state, zip, agreed };
            const result = await requestCard(userId, cardDetails);
            if (result?.success === false) {
                setSubmitError(result?.message || 'Could not submit your request. Please try again.');
            } else {
                setSuccess(true);
            }
        } catch (err) {
            setSubmitError(err?.message || 'Could not submit your request. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className={`modal ${isOpen ? 'active' : ''}`}>
            <div className="modal-content modal-lg">
                <div className="modal-header">
                    <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className="fas fa-credit-card" style={{ color: '#F0B90B' }}></i>
                        Request a New Card
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>

                <div className="modal-body">
                    {!success && <WizardSteps steps={stepLabels} current={step} />}

                    {success && (
                        <div className="wiz-success">
                            <div className="wiz-success-icon"><i className="fas fa-check-circle"></i></div>
                            <h3>Request submitted</h3>
                            <p>Your {tierData?.name} {cardType} card request has been received. We'll notify you once it's approved.</p>
                        </div>
                    )}

                    {!success && step === 1 && (
                        <div>
                            <p style={{ textAlign: 'center', fontWeight: 600, fontSize: 14, color: '#EAECEF', marginBottom: 16 }}>Choose Your Card Tier</p>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                                {tiers.map(t => (
                                    <div key={t.id} className={`modal-tier-option ${tier === t.id ? 'selected' : ''}`} onClick={() => setTier(t.id)}>
                                        <div className="modal-tier-header">
                                            <div className="modal-tier-icon" style={{ background: t.iconBg, color: t.iconColor }}>
                                                <i className={t.icon}></i>
                                            </div>
                                            <div className="modal-tier-name">{t.name}</div>
                                            <div className="modal-tier-price">{t.price}</div>
                                        </div>
                                        <ul className="modal-tier-features">
                                            {t.features.map((f, i) => (
                                                <li key={i}><i className="fas fa-check"></i>{f}</li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {!success && step === 2 && (
                        <div>
                            <p style={{ fontWeight: 600, fontSize: 14, color: '#EAECEF', marginBottom: 14 }}>Card Type & Personal Information</p>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
                                <div className={`modal-type-option ${cardType === 'virtual' ? 'selected' : ''}`} onClick={() => setCardType('virtual')}>
                                    <div className="modal-type-icon blue"><i className="fas fa-mobile-alt"></i></div>
                                    <div>
                                        <div className="modal-type-name">Virtual</div>
                                        <div className="modal-type-desc">Instant activation</div>
                                    </div>
                                </div>
                                <div className={`modal-type-option ${cardType === 'physical' ? 'selected' : ''}`} onClick={() => setCardType('physical')}>
                                    <div className="modal-type-icon green"><i className="fas fa-credit-card"></i></div>
                                    <div>
                                        <div className="modal-type-name">Physical</div>
                                        <div className="modal-type-desc">Shipped to your address</div>
                                    </div>
                                </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                <div className="form-group">
                                    <label className="form-label">Full Name</label>
                                    <input type="text" className="form-input" placeholder="As on your ID" value={fullName} onChange={e => setFullName(e.target.value)} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Email Address</label>
                                    <input type="email" className="form-input" placeholder="For notifications" value={email} onChange={e => setEmail(e.target.value)} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Phone Number</label>
                                    <input type="tel" className="form-input" placeholder="For verification" value={phone} onChange={e => setPhone(e.target.value)} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Country</label>
                                    <select className="form-select" value={country} onChange={e => setCountry(e.target.value)}>
                                        <option value="">Select country</option>
                                        <option value="US">United States</option>
                                        <option value="UK">United Kingdom</option>
                                        <option value="CA">Canada</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {!success && step === 3 && (
                        <div>
                            <p style={{ fontWeight: 600, fontSize: 14, color: '#EAECEF', marginBottom: 14 }}>Shipping & Agreement</p>
                            {cardType === 'physical' ? (
                                <div className="modal-block">
                                    <div className="modal-block-title">
                                        <i className="fas fa-map-marker-alt"></i>
                                        Shipping Address
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Street Address</label>
                                        <input type="text" className="form-input" placeholder="Enter street address" value={address} onChange={e => setAddress(e.target.value)} />
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                                        <div className="form-group">
                                            <label className="form-label">City</label>
                                            <input type="text" className="form-input" value={city} onChange={e => setCity(e.target.value)} />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">State</label>
                                            <input type="text" className="form-input" value={state} onChange={e => setState(e.target.value)} />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Postal Code</label>
                                            <input type="text" className="form-input" value={zip} onChange={e => setZip(e.target.value)} />
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="modal-note" style={{ marginBottom: 12 }}>
                                    <i className="fas fa-bolt" style={{ color: '#F0B90B' }}></i>
                                    <div className="modal-note-body">
                                        <p className="modal-note-title">Virtual card — no shipping required</p>
                                        <p className="modal-note-text">Your virtual card will be available instantly after approval.</p>
                                    </div>
                                </div>
                            )}
                            <label className="modal-agree-block">
                                <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
                                <div>
                                    <div className="modal-agree-title">Terms & Conditions</div>
                                    <div className="modal-agree-text">I agree to the <a href="#" style={{ color: '#F0B90B' }}>Terms and Conditions</a> and <a href="#" style={{ color: '#F0B90B' }}>Privacy Policy</a>. I understand the fees and limits for my selected tier.</div>
                                </div>
                            </label>
                        </div>
                    )}

                    {!success && step === 4 && (
                        <div>
                            <p style={{ fontWeight: 600, fontSize: 14, color: '#EAECEF', marginBottom: 14 }}>Review & Identity Verification</p>
                            <div className="modal-summary" style={{ marginBottom: 14 }}>
                                <div className="modal-summary-row">
                                    <span className="modal-summary-label">Tier</span>
                                    <span className="modal-summary-value">{tierData?.name} <span style={{ color: '#848E9C', fontWeight: 500, marginLeft: 6 }}>{tierData?.price}</span></span>
                                </div>
                                <div className="modal-summary-row">
                                    <span className="modal-summary-label">Card Type</span>
                                    <span className="modal-summary-value">{cardType === 'physical' ? 'Physical' : 'Virtual'}</span>
                                </div>
                                <div className="modal-summary-row">
                                    <span className="modal-summary-label">Cardholder</span>
                                    <span className="modal-summary-value">{fullName || '—'}</span>
                                </div>
                                <div className="modal-summary-row">
                                    <span className="modal-summary-label">Contact</span>
                                    <span className="modal-summary-value" style={{ fontSize: 12 }}>{email}<br /><span style={{ color: '#848E9C' }}>{phone}</span></span>
                                </div>
                                {cardType === 'physical' && (
                                    <div className="modal-summary-row">
                                        <span className="modal-summary-label">Ship To</span>
                                        <span className="modal-summary-value" style={{ fontSize: 12, textAlign: 'right' }}>{address}<br /><span style={{ color: '#848E9C' }}>{city}, {state} {zip} · {country}</span></span>
                                    </div>
                                )}
                                <div className="modal-summary-row modal-summary-total">
                                    <span className="modal-summary-label">Annual Fee</span>
                                    <span className="modal-summary-value" style={{ color: '#F0B90B' }}>{tierData?.price}</span>
                                </div>
                            </div>

                            {verified ? (
                                <div className="kyc-gate kyc-gate-ok">
                                    <div className="kyc-gate-icon kyc-gate-icon-ok"><i className="fas fa-check-circle"></i></div>
                                    <h3 className="kyc-gate-title">You're verified</h3>
                                    <p className="kyc-gate-sub">Confirm to submit your card request for approval.</p>
                                </div>
                            ) : (
                                <KycGateNotice kycStatus={kycStatusForDisplay} onStartKyc={() => setActiveModal('kyc-modal')} />
                            )}

                            {submitError && (
                                <div className="modal-error-msg" style={{ marginTop: 10 }}>
                                    <i className="fas fa-exclamation-triangle"></i>{submitError}
                                </div>
                            )}
                        </div>
                    )}

                    {!success && submitError && step !== 4 && (
                        <div className="modal-error-msg" style={{ marginTop: 10 }}>
                            <i className="fas fa-exclamation-triangle"></i>{submitError}
                        </div>
                    )}
                </div>

                {!success && (
                    <div className="modal-footer">
                        {step > 1 && (
                            <button type="button" className="btn-secondary" onClick={() => { setSubmitError(''); setStep(step - 1); }}>
                                <i className="fas fa-arrow-left" style={{ marginRight: 6 }}></i>Back
                            </button>
                        )}
                        {step < 4 ? (
                            <button type="button" className="btn-submit-card" style={{ flex: 1 }} onClick={goNext}>
                                Continue<i className="fas fa-arrow-right" style={{ marginLeft: 6 }}></i>
                            </button>
                        ) : (
                            <button type="button" className="btn-submit-card" style={{ flex: 1 }} onClick={handleFinalSubmit} disabled={!verified || isSubmitting}>
                                {isSubmitting ? <><i className="fas fa-spinner fa-spin" style={{ marginRight: 6 }}></i>Submitting...</> : <><i className="fas fa-paper-plane" style={{ marginRight: 6 }}></i>Submit Request</>}
                            </button>
                        )}
                    </div>
                )}
                {success && (
                    <div className="modal-footer">
                        <button type="button" className="btn-submit-card" style={{ flex: 1 }} onClick={() => setActiveModal(null)}>Done</button>
                    </div>
                )}
            </div>
        </div>
    );
};

export const NotificationModal = ({ activeModal, setActiveModal, title, message, type = 'info' }) => {
    const iconMap = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-triangle',
        warning: 'fas fa-exclamation-circle',
        info: 'fas fa-info-circle',
    };
    const colorMap = {
        success: '#0ECB81',
        error: '#F6465D',
        warning: '#F0B90B',
        info: '#848E9C',
    };

    return (
        <div className={`modal ${activeModal === 'notification-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-sm">
                <div className="modal-header">
                    <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className={iconMap[type]} style={{ color: colorMap[type] }}></i>
                        {title}
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    <p style={{ fontSize: 13, color: '#B7BDC6', lineHeight: 1.6 }}>{message}</p>
                </div>
                <div className="modal-footer">
                    <button className="btn-submit-card" style={{ flex: 1 }} onClick={() => setActiveModal(null)}>
                        OK
                    </button>
                </div>
            </div>
        </div>
    );
};

export const DepositModal = ({ activeModal, setActiveModal, cryptoData, currentUser }) => {
    const [selectedAsset, setSelectedAsset] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [addressGenerated, setAddressGenerated] = useState(false);
    const [generatedAddress, setGeneratedAddress] = useState('');
    const [addressIndex, setAddressIndex] = useState(0);
    const [depositAmount, setDepositAmount] = useState('');
    const [depositError, setDepositError] = useState('');
    const [isDepositing, setIsDepositing] = useState(false);

    const handleAssetChange = (e) => {
        setSelectedAsset(e.target.value);
        setAddressGenerated(false);
        setGeneratedAddress('');
        setAddressIndex(0);
    };

    const getStoredAddresses = (ticker) => {
        const storedEntry = globalAddressData.find(item => item.asset === ticker);
        return storedEntry?.addresses || [];
    };

    const generateCryptoAddress = (ticker) => {
        const prefixMap = { BTC: 'bc1q', ETH: '0x', USDT: '0x', BNB: 'bnb1', SOL: 'So', XRP: 'r', ADA: 'addr1', DOGE: 'D', LTC: 'L', MATIC: '0x', DOT: '1', AVAX: '0x', UNI: '0x', BCH: 'bitcoincash:q', USDC: '0x' };
        const prefix = prefixMap[ticker] || '0x';
        const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
        let addr = prefix;
        const length = Math.max(28, 38 - prefix.length);
        for (let i = 0; i < length; i++) addr += chars.charAt(Math.floor(Math.random() * chars.length));
        return addr;
    };

    const generateAddress = async () => {
        if (!selectedAsset) return;
        setIsGenerating(true);
        setDepositError('');
        const asset = cryptoData.find(a => a.id === selectedAsset);
        const ticker = asset?.ticker || 'BTC';
        const storedAddresses = getStoredAddresses(ticker);
        const shouldAdvance = addressGenerated;
        const currentIndex = addressIndex;
        setTimeout(() => {
            let address, nextIndex = 0;
            if (storedAddresses.length > 0) {
                nextIndex = shouldAdvance ? ((currentIndex + 1) % storedAddresses.length) : 0;
                address = storedAddresses[nextIndex];
                setAddressIndex(nextIndex);
            } else {
                address = generateCryptoAddress(ticker);
            }
            setGeneratedAddress(address);
            setAddressGenerated(true);
            setIsGenerating(false);
        }, 800);
    };

    const handleConfirmDeposit = async () => {
        setDepositError('');
        if (!currentUser?.id) { setDepositError('Please sign in to make a deposit.'); return; }
        if (!selectedAsset) { setDepositError('Please select an asset.'); return; }
        if (!addressGenerated || !generatedAddress) { setDepositError('Please generate a deposit address first.'); return; }
        const amountValue = parseFloat(depositAmount);
        if (!amountValue || amountValue <= 0) { setDepositError('Please enter a valid amount.'); return; }
        setIsDepositing(true);
        try {
            await deposit(currentUser.id, selectedAsset, amountValue, '0');
            setActiveModal(null);
            setDepositAmount(''); setAddressGenerated(false); setGeneratedAddress(''); setSelectedAsset('');
        } catch (error) {
            setDepositError(error.message || 'Deposit failed.');
        } finally {
            setIsDepositing(false);
        }
    };

    const copyToClipboard = (text) => navigator.clipboard.writeText(text);
    const selectedAssetData = cryptoData?.find(a => a.id === selectedAsset);

    return (
        <div className={`modal ${activeModal === 'deposit-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-md">
                <div className="modal-header">
                    <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className="fas fa-arrow-down" style={{ color: '#0ECB81' }}></i>
                        Deposit Crypto
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>

                <div className="modal-body deposit-modal-body">
                    <div className="form-group deposit-field">
                        <label className="form-label">Select Asset</label>
                        <select className="form-select" value={selectedAsset} onChange={handleAssetChange}>
                            <option value="">Choose an asset</option>
                            {cryptoData.map(asset => (
                                <option key={asset.id} value={asset.id}>{asset.asset} — {asset.ticker}</option>
                            ))}
                        </select>
                    </div>

                    {selectedAsset && (
                        <div className="modal-address-section deposit-address-section">
                            {!addressGenerated ? (
                                <div className="deposit-generate-empty">
                                    <div className="deposit-generate-icon">
                                        <i className="fas fa-qrcode"></i>
                                    </div>
                                    <p className="deposit-generate-text">
                                        Generate a deposit address for <strong>{selectedAssetData?.asset}</strong>
                                    </p>
                                    <button className="btn-submit-card deposit-generate-btn" onClick={generateAddress} disabled={isGenerating}>
                                        {isGenerating ? <><i className="fas fa-spinner fa-spin" style={{ marginRight: 8 }}></i>Generating...</> : <><i className="fas fa-magic" style={{ marginRight: 8 }}></i>Generate Address</>}
                                    </button>
                                </div>
                            ) : (
                                <div className="deposit-address-result">
                                    <div className="deposit-qr-wrapper">
                                        {generatedAddress && (
                                            <QRCodeCanvas value={generatedAddress} size={180} level="H" fgColor="#000000" bgColor="#ffffff" />
                                        )}
                                    </div>
                                    <p className="deposit-address-help">Scan the QR code or copy the address below</p>

                                    <div className="form-group deposit-field deposit-address-field">
                                        <label className="form-label">Deposit Address</label>
                                        <div className="modal-address-copy">
                                            <input type="text" readOnly value={generatedAddress} />
                                            <button onClick={() => copyToClipboard(generatedAddress)} title="Copy address">
                                                <i className="fas fa-copy"></i>
                                            </button>
                                        </div>
                                    </div>

                                    <button className="btn-secondary deposit-regenerate-btn" onClick={generateAddress} disabled={isGenerating}>
                                        {isGenerating ? <><i className="fas fa-spinner fa-spin" style={{ marginRight: 8 }}></i>Regenerating...</> : <><i className="fas fa-sync" style={{ marginRight: 8 }}></i>New Address</>}
                                    </button>

                                    <div className="form-group deposit-field deposit-amount-field">
                                        <label className="form-label">Amount</label>
                                        <input type="number" className="form-input" placeholder={`Enter amount in ${selectedAssetData?.ticker || ''}`} value={depositAmount} onChange={e => setDepositAmount(e.target.value)} min="0" step="any" />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {depositError && (
                        <div className="modal-error-msg">
                            <i className="fas fa-exclamation-circle"></i>
                            {depositError}
                        </div>
                    )}

                    <div className="modal-note">
                        <i className="fas fa-info-circle"></i>
                        <div className="modal-note-body">
                            <p className="modal-note-title">Deposit Tips</p>
                            <ul className="modal-note-list">
                                <li>Double-check the address before sending</li>
                                <li>Minimum deposit: 0.001 {selectedAssetData?.asset || '—'}</li>
                                <li>Deposits arrive within 10–30 minutes</li>
                            </ul>
                        </div>
                    </div>
                </div>

                {addressGenerated && (
                    <div className="modal-footer">
                        <button type="button" className="btn-submit-card" style={{ flex: 1 }} onClick={handleConfirmDeposit} disabled={isDepositing}>
                            {isDepositing ? <><i className="fas fa-spinner fa-spin" style={{ marginRight: 6 }}></i>Confirming...</> : <><i className="fas fa-check" style={{ marginRight: 6 }}></i>Confirm Deposit</>}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export const WithdrawModal = ({ activeModal, setActiveModal, cryptoData, currentUser }) => {
    const [selectedAsset, setSelectedAsset] = useState('');
    const [selectedNetwork, setSelectedNetwork] = useState('');
    const [amount, setAmount] = useState('');
    const [address, setAddress] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [withdrawError, setWithdrawError] = useState('');

    const selectedAssetData = cryptoData.find(asset => asset.id === selectedAsset);
    const availableBalance = selectedAssetData ? selectedAssetData.balance : 0;
    const networkFee = selectedNetwork ? 0.0001 : 0;
    const usdValue = selectedAssetData && amount ? (parseFloat(amount) * selectedAssetData.price).toFixed(2) : '0.00';
    const totalAmount = amount ? (parseFloat(amount) + networkFee) : networkFee;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!showConfirmation) { setShowConfirmation(true); return; }
        setWithdrawError('');
        if (!currentUser?.id) { setWithdrawError('Please sign in to complete a withdrawal.'); return; }
        setIsSubmitting(true);
        try {
            await withdraw(currentUser.id, selectedAsset, parseFloat(amount), address, networkFee.toString());
            setActiveModal(null);
            setSelectedAsset(''); setSelectedNetwork(''); setAmount(''); setAddress(''); setShowConfirmation(false);
        } catch (error) {
            setWithdrawError(error.message || 'Withdrawal failed.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (showConfirmation) {
        return (
            <div className={`modal ${activeModal === 'withdraw-modal' ? 'active' : ''}`}>
                <div className="modal-content modal-md">
                    <div className="modal-header">
                        <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <i className="fas fa-exclamation-triangle" style={{ color: '#F0B90B' }}></i>
                            Confirm Withdrawal
                        </h2>
                        <button className="modal-close-btn" onClick={() => setShowConfirmation(false)}><i className="fas fa-times"></i></button>
                    </div>
                    <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {withdrawError && <div className="modal-error-msg"><i className="fas fa-exclamation-circle"></i>{withdrawError}</div>}
                        <div className="modal-summary">
                            <div className="modal-summary-row">
                                <span className="modal-summary-label">Asset</span>
                                <span className="modal-summary-value">{selectedAssetData?.asset}</span>
                            </div>
                            <div className="modal-summary-row">
                                <span className="modal-summary-label">Amount</span>
                                <span className="modal-summary-value">{amount} {selectedAssetData?.ticker} ≈ ${usdValue}</span>
                            </div>
                            <div className="modal-summary-row">
                                <span className="modal-summary-label">Address</span>
                                <span className="modal-summary-value" style={{ fontFamily: 'monospace', fontSize: 11 }}>{address.slice(0, 18)}…</span>
                            </div>
                        </div>
                        <div className="modal-note modal-warning">
                            <i className="fas fa-exclamation-triangle"></i>
                            <div className="modal-note-body">
                                <p className="modal-note-title">Please verify carefully</p>
                                <ul className="modal-note-list">
                                    <li>Withdrawals cannot be reversed once processed</li>
                                    <li>Ensure the recipient address is correct</li>
                                    <li>Network fees will be deducted</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn-secondary flex-1" onClick={() => setShowConfirmation(false)}>
                            <i className="fas fa-arrow-left" style={{ marginRight: 6 }}></i>Back
                        </button>
                        <button type="button" className="btn-danger flex-1" onClick={handleSubmit} disabled={isSubmitting}>
                            {isSubmitting ? <><i className="fas fa-spinner fa-spin" style={{ marginRight: 6 }}></i>Processing...</> : <><i className="fas fa-paper-plane" style={{ marginRight: 6 }}></i>Confirm</>}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={`modal ${activeModal === 'withdraw-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-md">
                <div className="modal-header">
                    <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className="fas fa-arrow-up" style={{ color: '#F6465D' }}></i>
                        Withdraw Crypto
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>

                <div className="modal-body">
                    <form id="withdraw-form" onSubmit={handleSubmit}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Select Asset</label>
                                <select className="form-input" value={selectedAsset} onChange={e => setSelectedAsset(e.target.value)}>
                                    <option value="">Choose a crypto asset...</option>
                                    {cryptoData.map(asset => (
                                        <option key={asset.id} value={asset.id}>
                                            {asset.asset} ({asset.balance.toFixed(6)} | ${(asset.balance * asset.price).toFixed(2)})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Select Network</label>
                                <select className="form-input" value={selectedNetwork} onChange={e => setSelectedNetwork(e.target.value)} required>
                                    <option value="">Select network</option>
                                    <option value="erc20">ERC-20 (Ethereum)</option>
                                    <option value="bep20">BEP-20 (BSC)</option>
                                    <option value="polygon">Polygon</option>
                                    <option value="arbitrum">Arbitrum</option>
                                </select>
                            </div>

                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Amount</label>
                                <div style={{ position: 'relative' }}>
                                    <input type="number" step="any" className="form-input" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} required min="0" max={availableBalance} style={{ paddingRight: '52px' }} />
                                    <button type="button" onClick={() => setAmount(availableBalance.toString())} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#F0B90B', fontSize: 12, fontWeight: 700, cursor: 'pointer', minHeight: 'auto', minWidth: 'auto', padding: '2px 4px' }}>MAX</button>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12, color: '#848E9C' }}>
                                    <span>Available: <strong style={{ color: '#EAECEF' }}>{availableBalance.toFixed(8)} {selectedAssetData?.ticker}</strong></span>
                                    <span>≈ <strong style={{ color: '#EAECEF' }}>${usdValue}</strong></span>
                                </div>
                            </div>

                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Recipient Address</label>
                                <input type="text" className="form-input" placeholder="Enter wallet address" value={address} onChange={e => setAddress(e.target.value)} required />
                                <p style={{ fontSize: 11, color: '#848E9C', marginTop: 4 }}>
                                    <i className="fas fa-info-circle" style={{ marginRight: 4 }}></i>
                                    Double-check — withdrawals are irreversible
                                </p>
                            </div>

                            <div className="modal-summary">
                                <div className="modal-summary-row">
                                    <span className="modal-summary-label">Amount</span>
                                    <span className="modal-summary-value">{amount || '0.00'} {selectedAssetData?.ticker}</span>
                                </div>
                                <div className="modal-summary-row">
                                    <span className="modal-summary-label">Network Fee</span>
                                    <span className="modal-summary-value">{networkFee.toFixed(6)} {selectedAssetData?.ticker}</span>
                                </div>
                                <div className="modal-summary-row">
                                    <span className="modal-summary-label">USD Value</span>
                                    <span className="modal-summary-value">${usdValue}</span>
                                </div>
                                <div className="modal-summary-row modal-summary-total">
                                    <span className="modal-summary-label">Total</span>
                                    <span className="modal-summary-value">{totalAmount.toFixed(8)} {selectedAssetData?.ticker}</span>
                                </div>
                            </div>
                        </div>
                    </form>
                </div>

                <div className="modal-footer">
                    <button type="submit" form="withdraw-form" className="btn-submit-card" style={{ flex: 1 }} disabled={!selectedAsset || !selectedNetwork || !amount || !address || parseFloat(amount) <= 0}>
                        <i className="fas fa-arrow-right" style={{ marginRight: 6 }}></i>Review Withdrawal
                    </button>
                </div>
            </div>
        </div>
    );
};

export const CryptoToCardModal = ({ activeModal, setActiveModal, cryptoData, selectedCard }) => {
    const { currentUser } = useContext(DataContext);
    const [step, setStep] = useState(1);
    const [selectedCrypto, setSelectedCrypto] = useState('');
    const [amount, setAmount] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);

    const isOpen = activeModal === 'crypto-to-card-modal';
    const verified = isKycVerified(currentUser?.kycStatus);

    const selectedCryptoData = cryptoData.find(asset => asset.id === selectedCrypto);
    const availableBalance = selectedCryptoData ? selectedCryptoData.balance : 0;
    const usdValue = selectedCryptoData && amount ? (parseFloat(amount) * selectedCryptoData.price).toFixed(2) : '0.00';
    const conversionFee = 0.02;
    const totalFiatAmount = (parseFloat(usdValue) * (1 - conversionFee)).toFixed(2);

    React.useEffect(() => {
        if (!isOpen) {
            setStep(1); setSelectedCrypto(''); setAmount('');
            setIsSubmitting(false); setSuccess(false);
        }
    }, [isOpen]);

    const handleSubmit = () => {
        if (!verified) return;
        setIsSubmitting(true);
        setTimeout(() => { setIsSubmitting(false); setSuccess(true); }, 1500);
    };

    return (
        <div className={`modal ${isOpen ? 'active' : ''}`}>
            <div className="modal-content modal-md">
                <div className="modal-header">
                    <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className="fas fa-exchange-alt" style={{ color: '#0ECB81' }}></i>
                        Convert Crypto to Card
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>

                <div className="modal-body">
                    {!success && <WizardSteps steps={['Amount', 'Review', 'Verify']} current={step} />}

                    {success ? (
                        <div className="wiz-success">
                            <div className="wiz-success-icon"><i className="fas fa-check-circle"></i></div>
                            <h3>Conversion submitted</h3>
                            <p>${totalFiatAmount} will be credited to your card shortly.</p>
                        </div>
                    ) : selectedCard && (
                        <div className="modal-card-preview">
                            <div className="modal-card-preview-icon"><i className="fas fa-credit-card"></i></div>
                            <div>
                                <div className="modal-card-preview-name">{selectedCard.cardholderName}</div>
                                <div className="modal-card-preview-num">**** **** **** {selectedCard.cardNumber?.slice(-4)}</div>
                            </div>
                        </div>
                    )}

                    {!success && step === 1 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Select Crypto Asset</label>
                                <select className="form-input" value={selectedCrypto} onChange={e => setSelectedCrypto(e.target.value)}>
                                    <option value="">Choose a crypto asset...</option>
                                    {cryptoData && cryptoData.map(asset => (
                                        <option key={asset.id} value={asset.id}>
                                            {asset.asset} — {asset.ticker} ({asset.balance.toFixed(6)})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {selectedCrypto && (
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label className="form-label">Amount to Convert</label>
                                    <div style={{ position: 'relative' }}>
                                        <input type="number" step="any" className="form-input" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} min="0" max={availableBalance} style={{ paddingRight: '64px' }} />
                                        <button type="button" onClick={() => setAmount(availableBalance.toString())} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#0ECB81', fontSize: 12, fontWeight: 700, cursor: 'pointer', minHeight: 'auto', minWidth: 'auto', padding: '2px 4px' }}>MAX</button>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12, color: '#848E9C' }}>
                                        <span>Available: <strong style={{ color: '#EAECEF' }}>{availableBalance.toFixed(8)} {selectedCryptoData?.ticker}</strong></span>
                                        <span>≈ <strong style={{ color: '#EAECEF' }}>${usdValue}</strong></span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {!success && step === 2 && (
                        <>
                            <div className="modal-summary">
                                <div className="modal-summary-row">
                                    <span className="modal-summary-label">Crypto Asset</span>
                                    <span className="modal-summary-value">{selectedCryptoData?.asset}</span>
                                </div>
                                <div className="modal-summary-row">
                                    <span className="modal-summary-label">Amount</span>
                                    <span className="modal-summary-value">{amount} {selectedCryptoData?.ticker}</span>
                                </div>
                                <div className="modal-summary-row">
                                    <span className="modal-summary-label">USD Value</span>
                                    <span className="modal-summary-value">${usdValue}</span>
                                </div>
                                <div className="modal-summary-row">
                                    <span className="modal-summary-label">Conversion Fee (2%)</span>
                                    <span className="modal-summary-value" style={{ color: '#F6465D' }}>-${(parseFloat(usdValue) * conversionFee).toFixed(2)}</span>
                                </div>
                                <div className="modal-summary-row modal-summary-total">
                                    <span className="modal-summary-label">Fiat to Card</span>
                                    <span className="modal-summary-value" style={{ color: '#0ECB81' }}>${totalFiatAmount}</span>
                                </div>
                            </div>
                            <div className="modal-note modal-warning" style={{ marginTop: 12 }}>
                                <i className="fas fa-exclamation-circle"></i>
                                <div className="modal-note-body">
                                    <p className="modal-note-title">This conversion is irreversible</p>
                                    <p className="modal-note-text">Fiat will be credited to your selected card immediately after processing.</p>
                                </div>
                            </div>
                        </>
                    )}

                    {!success && step === 3 && (
                        verified ? (
                            <div className="kyc-gate kyc-gate-ok">
                                <div className="kyc-gate-icon kyc-gate-icon-ok"><i className="fas fa-check-circle"></i></div>
                                <h3 className="kyc-gate-title">You're verified</h3>
                                <p className="kyc-gate-sub">Confirm to convert and credit ${totalFiatAmount} to your card.</p>
                            </div>
                        ) : (
                            <KycGateNotice kycStatus={currentUser?.kycStatus} onStartKyc={() => setActiveModal('kyc-modal')} />
                        )
                    )}
                </div>

                {!success && (
                    <div className="modal-footer">
                        {step > 1 && (
                            <button type="button" className="btn-secondary" onClick={() => setStep(step - 1)}>
                                <i className="fas fa-arrow-left" style={{ marginRight: 6 }}></i>Back
                            </button>
                        )}
                        {step < 3 ? (
                            <button type="button" className="btn-submit-card" style={{ flex: 1 }} onClick={() => setStep(step + 1)} disabled={step === 1 && (!selectedCrypto || !amount || parseFloat(amount) <= 0)}>
                                Continue<i className="fas fa-arrow-right" style={{ marginLeft: 6 }}></i>
                            </button>
                        ) : (
                            <button type="button" className="btn-submit-card" style={{ flex: 1 }} onClick={handleSubmit} disabled={!verified || isSubmitting}>
                                {isSubmitting ? <><i className="fas fa-spinner fa-spin" style={{ marginRight: 6 }}></i>Processing...</> : <><i className="fas fa-arrow-right" style={{ marginRight: 6 }}></i>Confirm & Convert</>}
                            </button>
                        )}
                    </div>
                )}
                {success && (
                    <div className="modal-footer">
                        <button type="button" className="btn-submit-card" style={{ flex: 1 }} onClick={() => setActiveModal(null)}>Done</button>
                    </div>
                )}
            </div>
        </div>
    );
};

;

export const SetPinModal = ({ activeModal, setActiveModal, selectedCard }) => {
    const { currentUser } = useContext(DataContext);
    const [step, setStep] = useState(1);
    const [newPin, setNewPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const isOpen = activeModal === 'set-pin-modal';
    const verified = isKycVerified(currentUser?.kycStatus);

    React.useEffect(() => {
        if (!isOpen) {
            setStep(1); setNewPin(''); setConfirmPin('');
            setError(''); setIsSubmitting(false); setSuccess(false);
        }
    }, [isOpen]);

    const handlePinChange = (value, setter) => {
        setter(value.replace(/\D/g, '').substring(0, 4));
        setError('');
    };

    const getPinStrength = (pin) => {
        if (pin.length < 4) return { level: 0, text: '', color: '#2B3139' };
        if (/^(.)\1+$/.test(pin) || /^(0123|1234|2345|3456|4567|5678|6789|9876|8765)$/.test(pin)) return { level: 1, text: 'Weak', color: '#F6465D' };
        if (/^(\d)\1{2,}/.test(pin)) return { level: 2, text: 'Fair', color: '#F0B90B' };
        return { level: 3, text: 'Good', color: '#0ECB81' };
    };
    const strength = getPinStrength(newPin);

    const validateStep1 = () => {
        if (newPin.length !== 4) { setError('PIN must be exactly 4 digits'); return false; }
        if (newPin !== confirmPin) { setError('PINs do not match'); return false; }
        return true;
    };

    const handleNext = () => {
        if (step === 1) { if (!validateStep1()) return; setStep(2); return; }
        if (step === 2) { setStep(3); return; }
    };

    const handleSubmit = () => {
        if (!verified) return;
        setIsSubmitting(true);
        setTimeout(() => { setIsSubmitting(false); setSuccess(true); }, 1200);
    };

    return (
        <div className={`modal ${isOpen ? 'active' : ''}`}>
            <div className="modal-content modal-sm">
                <div className="modal-header">
                    <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className="fas fa-key" style={{ color: '#F0B90B' }}></i>
                        Set Card PIN
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>

                <div className="modal-body">
                    {!success && <WizardSteps steps={['Create PIN', 'Review', 'Verify']} current={step} />}

                    {success ? (
                        <div className="wiz-success">
                            <div className="wiz-success-icon"><i className="fas fa-check-circle"></i></div>
                            <h3>PIN updated successfully</h3>
                            <p>Your new card PIN is now active.</p>
                        </div>
                    ) : selectedCard && (
                        <div className="modal-card-preview" style={{ marginBottom: 16 }}>
                            <div className="modal-card-preview-icon"><i className="fas fa-credit-card"></i></div>
                            <div>
                                <div className="modal-card-preview-name">{selectedCard.cardholderName}</div>
                                <div className="modal-card-preview-num">**** **** **** {selectedCard.cardNumber?.slice(-4)}</div>
                            </div>
                        </div>
                    )}

                    {!success && step === 1 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                                    <label className="form-label" style={{ margin: 0 }}>New PIN</label>
                                    {newPin && <span style={{ fontSize: 11, fontWeight: 600, color: strength.color }}>{strength.text}</span>}
                                </div>
                                <input type="password" className="form-input" style={{ textAlign: 'center', fontSize: 22, letterSpacing: '0.3em' }} placeholder="••••" value={newPin} onChange={e => handlePinChange(e.target.value, setNewPin)} maxLength="4" autoComplete="new-password" />
                                {newPin.length > 0 && (
                                    <div className="pin-strength-bar">
                                        {[1, 2, 3].map(l => (
                                            <div key={l} className="pin-strength-segment" style={{ background: l <= strength.level ? strength.color : '#2B3139' }}></div>
                                        ))}
                                    </div>
                                )}
                                <p style={{ fontSize: 11, color: '#848E9C', marginTop: 4 }}>{newPin.length}/4 digits</p>
                            </div>

                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Confirm PIN</label>
                                <input type="password" className="form-input" style={{ textAlign: 'center', fontSize: 22, letterSpacing: '0.3em' }} placeholder="••••" value={confirmPin} onChange={e => handlePinChange(e.target.value, setConfirmPin)} maxLength="4" autoComplete="new-password" />
                                <p style={{ fontSize: 11, color: '#848E9C', marginTop: 4 }}>{confirmPin.length}/4 digits</p>
                            </div>

                            {error && <div className="modal-error-msg"><i className="fas fa-exclamation-triangle"></i>{error}</div>}

                            <div className="modal-note">
                                <i className="fas fa-shield-alt"></i>
                                <div className="modal-note-body">
                                    <p className="modal-note-title">PIN Tips</p>
                                    <ul className="modal-note-list">
                                        <li>Avoid simple patterns like 1234 or 0000</li>
                                        <li>Never share your PIN with anyone</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    )}

                    {!success && step === 2 && (
                        <div className="modal-summary">
                            <div className="modal-summary-row">
                                <span className="modal-summary-label">Action</span>
                                <span className="modal-summary-value">Set new card PIN</span>
                            </div>
                            <div className="modal-summary-row">
                                <span className="modal-summary-label">PIN length</span>
                                <span className="modal-summary-value">4 digits</span>
                            </div>
                            <div className="modal-summary-row">
                                <span className="modal-summary-label">Strength</span>
                                <span className="modal-summary-value" style={{ color: strength.color }}>{strength.text || '—'}</span>
                            </div>
                            <div className="modal-summary-row modal-summary-total">
                                <span className="modal-summary-label">Card</span>
                                <span className="modal-summary-value">•••• {selectedCard?.cardNumber?.slice(-4) || '****'}</span>
                            </div>
                        </div>
                    )}

                    {!success && step === 3 && (
                        verified ? (
                            <div className="kyc-gate kyc-gate-ok">
                                <div className="kyc-gate-icon kyc-gate-icon-ok"><i className="fas fa-check-circle"></i></div>
                                <h3 className="kyc-gate-title">You're verified</h3>
                                <p className="kyc-gate-sub">Confirm to apply the new PIN to your card.</p>
                            </div>
                        ) : (
                            <KycGateNotice kycStatus={currentUser?.kycStatus} onStartKyc={() => setActiveModal('kyc-modal')} />
                        )
                    )}
                </div>

                {!success && (
                    <div className="modal-footer">
                        {step > 1 && (
                            <button type="button" className="btn-secondary" onClick={() => setStep(step - 1)}>
                                <i className="fas fa-arrow-left" style={{ marginRight: 6 }}></i>Back
                            </button>
                        )}
                        {step < 3 ? (
                            <button type="button" className="btn-submit-card" style={{ flex: 1 }} onClick={handleNext} disabled={step === 1 && (newPin.length !== 4 || confirmPin.length !== 4)}>
                                Continue<i className="fas fa-arrow-right" style={{ marginLeft: 6 }}></i>
                            </button>
                        ) : (
                            <button type="button" className="btn-submit-card" style={{ flex: 1 }} onClick={handleSubmit} disabled={!verified || isSubmitting}>
                                {isSubmitting ? <><i className="fas fa-spinner fa-spin" style={{ marginRight: 6 }}></i>Setting PIN...</> : <><i className="fas fa-key" style={{ marginRight: 6 }}></i>Confirm & Set PIN</>}
                            </button>
                        )}
                    </div>
                )}
                {success && (
                    <div className="modal-footer">
                        <button type="button" className="btn-submit-card" style={{ flex: 1 }} onClick={() => setActiveModal(null)}>Done</button>
                    </div>
                )}
            </div>
        </div>
    );
};

export const BankWithdrawalModal = ({ activeModal, setActiveModal }) => {
    return (
        <div className={`modal ${activeModal === 'bank-withdrawal-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-md">
                <div className="modal-header">
                    <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className="fas fa-university" style={{ color: '#848E9C' }}></i>
                        Bank Transfer
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    <form id="bank-withdrawal-form">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Account Name</label>
                                <input type="text" className="form-input" id="bank-account-name" required />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label className="form-label">Bank Name</label>
                                    <input type="text" className="form-input" id="bank-name" required />
                                </div>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label className="form-label">Account Type</label>
                                    <select className="form-select" id="bank-account-type" required>
                                        <option value="checking">Checking</option>
                                        <option value="savings">Savings</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Account Number</label>
                                <input type="text" className="form-input" id="bank-account-number" required />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Routing Number</label>
                                <input type="text" className="form-input" id="bank-routing-number" required />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Amount (USD)</label>
                                <input type="number" className="form-input" id="bank-amount" min="100" step="0.01" placeholder="Minimum $100.00" required />
                            </div>
                            <div className="modal-note">
                                <i className="fas fa-info-circle"></i>
                                <div className="modal-note-body">
                                    <p className="modal-note-text">Fee: $5.00 &nbsp;·&nbsp; 1–3 business days</p>
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
                <div className="modal-footer">
                    <button type="submit" form="bank-withdrawal-form" className="btn-submit-card" style={{ flex: 1 }}>Withdraw</button>
                </div>
            </div>
        </div>
    );
};

export const CardWithdrawalModal = ({ activeModal, setActiveModal, cardData }) => {
    return (
        <div className={`modal ${activeModal === 'card-withdrawal-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-md">
                <div className="modal-header">
                    <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className="fas fa-credit-card" style={{ color: '#848E9C' }}></i>
                        Card Withdrawal
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    <form id="card-withdrawal-form">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Payment Method</label>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    <label className="modal-method-option">
                                        <input type="radio" name="card-method" value="saved" id="saved-card-method" style={{ display: 'none' }} />
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                            <i className="fas fa-credit-card" style={{ color: '#F0B90B', fontSize: 16 }}></i>
                                            <div>
                                                <div className="modal-method-label">Saved Cards</div>
                                                <div className="modal-method-desc">Select from saved cards</div>
                                            </div>
                                        </div>
                                        <span className="modal-method-badge">Fast</span>
                                    </label>
                                    <label className="modal-method-option">
                                        <input type="radio" name="card-method" value="new" id="new-card-method" style={{ display: 'none' }} />
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                            <i className="fas fa-plus-circle" style={{ color: '#F0B90B', fontSize: 16 }}></i>
                                            <div>
                                                <div className="modal-method-label">New Card</div>
                                                <div className="modal-method-desc">Add a new card</div>
                                            </div>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Amount (USD)</label>
                                <input type="number" className="form-input" id="card-amount" min="10" step="0.01" placeholder="Minimum $10.00" required />
                            </div>

                            <div className="modal-note">
                                <i className="fas fa-info-circle"></i>
                                <div className="modal-note-body">
                                    <p className="modal-note-text">Fee: 2.5% &nbsp;·&nbsp; Instant</p>
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
                <div className="modal-footer">
                    <button type="submit" form="card-withdrawal-form" className="btn-submit-card" style={{ flex: 1 }}>Withdraw</button>
                </div>
            </div>
        </div>
    );
};

export const CryptoWithdrawalModal = ({ activeModal, setActiveModal, cryptoData }) => {
    return (
        <div className={`modal ${activeModal === 'crypto-withdrawal-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-md">
                <div className="modal-header">
                    <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className="fas fa-arrow-up" style={{ color: '#F6465D' }}></i>
                        Crypto Withdrawal
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    <form id="crypto-withdrawal-form">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label className="form-label">Asset</label>
                                    <select className="form-select" id="crypto-asset-select" required>
                                        <option value="">Choose asset</option>
                                    </select>
                                </div>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label className="form-label">Network</label>
                                    <select className="form-select" id="crypto-network-select" required>
                                        <option value="">Select network</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Address</label>
                                <input type="text" className="form-input" id="crypto-address" required />
                                <p style={{ fontSize: 11, color: '#848E9C', marginTop: 4 }}>Double-check address before submitting</p>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Amount</label>
                                <div style={{ position: 'relative' }}>
                                    <input type="number" className="form-input" id="crypto-amount" step="any" required style={{ paddingRight: '52px' }} />
                                    <button type="button" id="max-amount-btn" style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#F0B90B', fontSize: 12, fontWeight: 700, cursor: 'pointer', minHeight: 'auto', minWidth: 'auto' }}>MAX</button>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12, color: '#848E9C' }}>
                                    <span>Available: <span id="available-crypto-balance">0.00</span></span>
                                    <span>≈ $<span id="crypto-amount-usd">0.00</span></span>
                                </div>
                            </div>
                            <div className="modal-note modal-warning">
                                <i className="fas fa-exclamation-triangle"></i>
                                <div className="modal-note-body">
                                    <p className="modal-note-title">Important</p>
                                    <ul className="modal-note-list">
                                        <li>Ensure address supports the selected network</li>
                                        <li>Withdrawals cannot be reversed</li>
                                        <li>Minimum: $50.00 equivalent</li>
                                    </ul>
                                </div>
                            </div>
                            <div className="modal-note">
                                <i className="fas fa-info-circle"></i>
                                <div className="modal-note-body">
                                    <p className="modal-note-text">Network fee: <span id="network-fee">0.00</span> &nbsp;·&nbsp; 10–30 minutes</p>
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
                <div className="modal-footer">
                    <button type="submit" form="crypto-withdrawal-form" className="btn-submit-card" style={{ flex: 1 }}>Withdraw</button>
                </div>
            </div>
        </div>
    );
};

export const KycModal = ({ activeModal, setActiveModal }) => {
    const isActive = activeModal === 'kyc-modal';
    const { currentUser, submitKycDocuments } = React.useContext(DataContext);
    const [pending, setPending] = React.useState([]);
    const [docType, setDocType] = React.useState('Passport');
    const [submitting, setSubmitting] = React.useState(false);
    const [error, setError] = React.useState('');
    const fileRef = React.useRef(null);
    const frontRef = React.useRef(null);
    const backRef = React.useRef(null);

    const TWO_SIDED_DOCS = ['National ID', 'Driver License'];
    const isTwoSided = TWO_SIDED_DOCS.includes(docType);

    const existingDocs = React.useMemo(() => {
        const fromUser = Array.isArray(currentUser?.kycDocuments) ? currentUser.kycDocuments : [];
        try {
            const raw = currentUser?.id ? localStorage.getItem(`chainiq_kyc_${currentUser.id}`) : null;
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed.kycDocuments) && parsed.kycDocuments.length > fromUser.length) {
                    return parsed.kycDocuments;
                }
            }
        } catch (_) {}
        return fromUser;
    }, [currentUser?.id, currentUser?.kycDocuments, isActive]);

    const status = currentUser?.kycStatus || 'Not Submitted';

    const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });

    const handleFiles = async (files, side = null) => {
        setError('');
        const accepted = [];
        for (const file of Array.from(files || [])) {
            if (file.size > 8 * 1024 * 1024) {
                setError(`"${file.name}" exceeds the 8MB limit and was skipped.`);
                continue;
            }
            try {
                const dataUrl = await readFileAsDataUrl(file);
                accepted.push({
                    id: `kyc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    name: file.name,
                    type: file.type || 'application/octet-stream',
                    size: file.size,
                    docType,
                    side,
                    dataUrl,
                    uploadedAt: new Date().toISOString(),
                });
            } catch (e) {
                setError(`Failed to read "${file.name}".`);
            }
        }
        if (accepted.length) {
            setPending(prev => {
                if (!side) return [...prev, ...accepted];
                // For sided uploads, replace existing of same docType+side
                const filtered = prev.filter(p => !(p.docType === docType && p.side === side));
                return [...filtered, ...accepted];
            });
        }
    };

    const getSidedDoc = (side) => pending.find(p => p.docType === docType && p.side === side);

    const handleSubmit = async () => {
        if (pending.length === 0) {
            setError('Please attach at least one document before submitting.');
            return;
        }
        setSubmitting(true);
        try {
            await submitKycDocuments(pending, 'Under Review');
            setPending([]);
            setActiveModal(null);
        } catch (e) {
            setError(e.message || 'Failed to submit documents.');
        } finally {
            setSubmitting(false);
        }
    };

    const removePending = (id) => setPending(prev => prev.filter(p => p.id !== id));

    const [previewDoc, setPreviewDoc] = React.useState(null);

    const statusColor = status === 'Verified' ? '#0ECB81' : status === 'Rejected' ? '#f6465d' : (status === 'Pending' || status === 'Under Review') ? '#F0B90B' : '#848E9C';

    return (
        <div className={`modal ${isActive ? 'active' : ''}`}>
            <div className="modal-content modal-lg">
                <div className="modal-header">
                    <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className="fas fa-shield-alt" style={{ color: '#F0B90B' }}></i>
                        Identity Verification
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    <div style={{ background: '#1E2329', border: '1px solid #2B3139', borderRadius: 10, padding: '12px 14px', marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                            <div style={{ fontSize: 12, color: '#848E9C' }}>Current KYC Status</div>
                            <div style={{ fontWeight: 700, color: statusColor, marginTop: 2 }}>{status}</div>
                        </div>
                        <div style={{ fontSize: 12, color: '#848E9C', textAlign: 'right' }}>
                            {existingDocs.length} document{existingDocs.length !== 1 ? 's' : ''} on file
                        </div>
                    </div>

                    {existingDocs.length > 0 && (
                        <div style={{ marginBottom: 16 }}>
                            <p style={{ fontWeight: 600, fontSize: 13, color: '#EAECEF', marginBottom: 8 }}>Submitted documents</p>
                            <div style={{ display: 'grid', gap: 8 }}>
                                {existingDocs.map(doc => (
                                    <div key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: '#0B0E11', border: '1px solid #2B3139', borderRadius: 8 }}>
                                        <span style={{ fontSize: 18 }}>{(doc.type || '').startsWith('image/') ? '🖼️' : '📄'}</span>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: 13, color: '#EAECEF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doc.name}</div>
                                            <div style={{ fontSize: 11, color: '#848E9C' }}>{doc.docType || 'Document'} · {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : ''}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div>
                        <p style={{ fontWeight: 600, fontSize: 14, color: '#EAECEF', marginBottom: 10 }}>Upload identity document</p>
                        <div className="form-group" style={{ marginBottom: 12 }}>
                            <label className="form-label">Document type</label>
                            <select className="form-select" value={docType} onChange={(e) => setDocType(e.target.value)}>
                                <option>Passport</option>
                                <option>National ID</option>
                                <option>Driver License</option>
                                <option>Proof of Address</option>
                                <option>Selfie with ID</option>
                                <option>Other</option>
                            </select>
                        </div>

                        <div style={{ background: 'rgba(240, 185, 11, 0.08)', border: '1px solid rgba(240, 185, 11, 0.3)', borderRadius: 10, padding: '12px 14px', marginBottom: 14, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                            <i className="fas fa-info-circle" style={{ color: '#F0B90B', fontSize: 14, marginTop: 2 }}></i>
                            <div style={{ flex: 1, fontSize: 12.5, color: '#EAECEF', lineHeight: 1.55 }}>
                                <div style={{ fontWeight: 600, marginBottom: 4 }}>Photo guidelines</div>
                                <ul style={{ margin: 0, paddingLeft: 16, color: '#B7BDC6' }}>
                                    <li><strong style={{ color: '#EAECEF' }}>All 4 corners</strong> of the document must be visible in the photo</li>
                                    <li>Image must be sharp, well-lit, and free of glare or shadows</li>
                                    <li>All text and details must be clearly readable</li>
                                    <li>Do not crop, edit, or obscure any part of the document</li>
                                    {isTwoSided && <li>Upload <strong style={{ color: '#EAECEF' }}>both the front and back</strong> sides separately</li>}
                                </ul>
                            </div>
                        </div>

                        {isTwoSided ? (
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                {['front', 'back'].map(side => {
                                    const ref = side === 'front' ? frontRef : backRef;
                                    const doc = getSidedDoc(side);
                                    const label = side === 'front' ? 'Front Side' : 'Back Side';
                                    return (
                                        <div key={side}>
                                            <input
                                                ref={ref}
                                                type="file"
                                                accept="image/*,application/pdf"
                                                style={{ display: 'none' }}
                                                onChange={(e) => { handleFiles(e.target.files, side); e.target.value = ''; }}
                                            />
                                            <div style={{
                                                width: '100%',
                                                minHeight: 160,
                                                borderRadius: 10,
                                                border: doc ? '1px solid #0ECB81' : '1px dashed #2B3139',
                                                background: doc ? 'rgba(14, 203, 129, 0.05)' : '#0B0E11',
                                                overflow: 'hidden',
                                                display: 'flex',
                                                flexDirection: 'column',
                                            }}>
                                                {doc && doc.type.startsWith('image/') ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => setPreviewDoc(doc)}
                                                        title="Click to preview"
                                                        style={{ flex: 1, padding: 0, border: 'none', background: '#000', cursor: 'zoom-in', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 110, overflow: 'hidden' }}
                                                    >
                                                        <img src={doc.dataUrl} alt={label} style={{ maxWidth: '100%', maxHeight: 140, objectFit: 'contain', display: 'block' }} />
                                                    </button>
                                                ) : doc ? (
                                                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12, minHeight: 110 }}>
                                                        <i className="fas fa-file-pdf" style={{ fontSize: 28, color: '#F6465D' }}></i>
                                                        <div style={{ fontSize: 11, color: '#848E9C', wordBreak: 'break-all', textAlign: 'center' }}>{doc.name}</div>
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => ref.current && ref.current.click()}
                                                        style={{ flex: 1, padding: 14, border: 'none', background: 'transparent', color: '#EAECEF', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, textAlign: 'center' }}
                                                    >
                                                        <i className="fas fa-cloud-upload-alt" style={{ fontSize: 22, color: '#F0B90B' }}></i>
                                                        <div style={{ fontWeight: 600, fontSize: 13 }}>{label}</div>
                                                        <div style={{ fontSize: 11, color: '#848E9C' }}>Click to upload</div>
                                                    </button>
                                                )}
                                                {doc && (
                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: '8px 10px', borderTop: '1px solid #2B3139', background: '#0B0E11' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                                                            <i className="fas fa-check-circle" style={{ color: '#0ECB81', fontSize: 12 }}></i>
                                                            <span style={{ fontSize: 12, fontWeight: 600, color: '#EAECEF' }}>{label}</span>
                                                        </div>
                                                        <div style={{ display: 'flex', gap: 4 }}>
                                                            {doc.type.startsWith('image/') && (
                                                                <button type="button" onClick={() => setPreviewDoc(doc)} title="Preview" style={{ background: 'transparent', border: 'none', color: '#848E9C', cursor: 'pointer', padding: 4 }}>
                                                                    <i className="fas fa-eye"></i>
                                                                </button>
                                                            )}
                                                            <button type="button" onClick={() => ref.current && ref.current.click()} title="Replace" style={{ background: 'transparent', border: 'none', color: '#848E9C', cursor: 'pointer', padding: 4 }}>
                                                                <i className="fas fa-sync-alt"></i>
                                                            </button>
                                                            <button type="button" onClick={() => removePending(doc.id)} title="Remove" style={{ background: 'transparent', border: 'none', color: '#f6465d', cursor: 'pointer', padding: 4 }}>
                                                                <i className="fas fa-times"></i>
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <>
                                <input
                                    ref={fileRef}
                                    type="file"
                                    accept="image/*,application/pdf"
                                    multiple
                                    style={{ display: 'none' }}
                                    onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
                                />
                                <button
                                    type="button"
                                    onClick={() => fileRef.current && fileRef.current.click()}
                                    style={{ width: '100%', padding: '14px', borderRadius: 10, border: '1px dashed #2B3139', background: '#0B0E11', color: '#EAECEF', cursor: 'pointer' }}
                                >
                                    <i className="fas fa-cloud-upload-alt" style={{ marginRight: 8, color: '#F0B90B' }}></i>
                                    Choose files (images or PDF, up to 8MB each)
                                </button>
                            </>
                        )}

                        {(() => {
                            const listed = isTwoSided ? pending.filter(p => !(p.docType === docType && (p.side === 'front' || p.side === 'back'))) : pending;
                            if (listed.length === 0) return null;
                            return (
                                <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>
                                    {listed.map(doc => (
                                        <div key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: '#1E2329', border: '1px solid #2B3139', borderRadius: 8 }}>
                                            {doc.type.startsWith('image/') ? (
                                                <button type="button" onClick={() => setPreviewDoc(doc)} title="Preview" style={{ padding: 0, border: '1px solid #2B3139', background: '#000', borderRadius: 6, overflow: 'hidden', cursor: 'zoom-in', width: 56, height: 56, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <img src={doc.dataUrl} alt={doc.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                                                </button>
                                            ) : (
                                                <div style={{ width: 56, height: 56, flexShrink: 0, borderRadius: 6, background: '#0B0E11', border: '1px solid #2B3139', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <i className="fas fa-file-pdf" style={{ fontSize: 22, color: '#F6465D' }}></i>
                                                </div>
                                            )}
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontSize: 13, color: '#EAECEF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doc.name}</div>
                                                <div style={{ fontSize: 11, color: '#848E9C' }}>
                                                    {doc.docType}{doc.side ? ` · ${doc.side === 'front' ? 'Front' : 'Back'}` : ''} · {(doc.size / 1024).toFixed(0)} KB
                                                </div>
                                            </div>
                                            {doc.type.startsWith('image/') && (
                                                <button type="button" onClick={() => setPreviewDoc(doc)} title="Preview" style={{ background: 'transparent', border: 'none', color: '#848E9C', cursor: 'pointer', padding: 6 }}>
                                                    <i className="fas fa-eye"></i>
                                                </button>
                                            )}
                                            <button type="button" onClick={() => removePending(doc.id)} style={{ background: 'transparent', border: 'none', color: '#f6465d', cursor: 'pointer', padding: 6 }}><i className="fas fa-times"></i></button>
                                        </div>
                                    ))}
                                </div>
                            );
                        })()}

                        {error && <div style={{ marginTop: 10, color: '#f6465d', fontSize: 13 }}>{error}</div>}
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="btn-submit-card" style={{ flex: 1 }} disabled={submitting || pending.length === 0} onClick={handleSubmit}>
                        {submitting ? 'Submitting…' : `Submit ${pending.length || ''} document${pending.length !== 1 ? 's' : ''} for review`}
                    </button>
                </div>
            </div>

            {previewDoc && (
                <div
                    onClick={() => setPreviewDoc(null)}
                    style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, cursor: 'zoom-out' }}
                >
                    <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setPreviewDoc(null); }}
                        style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(0,0,0,0.6)', border: '1px solid #2B3139', color: '#EAECEF', width: 40, height: 40, borderRadius: '50%', cursor: 'pointer', fontSize: 16 }}
                        title="Close preview"
                    >
                        <i className="fas fa-times"></i>
                    </button>
                    <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: '95vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                        <img src={previewDoc.dataUrl} alt={previewDoc.name} style={{ maxWidth: '95vw', maxHeight: '80vh', objectFit: 'contain', borderRadius: 8, boxShadow: '0 10px 40px rgba(0,0,0,0.6)' }} />
                        <div style={{ background: 'rgba(0,0,0,0.6)', padding: '8px 14px', borderRadius: 8, color: '#EAECEF', fontSize: 13, textAlign: 'center', maxWidth: '90vw' }}>
                            <div style={{ fontWeight: 600 }}>{previewDoc.name}</div>
                            <div style={{ fontSize: 11, color: '#B7BDC6', marginTop: 2 }}>
                                {previewDoc.docType}{previewDoc.side ? ` · ${previewDoc.side === 'front' ? 'Front Side' : 'Back Side'}` : ''} · {(previewDoc.size / 1024).toFixed(0)} KB
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export const CardDetailsModal = ({ activeModal, setActiveModal, selectedCard }) => {
    const { currentUser } = React.useContext(DataContext);
    const formatCurrency = (amount, currency = 'USD') => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);

    const resolveHolder = () => {
        const raw = (selectedCard?.cardholderName || '').trim();
        if (raw && raw.toLowerCase() !== 'card holder') return raw.toUpperCase();
        const u = (currentUser?.name || [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(' ') || '').trim();
        return (u || 'CARD HOLDER').toUpperCase();
    };
    const formattedNumber = selectedCard?.cardNumber
        ? `•••• •••• •••• ${selectedCard.cardNumber.slice(-4)}`
        : '•••• •••• •••• ••••';

    const renderCardFront = () => {
        if (!selectedCard) return null;
        const balanceDisplay = selectedCard.balance ? formatCurrency(selectedCard.balance) : '$0.00';
        return (
            <div className={`wallet-card card-${selectedCard.type} wc-detail-preview`}>
                <div className="wc-pattern"></div>
                <div className="wc-shine"></div>
                <div className="wc-row wc-top">
                    <div className="wc-brand">ChainIQ</div>
                    <div className="wc-type">{selectedCard.type ? selectedCard.type.charAt(0).toUpperCase() + selectedCard.type.slice(1) : 'Card'}</div>
                </div>
                <div className="wc-row wc-middle">
                    <div className="wc-chip">
                        <svg xmlns="http://www.w3.org/2000/svg" width="42" height="32" viewBox="0 0 40 30">
                            <defs>
                                <linearGradient id={`chip-detail-${selectedCard.id}`} x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0%" stopColor="#f5d76e"/>
                                    <stop offset="100%" stopColor="#b8860b"/>
                                </linearGradient>
                            </defs>
                            <rect width="40" height="30" fill={`url(#chip-detail-${selectedCard.id})`} rx="4" />
                            <path d="M10 15h20M20 5v20M15 10h10M15 20h10" stroke="rgba(0,0,0,0.45)" strokeWidth="1.5" />
                        </svg>
                    </div>
                    <div className="wc-number">{formattedNumber}</div>
                </div>
                <div className="wc-row wc-bottom">
                    <div className="wc-info">
                        <div className="wc-label">Card Holder</div>
                        <div className="wc-value wc-name">{resolveHolder()}</div>
                    </div>
                    <div className="wc-info wc-balance">
                        <div className="wc-label">Balance</div>
                        <div className="wc-value wc-balance-value">{balanceDisplay}</div>
                    </div>
                    <div className="wc-network">
                        <i className="fab fa-cc-visa"></i>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className={`modal ${activeModal === 'card-details-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-lg">
                <div className="modal-header">
                    <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className="fas fa-credit-card" style={{ color: '#F0B90B' }}></i>
                        Card Details
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    <div style={{ maxWidth: 360, margin: '0 auto', aspectRatio: '16/10', position: 'relative', marginBottom: 16 }}>
                        <div className="virtual-card-container" id="details-card-flipper" onClick={e => e.currentTarget.classList.toggle('flipped')}>
                            <div className="virtual-card-front p-5">{renderCardFront()}</div>
                            <div className="virtual-card-back p-5">
                                <div className={`virtual-card card-${selectedCard?.type} p-5 h-full flex flex-col`}>
                                    <div className="virtual-card-pattern"></div>
                                    <div className="bg-black h-12 rounded mt-4"></div>
                                    <div className="flex justify-between items-end mt-auto">
                                        <div className={`text-xs font-semibold ${selectedCard?.type === 'gold' ? 'text-black' : 'text-white'}`}>Expires: {selectedCard?.expiryDate || 'MM/YY'}</div>
                                        <div className={`text-xs font-semibold ${selectedCard?.type === 'gold' ? 'text-black' : 'text-white'}`}>CVV: {selectedCard?.cvv || '***'}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <p style={{ textAlign: 'center', fontSize: 11, color: '#848E9C', marginBottom: 16 }}>Tap card to flip</p>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                        <span style={{ fontSize: 13, color: '#848E9C', fontFamily: 'monospace' }}>
                            {selectedCard?.cardNumber || '**** **** **** ****'}
                        </span>
                        <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: 12, minHeight: 'auto' }} onClick={() => navigator.clipboard.writeText(selectedCard?.cardNumber || '')}>
                            <i className="fas fa-copy" style={{ marginRight: 4 }}></i>Copy
                        </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        {[
                            { label: 'Cardholder', value: selectedCard?.cardholderName || 'N/A' },
                            { label: 'Card Type', value: selectedCard?.type ? selectedCard.type.charAt(0).toUpperCase() + selectedCard.type.slice(1) : 'N/A' },
                            { label: 'Status', value: selectedCard?.isBlocked ? 'Blocked' : (selectedCard?.status || 'Active') },
                            { label: 'Balance', value: selectedCard?.balance ? formatCurrency(selectedCard.balance) : '$0.00' },
                        ].map(({ label, value }) => (
                            <div key={label}>
                                <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 2 }}>{label}</div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: '#EAECEF' }}>{value}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export const LockReasonModal = ({ activeModal, setActiveModal }) => {
    return (
        <div className={`modal ${activeModal === 'lock-reason-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-sm">
                <div className="modal-header">
                    <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className="fas fa-lock" style={{ color: '#848E9C' }}></i>
                        Card Request Unavailable
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    <p id="lock-reason-message" style={{ fontSize: 13, color: '#848E9C', textAlign: 'center', lineHeight: 1.6 }}></p>
                </div>
                <div className="modal-footer">
                    <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setActiveModal(null)}>Close</button>
                </div>
            </div>
        </div>
    );
};

export const CardLimitsModal = ({ activeModal, setActiveModal, selectedCard }) => {
    const { currentUser } = useContext(DataContext);
    const defaults = { dailySpending: 1000, monthlySpending: 5000, singleTransaction: 500, atmWithdrawal: 300, onlinePurchases: 2000, international: 1000 };
    const [step, setStep] = useState(1);
    const [limits, setLimits] = useState({
        dailySpending: selectedCard?.limits?.dailySpending || defaults.dailySpending,
        monthlySpending: selectedCard?.limits?.monthlySpending || defaults.monthlySpending,
        singleTransaction: selectedCard?.limits?.singleTransaction || defaults.singleTransaction,
        atmWithdrawal: selectedCard?.limits?.atmWithdrawal || defaults.atmWithdrawal,
        onlinePurchases: selectedCard?.limits?.onlinePurchases || defaults.onlinePurchases,
        international: selectedCard?.limits?.international || defaults.international,
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);

    const isOpen = activeModal === 'card-limits-modal';
    const verified = isKycVerified(currentUser?.kycStatus);

    React.useEffect(() => {
        if (!isOpen) { setStep(1); setIsSubmitting(false); setSuccess(false); }
    }, [isOpen]);

    const handleLimitChange = (key, value) => setLimits(prev => ({ ...prev, [key]: parseFloat(value) || 0 }));
    const resetToDefaults = () => setLimits(defaults);
    const handleSubmit = () => {
        if (!verified) return;
        setIsSubmitting(true);
        setTimeout(() => { setIsSubmitting(false); setSuccess(true); }, 1200);
    };

    const limitOptions = [
        { key: 'dailySpending', label: 'Daily Spending', icon: 'fas fa-calendar-day', max: 2000, desc: 'Max per day' },
        { key: 'monthlySpending', label: 'Monthly Spending', icon: 'fas fa-calendar-alt', max: 10000, desc: 'Max per month' },
        { key: 'singleTransaction', label: 'Single Transaction', icon: 'fas fa-credit-card', max: 1000, desc: 'Max per transaction' },
        { key: 'atmWithdrawal', label: 'ATM Withdrawal', icon: 'fas fa-money-bill-wave', max: 1000, desc: 'Max ATM per day' },
        { key: 'onlinePurchases', label: 'Online Purchases', icon: 'fas fa-shopping-cart', max: 1000, desc: 'Max online per day' },
        { key: 'international', label: 'International', icon: 'fas fa-globe', max: 1000, desc: 'Max international' },
    ];

    return (
        <div className={`modal ${isOpen ? 'active' : ''}`}>
            <div className="modal-content modal-lg">
                <div className="modal-header">
                    <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <i className="fas fa-tachometer-alt" style={{ color: '#F0B90B' }}></i>
                        Card Limits
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>

                <div className="modal-body">
                    {!success && <WizardSteps steps={['Adjust Limits', 'Review', 'Verify']} current={step} />}

                    {success ? (
                        <div className="wiz-success">
                            <div className="wiz-success-icon"><i className="fas fa-check-circle"></i></div>
                            <h3>Limits updated</h3>
                            <p>Your new spending limits are now active on this card.</p>
                        </div>
                    ) : step === 1 ? (
                        <>
                            <div className="modal-note" style={{ marginBottom: 16 }}>
                                <i className="fas fa-info-circle"></i>
                                <div className="modal-note-body">
                                    <p className="modal-note-text">Limits protect your card from unauthorized use and reset automatically each period.</p>
                                </div>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {limitOptions.map(opt => (
                                    <div key={opt.key} className="modal-limit-row">
                                        <div className="modal-limit-header">
                                            <div className="modal-limit-icon"><i className={opt.icon}></i></div>
                                            <div>
                                                <div className="modal-limit-name">{opt.label}</div>
                                                <div className="modal-limit-desc">{opt.desc}</div>
                                            </div>
                                        </div>
                                        <div className="modal-limit-controls">
                                            <input type="range" className="modal-limit-slider" min="0" max={opt.max} step="10" value={limits[opt.key]} onChange={e => handleLimitChange(opt.key, e.target.value)} />
                                            <div className="modal-limit-value">
                                                <span>$</span>
                                                <input type="number" value={limits[opt.key]} onChange={e => handleLimitChange(opt.key, e.target.value)} min="0" step="10" />
                                            </div>
                                        </div>
                                        <div className="modal-limit-current">Current: <strong>${limits[opt.key].toLocaleString()}</strong></div>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : step === 2 ? (
                        <div className="modal-summary">
                            {limitOptions.map(opt => (
                                <div key={opt.key} className="modal-summary-row">
                                    <span className="modal-summary-label"><i className={opt.icon} style={{ marginRight: 6, opacity: 0.7 }}></i>{opt.label}</span>
                                    <span className="modal-summary-value">${limits[opt.key].toLocaleString()}</span>
                                </div>
                            ))}
                            <div className="modal-summary-row modal-summary-total">
                                <span className="modal-summary-label">Card</span>
                                <span className="modal-summary-value">•••• {selectedCard?.cardNumber?.slice(-4) || '****'}</span>
                            </div>
                        </div>
                    ) : (
                        verified ? (
                            <div className="kyc-gate kyc-gate-ok">
                                <div className="kyc-gate-icon kyc-gate-icon-ok"><i className="fas fa-check-circle"></i></div>
                                <h3 className="kyc-gate-title">You're verified</h3>
                                <p className="kyc-gate-sub">Confirm to apply the new limits to your card.</p>
                            </div>
                        ) : (
                            <KycGateNotice kycStatus={currentUser?.kycStatus} onStartKyc={() => setActiveModal('kyc-modal')} />
                        )
                    )}
                </div>

                {!success && (
                    <div className="modal-footer">
                        {step === 1 && (
                            <button type="button" className="btn-secondary" onClick={resetToDefaults}>
                                <i className="fas fa-undo" style={{ marginRight: 6 }}></i>Reset
                            </button>
                        )}
                        {step > 1 && (
                            <button type="button" className="btn-secondary" onClick={() => setStep(step - 1)}>
                                <i className="fas fa-arrow-left" style={{ marginRight: 6 }}></i>Back
                            </button>
                        )}
                        {step < 3 ? (
                            <button type="button" className="btn-submit-card" style={{ flex: 1 }} onClick={() => setStep(step + 1)}>
                                Continue<i className="fas fa-arrow-right" style={{ marginLeft: 6 }}></i>
                            </button>
                        ) : (
                            <button type="button" className="btn-submit-card" style={{ flex: 1 }} onClick={handleSubmit} disabled={!verified || isSubmitting}>
                                {isSubmitting ? <><i className="fas fa-spinner fa-spin" style={{ marginRight: 6 }}></i>Saving...</> : <><i className="fas fa-save" style={{ marginRight: 6 }}></i>Confirm & Save</>}
                            </button>
                        )}
                    </div>
                )}
                {success && (
                    <div className="modal-footer">
                        <button type="button" className="btn-submit-card" style={{ flex: 1 }} onClick={() => setActiveModal(null)}>Done</button>
                    </div>
                )}
            </div>
        </div>
    );
};

export const ChangeNameModal = ({ activeModal, setActiveModal }) => {
    const { currentUser, updateCurrentUser } = useContext(DataContext);
    const [newName, setNewName] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');
        if (!newName.trim()) { setError('Name cannot be empty.'); return; }
        if (newName.trim() === currentUser?.name) { setError('That is already your name.'); return; }
        updateCurrentUser({ name: newName.trim() });
        setSuccess('Name updated successfully.');
        setTimeout(() => { setActiveModal(null); setNewName(''); setSuccess(''); }, 1200);
    };

    return (
        <div className={`modal ${activeModal === 'change-name-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-sm">
                <div className="modal-header">
                    <h2 className="modal-title">Change Full Name</h2>
                    <button className="modal-close-btn" onClick={() => { setActiveModal(null); setNewName(''); setError(''); setSuccess(''); }}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    {success && <div className="modal-success-msg">{success}</div>}
                    {error && <div className="modal-error-msg"><i className="fas fa-exclamation-circle"></i>{error}</div>}
                    <form id="change-name-form" onSubmit={handleSubmit}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Current Name</label>
                                <div className="modal-current-value">{currentUser?.name || '—'}</div>
                                <label className="form-label">New Full Name</label>
                                <input type="text" id="new-full-name" className="form-input" value={newName} onChange={e => { setNewName(e.target.value); setError(''); }} placeholder="Enter your new name" required autoFocus />
                            </div>
                        </div>
                    </form>
                </div>
                <div className="modal-footer">
                    <button type="submit" form="change-name-form" className="btn-submit-card" style={{ flex: 1 }}>Save Changes</button>
                </div>
            </div>
        </div>
    );
};

export const ChangeEmailModal = ({ activeModal, setActiveModal }) => {
    const { currentUser, updateCurrentUser } = useContext(DataContext);
    const [newEmail, setNewEmail] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');
        if (!newEmail.trim()) { setError('Email cannot be empty.'); return; }
        if (newEmail.trim().toLowerCase() === currentUser?.email?.toLowerCase()) { setError('That is already your email address.'); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) { setError('Please enter a valid email address.'); return; }
        updateCurrentUser({ email: newEmail.trim().toLowerCase() });
        setSuccess('Email updated successfully.');
        setTimeout(() => { setActiveModal(null); setNewEmail(''); setSuccess(''); }, 1200);
    };

    return (
        <div className={`modal ${activeModal === 'change-email-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-sm">
                <div className="modal-header">
                    <h2 className="modal-title">Change Email Address</h2>
                    <button className="modal-close-btn" onClick={() => { setActiveModal(null); setNewEmail(''); setError(''); setSuccess(''); }}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    {success && <div className="modal-success-msg">{success}</div>}
                    {error && <div className="modal-error-msg"><i className="fas fa-exclamation-circle"></i>{error}</div>}
                    <form id="change-email-form" onSubmit={handleSubmit}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Current Email</label>
                                <div className="modal-current-value">{currentUser?.email || '—'}</div>
                                <label className="form-label">New Email Address</label>
                                <input type="email" id="new-email" className="form-input" value={newEmail} onChange={e => { setNewEmail(e.target.value); setError(''); }} placeholder="Enter your new email" required autoFocus />
                            </div>
                        </div>
                    </form>
                </div>
                <div className="modal-footer">
                    <button type="submit" form="change-email-form" className="btn-submit-card" style={{ flex: 1 }}>Save Changes</button>
                </div>
            </div>
        </div>
    );
};
