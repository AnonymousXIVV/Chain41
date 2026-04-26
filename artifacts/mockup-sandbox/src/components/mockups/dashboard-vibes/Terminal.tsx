import React, { useState, useEffect } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  ChevronDown,
  Clock,
  CreditCard,
  Download,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Search,
  Settings,
  Star,
  Upload,
  User,
  Wallet,
  Wifi,
  History,
} from "lucide-react";

const NAV_MAIN = [
  { id: "dashboard", label: "DASHBOARD", icon: LayoutDashboard, active: true },
  { id: "trades", label: "TRADES", icon: Activity },
  { id: "crypto", label: "CRYPTO ASSETS", icon: Wallet },
  { id: "cards", label: "CARDS", icon: CreditCard },
  { id: "withdrawals", label: "WITHDRAWALS", icon: Upload },
  { id: "history", label: "TRANSACTION HISTORY", icon: History },
];

const NAV_ACCOUNT = [
  { id: "notifications", label: "NOTIFICATIONS", icon: Bell, badge: 3 },
  { id: "settings", label: "SETTINGS", icon: Settings },
  { id: "profile", label: "PROFILE", icon: User },
];

const CRYPTO_DATA = [
  { symbol: "BTC", name: "Bitcoin", price: 27650.51, change: 2.3, holdingsUsd: 0.0, holdingsCrypto: 0, favorite: true },
  { symbol: "ETH", name: "Ethereum", price: 1800.12, change: -1.1, holdingsUsd: 0.0, holdingsCrypto: 0, favorite: true },
  { symbol: "SOL", name: "Solana", price: 24.18, change: 5.4, holdingsUsd: 0.0, holdingsCrypto: 0, favorite: false },
  { symbol: "ADA", name: "Cardano", price: 0.39, change: -0.2, holdingsUsd: 0.0, holdingsCrypto: 0, favorite: false },
  { symbol: "DOT", name: "Polkadot", price: 5.12, change: 1.8, holdingsUsd: 0.0, holdingsCrypto: 0, favorite: false },
];

export function Terminal() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(
        now.toISOString().replace("T", " ").substring(0, 19) + " UTC"
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen w-full flex bg-[#0A0E12] text-[#8B9CA7] font-mono text-sm selection:bg-[#1AA7B8] selection:text-[#0A0E12]">
      {/* Sidebar */}
      <aside className="w-[240px] flex-shrink-0 border-r border-[#1E2A33] bg-[#0A0E12] flex flex-col h-screen sticky top-0">
        {/* Brand */}
        <div className="h-14 flex items-center px-4 border-b border-[#1E2A33]">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 bg-[#1AA7B8] text-[#0A0E12] flex items-center justify-center font-bold text-xs tracking-tighter">
              CIQ
            </div>
            <span className="text-[#E0E7EB] font-bold tracking-widest text-xs">
              CHAIN-IQ
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar py-4 flex flex-col gap-6">
          {/* Account Balance Mini */}
          <div className="px-4">
            <div className="text-[10px] tracking-[0.15em] text-[#5C7282] mb-2 uppercase">
              Account Balance
            </div>
            <div className="space-y-1">
              <div className="flex justify-between items-center bg-[#11161D] border border-[#1E2A33] px-2 py-1.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#5C7282] uppercase text-[10px]">FIAT</span>
                </div>
                <div className="text-[#E0E7EB] tabular-nums text-xs">
                  $12,480.50
                </div>
              </div>
              <div className="flex justify-between items-center bg-[#11161D] border border-[#1E2A33] px-2 py-1.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#5C7282] uppercase text-[10px]">CRPT</span>
                </div>
                <div className="text-[#E0E7EB] tabular-nums text-xs">
                  $8,932.17
                </div>
              </div>
            </div>
          </div>

          {/* Main Menu */}
          <div className="px-2">
            <div className="px-2 text-[10px] tracking-[0.15em] text-[#5C7282] mb-2 uppercase">
              Main Menu
            </div>
            <nav className="space-y-0.5">
              {NAV_MAIN.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`flex items-center gap-3 px-2 py-1.5 text-xs transition-colors ${
                    item.active
                      ? "bg-[#1AA7B8]/10 text-[#1AA7B8] border-l-2 border-[#1AA7B8]"
                      : "text-[#8B9CA7] hover:bg-[#11161D] hover:text-[#E0E7EB] border-l-2 border-transparent"
                  }`}
                >
                  <item.icon className="w-3.5 h-3.5" />
                  <span className="tracking-wider">{item.label}</span>
                </a>
              ))}
            </nav>
          </div>

          {/* Account */}
          <div className="px-2">
            <div className="px-2 text-[10px] tracking-[0.15em] text-[#5C7282] mb-2 uppercase">
              Account
            </div>
            <nav className="space-y-0.5">
              {NAV_ACCOUNT.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="flex items-center justify-between px-2 py-1.5 text-xs text-[#8B9CA7] hover:bg-[#11161D] hover:text-[#E0E7EB] border-l-2 border-transparent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <item.icon className="w-3.5 h-3.5" />
                    <span className="tracking-wider">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="bg-[#F6B048] text-[#0A0E12] text-[9px] font-bold px-1 py-0.5 rounded-sm">
                      {item.badge}
                    </span>
                  )}
                </a>
              ))}
            </nav>
          </div>
        </div>

        {/* Bottom */}
        <div className="p-4 border-t border-[#1E2A33]">
          <a
            href="#logout"
            className="flex items-center gap-3 px-2 py-1.5 text-xs text-[#8B9CA7] hover:text-[#F6B048] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="tracking-wider uppercase">Logout</span>
          </a>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#0A0E12] relative">
        {/* Scanline overlay */}
        <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(10,14,18,0)_50%,rgba(0,0,0,0.1)_50%)] bg-[length:100%_4px] opacity-20 mix-blend-overlay z-0"></div>
        
        {/* Header */}
        <header className="h-14 flex-shrink-0 border-b border-[#1E2A33] bg-[#0A0E12] flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-4">
            <h1 className="text-[#E0E7EB] font-bold tracking-widest text-sm uppercase">
              Dashboard
            </h1>
            <div className="h-4 w-px bg-[#1E2A33]"></div>
            <div className="flex items-center gap-2 text-[#7FE08A] text-[10px] tracking-widest bg-[#7FE08A]/10 px-2 py-1 border border-[#7FE08A]/20">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7FE08A] animate-pulse"></span>
              SYS.OK
            </div>
            <div className="flex items-center gap-1.5 text-[#5C7282] text-[10px] tracking-widest">
              <Wifi className="w-3 h-3" />
              12ms
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-[#5C7282] text-[10px] tracking-widest border border-[#1E2A33] px-2 py-1 bg-[#11161D]">
              <Clock className="w-3 h-3" />
              {time || "LOADING..."}
            </div>
            
            <div className="h-4 w-px bg-[#1E2A33]"></div>

            <button className="relative text-[#8B9CA7] hover:text-[#E0E7EB] transition-colors">
              <Bell className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#F6B048] rounded-full"></span>
            </button>

            <button className="flex items-center gap-2 hover:bg-[#11161D] p-1 border border-transparent hover:border-[#1E2A33] transition-colors">
              <div className="w-6 h-6 bg-[#1AA7B8]/20 text-[#1AA7B8] border border-[#1AA7B8]/50 flex items-center justify-center text-[10px] font-bold">
                RW
              </div>
              <span className="text-xs text-[#E0E7EB] tracking-wider uppercase hidden sm:block">
                Robert Williams
              </span>
              <ChevronDown className="w-3 h-3 text-[#5C7282]" />
            </button>
          </div>
        </header>

        {/* Content Scrollable */}
        <div className="flex-1 overflow-auto p-6 z-10">
          <div className="max-w-7xl mx-auto space-y-6">
            
            {/* Top Cards Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Balance Card */}
              <div className="bg-[#11161D] border border-[#1E2A33] p-5 flex flex-col relative overflow-hidden">
                {/* Decorative corner accents */}
                <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-[#1AA7B8]"></div>
                <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-[#1AA7B8]"></div>
                
                <div className="flex justify-between items-start mb-4">
                  <div className="text-[10px] tracking-[0.15em] text-[#5C7282] uppercase flex items-center gap-2">
                    Total Account Balance
                    <div className="h-px w-8 bg-[#1E2A33]"></div>
                  </div>
                  <div className="flex items-center gap-1 text-[#7FE08A] text-[10px] tracking-wider border border-[#7FE08A]/30 bg-[#7FE08A]/10 px-1.5 py-0.5">
                    <ArrowUpRight className="w-3 h-3" />
                    +2.34% (24H)
                  </div>
                </div>

                <div className="text-4xl text-[#E0E7EB] tracking-tight tabular-nums mb-6">
                  $21,412.67
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="border-l border-[#1E2A33] pl-3">
                    <div className="text-[10px] tracking-[0.1em] text-[#5C7282] uppercase mb-1">
                      Crypto Assets
                    </div>
                    <div className="text-[#E0E7EB] text-sm tabular-nums tracking-wider">
                      $8,932.17
                    </div>
                  </div>
                  <div className="border-l border-[#1E2A33] pl-3">
                    <div className="text-[10px] tracking-[0.1em] text-[#5C7282] uppercase mb-1">
                      Fiat Balance
                    </div>
                    <div className="text-[#E0E7EB] text-sm tabular-nums tracking-wider">
                      $12,480.50
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-auto">
                  <button className="flex items-center justify-center gap-2 bg-[#1AA7B8] hover:bg-[#158a98] text-[#0A0E12] font-bold text-xs px-4 py-2 transition-colors uppercase tracking-widest">
                    <Download className="w-3.5 h-3.5" />
                    Deposit
                  </button>
                  <button className="flex items-center justify-center gap-2 bg-transparent hover:bg-[#1E2A33] border border-[#1E2A33] text-[#E0E7EB] font-bold text-xs px-4 py-2 transition-colors uppercase tracking-widest">
                    <Upload className="w-3.5 h-3.5" />
                    Withdraw
                  </button>
                </div>
              </div>

              {/* Right Card (Empty / Cards Action) */}
              <div className="bg-[#11161D] border border-[#1E2A33] p-5 flex flex-col relative">
                {/* Decorative tech background */}
                <div className="absolute inset-0 opacity-10 pointer-events-none flex items-center justify-center">
                  <svg width="100" height="100" viewBox="0 0 100 100" className="text-[#1AA7B8]">
                    <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="1" fill="none" strokeDasharray="2 4" />
                    <circle cx="50" cy="50" r="30" stroke="currentColor" strokeWidth="1" fill="none" />
                    <circle cx="50" cy="50" r="20" stroke="currentColor" strokeWidth="1" fill="none" strokeDasharray="1 2" />
                  </svg>
                </div>
                
                <div className="text-[10px] tracking-[0.15em] text-[#5C7282] uppercase mb-4 flex items-center gap-2">
                  Active Cards
                  <div className="h-px w-8 bg-[#1E2A33]"></div>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center text-center pb-8 z-10">
                   <CreditCard className="w-8 h-8 text-[#5C7282] mb-3 opacity-50" />
                   <div className="text-xs text-[#8B9CA7] tracking-wider uppercase mb-1">No Active Cards</div>
                   <div className="text-[10px] text-[#5C7282] uppercase">Issue a virtual or physical card</div>
                </div>

                <button className="w-full flex items-center justify-center gap-2 bg-[#1AA7B8]/10 hover:bg-[#1AA7B8]/20 border border-[#1AA7B8]/30 text-[#1AA7B8] font-bold text-xs px-4 py-2 transition-colors uppercase tracking-widest z-10 mt-auto">
                  <CreditCard className="w-3.5 h-3.5" />
                  Card Actions
                </button>
              </div>
            </div>

            {/* Assets Table */}
            <div className="bg-[#11161D] border border-[#1E2A33] flex flex-col">
              <div className="p-4 border-b border-[#1E2A33] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#5C7282]" />
                  <input
                    type="text"
                    placeholder="SEARCH ASSETS..."
                    className="bg-[#0A0E12] border border-[#1E2A33] text-[#E0E7EB] text-xs placeholder:text-[#5C7282] pl-8 pr-4 py-1.5 focus:outline-none focus:border-[#1AA7B8] tracking-widest uppercase w-64"
                  />
                </div>
                <div className="flex items-center gap-2 border border-[#1E2A33] p-0.5 bg-[#0A0E12]">
                  <button className="px-3 py-1 text-[10px] tracking-widest font-bold bg-[#1AA7B8] text-[#0A0E12] uppercase">
                    All
                  </button>
                  <button className="px-3 py-1 text-[10px] tracking-widest font-bold text-[#5C7282] hover:text-[#E0E7EB] uppercase">
                    Spot
                  </button>
                  <button className="px-3 py-1 text-[10px] tracking-widest font-bold text-[#5C7282] hover:text-[#E0E7EB] uppercase">
                    Favorites
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                    <tr className="bg-[#0A0E12] border-b border-[#1E2A33]">
                      <th className="px-4 py-2 text-[10px] font-normal tracking-[0.15em] text-[#5C7282] uppercase w-10 text-center">
                        Fav
                      </th>
                      <th className="px-4 py-2 text-[10px] font-normal tracking-[0.15em] text-[#5C7282] uppercase">
                        Asset
                      </th>
                      <th className="px-4 py-2 text-[10px] font-normal tracking-[0.15em] text-[#5C7282] uppercase text-right">
                        Price
                      </th>
                      <th className="px-4 py-2 text-[10px] font-normal tracking-[0.15em] text-[#5C7282] uppercase text-right">
                        24H
                      </th>
                      <th className="px-4 py-2 text-[10px] font-normal tracking-[0.15em] text-[#5C7282] uppercase text-right">
                        Holdings (USD)
                      </th>
                      <th className="px-4 py-2 text-[10px] font-normal tracking-[0.15em] text-[#5C7282] uppercase text-right">
                        Balance (Crypto)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-xs">
                    {CRYPTO_DATA.map((crypto, idx) => (
                      <tr
                        key={crypto.symbol}
                        className={`h-8 border-b border-[#1E2A33]/50 hover:bg-[#1E2A33]/30 transition-colors group ${
                          idx % 2 === 0 ? "bg-[#11161D]" : "bg-[#0A0E12]/50"
                        }`}
                      >
                        <td className="px-4 py-1 text-center">
                          <button className="text-[#5C7282] hover:text-[#F6B048] transition-colors focus:outline-none">
                            <Star
                              className="w-3.5 h-3.5 mx-auto"
                              fill={crypto.favorite ? "#F6B048" : "none"}
                              color={crypto.favorite ? "#F6B048" : "currentColor"}
                            />
                          </button>
                        </td>
                        <td className="px-4 py-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#E0E7EB] tracking-widest w-10">
                              {crypto.symbol}
                            </span>
                            <span className="text-[#5C7282] uppercase text-[10px] hidden sm:inline">
                              {crypto.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-1 text-right tabular-nums text-[#E0E7EB]">
                          ${crypto.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-1 text-right">
                          <span
                            className={`inline-flex items-center justify-end gap-1 text-[10px] tracking-wider px-1.5 py-0.5 min-w-[60px] tabular-nums ${
                              crypto.change >= 0
                                ? "text-[#7FE08A]"
                                : "text-[#F6B048]"
                            }`}
                          >
                            {crypto.change >= 0 ? "+" : ""}
                            {crypto.change.toFixed(2)}%
                          </span>
                        </td>
                        <td className="px-4 py-1 text-right tabular-nums text-[#E0E7EB]">
                          ${crypto.holdingsUsd.toFixed(2)}
                        </td>
                        <td className="px-4 py-1 text-right tabular-nums text-[#8B9CA7]">
                          {crypto.holdingsCrypto.toFixed(4)} <span className="text-[#5C7282]">{crypto.symbol}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}

export default Terminal;
