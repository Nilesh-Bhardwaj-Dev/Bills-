import React from 'react';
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

  const userName = currentUser?.name || currentUser?.username || 'User';
  const userRole = currentUser?.role || (isAdmin ? 'admin' : 'biller');

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand Info */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center text-white shadow-sm">
            <Coffee className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Pretty Bakes & Cafe
              </h1>
              <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Cloud POS
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium hidden sm:block">
              Rapid Restaurant Billing & Multi-User Cloud Bill Archive
            </p>
          </div>
        </div>

        {/* Paper Size Selector & Quick Actions */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Thermal Paper Width Toggle */}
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
              title="Standard 80mm Thermal Paper"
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
              title="Compact 58mm Thermal Paper"
            >
              58mm
            </button>
          </div>

          {/* Manage Users Button (Visible to Admin) */}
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
            title="Access all previous bills from anywhere"
          >
            <History className="w-3.5 h-3.5 text-amber-600" />
            <span>Bills History</span>
            {savedBillsCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-amber-500 text-white text-[10px] font-bold rounded-full">
                {savedBillsCount}
              </span>
            )}
          </button>

          {/* Save Bill Button */}
          <button
            type="button"
            onClick={onSaveBill}
            disabled={itemCount === 0}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
              itemCount === 0
                ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900 active:scale-95'
            }`}
            title={itemCount === 0 ? 'Add items to save' : 'Save Bill (Ctrl+S)'}
          >
            <Save className="w-3.5 h-3.5 text-amber-700" />
            <span>Save Bill</span>
          </button>

          {/* New Bill Button */}
          <button
            type="button"
            onClick={onNewBill}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors cursor-pointer"
            title="Start a new blank bill (Alt+N)"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Bill</span>
          </button>

          {/* Print Button */}
          <button
            type="button"
            onClick={onPrint}
            disabled={itemCount === 0}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer ${
              itemCount === 0
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200 active:scale-95'
            }`}
            title={itemCount === 0 ? 'Add items to print' : 'Print Receipt (Ctrl+P)'}
          >
            <Printer className="w-4 h-4" />
            <span>Print Receipt</span>
          </button>

          {/* Current User Badge & Logout */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 text-xs">
              {isAdmin ? (
                <Shield className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              ) : (
                <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              )}
              <div className="flex flex-col">
                <span className="font-bold text-slate-900 leading-tight">
                  {userName}
                </span>
                <span className="text-[10px] text-slate-500 font-mono capitalize leading-tight">
                  {userRole}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
              title={`Logged in as ${currentUser?.username}. Click to log out.`}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
