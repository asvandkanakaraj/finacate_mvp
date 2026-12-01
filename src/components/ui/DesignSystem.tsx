import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import type { MasteryState, TopicStatus } from '../../types/finacate';

/* ---------- Brand Logo Component ---------- */
export const FinacateLogo: React.FC<{
  variant?: 'primary' | 'teal' | 'symbol' | 'icon';
  className?: string;
}> = ({ variant = 'primary', className = 'h-8' }) => {
  const srcMap = {
    primary: '/brand/finacate-primary-lockup.png',
    teal: '/brand/finacate-teal-lockup.png',
    symbol: '/brand/finacate-symbol-alone.png',
    icon: '/brand/finacate-app-icon.png',
  };

  return (
    <img
      src={srcMap[variant]}
      alt="Finacate"
      className={`w-auto object-contain select-none ${className}`}
    />
  );
};

/* ---------- Buttons ---------- */
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  className = '',
  children,
  disabled,
  ...rest
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#078A84] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

  const variants = {
    primary:
      'bg-[#078A84] text-white hover:bg-[#056C69] active:bg-[#045754] shadow-xs',
    secondary:
      'bg-[#111827] text-white hover:bg-[#1F2937] active:bg-[#0B0F19]',
    outline:
      'bg-white text-[#111827] border border-[#D9E2E1] hover:bg-[#F7FAF9] hover:border-[#B8C7C5]',
    ghost:
      'bg-transparent text-[#364152] hover:bg-[#F1F5F4] hover:text-[#111827]',
    danger:
      'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] hover:bg-[#FEE2E2]',
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5',
    md: 'text-sm px-4 py-2.5',
    lg: 'text-base px-5 py-3',
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled}
      {...rest}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  );
};

/* ---------- Card ---------- */
export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}> = ({
  children,
  className = '',
  onClick,
  hoverable = false,
  padding = 'md',
}) => {
  const padMap = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };
  const interactive =
    onClick || hoverable
      ? 'cursor-pointer transition-all duration-150 hover:border-[#9CC5C2] hover:shadow-sm'
      : '';

  return (
    <div
      onClick={onClick}
      className={`bg-white border border-[#D9E2E1] rounded-2xl ${padMap[padding]} ${interactive} ${className}`}
    >
      {children}
    </div>
  );
};

/* ---------- Badges ---------- */
export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'teal' | 'neutral' | 'success' | 'warning' | 'danger' | 'charcoal';
  icon?: React.ReactNode;
  className?: string;
}> = ({ children, tone = 'neutral', icon, className = '' }) => {
  const tones = {
    teal: 'bg-[#DDF4F1] text-[#056C69] border-[#B6E6E0]',
    neutral: 'bg-[#F2F5F4] text-[#364152] border-[#D9E2E1]',
    success: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
    warning: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    danger: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    charcoal: 'bg-[#111827] text-white border-[#111827]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${tones[tone]} ${className}`}
    >
      {icon}
      {children}
    </span>
  );
};

export const MasteryBadge: React.FC<{ mastery: MasteryState }> = ({ mastery }) => {
  const map: Record<
    MasteryState,
    { label: string; tone: 'neutral' | 'warning' | 'teal' | 'success' }
  > = {
    not_started: { label: 'Not started', tone: 'neutral' },
    introduced: { label: 'Introduced', tone: 'neutral' },
    learning: { label: 'Learning', tone: 'warning' },
    proficient: { label: 'Proficient', tone: 'teal' },
    mastered: { label: 'Mastered', tone: 'success' },
  };
  const cfg = map[mastery];
  return (
    <Badge
      tone={cfg.tone}
      icon={
        mastery === 'mastered' ? (
          <Sparkles className="w-3 h-3" />
        ) : mastery === 'proficient' ? (
          <CheckCircle2 className="w-3 h-3" />
        ) : undefined
      }
    >
      {cfg.label}
    </Badge>
  );
};

export const TopicStatusBadge: React.FC<{ status: TopicStatus }> = ({ status }) => {
  const map: Record<
    TopicStatus,
    { label: string; tone: 'neutral' | 'warning' | 'teal' | 'success'; icon?: React.ReactNode }
  > = {
    locked: {
      label: 'Locked',
      tone: 'neutral',
      icon: <Lock className="w-3 h-3" />,
    },
    available: { label: 'Available', tone: 'teal' },
    in_progress: { label: 'In progress', tone: 'warning' },
    completed: {
      label: 'Completed',
      tone: 'teal',
      icon: <CheckCircle2 className="w-3 h-3" />,
    },
    mastered: {
      label: 'Mastered',
      tone: 'success',
      icon: <Sparkles className="w-3 h-3" />,
    },
  };
  const cfg = map[status];
  return (
    <Badge tone={cfg.tone} icon={cfg.icon}>
      {cfg.label}
    </Badge>
  );
};

/* ---------- Labeled Progress Bar (Brand Book Section 12 & 13) ---------- */
export const ProgressBar: React.FC<{
  value: number; // 0..100
  label?: string;
  valueLabel?: string;
  size?: 'sm' | 'md';
  tone?: 'teal' | 'charcoal' | 'amber';
}> = ({ value, label, valueLabel, size = 'md', tone = 'teal' }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const heights = { sm: 'h-1.5', md: 'h-2.5' };
  const fills = {
    teal: 'bg-[#078A84]',
    charcoal: 'bg-[#111827]',
    amber: 'bg-[#D97706]',
  };

  return (
    <div className="w-full">
      {(label || valueLabel) && (
        <div className="flex items-center justify-between text-xs mb-1.5">
          {label && <span className="font-medium text-[#364152]">{label}</span>}
          {valueLabel && (
            <span className="font-semibold text-[#111827] tabular-nums">
              {valueLabel}
            </span>
          )}
        </div>
      )}
      <div
        className={`w-full bg-[#E6ECEB] rounded-full overflow-hidden ${heights[size]}`}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`${heights[size]} ${fills[tone]} rounded-full transition-all duration-300`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};

/* ---------- Disclosure Banner (Demo Data / Virtual Money Notice) ---------- */
export const DisclosureBanner: React.FC<{
  label: string;
  detail?: string;
  tone?: 'neutral' | 'teal' | 'amber';
}> = ({ label, detail, tone = 'neutral' }) => {
  const styles = {
    neutral: 'bg-[#F2F5F4] border-[#D9E2E1] text-[#364152]',
    teal: 'bg-[#EEF8F7] border-[#B6E6E0] text-[#056C69]',
    amber: 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]',
  };
  return (
    <div
      className={`flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-xl border text-xs ${styles[tone]}`}
    >
      <Info className="w-3.5 h-3.5 shrink-0" />
      <span className="font-semibold">{label}</span>
      {detail && <span className="text-[#667085] hidden sm:inline">• {detail}</span>}
    </div>
  );
};

/* ---------- Modal ---------- */
export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className={`bg-white border border-[#D9E2E1] rounded-2xl shadow-xl w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto animate-page-enter`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-[#D9E2E1]">
          <div>
            <h3 className="text-lg font-bold text-[#111827]">{title}</h3>
            {subtitle && (
              <p className="text-xs text-[#667085] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#667085] hover:text-[#111827] hover:bg-[#F7FAF9] cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
};

/* ---------- Toast / Feedback Alert ---------- */
export const InlineAlert: React.FC<{
  tone?: 'success' | 'error' | 'info';
  title: string;
  description?: string;
  onDismiss?: () => void;
}> = ({ tone = 'info', title, description, onDismiss }) => {
  const styles = {
    success: 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]',
    error: 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]',
    info: 'bg-[#EEF8F7] border-[#B6E6E0] text-[#056C69]',
  };
  return (
    <div
      className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border ${styles[tone]}`}
    >
      <div className="flex items-start gap-2.5">
        {tone === 'error' ? (
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
        )}
        <div>
          <p className="text-xs font-bold">{title}</p>
          {description && (
            <p className="text-xs opacity-90 mt-0.5 leading-relaxed">
              {description}
            </p>
          )}
        </div>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

/* ---------- Currency & Number Formatters (Indian Format ₹1,00,000) ---------- */
export function formatINR(amount: number, decimals = 0): string {
  const isNeg = amount < 0;
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${isNeg ? '-₹' : '₹'}${formatted}`;
}

export function formatSignedPercent(pct: number): string {
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}
