import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import Footer from '../components/Footer';
import AdminDashboard from './Dashboards/AdminDashboard';
import DoctorDashboard from './Dashboards/DoctorDashboard';
import PatientDashboard from './Dashboards/PatientDashboard';
import ReceptionistDashboard from './Dashboards/ReceptionistDashboard';
import PharmacyDashboard from './Dashboards/PharmacyDashboard';
import LabDashboard from './Dashboards/LabDashboard';
import EmergencyDashboard from './Dashboards/EmergencyDashboard';

export default function Dashboard() {
  const { role, user } = useSelector(state => state.auth);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Reset tab to dashboard on role change
  useEffect(() => {
    setActiveTab('dashboard');
    setIsMobileSidebarOpen(false);
  }, [role]);

  if (!user) return null;

  const renderDashboardView = () => {
    switch (role) {
      case 'admin':
        return <AdminDashboard activeTab={activeTab} />;
      case 'doctor':
        return <DoctorDashboard activeTab={activeTab} />;
      case 'patient':
        return <PatientDashboard activeTab={activeTab} />;
      case 'receptionist':
        return <ReceptionistDashboard activeTab={activeTab} />;
      case 'pharmacist':
        return <PharmacyDashboard activeTab={activeTab} />;
      case 'lab_technician':
        return <LabDashboard activeTab={activeTab} />;
      case 'emergency':
        return <EmergencyDashboard activeTab={activeTab} />;
      default:
        return (
          <div className="text-center py-20 text-slate-500">
            <h3 className="font-bold">Access Denied</h3>
            <p className="text-xs">No matching system clearance role found for this user.</p>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 flex transition-colors overflow-x-hidden">
      {/* Responsive Role Sidebar */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        isOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
      />
      
      {/* Main Content Area */}
      <div className="flex-grow flex flex-col h-screen overflow-y-auto hide-scrollbar min-w-0">
        <Header onToggleMobileSidebar={() => setIsMobileSidebarOpen(prev => !prev)} />
        
        {/* Dynamic Inner Panel Viewport */}
        <main className="p-3.5 sm:p-6 lg:p-8 flex-grow pb-8">
          {renderDashboardView()}
        </main>

        {/* Footer inside Console Layout */}
        <Footer />
      </div>
    </div>
  );
}
