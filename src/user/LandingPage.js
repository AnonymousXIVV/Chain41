import React, { useEffect, useContext } from 'react';
import './App.css';
import { DataContext } from './contexts/DataContext';

const LandingPage = ({ handleShowDashboard }) => {
  const { platformSettingsState: platformSettings } = useContext(DataContext);

  // Dynamic styles based on platform settings
  const dynamicStyles = {
    primaryColor: platformSettings.primaryColor || '#F0B90B',
    accentColor: platformSettings.accentColor || '#F0B90B',
    buttonColor: platformSettings.buttonColor || platformSettings.accentColor || '#F0B90B',
    backgroundColor: platformSettings.backgroundColor || '#0a0a0f',
    textColor: platformSettings.textColor || '#F9FAFB',
    shellBackgroundColor: '#0a0a0f',
  };

  useEffect(() => {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target) } })
    }, { threshold: .15 });
    document.querySelectorAll('#landing-page-container .fade-in').forEach(el => io.observe(el));
  }, []);

  return (
    <div id="landing-page-container">
        <header className="py-6 px-4 md:px-8 sticky top-0 z-50" style={{ backgroundColor: dynamicStyles.shellBackgroundColor, color: dynamicStyles.textColor }}>
            <nav className="max-w-7xl mx-auto flex flex-wrap items-center justify-between">
                <div className="flex items-center space-x-2">
                    <svg className="w-7 h-7" style={{ color: dynamicStyles.primaryColor }} viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L2 12l10 10 10-10L12 2zm0 3.5L16.5 12 12 18.5 7.5 12 12 5.5z"/></svg>
                    <span className="font-bold text-xl tracking-tight">{platformSettings.platformName || 'Chain-IQ'}</span>
                </div>

                <div className="flex items-center gap-8">
                    <div className="flex items-center space-x-8">
                        <a href="#features" className="text-sm text-gray-300 hover:text-white transition">Features</a>
                        <a href="#showcase" className="text-sm text-gray-300 hover:text-white transition">App</a>
                        <a href="#cta" className="text-sm text-gray-300 hover:text-white transition">About</a>
                    </div>

                    <div className="flex items-center space-x-4">
                        <button onClick={handleShowDashboard} className="app-switch-btn text-sm font-semibold rounded-full px-4 py-1.5 hover:opacity-80 transition" style={{ backgroundColor: dynamicStyles.accentColor, color: '#000' }}>Login</button>
                        <button onClick={handleShowDashboard} className="app-switch-btn text-sm font-semibold rounded-full px-4 py-1.5 hover:opacity-80 transition" style={{ backgroundColor: dynamicStyles.accentColor, color: '#000' }}>Sign Up</button>
                    </div>
                </div>
            </nav>
        </header>

        <main className="container max-w-7xl mx-auto px-4 sm:px-6 space-y-20 md:space-y-32 py-16 md:py-20">

        <section className="landing-hero fade-in flex flex-col items-center text-center gap-8 md:gap-16 relative">
            <div className="absolute inset-0 z-0 overflow-hidden flex items-center justify-center pointer-events-none">
                <svg className="w-full h-auto float opacity-5" viewBox="0 0 400 300" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path opacity="0.1" d="M0 150h400M200 0v300" stroke="#F0B90B" strokeWidth="0.5"/>
                    <g stroke="#F0B90B" strokeWidth="2">
                        <path d="M190 150l-20-30h40l-20 30z"/>
                        <circle cx="200" cy="150" r="15" fill="none"/>
                    </g>
                    <g opacity="0.6">
                        <circle cx="100" cy="100" r="4" fill="#F0B90B"/>
                        <line x1="100" y1="100" x2="198" y2="148" stroke="#F0B90B" strokeWidth="1"/>
                        <circle cx="300" cy="120" r="4" fill="#F0B90B"/>
                        <line x1="300" y1="120" x2="202" y2="148" stroke="#F0B90B" strokeWidth="1"/>
                        <circle cx="150" cy="220" r="4" fill="#F0B90B"/>
                        <line x1="150" y1="220" x2="198" y2="152" stroke="#F0B90B" strokeWidth="1"/>
                        <circle cx="250" cy="200" r="4" fill="#F0B90B"/>
                        <line x1="250" y1="200" x2="202" y2="152" stroke="#F0B90B" strokeWidth="1"/>
                    </g>
                    <path opacity="0.3" d="M50 250c50-100 150-50 200 0" stroke="#F0B90B" strokeWidth="2"/>
                    <path opacity="0.3" d="M350 250c-50-100-150-50-200 0" stroke="#F0B90B" strokeWidth="2"/>
                </svg>
            </div>
            <div className="max-w-xl mx-auto z-10 text-center landing-hero">
                <h1 className="hero-title text-4xl md:text-6xl font-extrabold tracking-tighter leading-tight" style={{ whiteSpace: 'pre-line', color: dynamicStyles.textColor }}>
                    {platformSettings.heroHeader || 'The next-gen\ncrypto wallet.\nPowered by insights.'}
                </h1>
                <p className="text-gray-400 mt-4 md:text-lg landing-callout" style={{ color: dynamicStyles.textColor }}>{platformSettings.heroStatement || 'Real-time market analytics, DeFi tools, and seamless cross-chain swaps in one non-custodial wallet.'}</p>
                <div className="landing-callout btn-group">
                    <button onClick={handleShowDashboard} className="app-switch-btn font-bold hover:scale-105 mx-auto transition transform" style={{ backgroundColor: dynamicStyles.buttonColor, color: '#000' }}>
                        Create Wallet
                    </button>
                    <button onClick={handleShowDashboard} className="app-switch-btn text-white font-semibold hover:bg-gray-700 transition mx-auto" style={{ backgroundColor: dynamicStyles.accentColor, color: '#000' }}>
                        Learn More
                    </button>
                </div>
            </div>
        </section>

        <section id="showcase" className="fade-in">
            <div className="flex flex-col md:flex-row items-center gap-10 md:gap-20">
                <div className="relative w-[280px] h-[580px] mx-auto">
                    <div className="absolute inset-0 bg-gradient-to-b from-gray-800 to-black rounded-[55px] shadow-2xl"></div>
                    <div className="absolute inset-1 bg-black rounded-[50px] overflow-hidden p-5">
                        <div className="w-20 h-5 bg-black rounded-full mx-auto mb-6"></div>
                        <div className="glass rounded-2xl p-4">
                            <p className="text-xs text-gray-400">Total Portfolio</p>
                            <p className="text-3xl font-bold">$12,450.89 <span className="text-green-400 text-sm">+3.2%</span></p>
                            <div className="flex gap-2 mt-3">
                                <span className="bg-gray-800 text-xs px-2 py-1 rounded-full">BTC 45%</span>
                                <span className="bg-gray-800 text-xs px-2 py-1 rounded-full">ETH 28%</span>
                                <span className="bg-gray-800 text-xs px-2 py-1 rounded-full">SOL 15%</span>
                            </div>
                        </div>
                        <p className="text-sm text-gray-400 mt-6 mb-2">Recent Activity</p>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-green-400">+0.12 ETH</span>
                                <span className="text-gray-500 text-xs">2 min ago</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-red-400">-120 USDT</span>
                                <span className="text-gray-500 text-xs">15 min ago</span>
                            </div>
                        </div>
                        <div className="mt-6 glass rounded-2xl p-3 flex items-center gap-3">
                            <img className="w-12 h-12 rounded-lg object-cover" src="data:image/svg+xml,%3Csvg fill='%23F0B90B' viewBox='0 0 24 24' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M12 2L2 12l10 10 10-10L12 2zm0 14.5L7.5 12 12 7.5 16.5 12 12 16.5z'/%3E%3C/svg%3E" alt="NFT"/>
                            <div>
                                <p className="text-sm font-semibold">Azuki #4181</p>
                                <p className="text-xs text-gray-400">Floor 14.2 ETH</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex-1 md:pl-10">
                    <h2 className="text-3xl md:text-4xl font-bold">Trade, track & collect<br/>in one tap.</h2>
                    <p className="text-gray-400 mt-3 max-w-md">Live prices, push alerts, cross-chain swaps and gas-free NFT listings—all from a single, beautiful home screen.</p>
                    <ul className="mt-6 space-y-3 text-sm">
                        <li className="flex items-center gap-3"><span className="text-binance-yellow">✓</span> Real-time multi-chain portfolio</li>
                        <li className="flex items-center gap-3"><span className="text-binance-yellow">✓</span> Instant swaps with best-price routing</li>
                        <li className="flex items-center gap-3"><span className="text-binance-yellow">✓</span> Push-price alerts & limit orders</li>
                    </ul>
                </div>
            </div>
        </section>

        <section id="features" className="fade-in">
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">Everything you need.<br/>Nothing you don't.</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="glass rounded-3xl p-6">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ backgroundColor: `${dynamicStyles.primaryColor}20` }}><svg className="w-6 h-6" style={{ color: dynamicStyles.primaryColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v-1m0 0v-1m0 1H9m3 0h3m-3 4v-1m0 0v-1m0 1H9m3 0h3m-3-8V7m0 0V6m0 1H9m3 0h3"/></svg></div>
                    <h3 className="font-semibold text-lg mb-2">Bank-grade Security</h3>
                    <p className="text-sm text-gray-400">Encrypted keys never leave your device. Biometric lock & secure enclave on iOS & Android.</p>
                </div>
                <div className="glass rounded-3xl p-6">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ backgroundColor: `${dynamicStyles.primaryColor}20` }}><svg className="w-6 h-6" style={{ color: dynamicStyles.primaryColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7"/></svg></div>
                    <h3 className="font-semibold text-lg mb-2">Multi-Chain</h3>
                    <p className="text-sm text-gray-400">Ethereum, BNB Smart Chain, Polygon, Solana, Arbitrum & more—one seed phrase.</p>
                </div>
                <div className="glass rounded-3xl p-6">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ backgroundColor: `${dynamicStyles.primaryColor}20` }}><svg className="w-6 h-6" style={{ color: dynamicStyles.primaryColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg></div>
                    <h3 className="font-semibold text-lg mb-2">Gas-Free NFTs</h3>
                    <p className="text-sm text-gray-400">List and bid on OpenSea & LooksRare without paying gas—Chain-IQ covers it.</p>
                </div>
                <div className="glass rounded-3xl p-6">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ backgroundColor: `${dynamicStyles.primaryColor}20` }}><svg className="w-6 h-6" style={{ color: dynamicStyles.primaryColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg></div>
                    <h3 className="font-semibold text-lg mb-2">Live Analytics</h3>
                    <p className="text-sm text-gray-400">Realized & unrealized PnL, cost basis, staking yield— all auto-calculated.</p>
                </div>
                <div className="glass rounded-3xl p-6">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ backgroundColor: `${dynamicStyles.primaryColor}20` }}><svg className="w-6 h-6" style={{ color: dynamicStyles.primaryColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg></div>
                    <h3 className="font-semibold text-lg mb-2">Cross-Device Sync</h3>
                    <p className="text-sm text-gray-400">Native apps for iOS, Android, Chrome & Safari. One scan to sync.</p>
                </div>
                <div className="glass rounded-3xl p-6">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ backgroundColor: `${dynamicStyles.primaryColor}20` }}><svg className="w-6 h-6" style={{ color: dynamicStyles.primaryColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"/></svg></div>
                    <h3 className="font-semibold text-lg mb-2">DeFi Earn</h3>
                    <p className="text-sm text-gray-400">Auto-stake, yield farm & lend with one tap. Track rewards in real time.</p>
                </div>
            </div>
        </section>

        </main>

        <footer id="cta" className="py-12 px-4 md:px-8" style={{ backgroundColor: dynamicStyles.shellBackgroundColor, color: dynamicStyles.textColor }}>
            <div className="max-w-7xl mx-auto flex flex-col items-center text-center space-y-8">
                <div className="flex flex-col items-center space-y-2">
                    <div className="flex items-center space-x-2">
                        <svg className="w-7 h-7" style={{ color: dynamicStyles.primaryColor }} viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L2 12l10 10 10-10L12 2zm0 3.5L16.5 12 12 18.5 7.5 12 12 5.5z"/></svg>
                        <span className="font-bold text-xl tracking-tight">{platformSettings.platformName || 'Chain-IQ'}</span>
                    </div>
                    <p className="text-xs text-gray-400 max-w-sm">The next-gen crypto wallet powered by real-time market insights.</p>
                </div>
                <div className="flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm text-gray-400">
                    <a href="#features" className="hover:text-white transition">Features</a>
                    <a href="#showcase" className="hover:text-white transition">App</a>
                    <a href="#" className="hover:text-white transition">Blog</a>
                    <a href="#" className="hover:text-white transition">Press</a>
                    <a href="#" className="hover:text-white transition">Terms of Service</a>
                    <a href="#" className="hover:text-white transition">Privacy Policy</a>
                </div>
                <div className="flex space-x-4">
                    <a href="#" aria-label="Twitter" className="text-gray-400 hover:text-white transition"><svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.71v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84"/></svg></a>
                    <a href="#" aria-label="LinkedIn" className="text-gray-400 hover:text-white transition"><svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" clipRule="evenodd"/></svg></a>
                    <a href="#" aria-label="GitHub" className="text-gray-400 hover:text-white transition"><svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.165 6.839 9.49.5.092.682-.217.682-.482 0-.237-.009-.868-.014-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.031-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.203 2.398.1 2.651.64.7 1.03 1.595 1.03 2.688 0 3.848-2.338 4.695-4.566 4.943.359.308.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.001 10.001 0 0022 12c0-5.523-4.477-10-10-10z" clipRule="evenodd"/></svg></a>
                </div>
            </div>
            <div className="mt-8 text-center text-gray-500 text-xs">
                © {platformSettings.platformYear || '2025'} {platformSettings.platformName || 'Chain-IQ'} Technologies Inc. All Rights Reserved.
            </div>
        </footer>
    </div>
  );
};

export default LandingPage;