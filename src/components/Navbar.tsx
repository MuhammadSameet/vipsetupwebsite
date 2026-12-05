import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import type { UserProfile } from '../types';

interface NavbarProps {
  bagCount: number;
  user: UserProfile | null;
  isAdmin: boolean;
  onOpenBag: () => void;
  onOpenTracker: () => void;
  onOpenAccount: () => void;
  onOpenAdmin: () => void;
}

export function Navbar({
  bagCount,
  user,
  isAdmin,
  onOpenBag,
  onOpenTracker,
  onOpenAccount,
  onOpenAdmin,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 border-b border-[#F0DCD6] text-[#1C1513] shadow-[0_1px_12px_rgba(198,35,29,0.05)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-3 sm:gap-6 lg:gap-8">
        {/* Zone 1: Single-line VIP Setup Brand Wordmark matching menu.png */}
        <a
          href="#hero"
          className="font-display text-lg sm:text-2xl font-bold tracking-[0.02em] text-[#C6231D] whitespace-nowrap shrink-0"
        >
          VIP <span className="text-[#FFB412]">SETUP</span>
        </a>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-semibold text-[#3B2E2A]">
          <a
            href="#menu"
            className="hover:text-[#C6231D] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#FFB412]"
          >
            Menu
          </a>
          <a
            href="#reviews"
            className="hover:text-[#C6231D] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#FFB412]"
          >
            Reviews
          </a>
          <a
            href="#location"
            className="hover:text-[#C6231D] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#FFB412]"
          >
            Visit Us
          </a>
          <button
            type="button"
            onClick={onOpenTracker}
            className="hover:text-[#C6231D] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#FFB412] cursor-pointer"
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={onOpenAccount}
            className="hover:text-[#C6231D] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#FFB412] cursor-pointer"
          >
            {user ? user.name.split(' ')[0] : 'Account'}
          </button>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="hover:text-[#C6231D] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#FFB412] cursor-pointer"
          >
            {isAdmin ? 'Admin Studio' : 'Admin'}
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-[#C6231D] hover:bg-[#A61B16] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Order</span>
            <span>Bag</span>
            <span className="font-mono tabular-nums text-[#FFB412]">({bagCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-lg border border-[#F0DCD6] text-[#1C1513] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-[#F0DCD6] px-6 py-4 flex flex-col gap-3 text-sm font-medium text-[#3B2E2A]">
          <a href="#menu" onClick={() => setMobileOpen(false)} className="py-1.5 hover:text-[#C6231D]">
            Menu
          </a>
          <a href="#reviews" onClick={() => setMobileOpen(false)} className="py-1.5 hover:text-[#C6231D]">
            Reviews
          </a>
          <a href="#location" onClick={() => setMobileOpen(false)} className="py-1.5 hover:text-[#C6231D]">
            Visit Us
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenTracker();
            }}
            className="text-left py-1.5 hover:text-[#C6231D] cursor-pointer"
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAccount();
            }}
            className="text-left py-1.5 hover:text-[#C6231D] cursor-pointer"
          >
            {user ? `Account (${user.name})` : 'Sign In / Sign Up'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAdmin();
            }}
            className="text-left py-1.5 text-[#C6231D] font-semibold cursor-pointer"
          >
            Admin Studio
          </button>
        </div>
      )}
    </header>
  );
}
