import React, { useContext } from 'react';
import { formatCurrency } from '../utils';
import { DataContext } from '../contexts/DataContext';

const CARD_HEIGHT = 210;
const PEEK_AMOUNT = 42;

const formatCardNumber = (num) => {
    const s = (num || '').toString().replace(/\s/g, '');
    if (s.length < 4) return '•••• •••• •••• ••••';
    const last4 = s.slice(-4);
    return `•••• •••• •••• ${last4}`;
};

const resolveHolderName = (card, currentUser) => {
    const raw = (card?.cardholderName || '').trim();
    if (raw && raw.toLowerCase() !== 'card holder') return raw.toUpperCase();
    const userName = (currentUser?.name || [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(' ') || '').trim();
    return (userName || 'CARD HOLDER').toUpperCase();
};

const CardStack = ({ cards, topCardId, selectedCardId, onCardClick, userSettingsState, platformSettingsState }) => {
    const { currentUser } = useContext(DataContext);
    const numCards = cards.length;
    const stackHeight = CARD_HEIGHT + Math.max(0, numCards - 1) * PEEK_AMOUNT;

    return (
        <div
            className="wallet-card-stack"
            style={{ height: `${stackHeight}px` }}
        >
            {cards.map((card, index) => {
                const isTop = index === 0;
                const topPos = index * PEEK_AMOUNT;
                const scale = 1 - index * 0.035;
                const zIndex = numCards - index;
                const isSelected = selectedCardId === card.id;
                const balanceDisplay = userSettingsState?.showCardBalance
                    ? formatCurrency(card.balance, userSettingsState.currency)
                    : '****';

                return (
                    <div
                        key={card.id}
                        className={`wallet-card card-${card.type}${card.isBlocked ? ' blocked' : ''}${card.isFrozen ? ' frozen' : ''}${isTop ? ' is-top' : ''}${isSelected ? ' is-active' : ''}`}
                        style={{
                            top: 0,
                            zIndex,
                            transform: `translate3d(0, ${topPos}px, 0) scale(${scale})`,
                            transformOrigin: 'top center',
                            height: `${CARD_HEIGHT}px`,
                            opacity: index > 4 ? 0 : 1 - index * 0.04,
                        }}
                        onClick={() => onCardClick(card.id)}
                    >
                        <div className="wc-pattern"></div>
                        <div className="wc-shine"></div>
                        <div className="wc-row wc-top">
                            <div className="wc-brand">{platformSettingsState?.cardBrandName || 'Chain-IQ'}</div>
                            <div className="wc-type">{platformSettingsState?.cardTypes?.[card.type]?.name || card.type || 'Card'}</div>
                        </div>
                        <div className="wc-row wc-middle">
                            <div className="wc-chip">
                                <svg xmlns="http://www.w3.org/2000/svg" width="42" height="32" viewBox="0 0 40 30">
                                    <defs>
                                        <linearGradient id={`chip-${card.id}`} x1="0" y1="0" x2="1" y2="1">
                                            <stop offset="0%" stopColor="#f5d76e"/>
                                            <stop offset="100%" stopColor="#b8860b"/>
                                        </linearGradient>
                                    </defs>
                                    <rect width="40" height="30" fill={`url(#chip-${card.id})`} rx="4"/>
                                    <path d="M10 15h20M20 5v20M15 10h10M15 20h10" stroke="rgba(0,0,0,0.45)" strokeWidth="1.5"/>
                                </svg>
                            </div>
                            <div className="wc-number">{formatCardNumber(card.cardNumber)}</div>
                        </div>
                        <div className="wc-row wc-bottom">
                            <div className="wc-info">
                                <div className="wc-label">Card Holder</div>
                                <div className="wc-value wc-name">{resolveHolderName(card, currentUser)}</div>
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
            })}
        </div>
    );
};

export default CardStack;
