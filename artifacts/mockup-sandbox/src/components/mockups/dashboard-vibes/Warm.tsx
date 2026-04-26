import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  ArrowRightLeft, 
  Wallet, 
  CreditCard, 
  ArrowUpRight, 
  History, 
  Bell, 
  Settings, 
  User, 
  LogOut, 
  Search, 
  ChevronDown, 
  ArrowDownLeft, 
  Star,
  TrendingUp,
  TrendingDown
} from 'lucide-react';

const ASSETS = [
  { symbol: 'BTC', name: 'Bitcoin', price: '$27,650.51', change: '+2.30%', changePositive: true, holdingsUsd: '$0.00', holdingsCrypto: '0 BTC', favorite: true },
  { symbol: 'ETH', name: 'Ethereum', price: '$1,800.12', change: '-1.10%', changePositive: false, holdingsUsd: '$0.00', holdingsCrypto: '0 ETH', favorite: true },
  { symbol: 'SOL', name: 'Solana', price: '$24.18', change: '+5.40%', changePositive: true, holdingsUsd: '$0.00', holdingsCrypto: '0 SOL', favorite: false },
  { symbol: 'ADA', name: 'Cardano', price: '$0.39', change: '-0.20%', changePositive: false, holdingsUsd: '$0.00', holdingsCrypto: '0 ADA', favorite: false },
  { symbol: 'DOT', name: 'Polkadot', price: '$5.12', change: '+1.80%', changePositive: true, holdingsUsd: '$0.00', holdingsCrypto: '0 DOT', favorite: false },
];

export function Warm() {
  const [activeTab, setActiveTab] = useState('All');

  return (
    <div className="min-h-screen w-full flex bg-[#FFF6EC] font-['DM_Sans',sans-serif] text-[#4A3B32]">
      {/* Sidebar */}
      <aside className="w-[280px] h-screen shrink-0 flex flex-col px-6 py-8 border-r border-[#F0E4D8]/60">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 rounded-2xl bg-[#E86A45] text-white flex items-center justify-center font-bold text-lg shadow-[0_4px_12px_rgba(232,106,69,0.3)]">
            CIQ
          </div>
          <span className="font-['Plus_Jakarta_Sans',sans-serif] font-bold text-xl tracking-tight text-[#3A2B22]">Chain-IQ</span>
        </div>

        <div className="bg-white/60 rounded-3xl p-5 mb-8 shadow-[0_8px_24px_rgba(180,90,40,0.04)] border border-white/40">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9A8B82] mb-4">Account Balance</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-[#6A5B52] flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#F5EBE1] flex items-center justify-center text-[#E86A45]">
                  <span className="font-bold text-xs">$</span>
                </div>
                Fiat
              </span>
              <span className="font-medium">$12,480.50</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#6A5B52] flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#F5EBE1] flex items-center justify-center text-[#E86A45]">
                  <Wallet className="w-3 h-3" />
                </div>
                Crypto
              </span>
              <span className="font-medium">$8,932.17</span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-2 -mr-2">
          <div className="mb-8">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#B5A69D] mb-4 px-3">Main Menu</h3>
            <nav className="space-y-1">
              <a href="#" className="flex items-center gap-3 px-4 py-3 bg-[#FFEBE1] text-[#E86A45] rounded-2xl font-medium transition-colors">
                <LayoutDashboard className="w-5 h-5" strokeWidth={1.5} />
                Dashboard
              </a>
              <a href="#" className="flex items-center gap-3 px-4 py-3 text-[#7A6B62] hover:bg-white/40 hover:text-[#4A3B32] rounded-2xl font-medium transition-colors">
                <ArrowRightLeft className="w-5 h-5" strokeWidth={1.5} />
                Trades
              </a>
              <a href="#" className="flex items-center gap-3 px-4 py-3 text-[#7A6B62] hover:bg-white/40 hover:text-[#4A3B32] rounded-2xl font-medium transition-colors">
                <Wallet className="w-5 h-5" strokeWidth={1.5} />
                Crypto Assets
              </a>
              <a href="#" className="flex items-center gap-3 px-4 py-3 text-[#7A6B62] hover:bg-white/40 hover:text-[#4A3B32] rounded-2xl font-medium transition-colors">
                <CreditCard className="w-5 h-5" strokeWidth={1.5} />
                Cards
              </a>
              <a href="#" className="flex items-center gap-3 px-4 py-3 text-[#7A6B62] hover:bg-white/40 hover:text-[#4A3B32] rounded-2xl font-medium transition-colors">
                <ArrowUpRight className="w-5 h-5" strokeWidth={1.5} />
                Withdrawals
              </a>
              <a href="#" className="flex items-center gap-3 px-4 py-3 text-[#7A6B62] hover:bg-white/40 hover:text-[#4A3B32] rounded-2xl font-medium transition-colors">
                <History className="w-5 h-5" strokeWidth={1.5} />
                Transaction History
              </a>
            </nav>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#B5A69D] mb-4 px-3">Account</h3>
            <nav className="space-y-1">
              <a href="#" className="flex items-center gap-3 px-4 py-3 text-[#7A6B62] hover:bg-white/40 hover:text-[#4A3B32] rounded-2xl font-medium transition-colors">
                <Bell className="w-5 h-5" strokeWidth={1.5} />
                Notifications
              </a>
              <a href="#" className="flex items-center gap-3 px-4 py-3 text-[#7A6B62] hover:bg-white/40 hover:text-[#4A3B32] rounded-2xl font-medium transition-colors">
                <Settings className="w-5 h-5" strokeWidth={1.5} />
                Settings
              </a>
              <a href="#" className="flex items-center gap-3 px-4 py-3 text-[#7A6B62] hover:bg-white/40 hover:text-[#4A3B32] rounded-2xl font-medium transition-colors">
                <User className="w-5 h-5" strokeWidth={1.5} />
                Profile
              </a>
            </nav>
          </div>
        </div>

        <div className="mt-auto pt-6 border-t border-[#F0E4D8]/60">
          <a href="#" className="flex items-center gap-3 px-4 py-3 text-[#7A6B62] hover:bg-[#FFEBE1]/50 hover:text-[#E86A45] rounded-2xl font-medium transition-colors">
            <LogOut className="w-5 h-5" strokeWidth={1.5} />
            Logout
          </a>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-[96px] shrink-0 px-10 flex items-center justify-between border-b border-[#F0E4D8]/60 bg-[#FFF6EC]/80 backdrop-blur-md sticky top-0 z-10">
          <h1 className="text-2xl font-bold font-['Plus_Jakarta_Sans',sans-serif] text-[#3A2B22]">Dashboard</h1>
          
          <div className="flex items-center gap-6">
            <button className="w-12 h-12 rounded-full bg-white/60 border border-white flex items-center justify-center text-[#7A6B62] hover:text-[#E86A45] hover:bg-white transition-all shadow-sm">
              <Bell className="w-5 h-5" strokeWidth={1.5} />
            </button>
            <button className="flex items-center gap-3 bg-white/60 hover:bg-white border border-white py-2 pl-2 pr-4 rounded-full transition-all shadow-sm">
              <div className="w-10 h-10 rounded-full bg-[#E86A45] text-white flex items-center justify-center font-bold text-sm shadow-inner">
                RW
              </div>
              <span className="font-medium text-[#4A3B32]">Robert Williams</span>
              <ChevronDown className="w-4 h-4 text-[#9A8B82]" />
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-10 space-y-8">
          
          {/* Top Cards Row */}
          <div className="grid grid-cols-2 gap-8">
            
            {/* Balance Card */}
            <div className="bg-white rounded-[2rem] p-8 shadow-[0_8px_32px_rgba(180,90,40,0.06)] border border-white/50 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-[#FFEBE1] to-transparent rounded-full blur-3xl opacity-60 -mr-20 -mt-20 pointer-events-none" />
              
              <div className="relative z-10">
                <span className="text-xs font-bold uppercase tracking-widest text-[#B5A69D] mb-3 block">Total Account Balance</span>
                <div className="flex items-end gap-4 mb-8">
                  <h2 className="text-5xl font-bold font-['Plus_Jakarta_Sans',sans-serif] tracking-tight text-[#3A2B22]">$21,412.67</h2>
                  <div className="flex items-center gap-1 bg-[#E8F5E9] text-[#4CAF50] px-3 py-1.5 rounded-full text-sm font-medium mb-2">
                    <TrendingUp className="w-4 h-4" />
                    +2.34% (24h)
                  </div>
                </div>

                <div className="flex items-center gap-8 p-5 bg-[#FFF6EC]/50 rounded-2xl mb-8">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-[#7A6B62] text-sm font-medium mb-1">
                      <div className="w-2 h-2 rounded-full bg-[#E86A45]" /> Crypto Assets
                    </div>
                    <div className="text-lg font-bold text-[#3A2B22]">$8,932.17</div>
                  </div>
                  <div className="w-px h-12 bg-[#E5D5C5]/50" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-[#7A6B62] text-sm font-medium mb-1">
                      <div className="w-2 h-2 rounded-full bg-[#7A6B62]" /> Fiat Balance
                    </div>
                    <div className="text-lg font-bold text-[#3A2B22]">$12,480.50</div>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button className="flex-1 py-4 px-6 bg-[#E86A45] hover:bg-[#D65A35] text-white rounded-2xl font-bold transition-all shadow-[0_4px_16px_rgba(232,106,69,0.3)] flex items-center justify-center gap-2">
                    <ArrowDownLeft className="w-5 h-5" />
                    Deposit
                  </button>
                  <button className="flex-1 py-4 px-6 bg-white hover:bg-[#FFF6EC] border-2 border-[#FFEBE1] text-[#E86A45] rounded-2xl font-bold transition-all flex items-center justify-center gap-2">
                    <ArrowUpRight className="w-5 h-5" />
                    Withdraw
                  </button>
                </div>
              </div>
            </div>

            {/* Right Card / Decorative CTA */}
            <div className="bg-gradient-to-br from-[#FFEBE1]/80 to-white rounded-[2rem] p-8 shadow-[0_8px_32px_rgba(180,90,40,0.04)] border border-white flex flex-col relative overflow-hidden">
              <div className="absolute top-8 right-8 text-[#E86A45]/10">
                <CreditCard className="w-32 h-32" strokeWidth={1} />
              </div>
              
              <div className="flex-1 flex flex-col justify-center max-w-[240px] relative z-10">
                <h3 className="text-2xl font-bold font-['Plus_Jakarta_Sans',sans-serif] text-[#3A2B22] mb-3">Your Cards</h3>
                <p className="text-[#7A6B62] leading-relaxed mb-8">Manage your virtual and physical cards. View PINs, set limits, or freeze cards instantly.</p>
              </div>

              <div className="mt-auto relative z-10">
                <button className="w-full py-4 px-6 bg-white hover:bg-[#FFF6EC] text-[#3A2B22] rounded-2xl font-bold transition-all shadow-sm border border-[#F0E4D8] flex items-center justify-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#E86A45]" />
                  Card Actions
                </button>
              </div>
            </div>
            
          </div>

          {/* Table Panel */}
          <div className="bg-white rounded-[2rem] shadow-[0_8px_32px_rgba(180,90,40,0.06)] border border-white overflow-hidden flex flex-col">
            
            {/* Toolbar */}
            <div className="p-6 border-b border-[#F0E4D8]/60 flex items-center justify-between bg-white">
              <div className="relative w-72">
                <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[#B5A69D]" />
                <input 
                  type="text" 
                  placeholder="Search assets..." 
                  className="w-full pl-12 pr-4 py-3 bg-[#FFF6EC]/50 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#E86A45]/30 text-[#4A3B32] placeholder:text-[#B5A69D] font-medium"
                />
              </div>

              <div className="flex bg-[#FFF6EC] p-1.5 rounded-2xl">
                {['All', 'Spot', 'Favorites'].map((tab) => (
                  <button 
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                      activeTab === tab 
                        ? 'bg-white text-[#E86A45] shadow-sm' 
                        : 'text-[#9A8B82] hover:text-[#4A3B32]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Table */}
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-[#FFF6EC]/30">
                    <th className="px-8 py-5 text-xs font-bold uppercase tracking-widest text-[#B5A69D]">Asset</th>
                    <th className="px-8 py-5 text-xs font-bold uppercase tracking-widest text-[#B5A69D]">Price</th>
                    <th className="px-8 py-5 text-xs font-bold uppercase tracking-widest text-[#B5A69D]">24h</th>
                    <th className="px-8 py-5 text-xs font-bold uppercase tracking-widest text-[#B5A69D]">Holdings (USD)</th>
                    <th className="px-8 py-5 text-xs font-bold uppercase tracking-widest text-[#B5A69D]">Balance (Crypto)</th>
                    <th className="px-8 py-5 text-xs font-bold uppercase tracking-widest text-[#B5A69D] text-center">Favorite</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E4D8]/40">
                  {ASSETS.map((asset, idx) => (
                    <tr key={asset.symbol} className="hover:bg-[#FFF6EC]/30 transition-colors group">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-[#FFF6EC] border border-[#FFEBE1] flex items-center justify-center text-sm font-bold text-[#E86A45]">
                            {asset.symbol[0]}
                          </div>
                          <div>
                            <div className="font-bold text-[#3A2B22]">{asset.name}</div>
                            <div className="text-sm font-medium text-[#9A8B82]">{asset.symbol}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6 font-medium text-[#4A3B32]">{asset.price}</td>
                      <td className="px-8 py-6">
                        <span className={`inline-flex items-center gap-1 font-bold ${
                          asset.changePositive ? 'text-[#4CAF50]' : 'text-[#D32F2F]'
                        }`}>
                          {asset.changePositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                          {asset.change}
                        </span>
                      </td>
                      <td className="px-8 py-6 font-medium text-[#4A3B32]">{asset.holdingsUsd}</td>
                      <td className="px-8 py-6 text-[#7A6B62] font-medium">{asset.holdingsCrypto}</td>
                      <td className="px-8 py-6 text-center">
                        <button className="text-[#B5A69D] hover:text-[#FFCA28] transition-colors focus:outline-none">
                          <Star className="w-5 h-5 inline-block" fill={asset.favorite ? "#FFCA28" : "none"} color={asset.favorite ? "#FFCA28" : "currentColor"} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
          </div>

        </div>
      </main>
    </div>
  );
}

export default Warm;
