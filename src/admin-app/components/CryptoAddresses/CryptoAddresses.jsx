import React, { useState, useEffect, useContext } from 'react';
import { DataContext, NotificationContext } from '../../App';
import Modal from '../Modal/Modal';
import { formatAddress, assetLogos } from '../../data/data';
import { QRCodeCanvas } from 'qrcode.react'; // Using qrcode.react for QR code generation
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faUpload, faCopy, faQrcode } from '@fortawesome/free-solid-svg-icons';

// EditAddressModal Component
const EditAddressModal = ({ isOpen, onClose, addressItem, onUpdateAddress }) => {
  const [address1, setAddress1] = useState(addressItem ? addressItem.addresses[0] : '');
  const [address2, setAddress2] = useState(addressItem ? addressItem.addresses[1] : '');
  const [address3, setAddress3] = useState(addressItem ? addressItem.addresses[2] : '');

  useEffect(() => {
    if (addressItem) {
      setAddress1(addressItem.addresses[0] || '');
      setAddress2(addressItem.addresses[1] || '');
      setAddress3(addressItem.addresses[2] || '');
    }
  }, [addressItem]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const updatedAddresses = [address1, address2, address3].filter(Boolean);
    if (updatedAddresses.length === 0) {
      alert('Please enter at least one address.');
      return;
    }
    onUpdateAddress(addressItem.id, addressItem.type, updatedAddresses);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Edit Addresses for ${addressItem ? addressItem.asset : ''}`}>
      <form onSubmit={handleSubmit}>
        <p className="page-subtitle -mt-4 aax-mb-4" id="edit-client-name" style={{ display: addressItem && addressItem.type === 'client' ? 'block' : 'none' }}>
          {addressItem && addressItem.type === 'client' ? addressItem.clientEmail : ''}
        </p>
        <div className="aax-form-group">
          <label className="aax-form-label" htmlFor="edit-address-1">Address 1</label>
          <input type="text" className="aax-form-input" id="edit-address-1" value={address1} onChange={(e) => setAddress1(e.target.value)} required />
        </div>
        <div className="aax-form-group">
          <label className="aax-form-label" htmlFor="edit-address-2">Address 2</label>
          <input type="text" className="aax-form-input" id="edit-address-2" value={address2} onChange={(e) => setAddress2(e.target.value)} />
        </div>
        <div className="aax-form-group">
          <label className="aax-form-label" htmlFor="edit-address-3">Address 3</label>
          <input type="text" className="aax-form-input" id="edit-address-3" value={address3} onChange={(e) => setAddress3(e.target.value)} />
        </div>
        <button type="submit" className="aax-btn-submit-card">Update Addresses</button>
      </form>
    </Modal>
  );
};

// QrCodeModal Component
const QrCodeModal = ({ isOpen, onClose, address }) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Address QR Code">
      <div id="qr-code-container" className="flex justify-center items-center bg-white p-5 rounded-lg">
        {address && (
          <QRCodeCanvas
            value={address}
            size={256}
            level="H"
            fgColor="#000000"
            bgColor="#ffffff"
          />
        )}
      </div>
      <p id="qr-address-text" className="text-secondary text-center mt-4 break-all">{address}</p>
    </Modal>
  );
};

// AuditTrailModal Component — uses real audit log from DataContext
const AuditTrailModal = ({ isOpen, onClose, clientName, cryptoAuditLog }) => {
  const relevantEntries = (cryptoAuditLog || []).filter(entry => {
    const detail = (entry.details || entry.detail || '').toLowerCase();
    const action = (entry.action || '').toLowerCase();
    return detail.includes((clientName || '').toLowerCase()) || action.includes('address');
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Audit Trail for ${clientName}`}>
      <div id="audit-trail-content">
        {relevantEntries.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px', color: '#a3adc0' }}>
            No address-related audit entries found for {clientName}.
          </div>
        ) : (
          relevantEntries.map((entry, idx) => (
            <div className="aax-audit-entry" key={entry.id || idx}>
              <p><strong>{entry.admin || entry.user || 'Admin'}</strong> — {entry.action}: {entry.details || entry.detail}</p>
              <span>{entry.timestamp || entry.date || ''}</span>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
};


// BulkUploadModal Component — CSV bulk upload
const BulkUploadModal = ({ isOpen, onClose, onBulkSave, users, cryptoData }) => {
  const [csvText, setCsvText] = useState('');
  const [parsed, setParsed] = useState([]);
  const [parseError, setParseError] = useState('');

  useEffect(() => { if (!isOpen) { setCsvText(''); setParsed([]); setParseError(''); } }, [isOpen]);

  const handleParse = () => {
    setParseError('');
    setParsed([]);
    const lines = csvText.trim().split('\n').filter(l => l.trim());
    if (lines.length < 2) { setParseError('CSV must have a header row and at least one data row.'); return; }
    const header = lines[0].split(',').map(h => h.trim().toLowerCase());
    const required = ['type', 'asset', 'address1'];
    const missing = required.filter(r => !header.includes(r));
    if (missing.length) { setParseError(`Missing required columns: ${missing.join(', ')}`); return; }
    const rows = lines.slice(1).map((line, i) => {
      const cols = line.split(',').map(c => c.trim());
      const obj = {};
      header.forEach((h, idx) => { obj[h] = cols[idx] || ''; });
      return { ...obj, _line: i + 2 };
    });
    const errors = [];
    rows.forEach(r => {
      if (!['universal', 'client'].includes(r.type)) errors.push(`Line ${r._line}: type must be 'universal' or 'client'`);
      if (!r.asset) errors.push(`Line ${r._line}: asset is required`);
      if (!r.address1) errors.push(`Line ${r._line}: address1 is required`);
      if (r.type === 'client' && !r.email) errors.push(`Line ${r._line}: email is required for client-type rows`);
    });
    if (errors.length) { setParseError(errors.join('\n')); return; }
    setParsed(rows);
  };

  const handleImport = () => {
    if (parsed.length === 0) return;
    onBulkSave(parsed);
    onClose();
  };

  const sampleCSV = 'type,asset,address1,address2,address3,email\nuniversal,BTC,bc1qexample1,,\nuniversal,ETH,0xexample1,,\nclient,BTC,bc1qclientaddr,,,client@example.com';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Bulk Upload Crypto Addresses (CSV)">
      <div style={{ marginBottom: '12px', background: '#363B44', borderRadius: '8px', padding: '12px' }}>
        <p style={{ color: '#a3adc0', fontSize: '0.85rem', marginBottom: '6px' }}>Required columns: <code>type</code>, <code>asset</code>, <code>address1</code>. Optional: <code>address2</code>, <code>address3</code>, <code>email</code> (required if type=client).</p>
        <details>
          <summary style={{ color: '#f3ba2f', cursor: 'pointer', fontSize: '0.85rem' }}>View sample CSV</summary>
          <pre style={{ fontSize: '0.75rem', color: '#848E9C', whiteSpace: 'pre-wrap', marginTop: '8px' }}>{sampleCSV}</pre>
        </details>
      </div>
      <div className="aax-form-group">
        <label className="aax-form-label">Paste CSV Content</label>
        <textarea
          className="aax-form-input"
          rows={8}
          style={{ fontFamily: 'monospace', fontSize: '0.8rem', resize: 'vertical' }}
          placeholder={sampleCSV}
          value={csvText}
          onChange={e => setCsvText(e.target.value)}
        />
      </div>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
        <button className="aax-btn-submit-card" type="button" onClick={handleParse} style={{ flex: 1 }}>
          🔍 Parse &amp; Validate
        </button>
      </div>
      {parseError && (
        <div style={{ background: 'rgba(246,70,93,0.12)', border: '1px solid #F6465D', borderRadius: '6px', padding: '10px', marginBottom: '12px' }}>
          <pre style={{ color: '#F6465D', fontSize: '0.8rem', margin: 0, whiteSpace: 'pre-wrap' }}>{parseError}</pre>
        </div>
      )}
      {parsed.length > 0 && (
        <div>
          <div style={{ background: 'rgba(14,203,129,0.12)', border: '1px solid #0ECB81', borderRadius: '6px', padding: '10px', marginBottom: '12px' }}>
            <p style={{ color: '#0ECB81', margin: 0, fontSize: '0.85rem' }}>✅ {parsed.length} row(s) validated successfully.</p>
          </div>
          <div className="aax-admin-table-container" style={{ maxHeight: '200px', overflowY: 'auto' }}>
            <table className="aax-admin-table">
              <thead><tr><th>Type</th><th>Asset</th><th>Address 1</th><th>Email</th></tr></thead>
              <tbody>
                {parsed.map((row, i) => (
                  <tr key={i}>
                    <td>{row.type}</td>
                    <td>{row.asset}</td>
                    <td style={{ fontSize: '0.75rem' }}>{row.address1}</td>
                    <td style={{ fontSize: '0.75rem' }}>{row.email || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="aax-btn-submit-card" type="button" onClick={handleImport} style={{ marginTop: '12px', background: '#0ECB81' }}>
            ⬆️ Import {parsed.length} Address{parsed.length !== 1 ? 'es' : ''}
          </button>
        </div>
      )}
    </Modal>
  );
};

const CryptoAddresses = () => {
  const { globalAddressData, setGlobalAddressData, clientAddressData, setClientAddressData, users, cryptoData, logAdminAction, auditLog: cryptoAuditLog } = useContext(DataContext);
  const showNotification = useContext(NotificationContext);

  // AssignAddressModal Component
  const AssignAddressModal = ({ isOpen, onClose, onSaveAddress }) => {
    const [mode, setMode] = useState('universal');
    const [selectedClient, setSelectedClient] = useState('');
    const [asset, setAsset] = useState('');
    const [address1, setAddress1] = useState('');
    const [address2, setAddress2] = useState('');
    const [address3, setAddress3] = useState('');

    useEffect(() => {
      if (isOpen) {
        // Reset form when modal opens
        setMode('universal');
        setSelectedClient('');
        setAsset('');
        setAddress1('');
        setAddress2('');
        setAddress3('');
      }
    }, [isOpen]);

    const handleSubmit = (e) => {
      e.preventDefault();
      const addresses = [address1, address2, address3].filter(Boolean);
      if (addresses.length === 0) {
        alert('Please enter at least one address.');
        return;
      }
      onSaveAddress({ mode, selectedClient, asset, addresses });
      onClose();
      // Reset form
      setMode('universal');
      setSelectedClient('');
      setAsset('');
      setAddress1('');
      setAddress2('');
      setAddress3('');
    };

    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Assign New Addresses">
        <div className="aax-mb-4 p-3 bg-blue-900/20 border border-blue-500/30 rounded-lg">
          <h4 className="text-sm font-semibold text-blue-400 mb-2">Address Assignment Workflow</h4>
          <ol className="text-xs text-blue-300 space-y-1">
            <li>1. Choose assignment mode (Global or Client-Specific)</li>
            <li>2. If client-specific: Select client from lead database</li>
            <li>3. Select which asset these addresses are for</li>
            <li>4. Enter up to 3 address variations</li>
            <li>5. Save - addresses not changed remain global</li>
          </ol>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="aax-form-group">
            <label className="aax-form-label" htmlFor="assign-mode-select">Assignment Mode</label>
            <select className="aax-form-select" id="assign-mode-select" value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="universal">Universal (Global Pool) - Available to all clients</option>
              <option value="client">Client-Specific - Dedicated to one client only</option>
            </select>
            <small className="text-text-secondary mt-1 block">
              {mode === 'universal' 
                ? 'Addresses will be added to the global pool and remain available to all clients' 
                : 'Addresses will be assigned to a specific client. Other clients will continue using global addresses for this asset.'
              }
            </small>
          </div>
          {mode === 'client' && (
            <div className="aax-form-group">
              <label className="aax-form-label" htmlFor="assign-client-select">Select Client</label>
              <select
                className="aax-form-select"
                id="assign-client-select"
                value={selectedClient}
                onChange={(e) => setSelectedClient(e.target.value)}
                required
              >
                <option value="">Select a client...</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </select>
              <small className="text-text-secondary mt-1 block">
                Select the client from the lead database who will receive these dedicated addresses.
              </small>
            </div>
          )}
          <div className="aax-form-group">
            <label className="aax-form-label" htmlFor="assign-asset-select">Select Asset</label>
            <select className="aax-form-select" id="assign-asset-select" value={asset} onChange={(e) => setAsset(e.target.value)} required>
              <option value="">Select Asset</option>
              {cryptoData.map(c => (
                <option key={c.id} value={c.ticker}>{c.asset} ({c.ticker})</option>
              ))}
            </select>
            <small className="text-text-secondary mt-1 block">
              Choose which cryptocurrency asset these addresses will be used for.
            </small>
          </div>
          <div className="aax-form-group">
            <label className="aax-form-label" htmlFor="assign-address-1">Address 1</label>
            <input type="text" className="aax-form-input" id="assign-address-1" value={address1} onChange={(e) => setAddress1(e.target.value)} required />
          </div>
          <div className="aax-form-group">
            <label className="aax-form-label" htmlFor="assign-address-2">Address 2</label>
            <input type="text" className="aax-form-input" id="assign-address-2" value={address2} onChange={(e) => setAddress2(e.target.value)} />
          </div>
          <div className="aax-form-group">
            <label className="aax-form-label" htmlFor="assign-address-3">Address 3</label>
            <input type="text" className="aax-form-input" id="assign-address-3" value={address3} onChange={(e) => setAddress3(e.target.value)} />
          </div>
          <button type="submit" className="aax-btn-submit-card">Save Addresses</button>
        </form>
      </Modal>
    );
  };

  const [activeTab, setActiveTab] = useState('global-addresses-view');

  // Global Pool State
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [globalCurrentPage, setGlobalCurrentPage] = useState(1);
  const globalRowsPerPage = 10;

  // Client Assignments State
  const [clientSearchQuery, setClientSearchQuery] = useState('');
  const [clientSearchResults, setClientSearchResults] = useState([]);
  const [assetFilter, setAssetFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [clientCurrentPage, setClientCurrentPage] = useState(1);
  const clientRowsPerPage = 5;

  // Search functionality for client assignments
  const searchUsers = (query) => {
    const normalizedQuery = query.trim().toLowerCase();
    if (normalizedQuery.length === 0) return [];
    return users.filter(user =>
      user.name?.toLowerCase().includes(normalizedQuery) ||
      user.email?.toLowerCase().includes(normalizedQuery)
    );
  };

  useEffect(() => {
    setClientSearchResults(searchUsers(clientSearchQuery));
  }, [clientSearchQuery, users]);

  const handleClientSearchSelect = (user) => {
    setClientSearchQuery(`${user.name} (${user.email})`);
    setClientSearchResults([]);
  };

  // Modals
  const [isAssignAddressModalOpen, setIsAssignAddressModalOpen] = useState(false);
  const [isEditAddressModalOpen, setIsEditAddressModalOpen] = useState(false);
  const [isQrCodeModalOpen, setIsQrCodeModalOpen] = useState(false);
  const [isAuditTrailModalOpen, setIsAuditTrailModalOpen] = useState(false);
  const [isBulkUploadModalOpen, setIsBulkUploadModalOpen] = useState(false);
  const [selectedAddressItem, setSelectedAddressItem] = useState(null);
  const [qrCodeAddress, setQrCodeAddress] = useState('');
  const [auditClientName, setAuditClientName] = useState('');

  const filteredGlobalAddresses = globalAddressData.filter(item =>
    item.name.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
    item.asset.toLowerCase().includes(globalSearchQuery.toLowerCase())
  );

  const globalStartIndex = (globalCurrentPage - 1) * globalRowsPerPage;
  const globalPaginatedData = filteredGlobalAddresses.slice(globalStartIndex, globalStartIndex + globalRowsPerPage);

  const groupedByClient = clientAddressData.reduce((acc, assignment) => {
    if (!acc[assignment.clientEmail]) { acc[assignment.clientEmail] = { client: assignment.client, clientEmail: assignment.clientEmail, assignments: [] }; }
    acc[assignment.clientEmail].assignments.push(assignment);
    return acc;
  }, {});

  const filteredClients = Object.values(groupedByClient).filter(clientData =>
    (clientData.client.toLowerCase().includes(clientSearchQuery.toLowerCase()) || clientData.clientEmail.toLowerCase().includes(clientSearchQuery.toLowerCase())) &&
    clientData.assignments.some(a => (!assetFilter || a.asset === assetFilter) && (!statusFilter || a.status === statusFilter))
  );

  const clientStartIndex = (clientCurrentPage - 1) * clientRowsPerPage;
  const clientPaginatedClients = filteredClients.slice(clientStartIndex, clientStartIndex + clientRowsPerPage);

  const handleSaveAddress = ({ mode, selectedClient, asset, addresses }) => {
    if (mode === 'universal') {
      const assetInfo = cryptoData.find(a => a.ticker === asset);
      const assetName = assetInfo?.asset || asset;
      const newEntry = { id: `global-${Date.now()}`, asset, name: assetName, addresses, status: 'Active' };
      setGlobalAddressData(prevData => [newEntry, ...prevData]);
      logAdminAction('Admin', 'Add Global Address', `Added new global address for ${asset}`);
      showNotification('New global address set has been added.', 'success');
    } else {
      const clientUser = users.find(u => u.id === selectedClient);
      if (!clientUser) {
        showNotification('Please select a valid client before saving.', 'error');
        return;
      }
      const newEntry = {
        id: `client-${Date.now()}`,
        client: clientUser.name,
        clientEmail: clientUser.email,
        asset,
        addresses,
        status: 'Active',
        updated: new Date().toISOString().split('T')[0]
      };
      setClientAddressData(prevData => [newEntry, ...prevData]);
      logAdminAction('Admin', 'Assign Client Address', `Assigned new address for ${asset} to ${clientUser.name}`);
      showNotification(`New client-specific address set for ${asset} has been added to ${clientUser.name}. Global addresses for other clients remain unchanged.`, 'success');
    }
  };

  const handleBulkSave = (rows) => {
    let added = 0;
    rows.forEach(row => {
      const addresses = [row.address1, row.address2, row.address3].filter(Boolean);
      if (row.type === 'universal') {
        const assetName = cryptoData.find(c => c.ticker === row.asset)?.asset || row.asset;
        const newEntry = { id: `global-${Date.now()}-${Math.random()}`, asset: row.asset, name: assetName, addresses, status: 'Active' };
        setGlobalAddressData(prev => [newEntry, ...prev]);
        logAdminAction('Admin', 'Bulk Upload Global Address', `Bulk-added global address for ${row.asset}`);
      } else {
        const clientUser = users.find(u => u.email === row.email);
        const newEntry = {
          id: `client-${Date.now()}-${Math.random()}`,
          client: clientUser ? clientUser.name : row.email,
          clientEmail: row.email,
          asset: row.asset,
          addresses,
          status: 'Active',
          updated: new Date().toISOString().split('T')[0],
        };
        setClientAddressData(prev => [newEntry, ...prev]);
        logAdminAction('Admin', 'Bulk Upload Client Address', `Bulk-added address for ${row.asset} to ${row.email}`);
      }
      added++;
    });
    showNotification(`${added} address${added !== 1 ? 'es' : ''} imported successfully.`, 'success');
  };

  const handleUpdateAddress = (id, type, updatedAddresses) => {
    if (type === 'global') {
      setGlobalAddressData(prevData => prevData.map(item =>
        item.id === id ? { ...item, addresses: updatedAddresses } : item
      ));
      const item = globalAddressData.find(d => d.id === id);
      logAdminAction('Admin', 'Edit Global Address', `Updated global address for ${item?.asset || 'unknown asset'}`);
    } else {
      setClientAddressData(prevData => prevData.map(item =>
        item.id === id ? { ...item, addresses: updatedAddresses, updated: new Date().toISOString().split('T')[0] } : item
      ));
      const item = clientAddressData.find(d => d.id === id);
      logAdminAction('Admin', 'Edit Client Address', `Updated address for ${item?.asset || 'unknown asset'} for ${item?.client || 'unknown client'}`);
    }
    showNotification('Addresses have been updated.', 'success');
  };

  const handleRevokeAddress = (id, type) => {
    if (window.confirm('Are you sure you want to revoke this address?')) {
      if (type === 'global') {
        setGlobalAddressData(prevData => prevData.map(item =>
          item.id === id ? { ...item, status: 'Deprecated' } : item
        ));
        const item = globalAddressData.find(d => d.id === id);
        logAdminAction('Admin', 'Revoke Global Address', `Revoked global address for ${item?.asset || 'unknown asset'}`);
      } else {
        setClientAddressData(prevData => prevData.map(item =>
          item.id === id ? { ...item, status: 'Deprecated' } : item
        ));
        const item = clientAddressData.find(d => d.id === id);
        logAdminAction('Admin', 'Revoke Client Address', `Revoked address for ${item?.asset || 'unknown asset'} for ${item?.client || 'unknown client'}`);
      }
      showNotification('Address revoked successfully.', 'success');
    }
  };

  const renderPaginationControls = (totalItems, currentPage, rowsPerPage, onPageChange) => {
    const totalPages = Math.ceil(totalItems / rowsPerPage);
    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = Math.min(startIndex + rowsPerPage, totalItems);

    let pageButtons = [];
    for (let i = 1; i <= totalPages; i++) {
      pageButtons.push(
        <span
          key={i}
          className={`pagination-page ${i === currentPage ? 'aax-active' : ''}`}
          onClick={() => onPageChange(i)}
        >
          {i}
        </span>
      );
    }

    return (
      <div className="aax-pagination-container">
        <div>Showing {totalItems > 0 ? startIndex + 1 : 0} to {endIndex} of {totalItems} results</div>
        <div className="aax-pagination-controls">
          <button className="prev-page" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1}>Previous</button>
          {pageButtons}
          <button className="next-page" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage >= totalPages}>Next</button>
        </div>
      </div>
    );
  };

  return (
    <div id="crypto-addresses-section" className="aax-admin-section">
      <div className="flex justify-between items-start aax-mb-6 flex-wrap gap-4">
        <div>
          <h3 className="aax-admin-section-header !p-0 !m-0 !border-0">Crypto Address Management</h3>
          <p className="text-sm text-text-secondary mt-1">Assign and manage deposit addresses for the global pool or specific clients.</p>
        </div>
        <div className="crypto-action-row">
          <button type="button" className="aax-btn-primary btn-lg" onClick={() => setIsAssignAddressModalOpen(true)}>
            <FontAwesomeIcon icon={faPlus} className="mr-2" />Add New Address
          </button>
          <button type="button" className="aax-btn-secondary btn-lg" id="bulk-upload-btn" onClick={() => setIsBulkUploadModalOpen(true)}>
            <FontAwesomeIcon icon={faUpload} className="mr-2" />Bulk Upload
          </button>
        </div>
      </div>
      <div className="border-b border-border">
        <nav className="crypto-tab-group" id="crypto-tabs">
          <button type="button" className={`aax-crypto-tab ${activeTab === 'global-addresses-view' ? 'aax-active' : ''}`} onClick={() => setActiveTab('global-addresses-view')}>Global Pool</button>
          <button type="button" className={`aax-crypto-tab ${activeTab === 'client-assignments-view' ? 'aax-active' : ''}`} onClick={() => setActiveTab('client-assignments-view')}>Client Assignments</button>
        </nav>
      </div>
      <div id="crypto-tab-content" className="mt-6">
        {activeTab === 'global-addresses-view' && (
          <div id="global-addresses-view" className="aax-crypto-tab-pane">
            <div className="flex justify-end items-center aax-mb-4">
              <div className="aax-form-group min-w-[300px] mb-0">
                <input type="text" id="global-search-input" className="aax-form-input" placeholder="Search by asset name or ticker..." value={globalSearchQuery} onChange={(e) => setGlobalSearchQuery(e.target.value)} />
              </div>
            </div>
            <div className="aax-admin-table-container">
              <table className="aax-admin-table !min-w-[800px]">
                <thead>
                  <tr>
                    <th>Asset</th><th>Address 1</th><th>Address 2</th><th>Address 3</th><th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody id="global-addresses-tbody">
                  {globalPaginatedData.length === 0 ? (
                    <tr className="aax-no-results-row"><td colSpan="6">No global addresses found.</td></tr>
                  ) : (
                    globalPaginatedData.map(item => (
                      <tr key={item.id}>
                        <td><div className="aax-asset-cell"><img src={assetLogos[item.asset]} alt={item.asset} className="aax-asset-logo" /><span>{item.asset} - {item.name}</span></div></td>
                        {[...Array(3)].map((_, i) => (
                          <td key={i}>
                            <div className="aax-address-cell">
                              <span className="aax-address-text" title={item.addresses[i] || ''}>{formatAddress(item.addresses[i])}</span>
                              {item.addresses[i] && (
                                <div className="address-actions">
                                  <button type="button" className="aax-btn-small aax-btn-secondary btn-copy" onClick={() => navigator.clipboard.writeText(item.addresses[i]).then(() => showNotification('Copied!', 'success'))}>
                                    <FontAwesomeIcon icon={faCopy} className="mr-2" />Copy
                                  </button>
                                  <button type="button" className="aax-btn-small btn-info btn-qr" onClick={() => { setQrCodeAddress(item.addresses[i]); setIsQrCodeModalOpen(true); }}>
                                    <FontAwesomeIcon icon={faQrcode} className="mr-2" />View QR
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        ))}
                        <td><span className={`aax-status-badge status-${item.status.toLowerCase()}`}>{item.status}</span></td>
                        <td>
                          <button className="aax-btn-small btn-edit" onClick={() => { setSelectedAddressItem({ ...item, type: 'global' }); setIsEditAddressModalOpen(true); }}>Edit</button>
                          <button className="aax-btn-small aax-btn-delete" onClick={() => handleRevokeAddress(item.id, 'global')}>Revoke</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {renderPaginationControls(filteredGlobalAddresses.length, globalCurrentPage, globalRowsPerPage, setGlobalCurrentPage)}
          </div>
        )}

        {activeTab === 'client-assignments-view' && (
          <div id="client-assignments-view" className="aax-crypto-tab-pane">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 aax-mb-4">
              <div className="aax-form-group mb-0 md:col-span-1">
                <div className="relative">
                  <input type="text" id="client-search-input" className="aax-form-input" placeholder="Search by client name/email..." value={clientSearchQuery} onChange={(e) => setClientSearchQuery(e.target.value)} />
                  {(clientSearchResults.length > 0 || clientSearchQuery.trim().length > 0) && (
                    <div className="absolute z-[2100] w-full bg-gray-800 border border-gray-700 rounded-md mt-1 max-h-60 overflow-y-auto">
                      {clientSearchResults.length > 0 ? clientSearchResults.map(user => (
                        <div
                          key={user.id}
                          className="user-search-result-item"
                          onClick={() => handleClientSearchSelect(user)}
                        >
                          {user.name} ({user.email})
                        </div>
                      )) : (
                        <div className="user-search-result-item" style={{ color: '#8c9cb5', cursor: 'default' }}>
                          No clients found for "{clientSearchQuery.trim()}"
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="aax-form-group mb-0">
                <select id="asset-filter-select" className="aax-form-select" value={assetFilter} onChange={(e) => setAssetFilter(e.target.value)}>
                  <option value="">All Assets</option>
                  {cryptoData.map(c => (
                    <option key={c.id} value={c.ticker}>{c.asset} ({c.ticker})</option>
                  ))}
                </select>
              </div>
              <div className="aax-form-group mb-0">
                <select id="status-filter-select" className="aax-form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Deprecated">Deprecated</option>
                  <option value="Blacklisted">Blacklisted</option>
                </select>
              </div>
            </div>
            <div className="aax-admin-table-container">
              <table className="aax-admin-table !min-w-[800px]">
                <thead>
                  <tr>
                    <th className="w-8"></th><th>Client</th><th>Assigned Assets</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody id="client-assignments-tbody">
                  {clientPaginatedClients.length === 0 ? (
                    <tr className="aax-no-results-row"><td colSpan="4">No clients found.</td></tr>
                  ) : (
                    clientPaginatedClients.map(clientData => (
                      <React.Fragment key={clientData.clientEmail}>
                        <tr className="aax-client-row" onClick={(e) => e.currentTarget.classList.toggle('aax-expanded')}> {/* Toggle expanded class on click */}
                          <td><i className="fas fa-chevron-right aax-expand-icon"></i></td>
                          <td>{clientData.client}<br /><small className="text-tertiary">{clientData.clientEmail}</small></td>
                          <td>{clientData.assignments.length} Asset(s)</td>
                          <td><button className="aax-btn-small aax-btn-audit" onClick={(e) => { e.stopPropagation(); setAuditClientName(clientData.client); setIsAuditTrailModalOpen(true); }}>Audit Trail</button></td>
                        </tr>
                        <tr className="aax-sub-table-row">
                          <td colSpan="4">
                            <div className="aax-sub-table-container">
                              <h4 className="text-sm font-semibold mb-2 text-text-secondary">Addresses for {clientData.client}</h4>
                              <table className="aax-admin-table">
                                <thead><tr><th>Asset</th><th>Address 1</th><th>Address 2</th><th>Address 3</th><th>Status</th><th>Actions</th></tr></thead>
                                <tbody>
                                  {clientData.assignments.map(item => (
                                    <tr key={item.id}>
                                      <td><div className="aax-asset-cell"><img src={assetLogos[item.asset]} alt={item.asset} className="aax-asset-logo" /><span>{item.asset}</span></div></td>
                                      {[...Array(3)].map((_, i) => (
                                        <td key={i}>
                                          <div className="aax-address-cell">
                                            <span className="aax-address-text" title={item.addresses[i] || ''}>{formatAddress(item.addresses[i])}</span>
                                            {item.addresses[i] && (
                                              <div className="address-actions">
                                                <button type="button" className="aax-btn-small aax-btn-secondary btn-copy" onClick={() => navigator.clipboard.writeText(item.addresses[i]).then(() => showNotification('Copied!', 'success'))}>
                                                  <FontAwesomeIcon icon={faCopy} className="mr-2" />Copy
                                                </button>
                                                <button type="button" className="aax-btn-small btn-info btn-qr" onClick={() => { setQrCodeAddress(item.addresses[i]); setIsQrCodeModalOpen(true); }}>
                                                  <FontAwesomeIcon icon={faQrcode} className="mr-2" />View QR
                                                </button>
                                              </div>
                                            )}
                                          </div>
                                        </td>
                                      ))}
                                      <td><span className={`aax-status-badge status-${item.status.toLowerCase()}`}>{item.status}</span></td>
                                      <td>
                                        <button className="aax-btn-small btn-edit" onClick={() => { setSelectedAddressItem({ ...item, type: 'client' }); setIsEditAddressModalOpen(true); }}>Edit</button>
                                        <button className="aax-btn-small aax-btn-delete" onClick={() => handleRevokeAddress(item.id, 'client')}>Revoke</button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      </React.Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {renderPaginationControls(filteredClients.length, clientCurrentPage, clientRowsPerPage, setClientCurrentPage)}
          </div>
        )}
      </div>

      <AssignAddressModal
        isOpen={isAssignAddressModalOpen}
        onClose={() => setIsAssignAddressModalOpen(false)}
        onSaveAddress={handleSaveAddress}
      />

      {selectedAddressItem && (
        <EditAddressModal
          isOpen={isEditAddressModalOpen}
          onClose={() => setIsEditAddressModalOpen(false)}
          addressItem={selectedAddressItem}
          onUpdateAddress={handleUpdateAddress}
        />
      )}

      <QrCodeModal
        isOpen={isQrCodeModalOpen}
        onClose={() => setIsQrCodeModalOpen(false)}
        address={qrCodeAddress}
      />

      <AuditTrailModal
        isOpen={isAuditTrailModalOpen}
        onClose={() => setIsAuditTrailModalOpen(false)}
        clientName={auditClientName}
        cryptoAuditLog={cryptoAuditLog}
      />
      <BulkUploadModal
        isOpen={isBulkUploadModalOpen}
        onClose={() => setIsBulkUploadModalOpen(false)}
        onBulkSave={handleBulkSave}
        users={users}
        cryptoData={cryptoData}
      />
    </div>
  );
};

export default CryptoAddresses;
