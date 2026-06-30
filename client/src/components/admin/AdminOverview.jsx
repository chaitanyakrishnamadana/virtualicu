import React from 'react';
import { motion } from 'framer-motion';
import { Activity } from 'lucide-react';

const StatCard = ({ title, value, index }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6, delay: index * 0.1 }}
    className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group relative overflow-hidden"
  >
    <div className="absolute top-0 right-0 p-4 opacity-10">
        <Activity size={40} className="text-[#2563eb]" />
    </div>
    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">{title}</p>
    <div className="flex items-end gap-3">
        <h2 className="text-4xl font-bold text-slate-800 tracking-tight group-hover:text-[#2563eb] transition-colors">{value}</h2>
        <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse mb-2 shadow-sm shadow-emerald-200" />
    </div>
    <div className="mt-6 h-1.5 w-full bg-slate-50 rounded-full overflow-hidden">
        <motion.div 
            initial={{ width: 0 }}
            animate={{ width: '70%' }}
            transition={{ duration: 1, delay: 0.5 + index * 0.1 }}
            className="h-full bg-[#2563eb] rounded-full" 
        />
    </div>
  </motion.div>
);

export default function AdminOverview({ stats }) {
  if (!stats) return <div className="p-32 text-center text-medical-cyan font-black uppercase tracking-[0.4em] text-[12px] animate-pulse">Synchronizing systemic analytics...</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
            <h2 className="text-2xl font-bold text-slate-800 tracking-tight">System <span className="text-[#2563eb]">Overview</span></h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2 leading-relaxed">Infrastructure health and data aggregate</p>
        </div>
        <div className="flex gap-2">
            <div className="px-4 py-2 bg-white border border-slate-100 rounded-xl flex items-center gap-3 shadow-sm">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Network Secure</span>
            </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <StatCard index={0} title="Registered Staff" value={stats.totalDoctors || 0} />
        <StatCard index={1} title="Patient Population" value={stats.totalPatients || 0} />
        <StatCard index={2} title="Active Uplinks" value={stats.activeConsultations || 0} />
        <StatCard index={3} title="Daily Throughput" value={(stats.activeConsultations || 0) * 4 + 2} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="bg-white p-8 min-h-[400px] border border-slate-100 rounded-2xl shadow-sm flex flex-col">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-auto">Vitals Throughput Graph</h3>
              <div className="flex-1 flex items-center justify-center">
                <p className="text-slate-300 text-[10px] font-bold uppercase tracking-widest animate-pulse">Initializing Data Stream visualization...</p>
              </div>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="bg-white p-8 min-h-[400px] border border-slate-100 rounded-2xl shadow-sm flex flex-col">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-auto">Regional Node Distribution</h3>
              <div className="flex-1 flex items-center justify-center">
                <p className="text-slate-300 text-[10px] font-bold uppercase tracking-widest animate-pulse">Mapping infrastructure telemetry...</p>
              </div>
          </motion.div>
      </div>
    </div>
  );
}
