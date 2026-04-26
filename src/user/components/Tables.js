
import React, { useState, useEffect } from 'react';

const PAGE_SIZE = 5;

export const CryptoTable = ({ data }) => {
    const [currentPage, setCurrentPage] = useState(1);
    const [currentFilter, setCurrentFilter] = useState('all');
    const [currentSearch, setCurrentSearch] = useState('');
    const [favorites, setFavorites] = useState(JSON.parse(localStorage.getItem('cryptoFavorites') || '[]'));
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth <= 768);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        localStorage.setItem('cryptoFavorites', JSON.stringify(favorites));
    }, [favorites]);

    const handleFavorite = (id) => {
        if (favorites.includes(id)) {
            setFavorites(favorites.filter(i => i !== id));
        } else {
            setFavorites([...favorites, id]);
        }
    }

    let filteredData = [...data];
    if (currentSearch) { const s = currentSearch.toLowerCase(); filteredData = filteredData.filter(d => d.asset.toLowerCase().includes(s) || d.ticker.toLowerCase().includes(s)); }
    if (currentFilter === 'favorites') { filteredData = filteredData.filter(d => favorites.includes(d.id)); }
    if (currentFilter === 'spot') { filteredData = filteredData.filter(d => ['BTC', 'ETH', 'BNB', 'SOL', 'USDT', 'USDC', 'ADA', 'MATIC', 'AVAX', 'LINK'].includes(d.ticker)); }
    const pageCount = Math.max(1, Math.ceil(filteredData.length / PAGE_SIZE));
    const items = isMobile ? filteredData : filteredData.slice((currentPage - 1) * PAGE_SIZE, (currentPage - 1) * PAGE_SIZE + PAGE_SIZE);

    return (
        <div className="table-container">
            <div className="table-controls">
                <div className="search-box">
                    <i className="fas fa-search search-icon"></i>
                    <input type="text" placeholder="Search assets..." className="search-input crypto-search-input" onChange={(e) => setCurrentSearch(e.target.value)} />
                </div>
                <div className="table-tabs crypto-tabs">
                    <div className={`table-tab ${currentFilter === 'all' ? 'active' : ''}`} data-tab="all" onClick={() => setCurrentFilter('all')}>All</div>
                    <div className={`table-tab ${currentFilter === 'spot' ? 'active' : ''}`} data-tab="spot" onClick={() => setCurrentFilter('spot')}>Spot</div>
                    <div className={`table-tab ${currentFilter === 'favorites' ? 'active' : ''}`} data-tab="favorites" onClick={() => setCurrentFilter('favorites')}>Favorites</div>
                </div>
            </div>
            <div className="scrollable-table-wrapper">
                {isMobile ? (
                    <div className="table-card-list">
                        {items.map(item => {
                            const isFav = favorites.includes(item.id);
                            const holdingValue = item.balance * item.price;
                            return (
                                <div className="table-card" key={item.id}>
                                    <div className="table-card-row">
                                        <div className="asset">
                                            <img src={item.icon} className="asset-icon" alt={item.asset} onError={(e) => { e.target.src = `https://placehold.co/24x24/1e1e26/f0f0f5?text=${item.ticker}` }} />
                                            <div>
                                                <span className="asset-name">{item.asset}</span> <span className="asset-ticker">{item.ticker}</span>
                                            </div>
                                        </div>
                                        <i className={`favorite-star ${isFav ? 'fas fa-star favorited' : 'far fa-star'}`} onClick={() => handleFavorite(item.id)} style={{ cursor: 'pointer' }}></i>
                                    </div>
                                    <div className="table-card-row">
                                        <span className="label">Price</span><span className="value">${item.price.toFixed(2)}</span>
                                    </div>
                                    <div className="table-card-row">
                                        <span className="label">24h</span><span className={`value ${item.change >= 0 ? 'positive' : 'negative'}`}>{item.change ? item.change.toFixed(2) : '0.00'}%</span>
                                    </div>
                                    <div className="table-card-row">
                                        <span className="label">Holdings</span><span className="value">${holdingValue.toFixed(2)}</span>
                                    </div>
                                    <div className="table-card-row">
                                        <span className="label">Balance</span><span className="value">{item.balance} {item.ticker}</span>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                ) : (
                    <table className="crypto-table">
                        <thead>
                            <tr>
                                <th className="w-1/4 text-left">Asset</th>
                                <th className="w-1/6 text-left">Price</th>
                                <th className="w-1/6 text-left">24h</th>
                                <th className="w-1/6 text-left">Holdings (USD)</th>
                                <th className="w-1/6 text-left">Balance (Crypto)</th>
                                <th className="w-1/12 text-left">Favorite</th>
                            </tr>
                        </thead>
                        <tbody className="crypto-table-body">
                            {items.map(item => {
                                const isFav = favorites.includes(item.id);
                                const holdingValue = item.balance * item.price;
                                return (
                                    <tr data-id={item.id} key={item.id}>
                                        <td>
                                            <div className="asset">
                                                <img src={item.icon} className="asset-icon" alt={item.asset} onError={(e) => { e.target.src = `https://placehold.co/24x24/1e1e26/f0f0f5?text=${item.ticker}` }} />
                                                <div>
                                                    <span className="asset-name">{item.asset}</span> <span className="asset-ticker">{item.ticker}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td data-usd-value={item.price}>{`${item.price.toFixed(2)}`}</td>
                                        <td className={item.change >= 0 ? 'positive' : 'negative'}>{item.change ? item.change.toFixed(2) : '0.00'}%</td>
                                        <td data-usd-value={holdingValue}>{`${holdingValue.toFixed(2)}`}</td>
                                        <td>{item.balance} {item.ticker}</td>
                                        <td className="text-center">
                                            <i className={`favorite-star ${isFav ? 'fas fa-star favorited' : 'far fa-star'}`} onClick={() => handleFavorite(item.id)}></i>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                )}
            </div>
            {!isMobile && (
                <div className="pagination-controls">
                    {pageCount > 1 && (
                        <>
                            <button className="pagination-button" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)}>Previous</button>
                            {[...Array(pageCount).keys()].map(i => (
                                <button key={i} className={`pagination-button ${i + 1 === currentPage ? 'active' : ''}`} onClick={() => setCurrentPage(i + 1)}>{i + 1}</button>
                            ))}
                            <button className="pagination-button" disabled={currentPage === pageCount} onClick={() => setCurrentPage(currentPage + 1)}>Next</button>
                        </>
                    )}
                </div>
            )}
        </div>
    )
}

export const TransactionTable = ({ data }) => {
    const [currentPage, setCurrentPage] = useState(1);
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth <= 768);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const pageCount = Math.max(1, Math.ceil(data.length / PAGE_SIZE));
    const items = isMobile ? data : data.slice((currentPage - 1) * PAGE_SIZE, (currentPage - 1) * PAGE_SIZE + PAGE_SIZE);

    return (
        <div className="table-container">
            <div className="scrollable-table-wrapper">
                {isMobile ? (
                    <div className="table-card-list">
                        {items.map(item => (
                            <div className="table-card" key={item.id}>
                                <div className="table-card-row">
                                    <span className="label">ID</span><span className="value">{item.id}</span>
                                </div>
                                <div className="table-card-row">
                                    <span className="label">Date</span><span className="value">{item.date.toLocaleString(undefined, { timeZone: 'UTC' })}</span>
                                </div>
                                <div className="table-card-row">
                                    <span className="label">Asset</span><span className="value">{item.asset}</span>
                                </div>
                                <div className="table-card-row">
                                    <span className="label">Type</span><span className="value">{item.type}</span>
                                </div>
                                <div className="table-card-row">
                                    <span className="label">Amount</span><span className="value">{item.amount}</span>
                                </div>
                                <div className="table-card-row">
                                    <span className="label">Fee</span><span className="value">{item.fee}</span>
                                </div>
                                <div className="table-card-row">
                                    <span className="label">Status</span><span className={`value status-${item.status.toLowerCase()}`}>{item.status}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <table className="transaction-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Date</th>
                                <th>Asset</th>
                                <th>Type</th>
                                <th>Amount</th>
                                <th>Fee</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody className="transaction-table-body">
                            {items.map(item => (
                                <tr key={item.id}>
                                    <td>{item.id}</td>
                                    <td>{item.date.toLocaleString(undefined, { timeZone: 'UTC' })}</td>
                                    <td>
                                        <div className="asset">
                                            <img src={item.icon} className="asset-icon" alt={item.asset} />
                                            <span>{item.asset}</span>
                                        </div>
                                    </td>
                                    <td>{item.type}</td>
                                    <td>{item.amount}</td>
                                    <td>{item.fee}</td>
                                    <td className={`status-${item.status.toLowerCase()}`}>{item.status}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
            {!isMobile && (
                <div className="pagination-controls">
                    {pageCount > 1 && (
                        <>
                            <button className="pagination-button" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)}>Previous</button>
                            {[...Array(pageCount).keys()].map(i => (
                                <button key={i} className={`pagination-button ${i + 1 === currentPage ? 'active' : ''}`} onClick={() => setCurrentPage(i + 1)}>{i + 1}</button>
                            ))}
                            <button className="pagination-button" disabled={currentPage === pageCount} onClick={() => setCurrentPage(currentPage + 1)}>Next</button>
                        </>
                    )}
                </div>
            )}
        </div>
    )
}
