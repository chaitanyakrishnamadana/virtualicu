import React from 'react';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';

export default function AdminLayout({ children, activeTab, setActiveTab }) {
  return (
    <div className="flex h-screen bg-[#f6f8fb] text-slate-800 overflow-hidden relative">
      <AdminSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <div className="flex-1 flex flex-col h-full overflow-hidden relative z-10">
        <AdminTopbar />
        <main className="flex-1 p-8 overflow-y-auto custom-scrollbar space-y-8">
          {children}
        </main>
      </div>
    </div>
  );
}
