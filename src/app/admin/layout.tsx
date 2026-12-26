import React from 'react';
import AdminTheme from '@/components/providers/AdminTheme';

// The other providers, styles and icon come from the layout of the whole site.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminTheme>
      <div className="flex flex-1 flex-col">{children}</div>
    </AdminTheme>
  );
}
