import { Bell, Search, Settings, LogOut, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function AdminTopbar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-10 z-20 shrink-0 sticky top-0 shadow-sm">
      <div className="flex items-center gap-6 w-1/3">
        <div className="relative w-full max-w-md group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#2563eb] transition-colors" size={18} />
            <input 
                type="text" 
                placeholder="Search system resources..." 
                className="w-full bg-slate-50 text-slate-700 pl-12 pr-6 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-widest border border-slate-100 focus:border-[#2563eb] focus:outline-none transition-all outline-none placeholder:text-slate-400"
            />
        </div>
      </div>

      <div className="flex items-center gap-5">
        <button className="text-slate-400 hover:text-[#2563eb] transition-all relative p-2.5 bg-slate-50 border border-slate-100 rounded-xl hover:bg-white hover:shadow-sm">
            <Bell size={20} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white shadow-sm" />
        </button>
        <button className="text-slate-400 hover:text-[#2563eb] transition-all p-2.5 bg-slate-50 border border-slate-100 rounded-xl hover:bg-white hover:shadow-sm">
            <Settings size={20} />
        </button>
        
        <div className="h-8 border-r border-slate-200 mx-2" />

        <div className="flex items-center gap-4">
          <div className="text-right hidden md:block">
              <p className="text-xs font-bold text-slate-800 uppercase tracking-tight">{user?.name || 'Administrator'}</p>
              <p className="text-[10px] uppercase font-bold tracking-[0.1em] text-[#2563eb]">Control Node Active</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center font-bold text-[#2563eb] shadow-sm uppercase tracking-tighter">
             {user?.name?.substring(0,2) || 'AD'}
          </div>
        </div>

        <button onClick={handleLogout} className="ml-4 text-slate-400 hover:text-red-500 transition-all p-2.5 bg-slate-50 border border-slate-100 rounded-xl hover:bg-white hover:shadow-sm" title="Logout">
            <LogOut size={20} />
        </button>
      </div>
    </div>
  );
}
