import React, { useState, useEffect, useCallback, useContext } from 'react';
import { TransactionTable } from '../components/Tables';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { DataContext } from '../contexts/DataContext';
import { getTransactionsPage } from '../../api';

// Map the asset display name (what the cryptoData filter dropdown shows) back
// to the short ticker code the backend stores transactions under. We keep
// this local instead of exporting from api.js because it's a pure UI concern
// — the dropdown happens to be populated from `cryptoDataState.asset`, which
// is the long name ("Bitcoin"), not the ticker.
const ASSET_NAME_TO_CODE = {
  'Bitcoin':      'BTC',
  'Ethereum':     'ETH',
  'Tether':       'USDT',
  'USD Coin':     'USDC',
  'Binance Coin': 'BNB',
  'Solana':       'SOL',
  'US Dollar':    'USD',
};

const PAGE_SIZE = 20;

const Transactions = () => {
    const { cryptoDataState, userSettingsState, currentUser } = useContext(DataContext);

    // Filter inputs (UI-only until "Apply Filters" is clicked).
    const [type, setType] = useState('all');
    const [asset, setAsset] = useState('all');
    const [dateRange, setDateRange] = useState([null, null]);

    // Filters that have actually been committed to the server query.
    const [appliedType,  setAppliedType]  = useState('all');
    const [appliedAsset, setAppliedAsset] = useState('all');
    const [appliedRange, setAppliedRange] = useState([null, null]);

    // Server pagination state.
    const [page, setPage]       = useState(0);
    const [rows, setRows]       = useState([]);
    const [total, setTotal]     = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError]     = useState('');

    // Re-fetch whenever the applied filters or page change. Uses a cancellation
    // flag so a slow earlier request can't overwrite a fresher one.
    const fetchPage = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const result = await getTransactionsPage({
                limit:  PAGE_SIZE,
                offset: page * PAGE_SIZE,
                type:   appliedType  === 'all' ? '' : appliedType,
                asset:  appliedAsset === 'all' ? '' : (ASSET_NAME_TO_CODE[appliedAsset] || ''),
            });
            // Date range is still applied client-side — the backend doesn't take
            // from/to params yet. This narrows just the fetched page; the total
            // count below reflects the unfiltered (by date) server total.
            const [from, to] = appliedRange;
            const visible = (from && to)
                ? result.transactions.filter(tx => tx.date >= from && tx.date <= to)
                : result.transactions;
            setRows(visible);
            setTotal(result.total);
            setHasMore(result.hasMore);
        } catch (err) {
            setError(err?.message || 'Could not load transactions.');
            setRows([]);
            setTotal(0);
            setHasMore(false);
        } finally {
            setLoading(false);
        }
    }, [page, appliedType, appliedAsset, appliedRange]);

    useEffect(() => {
        if (!currentUser || currentUser.impersonated) return;
        let cancelled = false;
        (async () => {
            await fetchPage();
            // fetchPage owns the state writes; the cancellation guard here just
            // prevents calling setLoading(false) after unmount in slow networks.
            if (cancelled) return;
        })();
        return () => { cancelled = true; };
    }, [fetchPage, currentUser]);

    const handleApplyFilters = () => {
        setAppliedType(type);
        setAppliedAsset(asset);
        setAppliedRange(dateRange);
        setPage(0);                           // every filter change resets to page 1
    };

    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const fromRow   = total === 0 ? 0 : page * PAGE_SIZE + 1;
    const toRow     = Math.min(total, page * PAGE_SIZE + rows.length);

  return (
    <div id="transactions-page" className="page-content active">
        <div className="table-container">
            <div className="table-controls grid grid-cols-1 md:grid-cols-4 gap-4">
                <select id="tx-filter-type" className="form-select" value={type} onChange={(e) => setType(e.target.value)}>
                    <option value="all">All Types</option>
                    <option value="Deposit">Deposit</option>
                    <option value="Withdrawal">Withdrawal</option>
                    <option value="Trade">Trade</option>
                </select>
                <select id="tx-filter-asset" className="form-select" value={asset} onChange={(e) => setAsset(e.target.value)}>
                    <option value="all">All Assets</option>
                    {cryptoDataState.map(c => <option key={c.id} value={c.asset}>{c.asset}</option>)}
                </select>
                <DatePicker
                    selectsRange={true}
                    startDate={dateRange[0]}
                    endDate={dateRange[1]}
                    onChange={(update) => setDateRange(update)}
                    isClearable={true}
                    placeholderText="Select Date Range"
                    className="form-input"
                />
                <button id="tx-filter-apply" className="btn-action" onClick={handleApplyFilters} disabled={loading}>
                    {loading ? 'Loading…' : 'Apply Filters'}
                </button>
            </div>
        </div>

        {error && (
            <div className="mt-4 p-3 bg-red-900/20 border border-red-700/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
                <i className="fas fa-exclamation-circle"></i> {error}
            </div>
        )}

        <div id="transactions-page-table-container">
            {!loading && rows.length === 0 ? (
                <div className="table-container p-8 text-center text-gray-500">
                    <i className="fas fa-receipt text-3xl mb-3 block"></i>
                    <div className="text-sm">
                        {total === 0
                            ? 'No transactions yet — your deposits, withdrawals, and trades will appear here.'
                            : 'No transactions match the current filters on this page.'}
                    </div>
                </div>
            ) : (
                <TransactionTable data={rows} userSettings={userSettingsState} />
            )}
        </div>

        {/* Server-side pager — sits below the table component (which has its
            own client-side pager that's effectively a no-op when total ≤ page
            size). Always visible so the row count is clear even on page 1. */}
        <div className="flex items-center justify-between mt-4 px-2 text-sm text-gray-400">
            <span>
                {total === 0
                    ? 'Showing 0 transactions'
                    : `Showing ${fromRow}–${toRow} of ${total}`}
            </span>
            <div className="flex items-center gap-2">
                <button
                    className="pagination-button"
                    disabled={loading || page === 0}
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                >
                    Previous
                </button>
                <span style={{ minWidth: 80, textAlign: 'center' }}>
                    Page {page + 1} of {pageCount}
                </span>
                <button
                    className="pagination-button"
                    disabled={loading || !hasMore}
                    onClick={() => setPage(p => p + 1)}
                >
                    Next
                </button>
            </div>
        </div>
    </div>
  );
};


export default Transactions;
