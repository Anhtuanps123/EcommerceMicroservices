'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';

// Ô tìm kiếm Header: GET /search?search=..., đang ở /search thì hiện lại từ khoá
export function SearchBox() {
  const searchParams = useSearchParams();
  const keyword = usePathname() === '/search' ? (searchParams.get('search') ?? '') : '';
  return <SearchForm key={keyword} keyword={keyword} />;
}

export function SearchForm({ keyword = '' }: { keyword?: string }) {
  return (
    <form action="/search" className="flex h-11 flex-1 items-center gap-2 rounded-sm bg-surface py-1 pr-1 pl-4">
      <input
        name="search"
        defaultValue={keyword}
        placeholder="Tìm sản phẩm theo tên..."
        className="flex-1 text-body text-fg outline-none placeholder:text-fg-muted"
      />
      <button className="flex h-9 items-center rounded-sm bg-brand px-5 text-on-brand hover:bg-brand-hover" aria-label="Tìm kiếm">
        <Search className="size-5" />
      </button>
    </form>
  );
}
