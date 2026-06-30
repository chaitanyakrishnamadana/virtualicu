import { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import { getAuthHeaders } from '../utils/authToken';

import AdminLayout from './admin/AdminLayout';
import AdminOverview from './admin/AdminOverview';
import AdminDoctors from './admin/AdminDoctors';
import AdminPatients from './admin/AdminPatients';
import SystemHealth from './admin/SystemHealth';
import ActivityLogs from './admin/ActivityLogs';

const AdminDashboard = () => {
    const socket = useSocket();
    const [activeTab, setActiveTab] = useState('overview');
    
    const [doctors, setDoctors] = useState([]);
    const [patients, setPatients] = useState([]);
    const [stats, setStats] = useState(null);
    const [healthData, setHealthData] = useState(null);
    const [logs, setLogs] = useState([]);

    const API_URL = import.meta.env.VITE_API_URL || `https://${window.location.hostname}:5002`;

    useEffect(() => {
        const fetchAdminData = async () => {
            try {
                const headers = getAuthHeaders();
                const [statsRes, doctorsRes, patientsRes, healthRes, logsRes] = await Promise.all([
                    fetch(`${API_URL}/api/admin/stats`, { headers }),
                    fetch(`${API_URL}/api/admin/doctors`, { headers }),
                    fetch(`${API_URL}/api/admin/patients`, { headers }),
                    fetch(`${API_URL}/api/admin/system-health`, { headers }),
                    fetch(`${API_URL}/api/admin/audit-logs`, { headers })
                ]);

                if(statsRes.ok) setStats(await statsRes.json());
                if(doctorsRes.ok) setDoctors(await doctorsRes.json());
                if(patientsRes.ok) setPatients(await patientsRes.json());
                if(healthRes.ok) setHealthData(await healthRes.json());
                if(logsRes.ok) setLogs(await logsRes.json());

            } catch (err) {
                console.error("Admin fetch error:", err);
            }
        };
        fetchAdminData();
    }, [API_URL]);

    const renderContent = () => {
        switch (activeTab) {
            case 'overview': return <AdminOverview stats={stats} />;
            case 'doctors': return <AdminDoctors doctors={doctors} />;
            case 'patients': return <AdminPatients patients={patients} />;
            case 'system': return <SystemHealth healthData={healthData} />;
            case 'logs': return <ActivityLogs logs={logs} />;
            default: return <AdminOverview stats={stats} />;
        }
    };

    return (
        <AdminLayout activeTab={activeTab} setActiveTab={setActiveTab}>
            {renderContent()}
        </AdminLayout>
    );
};

export default AdminDashboard;
