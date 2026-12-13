'use client';

import { type ReactNode, useState } from 'react';
import { chipClass } from '@/components/ui';

// Chip tab "Gợi ý cho bạn": nội dung các tab render sẵn ở server, chỉ đổi tab hiển thị
export function RecTabs({ tabs }: { tabs: { label: string; content: ReactNode }[] }) {
  const [active, setActive] = useState(0);
  return (
    <>
      <div className="flex gap-3 overflow-x-auto px-4 pt-4 md:px-6" role="tablist">
        {tabs.map((tab, i) => (
          <button key={tab.label} role="tab" aria-selected={i === active} className={chipClass(i === active)} onClick={() => setActive(i)}>
            {tab.label}
          </button>
        ))}
      </div>
      {tabs[active].content}
    </>
  );
}
