import React from 'react';
import { LayoutDashboard, Users, Stethoscope, Calendar, Activity, Database } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AdminSidebar({ activeTab, setActiveTab }) {
  const menuItems = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={18} /> },
    { id: 'doctors', label: 'Doctors', icon: <Stethoscope size={18} /> },
    { id: 'patients', label: 'Patients', icon: <Users size={18} /> },
    { id: 'appointments', label: 'Appointments', icon: <Calendar size={18} /> },
    { id: 'system', label: 'System Health', icon: <Activity size={18} /> },
    { id: 'logs', label: 'Activity Logs', icon: <Database size={18} /> },
  ];

  return (
    <div className="w-[280px] bg-white flex flex-col h-screen overflow-hidden z-20 shrink-0 border-r border-slate-200 shadow-sm">
      <div className="p-8 border-b border-slate-100 relative group">
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight uppercase leading-none">
            Virtual <span className="text-[#2563eb]">ICU</span>
        </h1>
        <p className="text-[10px] font-bold uppercase text-slate-400 tracking-widest mt-2 italic">Control Panel</p>
      </div>

      <nav className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar">
        {menuItems.map(item => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all text-[11px] font-bold uppercase tracking-widest
              ${activeTab === item.id 
                ? 'bg-blue-50 text-[#2563eb] border border-blue-100 shadow-sm' 
                : 'text-slate-500 border border-transparent hover:bg-slate-50 hover:text-slate-800'}`}
          >
            <span className={activeTab === item.id ? 'text-[#2563eb]' : 'text-slate-400'}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>
      
      <div className="p-6 border-t border-slate-100">
        <div className="text-[10px] font-bold text-slate-300 text-center uppercase tracking-widest italic">
            Core Engine v4.2.0
        </div>
      </div>
    </div>
  );
}
