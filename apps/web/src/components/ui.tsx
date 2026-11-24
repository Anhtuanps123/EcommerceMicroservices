// Component cơ bản theo Figma (00 Design System)
import Link from 'next/link';
import { Fragment, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { PasswordInput } from './password-input';

export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');

const buttonVariants = {
  primary: 'bg-brand text-on-brand hover:bg-brand-hover',
  secondary: 'border border-brand bg-surface text-brand hover:bg-brand-subtle',
  ghost: 'text-fg-secondary hover:bg-muted hover:text-fg',
};

// Dùng chung cho <button> và <Link>/<a> có dạng nút
export const buttonClass = (variant: keyof typeof buttonVariants = 'primary', className?: string) =>
  cx(
    'inline-flex h-11 items-center justify-center gap-2 rounded-sm px-4 text-button transition-colors disabled:pointer-events-none disabled:opacity-50',
    buttonVariants[variant],
    className,
  );

export function Button({
  variant,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonVariants }) {
  return <button className={buttonClass(variant, className)} {...props} />;
}

export function Input({ error, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { error?: boolean }) {
  const classes = cx(
    'h-10 w-full rounded-sm border bg-surface px-3 text-body outline-none placeholder:text-fg-muted focus:border-brand disabled:bg-muted disabled:text-fg-muted',
    error ? 'border-error' : 'border-border',
    className,
  );
  return props.type === 'password' ? <PasswordInput className={classes} {...props} /> : <input className={classes} {...props} />;
}

// Label + Input + gợi ý / lỗi (Figma: Field)
export function Field({
  label,
  hint,
  error,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-body font-medium">{label}</span>
      <Input error={!!error} {...props} />
      {(error || hint) && <span className={cx('text-caption', error ? 'text-error' : 'text-fg-muted')}>{error ?? hint}</span>}
    </label>
  );
}

// Overlay 40% + modal giữa màn (mobile full width - 16px mỗi bên), chỉ dùng trong client component; className thay kích thước/padding mặc định
export function Modal({ onClose, className, children }: { onClose: () => void; className?: string; children: ReactNode }) {
  return (
    <div role="dialog" aria-modal className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className={cx('flex max-h-full w-full flex-col gap-4 overflow-y-auto rounded-md bg-surface shadow-popover', className ?? 'max-w-110 p-6')}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export function Banner({ tone, children }: { tone: 'success' | 'error'; children: ReactNode }) {
  return (
    <p role="status" className={cx('rounded-md px-3 py-2.5', tone === 'success' ? 'bg-success-subtle text-success' : 'bg-error-subtle text-error')}>
      {children}
    </p>
  );
}

const badgeTones = {
  brand: 'bg-brand-subtle text-brand',
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning',
  error: 'bg-error-subtle text-error',
  info: 'bg-info-subtle text-info',
  neutral: 'bg-page text-fg-secondary',
};

export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof badgeTones; children: ReactNode }) {
  return <span className={cx('inline-flex rounded-sm px-2 py-1 text-caption font-medium', badgeTones[tone])}>{children}</span>;
}

// Category Chip (thường dùng cho <Link> lọc danh mục)
export const chipClass = (active?: boolean) =>
  cx(
    'shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-body font-medium transition-colors',
    active ? 'border-brand bg-brand-subtle text-brand' : 'border-border bg-surface text-fg hover:border-brand hover:text-brand',
  );

export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <div className="flex size-20 items-center justify-center rounded-full bg-brand-subtle text-brand">
        <Icon className="size-9" />
      </div>
      <p className="text-h3">{title}</p>
      {description && <p className="text-fg-secondary">{description}</p>}
      {children}
    </div>
  );
}

// Trang chủ › ... › trang hiện tại (item cuối không có href)
// hideLastOnMobile: mobile rút gọn, bỏ mục cuối (vd tên sản phẩm)
export function Breadcrumb({ items, hideLastOnMobile }: { items: { label: string; href?: string }[]; hideLastOnMobile?: boolean }) {
  return (
    <nav className="flex min-w-0 items-center gap-2 text-fg-secondary">
      {items.map(({ label, href }, index) => {
        const hidden = hideLastOnMobile && index > 0 && index === items.length - 1 && 'hidden md:inline';
        return (
          <Fragment key={index}>
            {index > 0 && <span className={cx('text-fg-muted', hidden)}>›</span>}
            {href ? (
              <Link href={href} className="shrink-0 hover:text-brand">
                {label}
              </Link>
            ) : (
              <span className={cx('truncate text-fg', hidden)}>{label}</span>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}

// Figma: Quantity Stepper (− value +)
export function QuantityStepper({ value, max, onChange }: { value: number; max: number; onChange: (value: number) => void }) {
  const box = 'flex size-8 items-center justify-center font-medium disabled:text-fg-muted';
  return (
    <div className="flex items-center rounded-sm border border-border">
      <button type="button" className={box} disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label="Giảm">
        −
      </button>
      <input
        value={value}
        onChange={(event) => onChange(Math.min(max, Math.max(1, Number(event.target.value.replace(/\D/g, '')) || 1)))}
        className="h-8 w-12 border-x border-border text-center font-medium outline-none"
        aria-label="Số lượng"
      />
      <button type="button" className={box} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="Tăng">
        +
      </button>
    </div>
  );
}
