import React from 'react';
import { X } from 'lucide-react';
import { getToneClasses, SemanticTone } from '../utils/formatters';

export function StatusTag({ label, tone = 'neutral' }: { label: string; tone?: SemanticTone }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium border rounded-sm ${getToneClasses(
        tone
      )} whitespace-nowrap shrink-0`}
    >
      {label}
    </span>
  );
}

export function TCodeBadge({ code }: { code: string }) {
  return (
    <span className="inline-flex items-center font-mono text-[11px] font-semibold tracking-tight px-1.5 py-0.5 bg-[#EFF4F9] text-[#0A6ED1] border border-[#D1DFED] rounded-sm whitespace-nowrap shrink-0">
      {code}
    </span>
  );
}

export function ModuleHeader({
  tcode,
  title,
  subtitle,
  actions,
}: {
  tcode: string;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-[#D9E0E6] rounded-md px-5 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <TCodeBadge code={tcode} />
          <h1 className="text-lg font-semibold tracking-tight text-[#32363A]">{title}</h1>
        </div>
        <p className="mt-0.5 text-xs text-[#6A6D70]">{subtitle}</p>
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

export function SubTabBar({
  tabs,
  active,
  onSelect,
}: {
  tabs: { id: string; label: string; tcode: string }[];
  active: string;
  onSelect: (id: string, tcode: string) => void;
}) {
  return (
    <div className="bg-white border border-[#D9E0E6] rounded-md px-3 flex items-center gap-1 overflow-x-auto">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelect(tab.id, tab.tcode)}
            className={`inline-flex items-center gap-2 px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isActive
                ? 'border-[#0A6ED1] text-[#0A6ED1]'
                : 'border-transparent text-[#6A6D70] hover:text-[#32363A]'
            }`}
          >
            <span>{tab.label}</span>
            <span className="font-mono text-[10px] text-[#89919A]">{tab.tcode}</span>
          </button>
        );
      })}
    </div>
  );
}

export function FioriDrawer({
  open,
  title,
  tcode,
  onClose,
  children,
  widthClass = 'max-w-xl',
}: {
  open: boolean;
  title: string;
  tcode?: string;
  onClose: () => void;
  children: React.ReactNode;
  widthClass?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#354A5F]/40 backdrop-blur-[1px]">
      <div className={`w-full ${widthClass} bg-white h-full border-l border-[#D9E0E6] flex flex-col shadow-xl`}>
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D9E0E6] bg-[#EFF4F9]">
          <div className="flex items-center gap-2.5 min-w-0">
            {tcode && <TCodeBadge code={tcode} />}
            <h2 className="text-sm font-semibold text-[#32363A] truncate">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded hover:bg-[#DDE6F0] text-[#32363A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <label className="block text-xs font-medium text-[#6A6D70] mb-1">
      {label}
      {required && <span className="text-[#BB0000] ml-0.5">*</span>}
    </label>
  );
}

export const inputClass =
  'w-full px-3 py-1.5 text-xs bg-white border border-[#89919A] rounded-sm text-[#32363A] focus:outline-none focus:border-[#0A6ED1] focus:ring-1 focus:ring-[#0A6ED1] disabled:bg-[#F7F7F7] disabled:text-[#6A6D70]';

export const primaryBtnClass =
  'inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0A6ED1] hover:bg-[#0854A0] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50';

export const secondaryBtnClass =
  'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0A6ED1] bg-white border border-[#0A6ED1] hover:bg-[#EFF4F9] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer';
