import React from 'react';
import { motion } from 'framer-motion';

export default function AdminPatients({ patients = [] }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Patient <span className="text-[#2563eb]">Registry</span></h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2 leading-relaxed">Comprehensive hospital census telemetry</p>
          </div>
          <div className="flex gap-3 w-full md:w-auto">
              <input type="text" placeholder="Search patient database..." className="flex-1 md:w-64 bg-white px-5 py-3.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 focus:outline-none focus:border-[#2563eb] transition-all outline-none placeholder:text-slate-400 shadow-sm" />
              <button className="px-6 py-3.5 bg-slate-50 text-slate-600 border border-slate-200 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-white hover:text-[#2563eb] transition-all shadow-sm">
                  Filter
              </button>
          </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-slate-400">Subject Telemetry</th>
                <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-slate-400">Clinical Supervisor</th>
                <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-slate-400">Admission Date</th>
                <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {patients.map((p, i) => (
               <tr key={p._id || i} className="hover:bg-slate-50 transition-all group">
                  <td className="p-5 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center font-bold text-xs text-[#2563eb]">
                          {p.name[0]}
                      </div>
                      <div>
                          <div className="font-bold text-slate-800 text-sm tracking-tight">{p.name}</div>
                          <div className="text-[9px] text-slate-400 uppercase tracking-widest mt-0.5">ID: {p._id ? p._id.substring(0,8) : 'PENDING'}</div>
                      </div>
                  </td>
                  <td className="p-5 text-[10px] font-bold text-slate-500 uppercase tracking-widest">DR. {p.primaryDoctor?.name || 'CENTRAL'}</td>
                  <td className="p-5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      {new Date(p.createdAt || Date.now()).toLocaleDateString([], { month: 'short', day: '2-digit', year: 'numeric' })}
                  </td>
                  <td className="p-5">
                      {p.isActive ? (
                          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg text-[9px] font-bold uppercase tracking-widest">Active</span>
                      ) : (
                          <span className="px-2.5 py-1 bg-slate-50 text-slate-400 border border-slate-100 rounded-lg text-[9px] font-bold uppercase tracking-widest">Discharged</span>
                      )}
                  </td>
                  <td className="p-5 text-right">
                    <button className="text-[10px] font-bold uppercase tracking-widest text-[#2563eb] border border-[#2563eb]/20 px-3 py-1.5 rounded-lg hover:bg-[#2563eb] hover:text-white transition-all opacity-0 group-hover:opacity-100 shadow-sm">View Dataset</button>
                  </td>
                </tr>
              ))}
              {patients.length === 0 && (
                  <tr>
                      <td colSpan="5" className="p-12 text-center text-slate-500 font-black uppercase tracking-widest text-sm animate-pulse">
                          No active patients
                      </td>
                  </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
