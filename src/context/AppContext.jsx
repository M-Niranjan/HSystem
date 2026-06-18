import React, { createContext, useState, useEffect } from 'react';
import { INITIAL_DOCTORS, INITIAL_SERVICES, INITIAL_APPOINTMENTS } from '../utils/mockData';

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
  // Navigation / Custom Router State
  const [currentView, setCurrentView] = useState('patient-home'); // patient-home, doctor-profile, diagnostics, my-appointments, doctor-dashboard, admin-panel
  const [selectedDoctorId, setSelectedDoctorId] = useState(null);
  const [selectedServiceId, setSelectedServiceId] = useState(null);

  // Load data from localStorage or fallback to initial seed data
  const [doctors, setDoctors] = useState(() => {
    const saved = localStorage.getItem('medicare_doctors');
    return saved ? JSON.parse(saved) : INITIAL_DOCTORS;
  });

  const [services, setServices] = useState(() => {
    const saved = localStorage.getItem('medicare_services');
    return saved ? JSON.parse(saved) : INITIAL_SERVICES;
  });

  const [appointments, setAppointments] = useState(() => {
    const saved = localStorage.getItem('medicare_appointments');
    return saved ? JSON.parse(saved) : INITIAL_APPOINTMENTS;
  });

  // Auth States
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('medicare_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [currentDoctor, setCurrentDoctor] = useState(() => {
    const saved = localStorage.getItem('medicare_current_doctor');
    return saved ? JSON.parse(saved) : null;
  });

  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    const saved = localStorage.getItem('medicare_admin');
    return saved === 'true';
  });

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('medicare_doctors', JSON.stringify(doctors));
  }, [doctors]);

  useEffect(() => {
    localStorage.setItem('medicare_services', JSON.stringify(services));
  }, [services]);

  useEffect(() => {
    localStorage.setItem('medicare_appointments', JSON.stringify(appointments));
  }, [appointments]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('medicare_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('medicare_user');
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentDoctor) {
      localStorage.setItem('medicare_current_doctor', JSON.stringify(currentDoctor));
    } else {
      localStorage.removeItem('medicare_current_doctor');
    }
  }, [currentDoctor]);

  useEffect(() => {
    localStorage.setItem('medicare_admin', isAdminLoggedIn ? 'true' : 'false');
  }, [isAdminLoggedIn]);

  // Toast message controller state
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // Clerk Auth Simulation Helpers
  const loginPatient = (email, fullName) => {
    const mockUser = {
      id: `usr_${Date.now()}`,
      fullName,
      primaryEmailAddress: { emailAddress: email },
      imageUrl: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(fullName)}`
    };
    setCurrentUser(mockUser);
    showToast(`Welcome back, ${fullName}!`, 'success');
  };

  const logoutPatient = () => {
    setCurrentUser(null);
    showToast('Logged out of Patient Portal', 'info');
  };

  // Doctor Auth Simulation
  const loginDoctor = (email, password) => {
    if (password !== 'password') {
      showToast('Invalid password. (Use password: "password")', 'error');
      return false;
    }
    const foundDoc = doctors.find(d => d.email.toLowerCase() === email.toLowerCase());
    if (foundDoc) {
      setCurrentDoctor(foundDoc);
      showToast(`Welcome Dr. ${foundDoc.name.split(' ').pop()}!`, 'success');
      return true;
    } else {
      showToast('Doctor profile not found with this email.', 'error');
      return false;
    }
  };

  const logoutDoctor = () => {
    setCurrentDoctor(null);
    showToast('Logged out of Doctor Portal', 'info');
  };

  // Admin Auth Simulation
  const loginAdmin = (email, password) => {
    if (email === 'admin@medicare.com' && password === 'admin123') {
      setIsAdminLoggedIn(true);
      showToast('Super Admin Session Initiated', 'success');
      return true;
    } else {
      showToast('Invalid admin credentials. Use admin@medicare.com / admin123', 'error');
      return false;
    }
  };

  const logoutAdmin = () => {
    setIsAdminLoggedIn(false);
    showToast('Logged out of Admin Panel', 'info');
  };

  // Onboard new Doctor (Super Admin)
  const addDoctor = (docData) => {
    const newDoc = {
      id: `doc_${Date.now()}`,
      rating: 4.8,
      reviewsCount: 1,
      successRate: docData.successRate || "95%",
      reviews: [{ name: "Admin", rating: 5, comment: "Onboarded medical practitioner profile." }],
      image: docData.image || "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400",
      ...docData
    };
    setDoctors(prev => [...prev, newDoc]);
    showToast(`Successfully onboarded Dr. ${docData.name}!`, 'success');
  };

  // Prune/Delete Doctor (Super Admin)
  const deleteDoctor = (docId) => {
    setDoctors(prev => prev.filter(d => d.id !== docId));
    // Also cancel all active appointments with this doctor
    setAppointments(prev => prev.map(app => {
      if (app.doctorId === docId && app.status !== 'Completed' && app.status !== 'Cancelled') {
        return { ...app, status: 'Cancelled', notes: 'Doctor removed from ecosystem.' };
      }
      return app;
    }));
    showToast('Doctor successfully removed from system.', 'warning');
  };

  // Add Lab Procedure / Diagnostic Service (Super Admin)
  const addService = (servData) => {
    const newServ = {
      id: `serv_${Date.now()}`,
      image: servData.image || "https://images.unsplash.com/photo-1579154204601-01588f351167?auto=format&fit=crop&q=80&w=400",
      ...servData
    };
    setServices(prev => [...prev, newServ]);
    showToast(`Added diagnostic procedure: ${servData.name}`, 'success');
  };

  // Book Appointment Flow (Patient Portal)
  const bookAppointment = (appointmentData) => {
    const { doctorId, serviceId, date, slot, type } = appointmentData;

    // Check if slot double-booked for Doctor appointments
    if (type === 'Doctor') {
      const isOverlapping = appointments.some(app => 
        app.type === 'Doctor' &&
        app.doctorId === doctorId &&
        app.date === date &&
        app.slot === slot &&
        app.status !== 'Cancelled'
      );

      if (isOverlapping) {
        showToast('This timeslot is already booked for this doctor. Please choose another slot.', 'error');
        return { success: false, error: 'Double booking' };
      }
    } else {
      // Diagnostic double booking check
      const isOverlappingDiag = appointments.some(app =>
        app.type === 'Diagnostics' &&
        app.serviceId === serviceId &&
        app.date === date &&
        app.slot === slot &&
        app.status !== 'Cancelled' &&
        app.patientEmail === appointmentData.patientEmail
      );

      if (isOverlappingDiag) {
        showToast('You have already booked this diagnostic service at this slot.', 'error');
        return { success: false, error: 'Double booking' };
      }
    }

    const newApp = {
      id: `app_${Date.now()}`,
      status: appointmentData.paymentMethod === 'Stripe' ? 'Confirmed' : 'Pending',
      paymentStatus: appointmentData.paymentMethod === 'Stripe' ? 'Paid' : 'Pending',
      ...appointmentData
    };

    setAppointments(prev => [newApp, ...prev]);
    showToast(`Appointment successfully scheduled for ${date} at ${slot}!`, 'success');
    return { success: true, appointment: newApp };
  };

  // Change Appointment status (Doctor or Admin)
  const updateAppointmentStatus = (appId, newStatus) => {
    setAppointments(prev => prev.map(app => {
      if (app.id === appId) {
        const updatedApp = { ...app, status: newStatus };
        if (newStatus === 'Completed') {
          updatedApp.paymentStatus = 'Paid';
        }
        return updatedApp;
      }
      return app;
    }));
    
    let type = 'success';
    if (newStatus === 'Cancelled') type = 'warning';
    showToast(`Appointment status updated to ${newStatus}.`, type);
  };

  // Toggle Doctor Active Parameters (Days / Slots)
  const updateDoctorSchedule = (doctorId, updatedDays, updatedSlots) => {
    setDoctors(prev => prev.map(d => {
      if (d.id === doctorId) {
        return { ...d, availableDays: updatedDays, availableSlots: updatedSlots };
      }
      return d;
    }));

    // If current logged-in doctor is the one being updated, update the session
    if (currentDoctor && currentDoctor.id === doctorId) {
      setCurrentDoctor(prev => ({ ...prev, availableDays: updatedDays, availableSlots: updatedSlots }));
    }
    showToast('Schedule availability settings updated.', 'success');
  };

  // Adjust Doctor Consulting Fees
  const updateDoctorFees = (doctorId, newFees) => {
    setDoctors(prev => prev.map(d => {
      if (d.id === doctorId) {
        return { ...d, fees: Number(newFees) };
      }
      return d;
    }));

    if (currentDoctor && currentDoctor.id === doctorId) {
      setCurrentDoctor(prev => ({ ...prev, fees: Number(newFees) }));
    }
    showToast(`Consultation fees adjusted to $${newFees}`, 'success');
  };

  // Custom Router navigation triggers
  const viewDoctorProfile = (docId) => {
    setSelectedDoctorId(docId);
    setCurrentView('doctor-profile');
  };

  const viewServiceDetails = (servId) => {
    setSelectedServiceId(servId);
    setCurrentView('diagnostics');
  };

  return (
    <AppContext.Provider value={{
      currentView,
      setCurrentView,
      selectedDoctorId,
      setSelectedDoctorId,
      selectedServiceId,
      setSelectedServiceId,
      doctors,
      services,
      appointments,
      currentUser,
      currentDoctor,
      isAdminLoggedIn,
      toast,
      showToast,
      loginPatient,
      logoutPatient,
      loginDoctor,
      logoutDoctor,
      loginAdmin,
      logoutAdmin,
      addDoctor,
      deleteDoctor,
      addService,
      bookAppointment,
      updateAppointmentStatus,
      updateDoctorSchedule,
      updateDoctorFees,
      viewDoctorProfile,
      viewServiceDetails
    }}>
      {children}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl border transition-all duration-300 transform translate-y-0 scale-100 animate-bounce glass-panel"
             style={{
               borderColor: toast.type === 'success' ? '#10b981' : toast.type === 'error' ? '#ef4444' : toast.type === 'warning' ? '#f59e0b' : '#3b82f6',
               borderLeftWidth: '6px'
             }}>
          <div className="flex flex-col">
            <span className="text-xs uppercase tracking-widest text-slate-400 font-bold">
              {toast.type === 'success' ? 'Success Notification' : toast.type === 'error' ? 'Security Alert' : toast.type === 'warning' ? 'System Warning' : 'System Information'}
            </span>
            <span className="text-sm font-semibold text-slate-800 mt-0.5">{toast.message}</span>
          </div>
        </div>
      )}
    </AppContext.Provider>
  );
};
