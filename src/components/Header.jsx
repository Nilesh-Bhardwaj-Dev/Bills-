import React, { useState } from 'react';
import {
  Printer,
  PlusCircle,
  Coffee,
  History,
  Save,
  LogOut,
  Users,
  Shield,
  UserCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Header({
  paperWidth,
  setPaperWidth,
  onNewBill,
  onPrint,
  onSaveBill,
  onOpenHistory,
  onOpenUsers,
  itemCount,
  savedBillsCount = 0,
}) {
  const { currentUser, isAdmin, logout, users } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const userName = currentUser?.name || currentUser?.username || 'User';
  const userRole = currentUser?.role || (isAdmin ? 'admin' : 'biller');

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3">
        {/* Main Navbar Row */}
        <div className="flex items-center justify-between gap-2">
          {/* Brand Info */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center text-white shadow-sm shrink-0">
              <Coffee className="w-5 h-5" />
            </div>
            <div className="truncate">
              <div className="flex items-center gap-1.5">
                <h1 className="text-base sm:text-xl font-bold text-slate-900 tracking-tight truncate">
                  Pretty Bakes
                </h1>
                <span className="px-1.5 py-0.2 sm:px-2 sm:py-0.5 text-[10px] sm:text-[11px] font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                  POS
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium hidden md:block">
                Rapid Restaurant Billing & Multi-User Cloud POS
              </p>
            </div>
          </div>

          {/* Desktop Navigation Items (Hidden on small mobile) */}
          <div className="hidden lg:flex items-center gap-2">
            {/* Paper Width Toggle */}
            <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-medium">
              <span className="text-slate-500 px-1.5 select-none text-[11px]">Paper:</span>
              <button
                type="button"
                onClick={() => setPaperWidth('80mm')}
                className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
                  paperWidth === '80mm'
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="80mm Thermal Paper"
              >
                80mm
              </button>
              <button
                type="button"
                onClick={() => setPaperWidth('58mm')}
                className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
                  paperWidth === '58mm'
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="58mm Thermal Paper"
              >
                58mm
              </button>
              <button
                type="button"
                onClick={() => setPaperWidth('a4')}
                className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
                  paperWidth === 'a4'
                    ? 'bg-amber-600 text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="A4 Sheet (Multiple 80mm Bills)"
              >
                A4
              </button>
            </div>

            {/* Users Button (Admin Only) */}
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenUsers}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg shadow-2xs transition-colors cursor-pointer"
                title="Manage Cashier & Admin Users"
              >
                <Users className="w-3.5 h-3.5 text-amber-700" />
                <span>Users</span>
                {users?.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 bg-amber-600 text-white text-[10px] font-bold rounded-full">
                    {users.length}
                  </span>
                )}
              </button>
            )}

            {/* Bills History Button */}
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg shadow-2xs transition-colors cursor-pointer relative"
              title="Access all previous bills"
            >
              <History className="w-3.5 h-3.5 text-amber-600" />
              <span>Bills History</span>
              {savedBillsCount > 0 && (
                <span className="ml-1 px-1.5 py-0.2 bg-amber-500 text-white text-[10px] font-bold rounded-full">
                  {savedBillsCount}
                </span>
              )}
            </button>

            {/* Save Bill */}
            <button
              type="button"
              onClick={onSaveBill}
              disabled={itemCount === 0}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                itemCount === 0
                  ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900 active:scale-95'
              }`}
            >
              <Save className="w-3.5 h-3.5 text-amber-700" />
              <span>Save</span>
            </button>

            {/* New Bill */}
            <button
              type="button"
              onClick={onNewBill}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>New Bill</span>
            </button>

            {/* Print Receipt */}
            <button
              type="button"
              onClick={onPrint}
              disabled={itemCount === 0}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer ${
                itemCount === 0
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200 active:scale-95'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
          </div>

          {/* Right Section: Mobile Buttons + User Pill */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Quick Mobile History Button */}
            <button
              type="button"
              onClick={onOpenHistory}
              className="lg:hidden p-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl relative cursor-pointer"
              title="Bills History"
            >
              <History className="w-4 h-4 text-amber-600" />
              {savedBillsCount > 0 && (
                <span className="absolute -top-1 -right-1 px-1.5 py-0.2 bg-amber-500 text-white text-[9px] font-bold rounded-full">
                  {savedBillsCount}
                </span>
              )}
            </button>

            {/* Quick Mobile Users Button (Admin Only) */}
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenUsers}
                className="lg:hidden p-2 text-slate-700 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-xl cursor-pointer"
                title="Manage Users"
              >
                <Users className="w-4 h-4 text-amber-700" />
              </button>
            )}

            {/* User Pill */}
            <div className="flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-xl border border-slate-200 text-xs">
              {isAdmin ? (
                <Shield className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              ) : (
                <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              )}
              <div className="flex flex-col text-left">
                <span className="font-bold text-slate-900 leading-tight max-w-[80px] sm:max-w-[120px] truncate">
                  {userName}
                </span>
                <span className="text-[9px] text-slate-400 font-mono capitalize leading-tight">
                  {userRole}
                </span>
              </div>
            </div>

            {/* Mobile Options Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
              title="More Options"
            >
              {isMobileMenuOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {/* Logout */}
            <button
              type="button"
              onClick={logout}
              className="p-2 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
              title={`Logged in as ${currentUser?.username}. Click to log out.`}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Mobile Bar */}
        {isMobileMenuOpen && (
          <div className="lg:hidden mt-2.5 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 animate-in slide-in-from-top-1">
            {/* Paper Width Toggle */}
            <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-medium">
              <span className="text-slate-500 px-1 text-[10px]">Paper:</span>
              <button
                type="button"
                onClick={() => setPaperWidth('80mm')}
                className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer ${
                  paperWidth === '80mm' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                80mm
              </button>
              <button
                type="button"
                onClick={() => setPaperWidth('58mm')}
                className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer ${
                  paperWidth === '58mm' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                58mm
              </button>
              <button
                type="button"
                onClick={() => setPaperWidth('a4')}
                className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer ${
                  paperWidth === 'a4' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600'
                }`}
                title="A4 Sheet (Multiple 80mm Bills)"
              >
                A4
              </button>
            </div>

            {/* Quick Actions in Mobile Bar */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onNewBill();
                  setIsMobileMenuOpen(false);
                }}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 flex items-center gap-1 cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>New Bill</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
