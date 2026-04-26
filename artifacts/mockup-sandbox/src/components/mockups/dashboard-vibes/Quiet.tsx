import React from 'react';
import { 
  LayoutDashboard, 
  ArrowLeftRight, 
  Wallet, 
  CreditCard, 
  ArrowUpRight, 
  History, 
  Bell, 
  Settings, 
  User, 
  LogOut,
  ChevronDown,
  ArrowDownToLine,
  Search,
  Star
} from 'lucide-react';

export function Quiet() {
  return (
    <div className="min-h-screen w-full flex bg-[#F6F1E8] text-[#1F1B16] font-['Inter',sans-serif] selection:bg-[#E3D8C8]">
      {/* Sidebar */}
      <aside className="w-[240px] flex-shrink-0 border-r border-[#E3D8C8] flex flex-col">
        {/* Brand */}
        <div className="h-[72px] px-6 flex items-center gap-3 border-b border-[#E3D8C8]">
          <div className="w-8 h-8 flex items-center justify-center border border-[#1F1B16] font-['Playfair_Display',serif] text-sm tracking-wider bg-[#FBF8F2]">
            CIQ
          </div>
          <span className="font-['Playfair_Display',serif] tracking-widest text-sm uppercase">Chain-IQ</span>
        </div>

        <div className="flex-1 overflow-y-auto py-8 px-6 flex flex-col gap-10">
          {/* Account Balance Summary */}
          <div className="flex flex-col gap-4">
            <h3 className="text-[10px] tracking-[0.2em] uppercase text-[#7A7367] font-medium">Account Balance</h3>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center text-sm">
                <span className="text-[#7A7367]">Fiat</span>
                <span className="font-['Playfair_Display',serif]">$12,480.50</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-[#7A7367]">Crypto</span>
                <span className="font-['Playfair_Display',serif]">$8,932.17</span>
              </div>
            </div>
          </div>

          {/* Main Menu */}
          <div className="flex flex-col gap-4">
            <h3 className="text-[10px] tracking-[0.2em] uppercase text-[#7A7367] font-medium">Main Menu</h3>
            <nav className="flex flex-col gap-1">
              <NavItem icon={<LayoutDashboard size={14} strokeWidth={1.5} />} label="Dashboard" active />
              <NavItem icon={<ArrowLeftRight size={14} strokeWidth={1.5} />} label="Trades" />
              <NavItem icon={<Wallet size={14} strokeWidth={1.5} />} label="Crypto Assets" />
              <NavItem icon={<CreditCard size={14} strokeWidth={1.5} />} label="Cards" />
              <NavItem icon={<ArrowUpRight size={14} strokeWidth={1.5} />} label="Withdrawals" />
              <NavItem icon={<History size={14} strokeWidth={1.5} />} label="Transaction History" />
            </nav>
          </div>

          {/* Account */}
          <div className="flex flex-col gap-4">
            <h3 className="text-[10px] tracking-[0.2em] uppercase text-[#7A7367] font-medium">Account</h3>
            <nav className="flex flex-col gap-1">
              <NavItem icon={<Bell size={14} strokeWidth={1.5} />} label="Notifications" />
              <NavItem icon={<Settings size={14} strokeWidth={1.5} />} label="Settings" />
              <NavItem icon={<User size={14} strokeWidth={1.5} />} label="Profile" />
            </nav>
          </div>
        </div>

        {/* Logout */}
        <div className="p-6 border-t border-[#E3D8C8]">
          <button className="flex items-center gap-3 text-sm text-[#7A7367] hover:text-[#1F1B16] transition-colors w-full group">
            <LogOut size={14} strokeWidth={1.5} className="group-hover:-translate-x-1 transition-transform" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-[72px] px-10 flex items-center justify-between border-b border-[#E3D8C8]">
          <h1 className="font-['Playfair_Display',serif] text-2xl tracking-wide">Dashboard</h1>
          
          <div className="flex items-center gap-6">
            <button className="text-[#7A7367] hover:text-[#1F1B16] transition-colors relative">
              <Bell size={18} strokeWidth={1.5} />
              <span className="absolute top-0 right-0 w-1.5 h-1.5 bg-[#8C988F] rounded-full"></span>
            </button>
            <div className="w-[1px] h-4 bg-[#E3D8C8]"></div>
            <button className="flex items-center gap-3 hover:opacity-70 transition-opacity">
              <div className="w-8 h-8 rounded-full border border-[#E3D8C8] flex items-center justify-center text-xs font-['Playfair_Display',serif] bg-[#FBF8F2]">
                RW
              </div>
              <span className="text-sm font-medium">Robert Williams</span>
              <ChevronDown size={14} strokeWidth={1.5} className="text-[#7A7367]" />
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-10 flex flex-col gap-10">
          
          {/* Top Cards Row */}
          <div className="grid grid-cols-2 gap-8">
            {/* Balance Card */}
            <div className="bg-[#FBF8F2] border border-[#E3D8C8] p-8 flex flex-col justify-between">
              <div className="flex justify-between items-start mb-12">
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] tracking-[0.2em] uppercase text-[#7A7367]">Total Account Balance</span>
                  <div className="flex items-baseline gap-3">
                    <span className="font-['Playfair_Display',serif] text-5xl tracking-tight">$21,412.67</span>
                    <span className="text-sm text-[#8C988F] flex items-center gap-1">
                      <ArrowUpRight size={12} strokeWidth={2} />
                      +2.34% (24h)
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-8">
                <div className="grid grid-cols-2 gap-8 pt-6 border-t border-[#E3D8C8]">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-[#7A7367]">Crypto Assets</span>
                    <span className="font-['Playfair_Display',serif] text-lg">$8,932.17</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-[#7A7367]">Fiat Balance</span>
                    <span className="font-['Playfair_Display',serif] text-lg">$12,480.50</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button className="h-10 border border-[#1F1B16] text-sm tracking-wide hover:bg-[#1F1B16] hover:text-[#FBF8F2] transition-colors flex items-center justify-center gap-2">
                    <ArrowDownToLine size={14} strokeWidth={1.5} />
                    Deposit
                  </button>
                  <button className="h-10 border border-[#E3D8C8] text-sm tracking-wide hover:border-[#1F1B16] transition-colors flex items-center justify-center gap-2">
                    <ArrowUpRight size={14} strokeWidth={1.5} />
                    Withdraw
                  </button>
                </div>
              </div>
            </div>

            {/* Right Card / Decorative */}
            <div className="border border-[#E3D8C8] p-8 flex flex-col bg-gradient-to-br from-[#F6F1E8] to-[#FBF8F2] relative overflow-hidden group">
              <div className="absolute -right-20 -top-20 w-64 h-64 border border-[#E3D8C8] rounded-full opacity-50"></div>
              <div className="absolute -right-10 -top-10 w-48 h-48 border border-[#E3D8C8] rounded-full opacity-50"></div>
              
              <div className="flex-1 flex flex-col justify-center">
                <span className="font-['Playfair_Display',serif] text-xl italic text-[#7A7367] mb-2">Chain-IQ Black</span>
                <p className="text-sm text-[#7A7367] leading-relaxed max-w-[240px]">
                  Unrestricted limits. Priority routing. Zero foreign transaction fees.
                </p>
              </div>

              <button className="w-full h-10 border border-[#E3D8C8] text-sm tracking-wide hover:border-[#1F1B16] transition-colors bg-[#FBF8F2] flex items-center justify-center gap-2 mt-auto z-10">
                <CreditCard size={14} strokeWidth={1.5} />
                Card Actions
              </button>
            </div>
          </div>

          {/* Table Panel */}
          <div className="flex flex-col gap-6">
            <div className="flex justify-between items-end border-b border-[#E3D8C8] pb-4">
              <div className="relative">
                <Search size={14} strokeWidth={1.5} className="absolute left-0 top-1/2 -translate-y-1/2 text-[#7A7367]" />
                <input 
                  type="text" 
                  placeholder="Search assets..." 
                  className="bg-transparent border-none pl-6 text-sm focus:outline-none placeholder:text-[#7A7367] w-64"
                />
              </div>
              <div className="flex gap-6 text-sm">
                <button className="text-[#1F1B16] border-b border-[#1F1B16] pb-1">All</button>
                <button className="text-[#7A7367] hover:text-[#1F1B16] transition-colors pb-1">Spot</button>
                <button className="text-[#7A7367] hover:text-[#1F1B16] transition-colors pb-1">Favorites</button>
              </div>
            </div>

            <div className="w-full">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E3D8C8]">
                    <th className="py-3 font-normal text-[10px] tracking-[0.2em] uppercase text-[#7A7367]">Asset</th>
                    <th className="py-3 font-normal text-[10px] tracking-[0.2em] uppercase text-[#7A7367] text-right">Price</th>
                    <th className="py-3 font-normal text-[10px] tracking-[0.2em] uppercase text-[#7A7367] text-right">24H</th>
                    <th className="py-3 font-normal text-[10px] tracking-[0.2em] uppercase text-[#7A7367] text-right">Holdings (USD)</th>
                    <th className="py-3 font-normal text-[10px] tracking-[0.2em] uppercase text-[#7A7367] text-right">Balance (Crypto)</th>
                    <th className="py-3 font-normal text-[10px] tracking-[0.2em] uppercase text-[#7A7367] text-center w-16">Fav</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  <TableRow 
                    asset="Bitcoin" ticker="BTC" 
                    price="27,650.51" 
                    change="+2.30" 
                    holdings="0.00" 
                    balance="0 BTC" 
                    fav 
                  />
                  <TableRow 
                    asset="Ethereum" ticker="ETH" 
                    price="1,800.12" 
                    change="-1.10" 
                    holdings="0.00" 
                    balance="0 ETH" 
                    fav 
                  />
                  <TableRow 
                    asset="Solana" ticker="SOL" 
                    price="24.18" 
                    change="+5.40" 
                    holdings="0.00" 
                    balance="0 SOL" 
                  />
                  <TableRow 
                    asset="Cardano" ticker="ADA" 
                    price="0.39" 
                    change="-0.20" 
                    holdings="0.00" 
                    balance="0 ADA" 
                  />
                  <TableRow 
                    asset="Polkadot" ticker="DOT" 
                    price="5.12" 
                    change="+1.80" 
                    holdings="0.00" 
                    balance="0 DOT" 
                  />
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <button className={`flex items-center gap-3 px-3 py-2 text-sm transition-colors ${
      active 
        ? "text-[#1F1B16] bg-[#FBF8F2] border border-[#E3D8C8]" 
        : "text-[#7A7367] hover:text-[#1F1B16] border border-transparent"
    }`}>
      {icon}
      <span>{label}</span>
    </button>
  );
}

function TableRow({ asset, ticker, price, change, holdings, balance, fav = false }: {
  asset: string, ticker: string, price: string, change: string, holdings: string, balance: string, fav?: boolean
}) {
  const isPositive = change.startsWith('+');
  return (
    <tr className="border-b border-[#E3D8C8] hover:bg-[#FBF8F2] transition-colors group">
      <td className="py-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full border border-[#E3D8C8] flex items-center justify-center bg-[#F6F1E8] text-xs font-['Playfair_Display',serif]">
            {ticker.charAt(0)}
          </div>
          <div className="flex flex-col">
            <span className="font-medium text-[#1F1B16]">{asset}</span>
            <span className="text-xs text-[#7A7367]">{ticker}</span>
          </div>
        </div>
      </td>
      <td className="py-4 text-right font-['Playfair_Display',serif]">${price}</td>
      <td className={`py-4 text-right ${isPositive ? 'text-[#8C988F]' : 'text-[#B48F8C]'}`}>
        {change}%
      </td>
      <td className="py-4 text-right font-['Playfair_Display',serif]">${holdings}</td>
      <td className="py-4 text-right font-['Playfair_Display',serif] text-[#7A7367]">{balance}</td>
      <td className="py-4 text-center">
        <button className={`hover:text-[#1F1B16] transition-colors ${fav ? 'text-[#1F1B16]' : 'text-[#E3D8C8] opacity-0 group-hover:opacity-100'}`}>
          <Star size={14} strokeWidth={1.5} fill={fav ? "currentColor" : "none"} />
        </button>
      </td>
    </tr>
  );
}

export default Quiet;
