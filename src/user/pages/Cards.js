import React, { useContext, useEffect, useState } from 'react';
import { formatCurrency } from '../utils';
import { DataContext } from '../contexts/DataContext';
import { RequestCardModal, WithdrawModal, CardDetailsModal, LockReasonModal, SetPinModal, CardLimitsModal, CryptoToCardModal, KycModal } from '../components/Modals';
import CardStack from '../components/CardStack';

const Cards = () => {
    const { cardDataState, userSettingsState, platformSettingsState, reorderCardToTop, freezeCard, blockCard, cryptoDataState, topCardId, setTopCardId } = useContext(DataContext);
    const [activeModal, setActiveModal] = useState(null);
    const [selectedCard, setSelectedCard] = useState(cardDataState.length > 0 ? cardDataState[0] : null);
    // Tracks an in-flight freeze/block request so we can disable both buttons
    // and avoid double-submits while the round-trip is pending.
    const [pendingAction, setPendingAction] = useState(null); // 'freeze' | 'block' | null

    useEffect(() => {
        if (!selectedCard) {
            setSelectedCard(cardDataState.length > 0 ? cardDataState[0] : null);
            return;
        }
        const updatedSelectedCard = cardDataState.find(c => c.id === selectedCard.id);
        setSelectedCard(updatedSelectedCard || (cardDataState.length > 0 ? cardDataState[0] : null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cardDataState]);

    const handleCardClick = (cardId) => {
        const clickedCard = cardDataState.find(c => c.id === cardId);
        if (!clickedCard) return;
        setSelectedCard(clickedCard);
        setTopCardId(cardId);
        reorderCardToTop(cardId);
    };

    // Toggle Active ↔ Frozen on the server. The 409 path ("card is blocked;
    // unblock first") is the user-actionable error we explicitly surface — any
    // other failure falls through to a generic message so we don't swallow
    // backend issues silently.
    const handleFreezeCard = async () => {
        if (!selectedCard) { alert('Please select a card first'); return; }
        if (pendingAction) return;
        setPendingAction('freeze');
        try {
            const next = await freezeCard(selectedCard.id);
            alert(`Card ${next === 'Frozen' ? 'frozen' : 'unfrozen'} successfully.`);
        } catch (err) {
            if (err?.status === 409) {
                alert('This card is blocked. Unblock it before freezing.');
            } else if (err?.status !== 401 && err?.status !== 403) {
                alert(err?.message || 'Could not update card. Please try again.');
            }
        } finally {
            setPendingAction(null);
        }
    };

    // Toggle { Active | Frozen } ↔ Blocked. We confirm before blocking (it's
    // the destructive direction); unblocking is a single click, matching the
    // freeze toggle's UX.
    const handleBlockCard = async () => {
        if (!selectedCard) { alert('Please select a card first'); return; }
        if (pendingAction) return;
        const isUnblocking = selectedCard.status === 'blocked' || selectedCard.isBlocked;
        if (!isUnblocking) {
            const ok = window.confirm(
                'Block this card? It will be disabled for all transactions until you unblock it.'
            );
            if (!ok) return;
        }
        setPendingAction('block');
        try {
            const next = await blockCard(selectedCard.id);
            alert(`Card ${next === 'Blocked' ? 'blocked' : 'unblocked'} successfully.`);
        } catch (err) {
            if (err?.status !== 401 && err?.status !== 403) {
                alert(err?.message || 'Could not update card. Please try again.');
            }
        } finally {
            setPendingAction(null);
        }
    };

    const handleRequestCard = () => setActiveModal('request-card-modal');
    const handleShowDetails = () => { if (!selectedCard) { alert('Please select a card first'); return; } setActiveModal('card-details-modal'); };
    const handleSetPin = () => { if (!selectedCard) { alert('Please select a card first'); return; } setActiveModal('set-pin-modal'); };
    const handleViewLimits = () => { if (!selectedCard) { alert('Please select a card first'); return; } setActiveModal('card-limits-modal'); };
    const handleWithdraw = () => { if (!selectedCard) { alert('Please select a card first'); return; } setActiveModal('crypto-to-card-modal'); };

    return (
        <div id="cards-page" className="page-content active">
            {/* Stats row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
                <div className="dashboard-card p-4">
                    <div className="text-xs text-text-secondary uppercase tracking-wide mb-1">Total Cards</div>
                    <div className="text-2xl font-bold">{cardDataState.length}</div>
                </div>
                <div className="dashboard-card p-4">
                    <div className="text-xs text-text-secondary uppercase tracking-wide mb-1">Active</div>
                    <div className="text-2xl font-bold text-green-400">{cardDataState.filter(c => c.status === 'active').length}</div>
                </div>
                <div className="dashboard-card p-4">
                    <div className="text-xs text-text-secondary uppercase tracking-wide mb-1">Frozen</div>
                    <div className="text-2xl font-bold text-yellow-400">{cardDataState.filter(c => c.status === 'frozen').length}</div>
                </div>
                <div className="dashboard-card p-4">
                    <div className="text-xs text-text-secondary uppercase tracking-wide mb-1">Blocked</div>
                    <div className="text-2xl font-bold text-red-400">{cardDataState.filter(c => c.status === 'blocked').length}</div>
                </div>
            </div>

            {/* Card stack + management */}
            <div className="flex flex-col lg:flex-row gap-6 mb-6">
                <div className="cards-section-panel">
                    <div className="cards-section-panel-inner">
                        <CardStack
                            cards={cardDataState}
                            topCardId={topCardId}
                            selectedCardId={selectedCard?.id}
                            onCardClick={handleCardClick}
                            userSettingsState={userSettingsState}
                            platformSettingsState={platformSettingsState}
                        />
                    </div>
                    <div className="flex gap-3 mt-4">
                        <button className="btn-action btn-deposit flex-1" onClick={handleShowDetails}>
                            <i className="fas fa-eye mr-2"></i>Details
                        </button>
                        <button className="btn-action btn-withdraw flex-1" onClick={handleWithdraw}>
                            <i className="fas fa-arrow-up mr-2"></i>Withdraw
                        </button>
                    </div>
                </div>

                <div className="dashboard-card p-6 flex-1 flex flex-col justify-between">
                    <div>
                        <h2 className="text-base font-semibold mb-4 text-text-secondary uppercase tracking-wide">Card Management</h2>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                className="card-mgmt-btn"
                                onClick={handleFreezeCard}
                                disabled={!!pendingAction || selectedCard?.status === 'blocked'}
                                title={selectedCard?.status === 'blocked' ? 'Unblock the card before freezing' : ''}
                            >
                                <i className="fas fa-snowflake"></i>
                                <span>
                                    {pendingAction === 'freeze'
                                        ? '...'
                                        : selectedCard?.status === 'frozen'
                                            ? 'Unfreeze'
                                            : 'Freeze'}
                                </span>
                            </button>
                            <button
                                className="card-mgmt-btn"
                                onClick={handleBlockCard}
                                disabled={!!pendingAction}
                            >
                                <i className="fas fa-ban"></i>
                                <span>
                                    {pendingAction === 'block'
                                        ? '...'
                                        : (selectedCard?.status === 'blocked' || selectedCard?.isBlocked)
                                            ? 'Unblock'
                                            : 'Block'}
                                </span>
                            </button>
                            <button className="card-mgmt-btn" onClick={handleShowDetails}>
                                <i className="fas fa-eye"></i>
                                <span>Details</span>
                            </button>
                            <button className="card-mgmt-btn" onClick={handleSetPin}>
                                <i className="fas fa-key"></i>
                                <span>Set PIN</span>
                            </button>
                            <button className="card-mgmt-btn col-span-2" onClick={handleViewLimits}>
                                <i className="fas fa-tachometer-alt"></i>
                                <span>Limits</span>
                            </button>
                        </div>
                    </div>
                    <div className="mt-6">
                        <button className="btn-request-card w-full" onClick={handleRequestCard}>
                            <i className="fas fa-plus mr-2"></i>Request New Card
                        </button>
                    </div>
                </div>
            </div>

            {/* All cards list */}
            <div className="dashboard-card p-5">
                <h2 className="text-base font-semibold mb-4">All Cards <span className="text-text-secondary">({cardDataState.length})</span></h2>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                    {cardDataState.map(c => (
                        <div
                            key={c.id}
                            className={`card-list-item${selectedCard?.id === c.id ? ' selected' : ''}`}
                            onClick={() => handleCardClick(c.id)}
                        >
                            <div className={`card-list-thumbnail card-${c.type}`}>
                                <i className="fas fa-credit-card"></i>
                            </div>
                            <div className="card-list-info">
                                <div className="card-list-number">**** {c.cardNumber?.slice(-4)}</div>
                                <div className="card-list-holder">{c.cardholderName}</div>
                            </div>
                            <div className="card-list-meta">
                                <div className="card-list-balance">
                                    {userSettingsState.showCardBalance
                                        ? formatCurrency(c.balance, userSettingsState.currency)
                                        : '****'}
                                </div>
                                <div className={`status-badge ${c.status}`}>
                                    {c.status === 'frozen' ? 'Frozen' : c.status === 'blocked' ? 'Blocked' : 'Active'}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <RequestCardModal activeModal={activeModal} setActiveModal={setActiveModal} userProfile={userSettingsState} userKycStatus={userSettingsState?.kyc} />
            <WithdrawModal activeModal={activeModal} setActiveModal={setActiveModal} cryptoData={cryptoDataState} />
            <CardDetailsModal activeModal={activeModal} setActiveModal={setActiveModal} selectedCard={selectedCard} />
            <LockReasonModal activeModal={activeModal} setActiveModal={setActiveModal} />
            <SetPinModal activeModal={activeModal} setActiveModal={setActiveModal} selectedCard={selectedCard} />
            <CardLimitsModal activeModal={activeModal} setActiveModal={setActiveModal} selectedCard={selectedCard} />
            <CryptoToCardModal activeModal={activeModal} setActiveModal={setActiveModal} cryptoData={cryptoDataState} selectedCard={selectedCard} />
            <KycModal activeModal={activeModal} setActiveModal={setActiveModal} />
        </div>
    );
};

export default Cards;
