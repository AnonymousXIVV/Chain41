import React, { useRef, useEffect, useState, useCallback } from 'react';
import './Trades.css';

const ALL_MARKETS = {
  Crypto: [
    { symbol: 'BTCUSDT',  name: 'Bitcoin',       base: 'BTC',   quote: 'USDT', tv: 'BINANCE:BTCUSDT',  cgId: 'bitcoin',     icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/btc.png' },
    { symbol: 'ETHUSDT',  name: 'Ethereum',       base: 'ETH',   quote: 'USDT', tv: 'BINANCE:ETHUSDT',  cgId: 'ethereum',    icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/eth.png' },
    { symbol: 'BNBUSDT',  name: 'BNB',            base: 'BNB',   quote: 'USDT', tv: 'BINANCE:BNBUSDT',  cgId: 'binancecoin', icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/bnb.png' },
    { symbol: 'SOLUSDT',  name: 'Solana',         base: 'SOL',   quote: 'USDT', tv: 'BINANCE:SOLUSDT',  cgId: 'solana',      icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/sol.png' },
    { symbol: 'XRPUSDT',  name: 'XRP',            base: 'XRP',   quote: 'USDT', tv: 'BINANCE:XRPUSDT',  cgId: 'ripple',      icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/xrp.png' },
    { symbol: 'ADAUSDT',  name: 'Cardano',        base: 'ADA',   quote: 'USDT', tv: 'BINANCE:ADAUSDT',  cgId: 'cardano',     icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/ada.png' },
    { symbol: 'DOGEUSDT', name: 'Dogecoin',       base: 'DOGE',  quote: 'USDT', tv: 'BINANCE:DOGEUSDT', cgId: 'dogecoin',    icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/doge.png' },
    { symbol: 'AVAXUSDT', name: 'Avalanche',      base: 'AVAX',  quote: 'USDT', tv: 'BINANCE:AVAXUSDT', cgId: 'avalanche-2', icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/avax.png' },
    { symbol: 'DOTUSDT',  name: 'Polkadot',       base: 'DOT',   quote: 'USDT', tv: 'BINANCE:DOTUSDT',  cgId: 'polkadot',    icon: null },
    { symbol: 'LINKUSDT', name: 'Chainlink',      base: 'LINK',  quote: 'USDT', tv: 'BINANCE:LINKUSDT', cgId: 'chainlink',   icon: null },
    { symbol: 'UNIUSDT',  name: 'Uniswap',        base: 'UNI',   quote: 'USDT', tv: 'BINANCE:UNIUSDT',  cgId: 'uniswap',     icon: null },
    { symbol: 'ATOMUSDT', name: 'Cosmos',         base: 'ATOM',  quote: 'USDT', tv: 'BINANCE:ATOMUSDT', cgId: 'cosmos',      icon: null },
  ],
  Stocks: [
    { symbol: 'AAPL',  name: 'Apple Inc.',      base: 'AAPL',  quote: 'USD', tv: 'NASDAQ:AAPL',  yf: 'AAPL',  icon: null },
    { symbol: 'MSFT',  name: 'Microsoft',       base: 'MSFT',  quote: 'USD', tv: 'NASDAQ:MSFT',  yf: 'MSFT',  icon: null },
    { symbol: 'GOOGL', name: 'Alphabet',        base: 'GOOGL', quote: 'USD', tv: 'NASDAQ:GOOGL', yf: 'GOOGL', icon: null },
    { symbol: 'AMZN',  name: 'Amazon',          base: 'AMZN',  quote: 'USD', tv: 'NASDAQ:AMZN',  yf: 'AMZN',  icon: null },
    { symbol: 'TSLA',  name: 'Tesla',           base: 'TSLA',  quote: 'USD', tv: 'NASDAQ:TSLA',  yf: 'TSLA',  icon: null },
    { symbol: 'NVDA',  name: 'NVIDIA',          base: 'NVDA',  quote: 'USD', tv: 'NASDAQ:NVDA',  yf: 'NVDA',  icon: null },
    { symbol: 'META',  name: 'Meta',            base: 'META',  quote: 'USD', tv: 'NASDAQ:META',  yf: 'META',  icon: null },
    { symbol: 'NFLX',  name: 'Netflix',         base: 'NFLX',  quote: 'USD', tv: 'NASDAQ:NFLX',  yf: 'NFLX',  icon: null },
    { symbol: 'JPM',   name: 'JPMorgan Chase',  base: 'JPM',   quote: 'USD', tv: 'NYSE:JPM',     yf: 'JPM',   icon: null },
    { symbol: 'BAC',   name: 'Bank of America', base: 'BAC',   quote: 'USD', tv: 'NYSE:BAC',     yf: 'BAC',   icon: null },
    { symbol: 'GS',    name: 'Goldman Sachs',   base: 'GS',    quote: 'USD', tv: 'NYSE:GS',      yf: 'GS',    icon: null },
    { symbol: 'BABA',  name: 'Alibaba',         base: 'BABA',  quote: 'USD', tv: 'NYSE:BABA',    yf: 'BABA',  icon: null },
  ],
  Forex: [
    { symbol: 'EURUSD', name: 'Euro / USD',           base: 'EUR', quote: 'USD', tv: 'FX:EURUSD', yf: 'EURUSD=X', icon: null },
    { symbol: 'GBPUSD', name: 'GBP / USD',            base: 'GBP', quote: 'USD', tv: 'FX:GBPUSD', yf: 'GBPUSD=X', icon: null },
    { symbol: 'USDJPY', name: 'USD / JPY',            base: 'USD', quote: 'JPY', tv: 'FX:USDJPY', yf: 'USDJPY=X', icon: null },
    { symbol: 'AUDUSD', name: 'AUD / USD',            base: 'AUD', quote: 'USD', tv: 'FX:AUDUSD', yf: 'AUDUSD=X', icon: null },
    { symbol: 'USDCHF', name: 'USD / CHF',            base: 'USD', quote: 'CHF', tv: 'FX:USDCHF', yf: 'USDCHF=X', icon: null },
    { symbol: 'USDCAD', name: 'USD / CAD',            base: 'USD', quote: 'CAD', tv: 'FX:USDCAD', yf: 'USDCAD=X', icon: null },
    { symbol: 'NZDUSD', name: 'NZD / USD',            base: 'NZD', quote: 'USD', tv: 'FX:NZDUSD', yf: 'NZDUSD=X', icon: null },
    { symbol: 'EURGBP', name: 'EUR / GBP',            base: 'EUR', quote: 'GBP', tv: 'FX:EURGBP', yf: 'EURGBP=X', icon: null },
  ],
  Commodities: [
    { symbol: 'XAUUSD', name: 'Gold',          base: 'XAU',   quote: 'USD', tv: 'COMEX:GC1!', yf: 'GC=F', icon: null },
    { symbol: 'XAGUSD', name: 'Silver',        base: 'XAG',   quote: 'USD', tv: 'COMEX:SI1!', yf: 'SI=F', icon: null },
    { symbol: 'USOIL',  name: 'Crude Oil WTI', base: 'OIL',   quote: 'USD', tv: 'NYMEX:CL1!', yf: 'CL=F', icon: null },
    { symbol: 'UKOIL',  name: 'Brent Crude',   base: 'BRENT', quote: 'USD', tv: 'NYMEX:BB1!', yf: 'BZ=F', icon: null },
    { symbol: 'NATGAS', name: 'Natural Gas',   base: 'GAS',   quote: 'USD', tv: 'NYMEX:NG1!', yf: 'NG=F', icon: null },
    { symbol: 'WHEAT',  name: 'Wheat',         base: 'WHEAT', quote: 'USD', tv: 'CBOT:ZW1!',  yf: 'ZW=F', icon: null },
    { symbol: 'CORN',   name: 'Corn',          base: 'CORN',  quote: 'USD', tv: 'CBOT:ZC1!',  yf: 'ZC=F', icon: null },
    { symbol: 'COFFEE', name: 'Coffee',        base: 'COFFEE',quote: 'USD', tv: 'ICEUS:KC1!', yf: 'KC=F', icon: null },
  ],
};

const getDecimals = (p) => !p ? 2 : p >= 100 ? 2 : p >= 1 ? 4 : 6;

const fmtP = (p, d) => {
  if (!p && p !== 0) return '—';
  const dec = d ?? getDecimals(p);
  return p.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
};

const fmtVol = (v) => {
  if (!v) return '—';
  if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
  if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(2) + 'K';
  return String(v);
};

const mkOrderBook = (base, count, side) => {
  const sp = (base || 1000) * 0.00015;
  return Array.from({ length: count }, (_, i) => {
    const off = (i + 1) * sp * (0.6 + Math.random() * 0.8);
    return {
      price: side === 'ask' ? base + off : base - off,
      size: +(Math.random() * 2 + 0.005).toFixed(4),
    };
  });
};

const mkTrades = (base, count) => {
  const now = Date.now();
  return Array.from({ length: count }, (_, i) => ({
    price: base + (Math.random() - 0.5) * base * 0.003,
    size: +(Math.random() * 1.5 + 0.001).toFixed(4),
    isBuy: Math.random() > 0.5,
    time: new Date(now - i * 2400).toTimeString().slice(0, 8),
  }));
};

export default function Trades() {
  /* ── Market state ── */
  const [activeCategory, setActiveCategory] = useState('Crypto');
  const [selectedMarket, setSelectedMarket] = useState({ ...ALL_MARKETS.Crypto[0], category: 'Crypto' });
  const [pairSearch, setPairSearch] = useState('');
  const [marketListPrices, setMarketListPrices] = useState({});
  const [activeTradesTab, setActiveTradesTab] = useState('Market Trades');

  /* ── Ticker ── */
  const [ticker, setTicker] = useState({ price: 0, change: 0, high: 0, low: 0, volume: 0, prevClose: 0 });
  const [priceFlash, setPriceFlash] = useState(null);
  const lastPriceRef = useRef(0);

  /* ── Order form ── */
  const [orderType, setOrderType] = useState('Limit');
  const [buyPrice, setBuyPrice] = useState('');
  const [buySize, setBuySize] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [sellSize, setSellSize] = useState('');
  const [buySlider, setBuySlider] = useState(0);
  const [sellSlider, setSellSlider] = useState(0);
  const [tpsl, setTpsl] = useState(false);

  /* ── Order book / trades ── */
  const [asks, setAsks] = useState([]);
  const [bids, setBids] = useState([]);
  const [mktTrades, setMktTrades] = useState([]);

  /* ── Chart ── */
  const [chartTab, setChartTab] = useState('Chart');
  const [activeBottomTab, setActiveBottomTab] = useState('Positions');
  const tvRef = useRef(null);
  const tvLoadedRef = useRef(false);
  const fetchIvRef = useRef(null);

  const currentPrice = ticker.price;
  const dec = getDecimals(currentPrice);
  const changePositive = ticker.change >= 0;
  const changeColor = changePositive ? '#0ECB81' : '#F6465D';
  const priceColor = priceFlash === 'up' ? '#0ECB81' : priceFlash === 'down' ? '#F6465D' : changeColor;

  /* ── Live ticker fetch ── */
  const fetchTicker = useCallback(async (mkt) => {
    try {
      let d;
      if (mkt.cgId) {
        const r = await fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${mkt.cgId}&order=market_cap_desc&per_page=1&page=1&sparkline=false`);
        if (!r.ok) return;
        const [coin] = await r.json();
        if (!coin) return;
        d = { price: coin.current_price, change: coin.price_change_percentage_24h, high: coin.high_24h, low: coin.low_24h, volume: coin.total_volume, prevClose: coin.current_price - (coin.price_change_24h || 0) };
      }
      // NOTE: non-crypto markets (mkt.yf) used to fetch from a backend at
      // /api.php/market-quote. There is no backend in this template, so those
      // markets render with their static seed values until a real quote API is wired up.
      if (d) {
        const prev = lastPriceRef.current;
        if (prev > 0 && d.price !== prev) {
          setPriceFlash(d.price > prev ? 'up' : 'down');
          setTimeout(() => setPriceFlash(null), 700);
        }
        lastPriceRef.current = d.price;
        setTicker(d);
      }
    } catch (_) {}
  }, []);

  useEffect(() => {
    lastPriceRef.current = 0;
    setTicker({ price: 0, change: 0, high: 0, low: 0, volume: 0, prevClose: 0 });
    fetchTicker(selectedMarket);
    clearInterval(fetchIvRef.current);
    fetchIvRef.current = setInterval(() => fetchTicker(selectedMarket), 30000);
    return () => clearInterval(fetchIvRef.current);
  }, [selectedMarket, fetchTicker]);

  /* ── Order book live refresh ── */
  useEffect(() => {
    if (!currentPrice) return;
    const refresh = () => {
      setAsks(mkOrderBook(currentPrice, 14, 'ask'));
      setBids(mkOrderBook(currentPrice, 14, 'bid'));
      setMktTrades(prev => {
        const t = mkTrades(currentPrice, 1)[0];
        return [t, ...prev.slice(0, 24)];
      });
    };
    setAsks(mkOrderBook(currentPrice, 14, 'ask'));
    setBids(mkOrderBook(currentPrice, 14, 'bid'));
    setMktTrades(mkTrades(currentPrice, 25));
    const iv = setInterval(refresh, 2500);
    return () => clearInterval(iv);
  }, [currentPrice]);

  /* ── Category list prices ── */
  useEffect(() => {
    const mkts = ALL_MARKETS[activeCategory] || [];
    const cryptoMkts = mkts.filter(m => m.cgId);
    if (!cryptoMkts.length) return;
    const ids = cryptoMkts.map(m => m.cgId).join(',');
    fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data) return;
        setMarketListPrices(prev => {
          const next = { ...prev };
          cryptoMkts.forEach(m => { if (data[m.cgId]) next[m.symbol] = { price: data[m.cgId].usd, change: data[m.cgId].usd_24h_change }; });
          return next;
        });
      })
      .catch(() => {});
  }, [activeCategory]);

  /* ── TradingView widget ── */
  useEffect(() => {
    const build = () => {
      if (!tvRef.current) return;
      tvRef.current.innerHTML = '';
      const id = 'tv_' + Date.now();
      const el = document.createElement('div');
      el.id = id; el.style.cssText = 'width:100%;height:100%;';
      tvRef.current.appendChild(el);
      try {
        new window.TradingView.widget({
          autosize: true, symbol: selectedMarket.tv, interval: '15', theme: 'dark',
          style: '1', locale: 'en', container_id: id,
          hide_side_toolbar: false, allow_symbol_change: false,
          backgroundColor: 'rgba(11,14,17,1)', gridColor: 'rgba(43,49,57,0.6)',
          toolbar_bg: '#161A1E', save_image: false,
        });
      } catch (_) {}
    };
    if (window.TradingView) { build(); return; }
    if (!tvLoadedRef.current) {
      tvLoadedRef.current = true;
      const s = document.createElement('script');
      s.src = 'https://s3.tradingview.com/tv.js';
      s.async = true; s.onload = build;
      document.body.appendChild(s);
    } else {
      const chk = setInterval(() => { if (window.TradingView) { clearInterval(chk); build(); } }, 200);
      return () => clearInterval(chk);
    }
  }, [selectedMarket.tv]);

  const handleMarketSelect = (mkt, cat) => {
    setSelectedMarket({ ...mkt, category: cat });
  };

  const filteredPairs = (ALL_MARKETS[activeCategory] || []).filter(m => {
    const q = pairSearch.toLowerCase();
    return !q || m.symbol.toLowerCase().includes(q) || m.name.toLowerCase().includes(q);
  });

  const maxAsk = asks.length ? Math.max(...asks.map(a => a.size)) : 1;
  const maxBid = bids.length ? Math.max(...bids.map(b => b.size)) : 1;

  const SliderBar = ({ value, onChange }) => (
    <div className="bn-slider-wrap">
      <input type="range" min="0" max="100" value={value} onChange={e => onChange(+e.target.value)} className="bn-slider" />
      <div className="bn-slider-dots">
        {[0, 25, 50, 75, 100].map(p => (
          <button key={p} type="button" className={`bn-sdot ${value >= p ? 'active' : ''}`} onClick={() => onChange(p)}>
            <span className="bn-spct">{p}%</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="bn-trades-page">

      {/* ══════════ TOP BAR ══════════ */}
      <div className="bn-topbar">
        {/* Pair info */}
        <div className="bn-pair-block">
          {selectedMarket.icon
            ? <img src={selectedMarket.icon} alt="" className="bn-pair-icon" onError={e => { e.currentTarget.style.display = 'none'; }} />
            : <span className="bn-pair-cat-dot">{selectedMarket.category?.slice(0, 1) || 'C'}</span>
          }
          <div>
            <div className="bn-pair-name">{selectedMarket.symbol}</div>
            <div className="bn-pair-cat">{selectedMarket.category || 'Crypto'}</div>
          </div>
        </div>

        {/* Price */}
        <div className="bn-price-block">
          <span className="bn-price-main" style={{ color: priceColor }}>{currentPrice ? fmtP(currentPrice, dec) : '—'}</span>
          <span className="bn-price-sub" style={{ color: changeColor }}>
            {ticker.change != null ? `${changePositive ? '+' : ''}${ticker.change.toFixed(2)}%` : '—'}
          </span>
        </div>

        {/* Stats */}
        <div className="bn-stats-bar">
          <div className="bn-stat"><span className="bn-sl">24h Chg</span><span className="bn-sv" style={{ color: changeColor }}>{ticker.change != null ? `${changePositive ? '+' : ''}${ticker.change.toFixed(2)}%` : '—'}</span></div>
          <div className="bn-stat"><span className="bn-sl">24h High</span><span className="bn-sv">{ticker.high ? fmtP(ticker.high, dec) : '—'}</span></div>
          <div className="bn-stat"><span className="bn-sl">24h Low</span><span className="bn-sv">{ticker.low ? fmtP(ticker.low, dec) : '—'}</span></div>
          <div className="bn-stat"><span className="bn-sl">24h Vol({selectedMarket.base})</span><span className="bn-sv">{fmtVol(ticker.volume)}</span></div>
          {selectedMarket.cgId && <>
            <div className="bn-stat"><span className="bn-sl">Funding</span><span className="bn-sv" style={{ color: '#0ECB81' }}>0.00010%</span></div>
          </>}
          {selectedMarket.yf && <>
            <div className="bn-stat"><span className="bn-sl">Prev Close</span><span className="bn-sv">{ticker.prevClose ? fmtP(ticker.prevClose, dec) : '—'}</span></div>
          </>}
          <div className="bn-stat bn-live-stat"><span className="bn-live-dot" /><span className="bn-sl">Live</span></div>
        </div>
      </div>

      {/* ══════════ MAIN 3-COLUMN BODY ══════════ */}
      <div className="bn-main-body">

        {/* ── LEFT: Order Book ── */}
        <div className="bn-left-panel">
          <div className="bn-ob-tabs">
            <span className="bn-ob-tab-title">Order Book</span>
          </div>
          <div className="bn-ob-header-row">
            <span>Price({selectedMarket.quote})</span>
            <span>Qty</span>
            <span>Total</span>
          </div>
          <div className="bn-ob-asks-wrap">
            {[...asks].reverse().map((r, i) => {
              const pct = (r.size / maxAsk) * 100;
              return (
                <div key={i} className="bn-ob-row ask-row" style={{ '--d': `${pct}%` }}
                  onClick={() => { setBuyPrice(r.price.toFixed(dec)); setSellPrice(r.price.toFixed(dec)); }}>
                  <span style={{ color: '#F6465D' }}>{fmtP(r.price, dec)}</span>
                  <span>{r.size.toFixed(4)}</span>
                  <span>{(r.price * r.size).toFixed(2)}</span>
                </div>
              );
            })}
          </div>
          <div className="bn-ob-mid-row">
            <span style={{ color: priceColor, fontWeight: 700, fontSize: 14 }}>{currentPrice ? fmtP(currentPrice, dec) : '—'}</span>
            <span style={{ color: '#848E9C', fontSize: 11 }}>{selectedMarket.base}/{selectedMarket.quote}</span>
          </div>
          <div className="bn-ob-bids-wrap">
            {bids.map((r, i) => {
              const pct = (r.size / maxBid) * 100;
              return (
                <div key={i} className="bn-ob-row bid-row" style={{ '--d': `${pct}%` }}
                  onClick={() => { setBuyPrice(r.price.toFixed(dec)); setSellPrice(r.price.toFixed(dec)); }}>
                  <span style={{ color: '#0ECB81' }}>{fmtP(r.price, dec)}</span>
                  <span>{r.size.toFixed(4)}</span>
                  <span>{(r.price * r.size).toFixed(2)}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── CENTER: Chart + Order Form ── */}
        <div className="bn-center-panel">

          {/* Chart section */}
          <div className="bn-chart-section">
            <div className="bn-chart-tabs-bar">
              {['Chart', 'Info', 'Trading Data', 'Square'].map(t => (
                <button key={t} type="button" className={`bn-chart-tab ${chartTab === t ? 'active' : ''}`} onClick={() => setChartTab(t)}>{t}</button>
              ))}
              <div className="bn-chart-sep" />
              {['1s', '1m', '5m', '15m', '1H', '4H', '1D', '1W'].map(tf => (
                <button key={tf} type="button" className="bn-tf-btn">{tf}</button>
              ))}
            </div>
            <div ref={tvRef} className="bn-chart-container" />
          </div>

          {/* Order form — BELOW chart (Binance layout) */}
          <div className="bn-orderform-section">
            <div className="bn-of-header">
              <div className="bn-of-type-tabs">
                {['Limit', 'Market', 'Stop Limit'].map(t => (
                  <button key={t} type="button" className={`bn-of-tab ${orderType === t ? 'active' : ''}`} onClick={() => setOrderType(t)}>{t}</button>
                ))}
              </div>
              <label className="bn-checkbox-label" style={{ marginLeft: 'auto' }}>
                <input type="checkbox" checked={tpsl} onChange={e => setTpsl(e.target.checked)} className="bn-checkbox" />
                <span>TP/SL</span>
              </label>
            </div>

            <div className="bn-of-columns">
              {/* BUY column */}
              <div className="bn-of-col">
                <div className="bn-avail-row"><span className="bn-muted">Avbl</span><span className="bn-muted">— {selectedMarket.quote}</span></div>
                {orderType !== 'Market' ? (
                  <div className="bn-input-wrap">
                    <span className="bn-input-label">Price</span>
                    <input type="number" className="bn-input" value={buyPrice} onChange={e => setBuyPrice(e.target.value)} placeholder={currentPrice ? fmtP(currentPrice, dec) : '0.00'} />
                    <span className="bn-input-suffix">{selectedMarket.quote}</span>
                    <button type="button" className="bn-bbo-btn" onClick={() => setBuyPrice(currentPrice.toFixed(dec))}>BBO</button>
                  </div>
                ) : (
                  <div className="bn-input-wrap" style={{ opacity: 0.6 }}>
                    <span className="bn-input-label">Price</span>
                    <input type="text" className="bn-input" value="Market" readOnly />
                    <span className="bn-input-suffix">{selectedMarket.quote}</span>
                  </div>
                )}
                <div className="bn-input-wrap">
                  <span className="bn-input-label">Amount</span>
                  <input type="number" className="bn-input" value={buySize} onChange={e => setBuySize(e.target.value)} placeholder="0.0000" />
                  <span className="bn-input-suffix">{selectedMarket.base}</span>
                </div>
                <SliderBar value={buySlider} onChange={setBuySlider} />
                {buySize && buyPrice && (
                  <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 4 }}>
                    ≈ {((parseFloat(buySize) || 0) * (parseFloat(buyPrice) || 0)).toFixed(2)} {selectedMarket.quote}
                  </div>
                )}
                <button type="button" className="bn-buy-btn">Buy / Long</button>
              </div>

              {/* SELL column */}
              <div className="bn-of-col">
                <div className="bn-avail-row"><span className="bn-muted">Avbl</span><span className="bn-muted">— {selectedMarket.base}</span></div>
                {orderType !== 'Market' ? (
                  <div className="bn-input-wrap">
                    <span className="bn-input-label">Price</span>
                    <input type="number" className="bn-input" value={sellPrice} onChange={e => setSellPrice(e.target.value)} placeholder={currentPrice ? fmtP(currentPrice, dec) : '0.00'} />
                    <span className="bn-input-suffix">{selectedMarket.quote}</span>
                    <button type="button" className="bn-bbo-btn" onClick={() => setSellPrice(currentPrice.toFixed(dec))}>BBO</button>
                  </div>
                ) : (
                  <div className="bn-input-wrap" style={{ opacity: 0.6 }}>
                    <span className="bn-input-label">Price</span>
                    <input type="text" className="bn-input" value="Market" readOnly />
                    <span className="bn-input-suffix">{selectedMarket.quote}</span>
                  </div>
                )}
                <div className="bn-input-wrap">
                  <span className="bn-input-label">Amount</span>
                  <input type="number" className="bn-input" value={sellSize} onChange={e => setSellSize(e.target.value)} placeholder="0.0000" />
                  <span className="bn-input-suffix">{selectedMarket.base}</span>
                </div>
                <SliderBar value={sellSlider} onChange={setSellSlider} />
                {sellSize && sellPrice && (
                  <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 4 }}>
                    ≈ {((parseFloat(sellSize) || 0) * (parseFloat(sellPrice) || 0)).toFixed(2)} {selectedMarket.quote}
                  </div>
                )}
                <button type="button" className="bn-sell-btn">Sell / Short</button>
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT: Pairs List + Market Trades ── */}
        <div className="bn-right-panel">

          {/* Pairs section */}
          <div className="bn-pairs-section">
            <div className="bn-pairs-search-row">
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><circle cx="5.5" cy="5.5" r="4" stroke="#848E9C" strokeWidth="1.2"/><path d="M9 9L12 12" stroke="#848E9C" strokeWidth="1.2" strokeLinecap="round"/></svg>
              <input className="bn-pairs-search" placeholder="Search…" value={pairSearch} onChange={e => setPairSearch(e.target.value)} />
            </div>
            <div className="bn-cat-tabs">
              {Object.keys(ALL_MARKETS).map(cat => (
                <button key={cat} type="button" className={`bn-cat-tab ${activeCategory === cat ? 'active' : ''}`} onClick={() => { setActiveCategory(cat); setPairSearch(''); }}>
                  {cat}
                </button>
              ))}
            </div>
            <div className="bn-pairs-header">
              <span>Pair</span>
              <span>Price</span>
              <span>24h Chg</span>
            </div>
            <div className="bn-pairs-list">
              {filteredPairs.map(m => {
                const lp = marketListPrices[m.symbol];
                const isSelected = selectedMarket.symbol === m.symbol;
                return (
                  <button key={m.symbol} type="button" className={`bn-pair-row ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleMarketSelect(m, activeCategory)}>
                    <div className="bn-pr-name">
                      {m.icon
                        ? <img src={m.icon} alt="" className="bn-pr-icon" onError={e => { e.currentTarget.style.display = 'none'; }} />
                        : <span className="bn-pr-placeholder">{m.base.slice(0, 2)}</span>
                      }
                      <div>
                        <div className="bn-pr-sym">{m.symbol}</div>
                        <div className="bn-pr-base">{m.name}</div>
                      </div>
                    </div>
                    <div className="bn-pr-price">{lp ? fmtP(lp.price) : (isSelected && currentPrice ? fmtP(currentPrice, dec) : '—')}</div>
                    <div className={`bn-pr-chg ${lp ? (lp.change >= 0 ? 'pos' : 'neg') : (isSelected && ticker.change != null ? (ticker.change >= 0 ? 'pos' : 'neg') : '')}`}>
                      {lp ? `${lp.change >= 0 ? '+' : ''}${lp.change.toFixed(2)}%` : (isSelected && ticker.change != null ? `${changePositive ? '+' : ''}${ticker.change.toFixed(2)}%` : '—')}
                    </div>
                  </button>
                );
              })}
              {filteredPairs.length === 0 && <div className="bn-pairs-empty">No results</div>}
            </div>
          </div>

          {/* Market Trades / My Trades */}
          <div className="bn-mkt-trades-section">
            <div className="bn-mt-tabs">
              {['Market Trades', 'My Trades'].map(t => (
                <button key={t} type="button" className={`bn-mt-tab ${activeTradesTab === t ? 'active' : ''}`} onClick={() => setActiveTradesTab(t)}>{t}</button>
              ))}
            </div>
            <div className="bn-mt-header">
              <span>Price({selectedMarket.quote})</span>
              <span>Qty({selectedMarket.base})</span>
              <span>Time</span>
            </div>
            <div className="bn-mt-list">
              {activeTradesTab === 'Market Trades'
                ? mktTrades.map((t, i) => (
                    <div key={i} className="bn-mt-row">
                      <span style={{ color: t.isBuy ? '#0ECB81' : '#F6465D' }}>{fmtP(t.price, dec)}</span>
                      <span>{t.size.toFixed(4)}</span>
                      <span style={{ color: '#848E9C' }}>{t.time}</span>
                    </div>
                  ))
                : <div className="bn-mt-empty">Log in to see your trades</div>
              }
            </div>
          </div>
        </div>
      </div>

      {/* ══════════ BOTTOM BAR (full width) ══════════ */}
      <div className="bn-bottom-bar">
        <div className="bn-bottom-tabs">
          {['Positions', 'Open Orders', 'Order History', 'Trade History', 'Transaction History', 'Assets'].map(t => (
            <button key={t} type="button" className={`bn-bottom-tab ${activeBottomTab === t ? 'active' : ''}`} onClick={() => setActiveBottomTab(t)}>
              {t}{(t === 'Positions' || t === 'Open Orders') && <span style={{ color: '#848E9C' }}>(0)</span>}
            </button>
          ))}
        </div>
        <div className="bn-bottom-empty">
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none" style={{ opacity: 0.25, flexShrink: 0 }}>
            <rect x="4" y="8" width="28" height="20" rx="2" stroke="#848E9C" strokeWidth="1.5"/>
            <path d="M4 14h28M10 20h6M22 20h4" stroke="#848E9C" strokeWidth="1.5"/>
          </svg>
          <span className="bn-muted">No {activeBottomTab.toLowerCase()} to display</span>
        </div>
      </div>

    </div>
  );
}
