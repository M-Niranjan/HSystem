import React from 'react';
import UnifiedPatientDashboard from '../UnifiedPatientDashboard';

/**
 * PatientDashboard
 * Seamlessly forwards to the UnifiedPatientDashboard to ensure that every patient view
 * across the platform provides the comprehensive multi-hospital health record experience.
 */
export default function PatientDashboard({ activeTab = 'dashboard' }) {
  // Map legacy sidebar tabs to unified sections
  const tabMapping = {
    dashboard: 'overview',
    overview: 'overview',
    hospitals: 'hospitals',
    history: 'history',
    prescriptions: 'prescriptions',
    lab: 'lab',
    medications: 'medications',
    vaccinations: 'vaccinations',
    admissions: 'admissions',
    appointments: 'appointments',
    book: 'appointments',
    payments: 'payments',
    emergency: 'emergency',
    sharing: 'sharing',
    consent: 'sharing'
  };

  const targetTab = tabMapping[activeTab] || 'overview';

  return <UnifiedPatientDashboard initialTab={targetTab} />;
}
