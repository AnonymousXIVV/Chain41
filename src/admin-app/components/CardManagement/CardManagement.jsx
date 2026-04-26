import React, { useState, useEffect, useContext, useCallback } from 'react';
import { DataContext, NotificationContext } from '../../App';
import { createCard, updateCard, searchLeads } from '../../data/mockData';
import Modal from '../Modal/Modal';



const CardManagement = () => {
  const { users, cardData, setCardData, cardRequestsData, setCardRequestsData, displaySettings, setDisplaySettings, logAdminAction } = useContext(DataContext);
  const showNotification = useContext(NotificationContext);

  console.log('CardManagement render, users length:', users.length, 'users:', users.slice(0,3));

  // Direct Card Assignment State
  const [assignDirectUserSearch, setAssignDirectUserSearch] = useState('');
  const [assignDirectSearchResults, setAssignDirectSearchResults] = useState([]);
  const [selectedAssignDirectUser, setSelectedAssignDirectUser] = useState(null);
  const [cardholderName, setCardholderName] = useState('');
  const [cardNetwork, setCardNetwork] = useState('visa');
  const [cardNumber, setCardNumber] = useState('4');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardType, setCardType] = useState('platinum');

  // Card Requests State
  const [cardRequestUserSearch, setCardRequestUserSearch] = useState('');
  const [cardRequestTypeFilter, setCardRequestTypeFilter] = useState('all');
  const [cardRequestStatusFilter, setCardRequestStatusFilter] = useState('all');

  // Manage Cards State
  const [manageCardsUserSearch, setManageCardsUserSearch] = useState('');
  const [manageCardsTypeFilter, setManageCardsTypeFilter] = useState('all');
  const [manageCardsStatusFilter, setManageCardsStatusFilter] = useState('all');
  const [manageCardsClientFilter, setManageCardsClientFilter] = useState('all');

  // Display Settings State
  const [displaySettingsClientSearch, setDisplaySettingsClientSearch] = useState('');
  const [displaySettingsSearchResults, setDisplaySettingsSearchResults] = useState([]);
  const [selectedClientForDisplay, setSelectedClientForDisplay] = useState(null);

  // Modals State
  const [isAssignCardModalOpen, setIsAssignCardModalOpen] = useState(false);
  const [isSetPinModalOpen, setIsSetPinModalOpen] = useState(false);
  const [isSetCardLimitsModalOpen, setIsSetCardLimitsModalOpen] = useState(false);
  const [selectedCardForModal, setSelectedCardForModal] = useState(null);
  const [selectedRequestForModal, setSelectedRequestForModal] = useState(null);

  const cardNetworkPrefix = (network) => (network === 'mastercard' ? '5' : '4');
  const sanitizeCardNumber = (value) => value.replace(/\D/g, '').slice(0, 16);
  const normalizeExpiry = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  };
  const isExpiryValid = (value) => {
    const match = value.match(/^(\d{2})\/(\d{2})$/);
    if (!match) return false;
    const month = parseInt(match[1], 10);
    return month >= 1 && month <= 12;
  };
  const isExpiryPassed = (value) => {
    if (!isExpiryValid(value)) return false;
    const [month, year] = value.split('/').map(Number);
    const fullYear = 2000 + year;
    const expiryDate = new Date(fullYear, month, 0, 23, 59, 59, 999);
    return expiryDate < new Date();
  };
  const getCardStatus = (card) => {
    if (isExpiryPassed(card.expiry)) return 'expired';
    if (card.isFrozen) return 'frozen';
    return card.status || 'active';
  };

  const handleCardNetworkChange = (network) => {
    setCardNetwork(network);
    const prefix = cardNetworkPrefix(network);
    setCardNumber((prev) => {
      const cleaned = sanitizeCardNumber(prev);
      if (cleaned.length === 0) return prefix;
      return cleaned.startsWith(prefix) ? cleaned : `${prefix}${cleaned.slice(1)}`;
    });
  };

  const getClientDisplaySettings = (clientId) => {
    return displaySettings[clientId] || {
      enableStackedView: false,
      stackedCardCount: 'all',
      lockCardRequests: false,
      lockReason: 'kyc',
      customLockMessage: '',
    };
  };

  const updateClientDisplaySettings = (clientId, newSettings) => {
    setDisplaySettings(prev => ({
      ...prev,
      [clientId]: { ...getClientDisplaySettings(clientId), ...newSettings }
    }));
    logAdminAction('Admin', 'Update Display Settings', `Updated display settings for client ID ${clientId}`);
  };

  useEffect(() => {
    const query = displaySettingsClientSearch.trim().toLowerCase();
    if (query.length > 0) {
      setDisplaySettingsSearchResults(users.filter(user =>
        user.name?.toLowerCase().includes(query) ||
        user.email?.toLowerCase().includes(query) ||
        user.id?.toLowerCase().includes(query) ||
        user.phone?.toLowerCase().includes(query)
      ));
    } else {
      setDisplaySettingsSearchResults([]);
    }
  }, [displaySettingsClientSearch, users]);

  useEffect(() => {
    if (selectedAssignDirectUser && !cardholderName) {
      setCardholderName(selectedAssignDirectUser.name);
    }
  }, [selectedAssignDirectUser, cardholderName]);

  const localAssignDirectUserSearch = useCallback((query) => {
    const lowerQuery = query.toLowerCase();
    return users.filter(user =>
      user.name?.toLowerCase().includes(lowerQuery) ||
      user.email?.toLowerCase().includes(lowerQuery) ||
      user.id?.toLowerCase().includes(lowerQuery) ||
      user.phone?.toLowerCase().includes(lowerQuery)
    );
  }, [users]);

  useEffect(() => {
    const query = assignDirectUserSearch.trim();
    if (query.length < 2) {
      setAssignDirectSearchResults([]);
      return;
    }

    const timeoutId = setTimeout(async () => {
      const fallbackResults = localAssignDirectUserSearch(query);
      try {
        const results = await searchLeads(query);
        setAssignDirectSearchResults(results.length > 0 ? results : fallbackResults);
      } catch (error) {
        console.error('Error searching leads:', error);
        setAssignDirectSearchResults(fallbackResults);
      }
    }, 300); // 300ms debounce

    return () => clearTimeout(timeoutId);
  }, [assignDirectUserSearch, localAssignDirectUserSearch]);

  const shouldShowAssignDirectResults = assignDirectUserSearch.trim().length > 0 && (!selectedAssignDirectUser || assignDirectUserSearch !== selectedAssignDirectUser.name);

  const existingCardTypesForSelectedUser = selectedAssignDirectUser
    ? cardData.filter(c => c.userId === selectedAssignDirectUser.id).map(c => c.type)
    : [];

  const handleAssignDirectUserSelect = (user) => {
    setSelectedAssignDirectUser(user);
    setAssignDirectUserSearch(user.name);
    setAssignDirectSearchResults([]);
    setCardholderName(user.name);
  };

  const handleDisplaySettingsClientSelect = (user) => {
    setSelectedClientForDisplay(user);
    setDisplaySettingsClientSearch(user.name);
    setDisplaySettingsSearchResults([]);
  };

  const handleDirectAssignCardSubmit = (e) => {
    e.preventDefault();
    if (!selectedAssignDirectUser) {
      showNotification('Please select a client first.', 'error');
      return;
    }

    if (existingCardTypesForSelectedUser.includes(cardType)) {
      showNotification(`Client already has a ${cardType} card. Please choose a different card type.`, 'error');
      return;
    }

    const cleanedNumber = sanitizeCardNumber(cardNumber);
    const requiredPrefix = cardNetworkPrefix(cardNetwork);
    if (cleanedNumber.length !== 16 || !cleanedNumber.startsWith(requiredPrefix)) {
      showNotification(`Card number must be 16 digits and start with ${requiredPrefix} for ${cardNetwork}.`, 'error');
      return;
    }

    if (!isExpiryValid(expiry)) {
      showNotification('Expiry date must use MM/YY and be a valid month.', 'error');
      return;
    }

    if (isExpiryPassed(expiry)) {
      showNotification('Expiry date has already passed. Please enter a current expiry.', 'error');
      return;
    }

    const cardPayload = {
      userId: selectedAssignDirectUser.id,
      cardholderName: cardholderName,
      cardNumber: cleanedNumber,
      expiry: expiry,
      cvv: cvv,
      type: cardType,
      balance: 0,
      status: 'active',
      isFrozen: false,
      physicalCardStatus: cardNetwork,
      limits: { daily: 1000, monthly: 5000, contactless: 100 },
    };

    const localCardWithId = { ...cardPayload, id: `card-${Date.now()}` };
    createCard(cardPayload)
      .then((createdCard) => {
        setCardData(prevCardData => [...prevCardData, { ...cardPayload, ...createdCard }]);
        logAdminAction('Admin', 'Direct Assign Card', `Assigned new card to client ID ${(createdCard || cardPayload).userId}`);
      })
      .catch((error) => {
        console.warn('[CardManagement] createCard API failed, using local state:', error);
        setCardData(prevCardData => [...prevCardData, localCardWithId]);
        logAdminAction('Admin', 'Direct Assign Card (local)', `Assigned new card to client ID ${cardPayload.userId}`);
      })
      .finally(() => {
        showNotification('New card has been directly assigned.', 'success');
        setCardholderName('');
        setCardNumber(cardNetworkPrefix(cardNetwork));
        setExpiry('');
        setCvv('');
        setCardType('platinum');
        setSelectedAssignDirectUser(null);
        setAssignDirectUserSearch('');
      });
  };

  const filteredCardRequests = cardRequestsData
    .filter(req => {
      const user = users.find(u => u.id === req.userId);
      const query = cardRequestUserSearch.trim().toLowerCase();
      const userNameMatch = query === '' || (user && (
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.id.toLowerCase().includes(query) ||
        user.phone?.toLowerCase().includes(query)
      ));
      const typeMatch = cardRequestTypeFilter === 'all' || req.cardType === cardRequestTypeFilter;
      const statusMatch = cardRequestStatusFilter === 'all' || req.status === cardRequestStatusFilter;
      return userNameMatch && typeMatch && statusMatch;
    });

  const handleCardRequestAction = (requestId, action) => {
    const request = cardRequestsData.find(r => r.id === requestId);
    if (!request) return;

    if (action === 'accept') {
      setSelectedRequestForModal(request);
      setIsAssignCardModalOpen(true);
    } else if (action === 'decline') {
      setCardRequestsData(prevRequests => prevRequests.map(r =>
        r.id === requestId ? { ...r, status: 'declined' } : r
      ));
      logAdminAction('Admin', 'Decline Card Request', `Declined card request for client ID ${request.userId}`);
      showNotification('Card request declined.', 'success');
    }
  };

  const handleAssignCardSubmit = (assignedCard) => {
    const isExisting = cardData.some((c) => c.id === assignedCard.id);
    const payload = {
      userId: assignedCard.userId,
      cardholderName: assignedCard.cardholderName,
      cardNumber: assignedCard.cardNumber,
      expiry: assignedCard.expiry,
      cvv: assignedCard.cvv,
      type: assignedCard.type,
      balance: assignedCard.balance,
      status: assignedCard.status,
      isFrozen: assignedCard.isFrozen,
      physicalCardStatus: assignedCard.physicalCardStatus || assignedCard.cardNetwork || 'virtual',
      limits: assignedCard.limits,
    };

    const action = isExisting
      ? updateCard(assignedCard.id, payload)
      : createCard(payload);

    const applyCard = (persistedCard) => {
      const finalCard = persistedCard || { ...assignedCard, id: assignedCard.id || `card-${Date.now()}` };
      setCardData(prevCardData => {
        const existingCardIndex = prevCardData.findIndex(c => c.id === finalCard.id);
        if (existingCardIndex > -1) {
          return prevCardData.map(c => c.id === finalCard.id ? { ...c, ...finalCard } : c);
        }
        return [...prevCardData, { ...assignedCard, ...finalCard }];
      });
      if (selectedRequestForModal) {
        setCardRequestsData(prevRequests => prevRequests.map(r =>
          r.id === selectedRequestForModal.id ? { ...r, status: 'approved' } : r
        ));
        setSelectedRequestForModal(null);
      }
      logAdminAction('Admin', 'Assign Card', `Assigned/Updated card for client ${finalCard.userId}`);
      showNotification('Card assigned/updated successfully.', 'success');
      setIsAssignCardModalOpen(false);
    };

    action
      .then((persistedCard) => applyCard(persistedCard))
      .catch(() => applyCard(null));
  };

  const filteredManagedCards = cardData
    .filter(card => {
      const user = users.find(u => u.id === card.userId);
      const searchCorpus = `${user ? user.name : ''} ${user ? user.email : ''} ${user ? user.id : ''} ${user ? user.phone : ''} ${card.cardNumber}`.toLowerCase();
      const userMatch = manageCardsUserSearch === '' || searchCorpus.includes(manageCardsUserSearch.toLowerCase());
      const typeMatch = manageCardsTypeFilter === 'all' || card.type === manageCardsTypeFilter;
      const cardStatus = card.isFrozen ? 'frozen' : 'active';
      const statusMatch = manageCardsStatusFilter === 'all' || cardStatus === manageCardsStatusFilter;
      const clientMatch = manageCardsClientFilter === 'all' || card.userId === manageCardsClientFilter;
      return userMatch && typeMatch && statusMatch && clientMatch;
    });

  // Get unique clients who have cards
  const clientsWithCards = [...new Set(cardData.map(card => card.userId))].map(userId => {
    const user = users.find(u => u.id === userId);
    return user ? { id: user.id, name: user.name } : null;
  }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));

  // Get card type summary
  const cardTypeSummary = cardData.reduce((acc, card) => {
    const user = users.find(u => u.id === card.userId);
    if (user) {
      if (!acc[card.type]) {
        acc[card.type] = { count: 0, clients: new Set() };
      }
      acc[card.type].count++;
      acc[card.type].clients.add(user.name);
    }
    return acc;
  }, {});

  // Convert to array for display
  const cardTypeSummaryArray = Object.entries(cardTypeSummary).map(([type, data]) => ({
    type,
    count: data.count,
    uniqueClients: data.clients.size
  }));

  const handleManageCardAction = (cardId, action) => {
    const card = cardData.find(c => c.id === cardId);
    if (!card) return;

    setSelectedCardForModal(card);

    switch (action) {
      case 'edit':
        setIsAssignCardModalOpen(true);
        break;
      case 'set-pin':
        setIsSetPinModalOpen(true);
        break;
      case 'freeze':
      case 'unfreeze':
        const updatedFrozenStatus = !card.isFrozen;
        const applyFreeze = () => {
          setCardData(prevCardData => prevCardData.map(c =>
            c.id === cardId ? { ...c, isFrozen: updatedFrozenStatus } : c
          ));
          logAdminAction('Admin', action === 'freeze' ? 'Freeze Card' : 'Unfreeze Card', `Card **** ${card.cardNumber.slice(-4)}`);
          showNotification(`Card ${action === 'freeze' ? 'frozen' : 'unfrozen'}.`, 'success');
        };
        updateCard(cardId, { isFrozen: updatedFrozenStatus })
          .then(applyFreeze)
          .catch(applyFreeze);
        break;
      case 'limits':
        setIsSetCardLimitsModalOpen(true);
        break;
      default:
        break;
    }
  };

  const handleSetPinSubmit = (cardId, newPin) => {
    setCardData(prevCardData => prevCardData.map(c =>
      c.id === cardId ? { ...c, pin: newPin } : c
    ));
    const card = cardData.find(c => c.id === cardId);
    logAdminAction('Admin', 'Set Card PIN', `Set PIN for card **** ${card.cardNumber.slice(-4)}`);
    showNotification('Card PIN updated successfully.', 'success');
    setIsSetPinModalOpen(false);
  };

  const handleSetCardLimitsSubmit = (cardId, limits) => {
    const card = cardData.find(c => c.id === cardId);
    const applyLimits = () => {
      setCardData(prevCardData => prevCardData.map(c =>
        c.id === cardId ? { ...c, limits } : c
      ));
      if (card) logAdminAction('Admin', 'Set Card Limits', `Set limits for card **** ${card.cardNumber.slice(-4)}`);
      showNotification('Card limits updated.', 'success');
      setIsSetCardLimitsModalOpen(false);
    };
    updateCard(cardId, { limits }).then(applyLimits).catch(applyLimits);
  };

  return (
    <div id="cards-section" className="aax-admin-section">
      {/* Direct Card Assignment */}
      <div className="mb-8">
        <h3 className="aax-admin-section-header">Direct Card Assignment</h3>
        <form id="direct-assign-card-form" onSubmit={handleDirectAssignCardSubmit}>
          <div className="aax-form-group">
            <label htmlFor="assign-direct-user-search" className="aax-form-label">Client</label>
            <div style={{ position: 'relative', marginBottom: '16px' }}>
              <input
                type="search"
                id="assign-direct-user-search"
                className="aax-form-input"
                placeholder="Start typing to search for a client..."
                autoComplete="off"
                required
                value={assignDirectUserSearch}
                onChange={(e) => {
                  setAssignDirectUserSearch(e.target.value);
                  if (selectedAssignDirectUser) {
                    setSelectedAssignDirectUser(null);
                  }
                }}
              />
              {shouldShowAssignDirectResults && (
                <div style={{ position: 'absolute', top: '100%', left: 0, width: '100%', zIndex: 10, background: '#444A55', border: '1px solid #444A55', borderRadius: '6px', maxHeight: '240px', overflowY: 'auto' }}>
                  {assignDirectSearchResults.length > 0 ? assignDirectSearchResults.map(user => (
                    <div
                      key={user.id}
                      onClick={() => handleAssignDirectUserSelect(user)}
                      style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #444A55', color: '#848E9C' }}
                      onMouseEnter={(e) => e.target.style.background = '#444A55'}
                      onMouseLeave={(e) => e.target.style.background = 'transparent'}
                    >
                      {user.name} ({user.email}){user.phone ? ` · ${user.phone}` : ''}{user.id ? ` · ${user.id}` : ''}
                    </div>
                  )) : (
                    <div style={{ padding: '12px', color: '#8c9cb5' }}>
                      No leads found for "{assignDirectUserSearch.trim()}"
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          <fieldset id="direct-assign-card-fieldset" disabled={!selectedAssignDirectUser}>
            {selectedAssignDirectUser && (
              <div className="aax-form-group" style={{ background: '#363B44', border: '1px solid #444A55', borderRadius: '10px', padding: '14px', marginBottom: '16px' }}>
                <div style={{ fontSize: '0.95rem', marginBottom: '10px', color: '#f3ba2f' }}>Existing cards for {selectedAssignDirectUser.name}</div>
                {cardData.filter(card => card.userId === selectedAssignDirectUser.id).length > 0 ? (
                  <div className="grid gap-3">
                    {cardData.filter(card => card.userId === selectedAssignDirectUser.id).map(card => (
                      <div key={card.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#363B44', borderRadius: '8px', border: '1px solid #444A55' }}>
                        <div>
                          <div style={{ fontWeight: 600 }}>{card.type} Card</div>
                          <div style={{ fontSize: '0.9rem', color: '#9fb1d1' }}>**** **** **** {card.cardNumber.slice(-4)}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 600 }}>${card.balance.toFixed(2)}</div>
                          <div style={{ fontSize: '0.85rem', color: '#9fb1d1' }}>{getCardStatus(card) === 'expired' ? 'Expired' : (card.isFrozen ? 'Frozen' : 'Active')}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ color: '#8c9cb5' }}>No cards issued to this client yet. You can issue a new card below.</div>
                )}
              </div>
            )}
            <div className="aax-form-row">
              <div className="aax-form-group">
                <label htmlFor="assign-direct-name" className="aax-form-label">Cardholder Name</label>
                <input type="text" id="assign-direct-name" className="aax-form-input" placeholder="e.g., John Doe" required value={cardholderName} onChange={(e) => setCardholderName(e.target.value)} />
              </div>
            </div>
            <div className="aax-form-row">
              <div className="aax-form-group">
                <label htmlFor="assign-direct-network" className="aax-form-label">Card Network</label>
                <select id="assign-direct-network" className="aax-form-select" value={cardNetwork} onChange={(e) => handleCardNetworkChange(e.target.value)}>
                  <option value="visa">Visa (4)</option>
                  <option value="mastercard">Mastercard (5)</option>
                </select>
              </div>
            </div>
            <div className="aax-form-group">
              <label htmlFor="assign-direct-number" className="aax-form-label">Card Number</label>
              <input type="text" id="assign-direct-number" className="aax-form-input" placeholder="Starts with 4 for Visa, 5 for Mastercard" required maxLength="16" value={cardNumber} onChange={(e) => setCardNumber(sanitizeCardNumber(e.target.value))} />
            </div>
            <div className="aax-form-row">
              <div className="aax-form-group">
                <label htmlFor="assign-direct-expiry" className="aax-form-label">Expiry Date (MM/YY)</label>
                <input type="text" id="assign-direct-expiry" className="aax-form-input" placeholder="MM/YY" required value={expiry} onChange={(e) => setExpiry(normalizeExpiry(e.target.value))} />
                {!isExpiryValid(expiry) && expiry.length > 0 && <div style={{ color: '#ff6464', marginTop: '6px', fontSize: '0.85rem' }}>Must be valid MM/YY</div>}
              </div>
              <div className="aax-form-group">
                <label htmlFor="assign-direct-cvv" className="aax-form-label">CVV</label>
                <input type="text" id="assign-direct-cvv" className="aax-form-input" placeholder="123" required maxLength="3" value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 3))} />
              </div>
              <div className="aax-form-group">
                <label htmlFor="assign-direct-type" className="aax-form-label">Card Type</label>
                <select id="assign-direct-type" className="aax-form-select" required value={cardType} onChange={(e) => setCardType(e.target.value)}>
                  <option value="platinum" disabled={selectedAssignDirectUser && existingCardTypesForSelectedUser.includes('platinum')}>Platinum</option>
                  <option value="gold" disabled={selectedAssignDirectUser && existingCardTypesForSelectedUser.includes('gold')}>Gold</option>
                  <option value="premium" disabled={selectedAssignDirectUser && existingCardTypesForSelectedUser.includes('premium')}>Premium</option>
                </select>
              </div>
            </div>
            {selectedAssignDirectUser && existingCardTypesForSelectedUser.includes(cardType) && (
              <div style={{ color: '#ff6464', marginBottom: '16px', fontSize: '0.95rem' }}>
                This client already has a {cardType} card. Choose another type or edit the existing card.
              </div>
            )}
            <button type="submit" className="aax-btn-submit-card">Assign Card</button>
          </fieldset>
        </form>
      </div>

      {/* Card Requests Table */}
      <div className="mb-8">
        <div className="flex justify-between items-center aax-mb-4 flex-wrap gap-4">
          <h3 className="aax-admin-section-header mb-0">Card Requests</h3>
          <div className="flex items-center gap-2">
            <input type="search" id="card-request-user-search" className="aax-form-input !w-auto" placeholder="Search by client..." value={cardRequestUserSearch} onChange={e => setCardRequestUserSearch(e.target.value)} />
            <select id="card-request-type-filter" className="aax-form-select !w-auto" value={cardRequestTypeFilter} onChange={e => setCardRequestTypeFilter(e.target.value)}>
              <option value="all">All Types</option>
              <option value="platinum">Platinum</option>
              <option value="gold">Gold</option>
              <option value="premium">Premium</option>
            </select>
            <select id="card-request-status-filter" className="aax-form-select !w-auto" value={cardRequestStatusFilter} onChange={e => setCardRequestStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="declined">Declined</option>
            </select>
          </div>
        </div>
        <div className="aax-admin-table-container">
          <table className="aax-admin-table">
            <thead><tr><th>Client</th><th>Card Type</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody id="card-requests-tbody">
              {filteredCardRequests.map(req => {
                const user = users.find(u => u.id === req.userId);
                return (
                  <tr key={req.id}>
                    <td>{user ? user.name : 'Unknown Client'}</td>
                    <td>{req.cardType}</td>
                    <td>{req.status}</td>
                    <td>
                      {req.status === 'pending' ? (
                        <>
                          <button className="aax-btn-small btn-accept" onClick={() => handleCardRequestAction(req.id, 'accept')}>Accept</button>
                          <button className="aax-btn-small aax-btn-delete" onClick={() => handleCardRequestAction(req.id, 'decline')}>Decline</button>
                        </>
                      ) : (
                        'Handled'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Display Settings */}
      <div className="mb-8">
        <h3 className="aax-admin-section-header">Display Settings</h3>
        <div className="aax-form-group">
          <label htmlFor="display-settings-client-search" className="aax-form-label">Select Client for Display Settings</label>
          <div className="relative">
            <input
              type="search"
              id="display-settings-client-search"
              className="aax-form-input"
              placeholder="Start typing to search for a client..."
              autoComplete="off"
              required
              value={displaySettingsClientSearch}
              onChange={(e) => setDisplaySettingsClientSearch(e.target.value)}
            />
            {displaySettingsSearchResults.length > 0 && displaySettingsClientSearch.trim().length > 0 && (
              <div className="absolute z-10 w-full bg-gray-800 border border-gray-700 rounded-md mt-1 max-h-60 overflow-y-auto">
                {displaySettingsSearchResults.map(user => (
                  <div
                    key={user.id}
                    className="user-search-result-item"
                    onClick={() => handleDisplaySettingsClientSelect(user)}
                  >
                    {user.name} ({user.email}){user.phone ? ` · ${user.phone}` : ''}{user.id ? ` · ${user.id}` : ''}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        {selectedClientForDisplay && (
          <>
            <div className="aax-form-group" style={{ background: '#363B44', border: '1px solid #444A55', borderRadius: '10px', padding: '14px', marginBottom: '16px' }}>
              <div style={{ fontSize: '0.95rem', marginBottom: '10px', color: '#f3ba2f' }}>Managing display settings for {selectedClientForDisplay.name}</div>
              <div style={{ fontSize: '0.85rem', color: '#9fb1d1' }}>These settings control how cards are displayed in the client's view.</div>
            </div>
            <div className="aax-form-group">
              <div className="toggle-switch-container">
                <label className="aax-form-label mb-0">Enable Stacked View</label>
                <label className={`aax-toggle-switch ${getClientDisplaySettings(selectedClientForDisplay.id).enableStackedView ? 'aax-active' : ''}`} onClick={() => updateClientDisplaySettings(selectedClientForDisplay.id, { enableStackedView: !getClientDisplaySettings(selectedClientForDisplay.id).enableStackedView })}>
                </label>
              </div>
            </div>
            {getClientDisplaySettings(selectedClientForDisplay.id).enableStackedView && (
              <div className="aax-form-group" id="stacked-view-options">
                <label htmlFor="stacked-card-count" className="aax-form-label">Number of Cards in Stack</label>
                <select
                  id="stacked-card-count"
                  className="aax-form-select"
                  value={getClientDisplaySettings(selectedClientForDisplay.id).stackedCardCount}
                  onChange={(e) => updateClientDisplaySettings(selectedClientForDisplay.id, { stackedCardCount: e.target.value })}
                >
                  <option value="all">All</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                </select>
                {getClientDisplaySettings(selectedClientForDisplay.id).stackedCardCount !== 'all' && (
                  <div id="stacked-card-selector-group" className="mt-4">
                    <label className="aax-form-label">Select Cards for Stack</label>
                    <div id="stacked-card-checkboxes">
                      {cardData.filter(card => card.userId === selectedClientForDisplay.id).length > 0 ? (
                        cardData.filter(card => card.userId === selectedClientForDisplay.id).map(card => (
                          <div key={card.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                            <input type="checkbox" id={`stack-card-${card.id}`} />
                            <label htmlFor={`stack-card-${card.id}`} style={{ fontSize: '0.9rem' }}>
                              **** **** **** {card.cardNumber.slice(-4)} ({card.type})
                            </label>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-text-secondary">No cards available for this client.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
            <hr className="border-gray-700 my-4" />
            <div className="aax-form-group">
              <div className="toggle-switch-container">
                <label className="aax-form-label mb-0">Lock Card Requests</label>
                <label className={`aax-toggle-switch ${getClientDisplaySettings(selectedClientForDisplay.id).lockCardRequests ? 'aax-active' : ''}`} onClick={() => updateClientDisplaySettings(selectedClientForDisplay.id, { lockCardRequests: !getClientDisplaySettings(selectedClientForDisplay.id).lockCardRequests })}>
                </label>
              </div>
            </div>
            {getClientDisplaySettings(selectedClientForDisplay.id).lockCardRequests && (
              <div className="aax-form-group" id="lock-reason-group">
                <label htmlFor="lock-reason-select" className="aax-form-label">Reason for Locking Card Requests</label>
                <select
                  id="lock-reason-select"
                  className="aax-form-select"
                  value={getClientDisplaySettings(selectedClientForDisplay.id).lockReason}
                  onChange={(e) => updateClientDisplaySettings(selectedClientForDisplay.id, { lockReason: e.target.value })}
                >
                  <option value="kyc">Complete KYC first</option>
                  <option value="submitted">Card Request already submitted</option>
                  <option value="blocked">Blocked or restricted from applying</option>
                  <option value="review">Account under review</option>
                  <option value="custom">Custom message</option>
                </select>
              </div>
            )}
            {getClientDisplaySettings(selectedClientForDisplay.id).lockCardRequests && getClientDisplaySettings(selectedClientForDisplay.id).lockReason === 'custom' && (
              <div className="aax-form-group" id="custom-lock-message-group">
                <label htmlFor="custom-lock-message" className="aax-form-label">Custom Message</label>
                <textarea
                  id="custom-lock-message"
                  className="aax-form-textarea"
                  rows="3"
                  placeholder="Enter custom message for users..."
                  value={getClientDisplaySettings(selectedClientForDisplay.id).customLockMessage}
                  onChange={(e) => updateClientDisplaySettings(selectedClientForDisplay.id, { customLockMessage: e.target.value })}
                ></textarea>
              </div>
            )}
          </>
        )}
      </div>

      {/* Manage All Cards Table */}
      <div>
        <div className="flex justify-between items-center aax-mb-4 flex-wrap gap-4">
          <h3 className="aax-admin-section-header mb-0">Manage Cards</h3>
          <div className="flex items-center gap-2">
            <input type="search" id="manage-cards-user-search" className="aax-form-input !w-auto" placeholder="Search by client or card..." value={manageCardsUserSearch} onChange={e => setManageCardsUserSearch(e.target.value)} />
            <select id="manage-cards-client-filter" className="aax-form-select !w-auto" value={manageCardsClientFilter} onChange={e => setManageCardsClientFilter(e.target.value)}>
              <option value="all">All Clients</option>
              {clientsWithCards.map(client => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </select>
            <select id="manage-cards-type-filter" className="aax-form-select !w-auto" value={manageCardsTypeFilter} onChange={e => setManageCardsTypeFilter(e.target.value)}>
              <option value="all">All Types</option>
              <option value="platinum">Platinum</option>
              <option value="gold">Gold</option>
              <option value="premium">Premium</option>
            </select>
            <select id="manage-cards-status-filter" className="aax-form-select !w-auto" value={manageCardsStatusFilter} onChange={e => setManageCardsStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="frozen">Frozen</option>
            </select>
          </div>
        </div>

        {/* Card Type Summary */}
        <div className="aax-mb-4 p-4 bg-gray-800 rounded-lg border border-gray-700">
          <h4 className="text-sm font-semibold text-gray-300 mb-3">Card Distribution Summary</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {cardTypeSummaryArray.map(({ type, count, uniqueClients }) => (
              <div key={type} className="bg-gray-700 p-3 rounded border border-gray-600">
                <div className="text-lg font-bold text-yellow-400 capitalize">{type}</div>
                <div className="text-sm text-gray-300">
                  {count} card{count !== 1 ? 's' : ''} • {uniqueClients} client{uniqueClients !== 1 ? 's' : ''}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="aax-admin-table-container">
          <table className="aax-admin-table">
            <thead><tr><th>Client</th><th>Card Number</th><th>PIN</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody id="card-management-tbody">
              {filteredManagedCards.map(card => {
                const user = users.find(u => u.id === card.userId);
                return (
                  <tr key={card.id}>
                    <td>{user ? user.name : 'Unassigned'}</td>
                    <td>**** **** **** {card.cardNumber.slice(-4)}</td>
                    <td>{card.pin}</td>
                    <td>{card.type}</td>
                    <td className={`status-${card.isFrozen ? 'frozen' : 'aax-active'}`}>{card.isFrozen ? 'Frozen' : 'Active'}</td>
                    <td>
                      <button className="aax-btn-small btn-edit" onClick={() => handleManageCardAction(card.id, 'edit')}>Edit</button>
                      <button className="aax-btn-small btn-pin" onClick={() => handleManageCardAction(card.id, 'set-pin')}>Set PIN</button>
                      <button className="aax-btn-small aax-btn-freeze" onClick={() => handleManageCardAction(card.id, card.isFrozen ? 'unfreeze' : 'freeze')}>{card.isFrozen ? 'Unfreeze' : 'Freeze'}</button>
                      <button className="aax-btn-small aax-btn-delete" onClick={() => handleManageCardAction(card.id, 'limits')}>Limits</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      {isAssignCardModalOpen && (
        <AssignCardModal
          isOpen={isAssignCardModalOpen}
          onClose={() => setIsAssignCardModalOpen(false)}
          card={selectedCardForModal}
          request={selectedRequestForModal}
          onAssignCard={handleAssignCardSubmit}
        />
      )}
      {isSetPinModalOpen && selectedCardForModal && (
        <SetPinModal
          isOpen={isSetPinModalOpen}
          onClose={() => setIsSetPinModalOpen(false)}
          card={selectedCardForModal}
          onSetPin={handleSetPinSubmit}
        />
      )}
      {isSetCardLimitsModalOpen && selectedCardForModal && (
        <SetCardLimitsModal
          isOpen={isSetCardLimitsModalOpen}
          onClose={() => setIsSetCardLimitsModalOpen(false)}
          card={selectedCardForModal}
          onSetLimits={handleSetCardLimitsSubmit}
        />
      )}
    </div>
  );
};

// AssignCardModal Component
const AssignCardModal = ({ isOpen, onClose, card, request, onAssignCard }) => {
  const { users, cardData } = useContext(DataContext);
  const showNotification = useContext(NotificationContext);
  const [selectedUser, setSelectedUser] = useState(card ? card.userId : (request ? request.userId : ''));
  const [cardType, setCardType] = useState(card ? card.type : (request ? request.cardType : 'platinum'));
  const [cardNetwork, setCardNetwork] = useState(card ? card.cardNetwork || 'visa' : 'visa');
  const [cardNumber, setCardNumber] = useState(card ? card.cardNumber : '4');
  const [cardholderName, setCardholderName] = useState(card ? card.cardholderName : '');
  const [expiry, setExpiry] = useState(card ? card.expiry : '');
  const [cvv, setCvv] = useState(card ? card.cvv : '');

  const cardNetworkPrefix = (network) => (network === 'mastercard' ? '5' : '4');
  const sanitizeCardNumber = (value) => value.replace(/\D/g, '').slice(0, 16);
  const normalizeExpiry = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  };
  const isExpiryValid = (value) => {
    const match = value.match(/^(\d{2})\/(\d{2})$/);
    if (!match) return false;
    const month = parseInt(match[1], 10);
    return month >= 1 && month <= 12;
  };
  const isExpiryPassed = (value) => {
    const match = value.match(/^(\d{2})\/(\d{2})$/);
    if (!match) return false;
    const [month, year] = match.slice(1).map(Number);
    const fullYear = 2000 + year;
    const expiryDate = new Date(fullYear, month, 0, 23, 59, 59, 999);
    return expiryDate < new Date();
  };

  const handleModalCardNetworkChange = (network) => {
    setCardNetwork(network);
    const prefix = cardNetworkPrefix(network);
    setCardNumber((prev) => {
      const cleaned = sanitizeCardNumber(prev);
      if (cleaned.length === 0) return prefix;
      return cleaned.startsWith(prefix) ? cleaned : `${prefix}${cleaned.slice(1)}`;
    });
  };

  const existingCardTypesForSelectedUser = selectedUser
    ? cardData.filter(c => c.userId === selectedUser && c.id !== (card ? card.id : '')).map(c => c.type)
    : [];
  const isDuplicateCardType = existingCardTypesForSelectedUser.includes(cardType);

  useEffect(() => {
    if (card) {
      setSelectedUser(card.userId);
      setCardType(card.type);
      setCardNetwork(card.cardNetwork || 'visa');
      setCardNumber(card.cardNumber);
      setCardholderName(card.cardholderName);
      setExpiry(card.expiry);
      setCvv(card.cvv);
    } else if (request) {
      setSelectedUser(request.userId);
      setCardType(request.cardType);
      setCardNetwork('visa');
      setCardNumber('4');
      setCardholderName('');
      setExpiry('');
      setCvv('');
    } else {
      setSelectedUser('');
      setCardType('platinum');
      setCardNetwork('visa');
      setCardNumber('4');
      setCardholderName('');
      setExpiry('');
      setCvv('');
    }
  }, [card, request]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedUser) {
      showNotification('Please select a client before assigning a card.', 'error');
      return;
    }

    if (isDuplicateCardType) {
      showNotification(`Client already has a ${cardType} card. Please choose another type.`, 'error');
      return;
    }

    const cleanedNumber = sanitizeCardNumber(cardNumber);
    const requiredPrefix = cardNetworkPrefix(cardNetwork);
    if (cleanedNumber.length !== 16 || !cleanedNumber.startsWith(requiredPrefix)) {
      showNotification(`Card number must be 16 digits and start with ${requiredPrefix} for ${cardNetwork}.`, 'error');
      return;
    }

    if (!isExpiryValid(expiry)) {
      showNotification('Expiry date must use MM/YY and be a valid month.', 'error');
      return;
    }

    if (isExpiryPassed(expiry)) {
      showNotification('Expiry date has already passed. Please enter a current expiry date.', 'error');
      return;
    }

    const assignedCard = {
      id: card ? card.id : `card-${Date.now()}`,
      userId: selectedUser,
      cardholderName: cardholderName,
      cardNetwork: cardNetwork,
      cardNumber: cleanedNumber,
      expiry: expiry,
      cvv: cvv,
      type: cardType,
      balance: card ? card.balance : 0,
      status: card ? (isExpiryPassed(expiry) ? 'expired' : card.status) : 'active',
      pin: card ? card.pin : Math.floor(1000 + Math.random() * 9000).toString(),
      isFrozen: card ? card.isFrozen : false,
      limits: card ? card.limits : { daily: 1000, monthly: 5000, contactless: 100 },
    };
    onAssignCard(assignedCard);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={card ? 'Edit Card' : 'Assign New Card'}>
      <form onSubmit={handleSubmit}>
        <div className="aax-form-group">
          <label htmlFor="assign-card-user" className="aax-form-label">Client</label>
          <select id="assign-card-user" className="aax-form-select" value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)} required>
            <option value="">Select Client</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
        <div className="aax-form-row">
          <div className="aax-form-group">
            <label htmlFor="assign-card-type" className="aax-form-label">Card Type</label>
            <select id="assign-card-type" className="aax-form-select" value={cardType} onChange={(e) => setCardType(e.target.value)} required>
              <option value="platinum" disabled={selectedUser && existingCardTypesForSelectedUser.includes('platinum')}>Platinum</option>
              <option value="gold" disabled={selectedUser && existingCardTypesForSelectedUser.includes('gold')}>Gold</option>
              <option value="premium" disabled={selectedUser && existingCardTypesForSelectedUser.includes('premium')}>Premium</option>
            </select>
          </div>
          <div className="aax-form-group">
            <label htmlFor="assign-card-network" className="aax-form-label">Card Network</label>
            <select id="assign-card-network" className="aax-form-select" value={cardNetwork} onChange={(e) => handleModalCardNetworkChange(e.target.value)}>
              <option value="visa">Visa (4)</option>
              <option value="mastercard">Mastercard (5)</option>
            </select>
          </div>
        </div>
        <div className="aax-form-group">
          <label htmlFor="assign-card-number" className="aax-form-label">Card Number</label>
          <input type="text" id="assign-card-number" className="aax-form-input" placeholder="Starts with 4 for Visa, 5 for Mastercard" required maxLength="16" value={cardNumber} onChange={(e) => setCardNumber(sanitizeCardNumber(e.target.value))} />
        </div>
        <div className="aax-form-row">
          <div className="aax-form-group">
            <label htmlFor="assign-card-expiry" className="aax-form-label">Expiry Date (MM/YY)</label>
            <input type="text" id="assign-card-expiry" className="aax-form-input" placeholder="MM/YY" required value={expiry} onChange={(e) => setExpiry(normalizeExpiry(e.target.value))} />
            {!isExpiryValid(expiry) && expiry.length > 0 && <div style={{ color: '#ff6464', marginTop: '6px', fontSize: '0.85rem' }}>Must be valid MM/YY</div>}
          </div>
          <div className="aax-form-group">
            <label htmlFor="assign-card-cvv" className="aax-form-label">CVV</label>
            <input type="text" id="assign-card-cvv" className="aax-form-input" placeholder="123" required maxLength="3" value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 3))} />
          </div>
        </div>
        {selectedUser && isDuplicateCardType && (
          <div style={{ color: '#ff6464', marginBottom: '16px', fontSize: '0.95rem' }}>
            This client already has a {cardType} card. Choose a different type or edit the existing card.
          </div>
        )}
        <button type="submit" className="aax-btn-submit-card">Save Card</button>
      </form>
    </Modal>
  );
};

// SetPinModal Component
const SetPinModal = ({ isOpen, onClose, card, onSetPin }) => {
  const [newPin, setNewPin] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (card) {
      onSetPin(card.id, newPin);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Set PIN for Card **** ${card ? card.cardNumber.slice(-4) : ''}`}>
      <form onSubmit={handleSubmit}>
        <div className="aax-form-group">
          <label htmlFor="new-pin" className="aax-form-label">New PIN (4 digits)</label>
          <input type="password" id="new-pin" className="aax-form-input" placeholder="••••" required maxLength="4" pattern="\d{4}" value={newPin} onChange={(e) => setNewPin(e.target.value)} />
        </div>
        <button type="submit" className="aax-btn-submit-card">Set PIN</button>
      </form>
    </Modal>
  );
};

// SetCardLimitsModal Component
const SetCardLimitsModal = ({ isOpen, onClose, card, onSetLimits }) => {
  const [dailyLimit, setDailyLimit] = useState(card ? card.limits.daily : 0);
  const [monthlyLimit, setMonthlyLimit] = useState(card ? card.limits.monthly : 0);
  const [contactlessLimit, setContactlessLimit] = useState(card ? card.limits.contactless : 0);

  useEffect(() => {
    if (card) {
      setDailyLimit(card.limits.daily);
      setMonthlyLimit(card.limits.monthly);
      setContactlessLimit(card.limits.contactless);
    }
  }, [card]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (card) {
      onSetLimits(card.id, { daily: dailyLimit, monthly: monthlyLimit, contactless: contactlessLimit });
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Set Card Limits">
      <form onSubmit={handleSubmit}>
        <div className="aax-form-group">
          <label htmlFor="limit-daily" className="aax-form-label">Daily Limit</label>
          <input type="number" id="limit-daily" className="aax-form-input" required value={dailyLimit} onChange={(e) => setDailyLimit(parseFloat(e.target.value))} />
        </div>
        <div className="aax-form-group">
          <label htmlFor="limit-monthly" className="aax-form-label">Monthly Limit</label>
          <input type="number" id="limit-monthly" className="aax-form-input" required value={monthlyLimit} onChange={(e) => setMonthlyLimit(parseFloat(e.target.value))} />
        </div>
        <div className="aax-form-group">
          <label htmlFor="limit-contactless" className="aax-form-label">Contactless Limit</label>
          <input type="number" id="limit-contactless" className="aax-form-input" required value={contactlessLimit} onChange={(e) => setContactlessLimit(parseFloat(e.target.value))} />
        </div>
        <button type="submit" className="aax-btn-submit-card">Save Limits</button>
      </form>
    </Modal>
  );
};

export default CardManagement;
