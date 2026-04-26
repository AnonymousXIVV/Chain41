import React, { useState, useEffect, useContext, useCallback } from 'react';
import { DataContext, NotificationContext } from '../../App';
import { updateCard, updateLead as updateLeadApi, searchLeads } from '../../data/mockData';

const Balances = () => {
  const { leads, setLeads, cryptoData, cardData, setCardData, logAdminAction } = useContext(DataContext);
  const showNotification = useContext(NotificationContext);

  const [cryptoLeadSearch, setCryptoLeadSearch] = useState('');
  const [cryptoSearchResults, setCryptoSearchResults] = useState([]);
  const [selectedCryptoLead, setSelectedCryptoLead] = useState(null);
  const [cryptoAsset, setCryptoAsset] = useState('');
  const [cryptoAmount, setCryptoAmount] = useState('');
  const [cryptoUnit, setCryptoUnit] = useState('crypto');

  const [cardLeadSearch, setCardLeadSearch] = useState('');
  const [cardSearchResults, setCardSearchResults] = useState([]);
  const [selectedCardLead, setSelectedCardLead] = useState(null);
  const [selectedCard, setSelectedCard] = useState('');
  const [cardBalanceAmount, setCardBalanceAmount] = useState('');

  const currentSelectedCryptoLead = selectedCryptoLead ? leads.find(lead => lead.id === selectedCryptoLead.id) || selectedCryptoLead : null;
  const selectedCardLeadCards = selectedCardLead ? cardData.filter(card => card.userId === selectedCardLead.id) : [];

  const shouldShowCryptoResults = cryptoLeadSearch.trim().length > 0 && (!selectedCryptoLead || cryptoLeadSearch !== selectedCryptoLead.name);
  const shouldShowCardResults = cardLeadSearch.trim().length > 0 && (!selectedCardLead || cardLeadSearch !== selectedCardLead.name);

  const localLeadSearch = useCallback((query) => {
    const lowerQuery = query.toLowerCase();
    return leads.filter(lead =>
      lead.name?.toLowerCase().includes(lowerQuery) ||
      lead.email?.toLowerCase().includes(lowerQuery) ||
      lead.id?.toLowerCase().includes(lowerQuery) ||
      lead.phone?.toLowerCase().includes(lowerQuery)
    );
  }, [leads]);

  useEffect(() => {
    const query = cryptoLeadSearch.trim();
    if (query.length < 2) {
      setCryptoSearchResults([]);
      return;
    }

    const timeoutId = setTimeout(async () => {
      const fallbackResults = localLeadSearch(query);
      try {
        const results = await searchLeads(query);
        setCryptoSearchResults(results.length > 0 ? results : fallbackResults);
      } catch (error) {
        console.error('Error searching leads for crypto:', error);
        setCryptoSearchResults(fallbackResults);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [cryptoLeadSearch, localLeadSearch]);

  useEffect(() => {
    const query = cardLeadSearch.trim();
    if (query.length < 2) {
      setCardSearchResults([]);
      return;
    }

    const timeoutId = setTimeout(async () => {
      const fallbackResults = localLeadSearch(query);
      try {
        const results = await searchLeads(query);
        setCardSearchResults(results.length > 0 ? results : fallbackResults);
      } catch (error) {
        console.error('Error searching leads for card:', error);
        setCardSearchResults(fallbackResults);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [cardLeadSearch, localLeadSearch]);

  useEffect(() => {
    if (selectedCardLead) {
      if (selectedCardLeadCards.length > 0) {
        setSelectedCard(selectedCardLeadCards[0].id);
      } else {
        setSelectedCard('');
      }
    } else {
      setSelectedCard('');
    }
  }, [selectedCardLead, selectedCardLeadCards]);

  const handleCryptoLeadSelect = (lead) => {
    setSelectedCryptoLead(lead);
    setCryptoLeadSearch(lead.name);
    setCryptoSearchResults([]);
  };

  const handleCardLeadSelect = (lead) => {
    setSelectedCardLead(lead);
    setCardLeadSearch(lead.name);
    setCardSearchResults([]);
  };

  const handleSetCryptoBalance = (e) => {
    e.preventDefault();
    if (!currentSelectedCryptoLead || !cryptoAsset || !cryptoAmount) {
      showNotification('Please fill all crypto balance fields.', 'error');
      return;
    }

    const assetInfo = cryptoData.find(asset => asset.id === cryptoAsset);
    if (!assetInfo) {
      showNotification('Invalid crypto asset selected.', 'error');
      return;
    }

    const amount = parseFloat(cryptoAmount);
    if (isNaN(amount)) {
      showNotification('Invalid amount.', 'error');
      return;
    }

    const cryptoValue = cryptoUnit === 'usd' ? amount / assetInfo.price : amount;
    const balanceKey = assetInfo.ticker.toLowerCase();
    const previousValue = Number(currentSelectedCryptoLead.balances?.[balanceKey] || 0);
    const historyEntry = {
      id: `balance-${Date.now()}`,
      date: new Date().toISOString(),
      asset: balanceKey,
      assetName: assetInfo.asset,
      ticker: assetInfo.ticker,
      previousBalance: previousValue,
      newBalance: cryptoValue,
      inputAmount: amount,
      inputUnit: cryptoUnit,
      usdValue: cryptoValue * assetInfo.price,
      changedBy: 'Admin',
    };

    const updatedBalances = {
      ...(Array.isArray(currentSelectedCryptoLead.balances) ? {} : (currentSelectedCryptoLead.balances || {})),
      [balanceKey]: cryptoValue,
    };
    const updatedBalanceHistory = [historyEntry, ...(currentSelectedCryptoLead.balanceHistory || [])].slice(0, 100);

    setLeads(prevLeads => prevLeads.map(lead => {
      if (lead.id === currentSelectedCryptoLead.id) {
        return {
          ...lead,
          balances: updatedBalances,
          balanceHistory: updatedBalanceHistory,
        };
      }
      return lead;
    }));

    updateLeadApi(currentSelectedCryptoLead.id, {
      balances: updatedBalances,
      balanceHistory: updatedBalanceHistory,
    }).catch((error) => {
      console.error('[Balances] failed to persist crypto balance to backend:', error);
      showNotification('Balance updated locally but could not be saved to backend.', 'error');
    });

    const equivalenceText = cryptoUnit === 'crypto'
      ? ` (~$${(cryptoValue * assetInfo.price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`
      : ` (~${cryptoValue.toFixed(6)} ${assetInfo.ticker})`;

    logAdminAction('Admin', 'Set Crypto Balance', `Set ${assetInfo.asset} balance for ${currentSelectedCryptoLead.name} from ${previousValue} ${assetInfo.ticker} to ${cryptoValue} ${assetInfo.ticker}`);
    showNotification(`Balance for ${assetInfo.asset} updated for ${currentSelectedCryptoLead.name}.${equivalenceText}`, 'success');
    setCryptoAmount('');
  };

  const handleSetCardBalance = (e) => {
    e.preventDefault();
    if (!selectedCardLead || !selectedCard || !cardBalanceAmount) {
      showNotification('Please fill all card balance fields.', 'error');
      return;
    }

    const amount = parseFloat(cardBalanceAmount);
    if (isNaN(amount)) {
      showNotification('Invalid amount.', 'error');
      return;
    }

    setCardData(prevCardData => prevCardData.map(card => {
      if (card.id === selectedCard) {
        return { ...card, balance: amount };
      }
      return card;
    }));

    const cardInfo = cardData.find(card => card.id === selectedCard);
    updateCard(selectedCard, { balance: amount }).catch((error) => {
      console.error('[Balances] failed to persist card balance', error);
      showNotification('Card balance changed locally but could not be saved to the backend.', 'error');
    });
    logAdminAction('Admin', 'Set Card Balance', `Set balance for card **** ${cardInfo.cardNumber.slice(-4)} to ${amount}`);
    showNotification(`Balance for card ending in ${cardInfo.cardNumber.slice(-4)} updated.`, 'success');
    setCardBalanceAmount('');
  };

  const selectedAssetInfo = cryptoData.find(asset => asset.id === cryptoAsset);
  const calculatedSafeAmount = parseFloat(cryptoAmount);
  const cryptoEquivalent = selectedAssetInfo && !isNaN(calculatedSafeAmount) ?
    (cryptoUnit === 'crypto'
      ? (calculatedSafeAmount * selectedAssetInfo.price)
      : (calculatedSafeAmount / selectedAssetInfo.price))
    : null;
  const equivalentLabel = selectedAssetInfo ?
    (cryptoUnit === 'crypto'
      ? `Equivalent USD value: $${cryptoEquivalent?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : `Equivalent ${selectedAssetInfo.ticker}: ${cryptoEquivalent?.toFixed(6)} ${selectedAssetInfo.ticker}`)
    : 'Select an asset to preview equivalence.';
  const selectedAssetCurrentBalance = currentSelectedCryptoLead && selectedAssetInfo
    ? Number(currentSelectedCryptoLead.balances?.[selectedAssetInfo.ticker.toLowerCase()] || 0)
    : 0;
  const selectedAssetPreviewBalance = selectedAssetInfo && cryptoAmount.trim() && !isNaN(calculatedSafeAmount)
    ? (cryptoUnit === 'usd' ? calculatedSafeAmount / selectedAssetInfo.price : calculatedSafeAmount)
    : null;
  const selectedBalanceHistory = currentSelectedCryptoLead?.balanceHistory || [];

  return (
    <div id="balances-section" className="aax-admin-section">
      <h2>💰 Balances Management</h2>
      <div style={{ marginBottom: '48px' }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '16px', color: '#848E9C' }}>💳 Manage Crypto Balances</h3>
        <div className="admin-form-group">
          <label htmlFor="crypto-lead-search" className="admin-form-label">🔍 Select Lead (Search by name, email, phone, or lead ID)</label>
          <div style={{ position: 'relative', marginBottom: '16px' }}>
            <input
              type="search"
              id="crypto-lead-search"
              className="admin-input"
              placeholder="Search name, email, phone or ID..."
              autoComplete="off"
              value={cryptoLeadSearch}
              onChange={(e) => {
                setCryptoLeadSearch(e.target.value);
                if (selectedCryptoLead && e.target.value !== selectedCryptoLead.name) {
                  setSelectedCryptoLead(null);
                }
              }}
            />
            {shouldShowCryptoResults && (
              <div style={{ position: 'absolute', top: '100%', left: 0, width: '100%', zIndex: 10, background: '#444A55', border: '1px solid #444A55', borderRadius: '6px', maxHeight: '240px', overflowY: 'auto' }}>
                {cryptoSearchResults.length > 0 ? cryptoSearchResults.map(lead => (
                  <div
                    key={lead.id}
                    onClick={() => handleCryptoLeadSelect(lead)}
                    style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #444A55', color: '#848E9C' }}
                    onMouseEnter={(e) => e.target.style.background = '#444A55'}
                    onMouseLeave={(e) => e.target.style.background = 'transparent'}
                  >
                    <div><strong>{lead.name}</strong> <span style={{ opacity: 0.75 }}>({lead.id})</span></div>
                    <div style={{ fontSize: '0.9rem', opacity: 0.8 }}>{lead.email}{lead.phone ? ` · ${lead.phone}` : ''}</div>
                  </div>
                )) : (
                  <div style={{ padding: '12px', color: '#8c9cb5' }}>
                    No leads found for "{cryptoLeadSearch.trim()}"
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        {currentSelectedCryptoLead && (
          <div style={{ marginBottom: '16px', padding: '16px', background: '#363B44', border: '1px solid #444A55', borderRadius: '10px' }}>
            <div style={{ fontWeight: 700, marginBottom: '12px', color: '#f3ba2f' }}>Current balances for {currentSelectedCryptoLead.name}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', marginBottom: '14px' }}>
              {cryptoData.map(asset => (
                <div key={asset.id} style={{ padding: '10px 12px', background: '#363B44', border: '1px solid #444A55', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.8rem', color: '#9fb1d1' }}>{asset.asset}</div>
                  <div style={{ fontWeight: 700, color: '#e8eefc' }}>{Number(currentSelectedCryptoLead.balances?.[asset.ticker.toLowerCase()] || 0).toLocaleString(undefined, { maximumFractionDigits: 8 })} {asset.ticker}</div>
                </div>
              ))}
            </div>
            {selectedAssetInfo && (
              <div style={{ padding: '10px 12px', background: '#363B44', border: '1px solid #334562', borderRadius: '8px', marginBottom: '14px', color: '#848E9C' }}>
                <strong>{selectedAssetInfo.asset}</strong>: current balance is <strong>{selectedAssetCurrentBalance.toLocaleString(undefined, { maximumFractionDigits: 8 })} {selectedAssetInfo.ticker}</strong>
                {selectedAssetPreviewBalance !== null && (
                  <> → new balance will be <strong style={{ color: '#f3ba2f' }}>{selectedAssetPreviewBalance.toLocaleString(undefined, { maximumFractionDigits: 8 })} {selectedAssetInfo.ticker}</strong></>
                )}
              </div>
            )}
            <div style={{ fontWeight: 700, marginBottom: '8px', color: '#848E9C' }}>Balance update history ({selectedBalanceHistory.length})</div>
            {selectedBalanceHistory.length > 0 ? (
              <div style={{ maxHeight: '220px', overflowY: 'auto', border: '1px solid #444A55', borderRadius: '8px' }}>
                {selectedBalanceHistory.map(entry => (
                  <div key={entry.id || `${entry.date}-${entry.asset}`} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '10px', padding: '10px 12px', borderBottom: '1px solid #444A55', color: '#848E9C' }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{entry.assetName || entry.asset}</div>
                      <div style={{ fontSize: '0.82rem', color: '#9fb1d1' }}>{entry.date ? new Date(entry.date).toLocaleString() : '-'}</div>
                    </div>
                    <div style={{ fontSize: '0.9rem' }}>Before: <strong>{Number(entry.previousBalance || 0).toLocaleString(undefined, { maximumFractionDigits: 8 })} {entry.ticker || ''}</strong></div>
                    <div style={{ fontSize: '0.9rem' }}>After: <strong style={{ color: '#f3ba2f' }}>{Number(entry.newBalance || 0).toLocaleString(undefined, { maximumFractionDigits: 8 })} {entry.ticker || ''}</strong></div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: '#8c9cb5' }}>No balance updates recorded yet.</div>
            )}
          </div>
        )}
        <fieldset id="crypto-balance-fieldset" disabled={!selectedCryptoLead} style={{ opacity: !selectedCryptoLead ? 0.5 : 1 }}>
          <form id="crypto-balance-form" onSubmit={handleSetCryptoBalance}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '16px' }}>
              <div className="admin-form-group">
                <label htmlFor="crypto-asset-select" className="admin-form-label">🪙 Asset</label>
                <select
                  id="crypto-asset-select"
                  className="admin-input"
                  value={cryptoAsset}
                  onChange={(e) => setCryptoAsset(e.target.value)}
                >
                  <option value="">Select Asset</option>
                  {cryptoData.map(asset => (
                    <option key={asset.id} value={asset.id}>{asset.asset} ({asset.ticker})</option>
                  ))}
                </select>
              </div>
              <div className="admin-form-group">
                <label htmlFor="crypto-balance-amount" className="admin-form-label">💵 Amount</label>
                <input
                  type="number"
                  step="any"
                  id="crypto-balance-amount"
                  className="admin-input"
                  placeholder="e.g., 0.5"
                  required
                  value={cryptoAmount}
                  onChange={(e) => setCryptoAmount(e.target.value)}
                />
              </div>
              <div className="admin-form-group">
                <label htmlFor="crypto-balance-unit" className="admin-form-label">📊 Unit</label>
                <select
                  id="crypto-balance-unit"
                  className="admin-input"
                  value={cryptoUnit}
                  onChange={(e) => setCryptoUnit(e.target.value)}
                >
                  <option value="crypto">Crypto</option>
                  <option value="usd">USD</option>
                </select>
              </div>
            </div>
            <div style={{ marginBottom: '16px', fontSize: '0.95rem', color: '#b0c1d7' }}>
              {cryptoAmount.trim() && selectedAssetInfo ? equivalentLabel : 'Enter an amount and asset to see the equivalent value.'}
            </div>
            <button type="submit" className="aax-btn-primary">Set Balance</button>
          </form>
        </fieldset>
      </div>
      <div>
        <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '16px', color: '#848E9C' }}>💳 Manage Card Balances</h3>
        <div className="admin-form-group">
          <label htmlFor="card-balance-lead-search" className="admin-form-label">🔍 Select Lead (Search by name, email, phone, or lead ID)</label>
          <div style={{ position: 'relative', marginBottom: '16px' }}>
            <input
              type="search"
              id="card-balance-lead-search"
              className="admin-input"
              placeholder="Search name, email, phone or ID..."
              autoComplete="off"
              value={cardLeadSearch}
              onChange={(e) => {
                setCardLeadSearch(e.target.value);
                if (selectedCardLead && e.target.value !== selectedCardLead.name) {
                  setSelectedCardLead(null);
                }
              }}
            />
            {shouldShowCardResults && (
              <div style={{ position: 'absolute', top: '100%', left: 0, width: '100%', zIndex: 10, background: '#444A55', border: '1px solid #444A55', borderRadius: '6px', maxHeight: '240px', overflowY: 'auto' }}>
                {cardSearchResults.length > 0 ? cardSearchResults.map(lead => (
                  <div
                    key={lead.id}
                    onClick={() => handleCardLeadSelect(lead)}
                    style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #444A55', color: '#848E9C' }}
                    onMouseEnter={(e) => e.target.style.background = '#444A55'}
                    onMouseLeave={(e) => e.target.style.background = 'transparent'}
                  >
                    <div><strong>{lead.name}</strong> <span style={{ opacity: 0.75 }}>({lead.id})</span></div>
                    <div style={{ fontSize: '0.9rem', opacity: 0.8 }}>{lead.email}{lead.phone ? ` · ${lead.phone}` : ''}</div>
                  </div>
                )) : (
                  <div style={{ padding: '12px', color: '#8c9cb5' }}>
                    No leads found for "{cardLeadSearch.trim()}"
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        {selectedCardLead && (
          <div style={{ marginBottom: '16px', padding: '16px', background: '#363B44', border: '1px solid #444A55', borderRadius: '10px' }}>
            <div style={{ fontWeight: 600, marginBottom: '10px', color: '#f3ba2f' }}>Issued cards for {selectedCardLead.name}</div>
            {selectedCardLeadCards.length > 0 ? (
              <div style={{ display: 'grid', gap: '10px' }}>
                {selectedCardLeadCards.map(card => (
                  <div key={card.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: '#363B44', border: '1px solid #444A55', borderRadius: '8px' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{card.type} Card</div>
                      <div style={{ fontSize: '0.9rem', color: '#9fb1d1' }}>**** **** **** {card.cardNumber.slice(-4)}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 600 }}>${card.balance.toFixed(2)}</div>
                      <div style={{ fontSize: '0.85rem', color: '#9fb1d1' }}>{card.isFrozen ? 'Frozen' : 'Active'}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: '#8c9cb5' }}>No cards are currently issued to this lead. Issue a card from Card Management first.</div>
            )}
          </div>
        )}
        <fieldset id="card-balance-fieldset" disabled={!selectedCardLead} style={{ opacity: !selectedCardLead ? 0.5 : 1 }}>
          <form id="card-balance-form" onSubmit={handleSetCardBalance}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '16px' }}>
              <div className="admin-form-group">
                <label htmlFor="card-select" className="admin-form-label">🎫 Card</label>
                <select
                  id="card-select"
                  className="admin-input"
                  value={selectedCard}
                  onChange={(e) => setSelectedCard(e.target.value)}
                  disabled={!selectedCardLead || cardData.filter(card => card.userId === selectedCardLead.id).length === 0}
                >
                  {selectedCardLead && cardData.filter(card => card.userId === selectedCardLead.id).map(card => (
                    <option key={card.id} value={card.id}>{card.cardholderName} - **** {card.cardNumber.slice(-4)}</option>
                  ))}
                  {selectedCardLead && cardData.filter(card => card.userId === selectedCardLead.id).length === 0 && (
                    <option value="">No cards for this lead</option>
                  )}
                </select>
              </div>
              <div className="admin-form-group">
                <label htmlFor="card-balance-amount" className="admin-form-label">💵 Balance (USD)</label>
                <input
                  type="number"
                  step="any"
                  id="card-balance-amount"
                  className="admin-input"
                  placeholder="e.g., 1000.00"
                  required
                  value={cardBalanceAmount}
                  onChange={(e) => setCardBalanceAmount(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="aax-btn-primary">Set Card Balance</button>
          </form>
        </fieldset>
      </div>
    </div>
  );
};

export default Balances;