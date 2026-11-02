import { API_URL } from '@/lib/api';
import { buttonClass } from '@/components/ui';

// Divider "hoặc" + nút Google: Gateway → Google → /auth/callback#token=...
export function GoogleButton({ label }: { label: string }) {
  return (
    <>
      <div className="flex items-center gap-3 text-caption text-fg-muted">
        <span className="h-px flex-1 bg-border" />
        hoặc
        <span className="h-px flex-1 bg-border" />
      </div>
      <a href={`${API_URL}/auth/google`} className={buttonClass('secondary')}>
        {label}
      </a>
    </>
  );
}
