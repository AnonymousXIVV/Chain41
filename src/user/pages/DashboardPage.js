import React, { useContext, useState, useEffect } from 'react';
import { CryptoTable, TransactionTable } from '../components/Tables';
import { formatCurrency } from '../utils';
import { BalanceCardSkeleton, CardStackSkeleton, CryptoTableSkeleton, TransactionTableSkeleton } from '../components/Skeletons';
import { DataContext } from '../contexts/DataContext';
import { RequestCardModal, NotificationModal, DepositModal, WithdrawModal, SetPinModal, BankWithdrawalModal, CardWithdrawalModal, CryptoWithdrawalModal, KycModal, CardDetailsModal, LockReasonModal, CardLimitsModal, ChangeNameModal, ChangeEmailModal } from '../components/Modals';
import CardStack from '../components/CardStack';

const DashboardPage = () => {
  const { cryptoDataState, transactionDataState, cardDataState, userSettingsState, platformSettingsState, isLoading, reorderCardToTop, currentUser, topCardId, setTopCardId } = useContext(DataContext);
  const [activeModal, setActiveModal] = useState(null);
  const [selectedCard, setSelectedCard] = useState(cardDataState.length > 0 ? cardDataState[0] : null);

  useEffect(() => {
    setSelectedCard(cardDataState.length > 0 ? cardDataState[0] : null);
  }, [cardDataState]);

  const handleCardClick = (cardId) => {
    const card = cardDataState.find(c => c.id === cardId);
    if (!card) return;
    setSelectedCard(card);
    setTopCardId(cardId);
    reorderCardToTop(cardId);
  };

  if (isLoading) {
    return (
      <div id="dashboard-page" className="page-content active">
        <div className="content-grid">
          <BalanceCardSkeleton />
          <CardStackSkeleton />
        </div>
        <div id="dashboard-crypto-table-container"><CryptoTableSkeleton /></div>
        <div id="dashboard-transaction-table-container"><TransactionTableSkeleton /></div>
      </div>
    );
  }

  const totalCryptoBalance = cryptoDataState.reduce((acc, asset) => acc + (asset.balance * asset.price), 0);
  const totalFiatBalance = cardDataState.reduce((acc, card) => acc + card.balance, 0);
  const totalBalance = totalCryptoBalance + totalFiatBalance;

  return (
    <div id="dashboard-page" className="page-content active">
      <div className="content-grid">
        {/* Balance Card */}
        <div className="balance-card-new">
          <div className="balance-card-header">
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Total Account Balance</span>
              <div className="balance-card-value text-slate-50" id="total-balance-value" data-usd-value={totalBalance}>
                {formatCurrency(totalBalance, userSettingsState.currency)}
              </div>
            </div>
            <div className="balance-card-change positive">
              <i className="fas fa-arrow-up text-sm"></i>
              <span>+2.34% (24h)</span>
            </div>
          </div>
          <div className="balance-breakdown">
            <div className="balance-breakdown-item">
              <div className="breakdown-label"><i className="fas fa-coins text-accent-yellow"></i><span>Crypto Assets</span></div>
              <div className="breakdown-value text-accent-yellow" id="crypto-balance-value" data-usd-value={totalCryptoBalance}>
                {formatCurrency(totalCryptoBalance, userSettingsState.currency)}
              </div>
            </div>
            <div className="balance-breakdown-item">
              <div className="breakdown-label"><i className="fas fa-dollar-sign text-accent-green"></i><span>Fiat Balance</span></div>
              <div className="breakdown-value text-accent-green" id="fiat-balance-value" data-usd-value={totalFiatBalance}>
                {formatCurrency(totalFiatBalance, userSettingsState.currency)}
              </div>
            </div>
          </div>
          <div className="balance-actions-new">
            <button className="btn-action btn-deposit" id="deposit-btn" onClick={() => setActiveModal('deposit-modal')}>
              <i className="fas fa-arrow-down text-sm mr-2"></i>Deposit
            </button>
            <button className="btn-action btn-withdraw" id="withdraw-btn" onClick={() => setActiveModal('withdraw-modal')}>
              <i className="fas fa-arrow-up text-sm mr-2"></i>Withdraw
            </button>
          </div>
        </div>

        {/* Card Stack */}
        <div className="cards-section">
          <CardStack
            cards={cardDataState}
            topCardId={topCardId}
            selectedCardId={selectedCard?.id}
            onCardClick={handleCardClick}
            userSettingsState={userSettingsState}
            platformSettingsState={platformSettingsState}
          />
          <button className="btn-request-card mt-4 w-full" id="card-actions-btn" onClick={() => setActiveModal('request-card-modal')}>
            <i className="fas fa-credit-card mr-2"></i>Card Actions
          </button>
        </div>
      </div>

      <div id="dashboard-crypto-table-container">
        <CryptoTable data={cryptoDataState} />
      </div>
      <div id="dashboard-transaction-table-container">
        <TransactionTable data={transactionDataState.slice(0, 5)} />
      </div>

      <RequestCardModal activeModal={activeModal} setActiveModal={setActiveModal} userProfile={currentUser} />
      <NotificationModal activeModal={activeModal} setActiveModal={setActiveModal} />
      <DepositModal activeModal={activeModal} setActiveModal={setActiveModal} cryptoData={cryptoDataState} currentUser={currentUser} />
      <WithdrawModal activeModal={activeModal} setActiveModal={setActiveModal} cryptoData={cryptoDataState} currentUser={currentUser} />
      <SetPinModal activeModal={activeModal} setActiveModal={setActiveModal} />
      <BankWithdrawalModal activeModal={activeModal} setActiveModal={setActiveModal} />
      <CardWithdrawalModal activeModal={activeModal} setActiveModal={setActiveModal} cardData={cardDataState} />
      <CryptoWithdrawalModal activeModal={activeModal} setActiveModal={setActiveModal} cryptoData={cryptoDataState} />
      <KycModal activeModal={activeModal} setActiveModal={setActiveModal} />
      <CardDetailsModal activeModal={activeModal} setActiveModal={setActiveModal} />
      <LockReasonModal activeModal={activeModal} setActiveModal={setActiveModal} />
      <CardLimitsModal activeModal={activeModal} setActiveModal={setActiveModal} />
      <ChangeNameModal activeModal={activeModal} setActiveModal={setActiveModal} />
      <ChangeEmailModal activeModal={activeModal} setActiveModal={setActiveModal} />
    </div>
  );
};

export default DashboardPage;
