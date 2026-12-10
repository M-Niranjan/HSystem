import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import {
  fetchEmployeesThunk,
  onboardEmployeeThunk,
  updateEmployeeStatusThunk,
  deleteEmployeeThunk
} from '../store/slices/authSlice';
import AdminLoginTerminal from '../components/AdminLoginTerminal';
import CameraCaptureModal from '../components/CameraCaptureModal';
import BoundedSelect from '../components/BoundedSelect';
import DashboardShell from '../components/DashboardShell';
import UnifiedSettingsPanel from '../components/UnifiedSettingsPanel';
import SaaSModulesPanel from '../components/SaaSModulesPanel';
import PharmacyDashboard from './Dashboards/PharmacyDashboard';
import LabDashboard from './Dashboards/LabDashboard';
import ReceptionistDashboard from './Dashboards/ReceptionistDashboard';
import { buildHospitalAdminNavGroups } from '../config/navigationConfig';
import { pushAppHistory } from '../utils/router';
import { exportRecordsToCsv } from '../utils/exportCsv';
import {
  setView,
  fetchDoctorsThunk,
  fetchServicesThunk,
  fetchMedicareAdminStatsThunk,
  fetchHospitalProfileThunk,
  updateHospitalProfileThunk,
  onboardDoctorThunk,
  pruneDoctorThunk,
  onboardServiceThunk,
  updateAppointmentStatusThunk,
  triggerToast,
  showDuplicatePopup
} from '../store/slices/medicareSlice';
import { addNotification } from '../utils/notifications';
import { getDoctorPhoto } from '../utils/doctorPhoto';
import { buildDuplicateConflictPayload, isDuplicateErrorMessage } from '../utils/duplicatePopup';
import {
  Shield,
  Users,
  Stethoscope,
  DollarSign,
  CalendarCheck,
  Plus,
  Trash2,
  ShieldAlert,
  ListFilter,
  Camera,
  Upload,
  Image as ImageIcon,
  RotateCcw,
  Sparkles,
  Link as LinkIcon,
  CheckCircle2,
  XCircle,
  Clock,
  UserCheck,
  UserX,
  Building,
  KeyRound,
  Mail,
  Phone,
  Pill,
  FlaskConical,
  BedDouble,
  LogOut,
  MapPin,
  Save,
  Loader2,
  Inbox,
  ExternalLink,
  Building2,
  ScanLine,
  CreditCard,
  Package,
  LifeBuoy,
  Download,
  ShieldCheck
} from 'lucide-react';
import { getApiUrl } from '../utils/api';

const ADMIN_API_URL = getApiUrl();

const EMPLOYEE_ROLE_OPTIONS = [
  { value: 'doctor', label: '🩺 Medical Doctor / Physician' },
  { value: 'nurse', label: '🩺 Nurse (RN / ICU)' },
  { value: 'receptionist', label: '🛎️ Receptionist / Front Desk' },
  { value: 'pharmacist', label: '💊 Pharmacist' },
  { value: 'lab_technician', label: '🔬 Laboratory Technician' },
  { value: 'radiologist', label: '🩻 Radiologist / Imaging' },
  { value: 'accountant', label: '💳 Accountant / Billing' },
  { value: 'hr_manager', label: '👥 HR Manager' },
  { value: 'inventory_manager', label: '📦 Inventory Manager' }
];

const ACCOUNT_STATUS_OPTIONS = [
  { value: 'active', label: 'Active (Immediate Access)', dot: 'bg-emerald-500' },
  { value: 'approved', label: 'Approved', dot: 'bg-emerald-500' },
  { value: 'pending', label: 'Pending Approval', dot: 'bg-amber-400' },
  { value: 'disabled', label: 'Disabled / Deactivated', dot: 'bg-rose-500' }
];

const DIAGNOSTIC_IMAGE_OPTIONS = [
  { value: '/blood_pressure_3d.png', label: 'Blood Pressure Monitor (3D)' },
  { value: '/weight_scale_3d.png', label: 'Weighing Scale / BMI (3D)' },
  { value: '/blood_sugar_3d.png', label: 'Glucometer / Blood Sugar (3D)' },
  { value: '/thermometer_3d.png', label: 'Thermometer (3D)' },
  { value: '/pulse_rate_3d.png', label: 'Pulse Rate (3D)' },
  { value: '/blood_vials_3d.png', label: 'Blood Count Vials (3D)' },
  { value: '/cholesterol_3d.png', label: 'Lipid Cholesterol (3D)' },
  { value: '/urine_test_3d.png', label: 'Urine specimen (3D)' },
  { value: '/ecg_chart_3d.png', label: 'ECG Vital monitor (3D)' },
  { value: '/xray_film_3d.png', label: 'Chest X-Ray film (3D)' },
  { value: '/thyroid_3d.png', label: 'Thyroid Anatomy (3D)' },
  { value: '/eye_chart_3d.png', label: 'Eye Exam (3D)' }
];

const CATEGORY_FILTER_OPTIONS = [
  { value: 'All', label: 'All Categories' },
  { value: 'Doctor', label: 'Doctor Consultations' },
  { value: 'Diagnostics', label: 'Lab Diagnostics' }
];

const STATUS_FILTER_OPTIONS = [
  { value: 'All', label: 'All Statuses' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Confirmed', label: 'Confirmed' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Cancelled', label: 'Cancelled' }
];

export default function AdminPanel({ theme, setTheme, initialTab = '' }) {
  const dispatch = useDispatch();
  const { user, role, isAuthenticated, employees } = useSelector(state => state.auth);
  const { doctors, services, adminStats, selectedHospital, publicHospitals } = useSelector(state => state.medicare);

  const fileInputRef = useRef(null);

  // Active admin section tab (defaults to Overview Dashboard)
  const [adminTab, setAdminTab] = useState(
    initialTab === 'hospital-contact' ? 'settings' : initialTab || 'dashboard'
  );

  useEffect(() => {
    if (initialTab) {
      setAdminTab(initialTab === 'hospital-contact' ? 'settings' : initialTab);
    }
  }, [initialTab]);

  const handleSelectAdminTab = (tabId) => {
    setAdminTab(tabId);
    pushAppHistory('admin-panel', tabId);
  };

  // Hospital Main Contact Edit Form State
  const [hospPhone, setHospPhone] = useState(() => selectedHospital?.phone || '1800-452-9000');
  const [hospEmail, setHospEmail] = useState(
    () => selectedHospital?.email || selectedHospital?.contactEmail || 'support@medicareplus.health'
  );
  const [hospAddress, setHospAddress] = useState(() => selectedHospital?.address || '');
  const [hospCity, setHospCity] = useState(() => selectedHospital?.city || '');
  const [hospState, setHospState] = useState(() => selectedHospital?.state || '');
  const [hospPostalCode, setHospPostalCode] = useState(() => selectedHospital?.postalCode || '');
  const [savingHospitalContact, setSavingHospitalContact] = useState(false);

  // Onboard Employee / Doctor Form State
  const [empName, setEmpName] = useState('');
  const [empRole, setEmpRole] = useState('doctor'); // 'doctor' | 'nurse' | 'receptionist' | 'pharmacist' | 'lab_technician'
  const [empDepartment, setEmpDepartment] = useState('Cardiology');
  const [empSpecialty, setEmpSpecialty] = useState('Cardiologist');
  const [empEmployeeId, setEmpEmployeeId] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empPassword, setEmpPassword] = useState('password123');
  const [empPhone, setEmpPhone] = useState('');
  const [empGender, setEmpGender] = useState('Male'); // 'Male' | 'Female'
  const [empStatus, setEmpStatus] = useState('active'); // 'active' | 'approved' | 'pending' | 'disabled'
  const [empFees, setEmpFees] = useState('150');
  const [empDays, setDocDays] = useState(['Monday', 'Wednesday', 'Friday']);
  const [empSlotsInput, setDocSlotsInput] = useState('09:00 AM, 11:00 AM, 02:00 PM, 04:00 PM');
  const [empImage, setDocImage] = useState('');
  const [photoSourceType, setPhotoSourceType] = useState('default'); // 'default' | 'upload' | 'camera'
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  // Diagnostic setup form states
  const [diagName, setDiagName] = useState('');
  const [diagCategory, setDiagCategory] = useState('Laboratory Tests');
  const [diagFees, setDiagFees] = useState('');
  const [diagDesc, setDiagDesc] = useState('');
  const [diagChecklist, setDiagChecklist] = useState('Fast for 12 hours prior to test, Wear loose clothing');
  const [diagImage, setDiagImage] = useState('/blood_pressure_3d.png');

  // Master Queue Filters states
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterDoctor, setFilterDoctor] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  // Admin Inbox Messages State
  const [inboxMessages, setInboxMessages] = useState([]);
  const [loadingInbox, setLoadingInbox] = useState(false);

  const isAdmin = ['admin', 'hospital_admin', 'platform_super_admin'].includes((role || '').toLowerCase());
  const isPlatformAdmin = (role || '').toLowerCase() === 'platform_super_admin';
  const adminHospitalId = (!isPlatformAdmin && user?.hospitalId)
    ? user.hospitalId
    : (selectedHospital?._id || user?.hospitalId || 'hosp_default_1');
  const managedHospital =
    (publicHospitals || []).find((h) => String(h?._id || '') === String(adminHospitalId)) ||
    (String(selectedHospital?._id || '') === String(adminHospitalId) ? selectedHospital : null);
  const managedHospitalName =
    managedHospital?.name || managedHospital?.hospitalName || user?.hospitalName || 'MediCare+ Central Hospital';
  const managedHospitalCode = managedHospital?.hospitalCode || user?.hospitalCode || 'MED-001';

  // Load baseline data scoped strictly to the Admin's hospital
  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      dispatch(fetchDoctorsThunk(adminHospitalId));
      dispatch(fetchServicesThunk(adminHospitalId));
    }
  }, [dispatch, isAuthenticated, isAdmin, adminHospitalId]);

  // Load admin statistics and employee directory strictly scoped to this hospital tenant
  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      dispatch(fetchEmployeesThunk());
      dispatch(fetchMedicareAdminStatsThunk());

      const loadInbox = async () => {
        setLoadingInbox(true);
        let serverMessages = [];
        try {
          const token = localStorage.getItem('sh_token');
          const res = await axios.get(`${ADMIN_API_URL}/messages`, {
            headers: {
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
              ...(adminHospitalId ? { 'x-hospital-id': adminHospitalId } : {})
            }
          });
          if (Array.isArray(res.data?.messages)) {
            serverMessages = res.data.messages.filter(
              (m) => !m.hospitalId || m.hospitalId === adminHospitalId
            );
          }
        } catch {
          // Fallback to local inquiries store
        }
        try {
          const localInq = JSON.parse(localStorage.getItem('medicare_inquiries') || '[]');
          const mappedLocal = (Array.isArray(localInq) ? localInq : [])
            .filter((inq) => (inq.hospitalId || 'hosp_default_1') === adminHospitalId)
            .map((inq) => ({
              _id: inq.id,
              id: inq.id,
              hospitalId: inq.hospitalId || adminHospitalId,
              senderName: inq.name,
              senderEmail: inq.email || '',
              recipientName: inq.doctor || 'General Support Desk',
              recipientEmail: inq.targetEmail || '',
              subject: `MediCare+ Inquiry [${inq.id}]`,
              message: inq.message,
              channel: inq.channel || 'email',
              emailDelivered: Boolean(inq.emailDelivered),
              status: 'Unread',
              createdAt: inq.createdAt
            }));
          const combined = [...serverMessages];
          mappedLocal.forEach((loc) => {
            if (!combined.some((s) => s.message === loc.message && s.senderName === loc.senderName)) {
              combined.push(loc);
            }
          });
          setInboxMessages(combined);
        } catch {
          setInboxMessages(serverMessages);
        } finally {
          setLoadingInbox(false);
        }
      };
      loadInbox();
    }
  }, [dispatch, isAuthenticated, isAdmin, adminHospitalId]);

  // Load/sync editable hospital profile strictly for the Admin's hospital
  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      dispatch(fetchHospitalProfileThunk(adminHospitalId))
        .unwrap()
        .then((hosp) => {
          if (hosp) {
            setHospPhone(hosp.phone || '');
            setHospEmail(hosp.email || hosp.contactEmail || '');
            setHospAddress(hosp.address || '');
            setHospCity(hosp.city || '');
            setHospState(hosp.state || '');
            setHospPostalCode(hosp.postalCode || '');
          }
        })
        .catch(() => {
          // Keep defaults / selectedHospital values
        });
    }
  }, [dispatch, isAuthenticated, isAdmin, adminHospitalId]);

  if (!isAuthenticated || !isAdmin) {
    return <AdminLoginTerminal />;
  }

  // Gallery File Upload Handler
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (JPG, PNG, WEBP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('File size exceeds 5MB limit.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (loadEvt) => {
      setDocImage(loadEvt.target.result);
      setPhotoSourceType('upload');
      dispatch(triggerToast('Photo selected from gallery', 'success'));
    };
    reader.readAsDataURL(file);
  };

  // Camera Snapshot Handler
  const handleCameraCapture = (capturedDataUrl) => {
    setDocImage(capturedDataUrl);
    setPhotoSourceType('camera');
    dispatch(triggerToast('Photo captured from live camera!', 'success'));
  };

  // Reset to Default Photo Handler
  const handleResetPhoto = () => {
    setDocImage('');
    setPhotoSourceType('default');
    if (fileInputRef.current) fileInputRef.current.value = '';
    dispatch(triggerToast(`Reset to default ${empGender.toLowerCase()} photo`, 'info'));
  };

  // Onboard Employee / Doctor Submit Handler
  const handleOnboardEmployee = (e) => {
    e.preventDefault();
    if (!empName || !empEmail) {
      alert('Please enter Name and Email.');
      return;
    }

    const slotsArray = empSlotsInput
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    const defaultGenderImage = empGender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
    const finalImage = empImage || defaultGenderImage;

    const payload = {
      hospitalId: adminHospitalId,
      fullName: empName,
      role: empRole,
      department: empDepartment,
      specialization: empSpecialty,
      employeeId: empEmployeeId || `${empRole.substring(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
      email: empEmail,
      password: empPassword,
      phoneNumber: empPhone,
      gender: empGender,
      status: empStatus,
      fees: empRole === 'doctor' ? Number(empFees || 150) : 0,
      image: finalImage,
      availableDays: empDays,
      availableSlots: slotsArray
    };

    dispatch(onboardEmployeeThunk(payload))
      .unwrap()
      .then(() => {
        // If employee is a doctor, also onboard directly into doctors directory for this hospital
        if (empRole === 'doctor') {
          dispatch(onboardDoctorThunk({
            hospitalId: adminHospitalId,
            name: empName,
            gender: empGender,
            specialty: empSpecialty || empDepartment,
            fees: Number(empFees || 150),
            email: empEmail,
            password: empPassword,
            bio: `Specialist in ${empSpecialty || empDepartment}.`,
            availableDays: empDays,
            availableSlots: slotsArray,
            image: finalImage
          }));
        }

        dispatch(triggerToast(`Successfully onboarded ${empName} as ${empRole.toUpperCase()} (${empStatus})!`, 'success'));
        dispatch(fetchDoctorsThunk(adminHospitalId));
        dispatch(fetchEmployeesThunk());
        dispatch(fetchMedicareAdminStatsThunk());

        // Reset form
        setEmpName('');
        setEmpEmail('');
        setEmpPhone('');
        setEmpEmployeeId('');
        setEmpPassword('password123');
        setDocImage('');
        setPhotoSourceType('default');
      })
      .catch((err) => {
        if (isDuplicateErrorMessage(err)) {
          dispatch(
            showDuplicatePopup(
              buildDuplicateConflictPayload({
                section: 'Admin Staff & Doctor Onboarding',
                value: err.toLowerCase().includes('employee id')
                  ? empEmployeeId
                  : err.toLowerCase().includes('phone')
                    ? empPhone
                    : empEmail,
                message: err
              })
            )
          );
        } else {
          dispatch(triggerToast(err || 'Failed to onboard employee', 'error'));
        }
      });
  };

  // Update Employee Account Status (Approve / Activate / Deactivate)
  const handleToggleStatus = (employee, newStatus) => {
    dispatch(updateEmployeeStatusThunk({
      employeeId: employee.id || employee.uid,
      email: employee.email,
      newStatus
    }))
      .unwrap()
      .then(() => {
        dispatch(triggerToast(`Updated account status for ${employee.fullName || employee.email} to: ${newStatus.toUpperCase()}`, 'success'));
        dispatch(fetchEmployeesThunk());
        dispatch(fetchDoctorsThunk(adminHospitalId));
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Failed to update status', 'error'));
      });
  };

  // Delete Employee
  const handleDeleteEmployee = (employee) => {
    if (!window.confirm(`Are you sure you want to remove ${employee.fullName || employee.email} from the hospital directory?`)) return;

    if (employee.role === 'doctor') {
      dispatch(pruneDoctorThunk({ id: employee.id || employee.uid, email: employee.email }));
    }

    dispatch(deleteEmployeeThunk({
      employeeId: employee.id || employee.uid,
      email: employee.email
    }))
      .unwrap()
      .then(() => {
        dispatch(triggerToast(`Removed employee ${employee.fullName || employee.email}`, 'info'));
        dispatch(fetchEmployeesThunk());
        dispatch(fetchDoctorsThunk(adminHospitalId));
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Failed to delete employee', 'error'));
      });
  };

  // Add Lab Diagnostic Service Handler
  const handleAddDiagnostics = (e) => {
    e.preventDefault();
    const cleanDiagName = (diagName || '').trim();
    if (!cleanDiagName || !diagCategory || !diagFees) {
      dispatch(triggerToast('Please fill out Service Name, Category, and Fees.', 'warning'));
      return;
    }

    const dupService = (services || []).find(
      (s) => (s?.name || '').trim().toLowerCase() === cleanDiagName.toLowerCase()
    );
    if (dupService) {
      const msg = `Diagnostic service "${cleanDiagName}" already exists in ${dupService.category || 'this hospital catalog'}.`;
      dispatch(
        showDuplicatePopup(
          buildDuplicateConflictPayload({
            section: 'Diagnostic Services Management',
            field: 'Service Name',
            value: cleanDiagName,
            message: msg
          })
        )
      );
      return;
    }

    const checklistArray = diagChecklist
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    const servData = {
      name: cleanDiagName,
      category: diagCategory,
      fees: Number(diagFees),
      description: diagDesc || `Diagnostic procedure for ${cleanDiagName}.`,
      checklist: checklistArray,
      image: diagImage || '/blood_pressure_3d.png'
    };

    dispatch(onboardServiceThunk(servData))
      .unwrap()
      .then(() => {
        dispatch(triggerToast(`Registered diagnostic service: ${cleanDiagName}!`, 'success'));
        setDiagName('');
        setDiagFees('');
        setDiagDesc('');
      })
      .catch((err) => {
        if (isDuplicateErrorMessage(err)) {
          dispatch(
            showDuplicatePopup(
              buildDuplicateConflictPayload({
                section: 'Diagnostic Services Management',
                field: 'Service Name',
                value: cleanDiagName,
                message: err
              })
            )
          );
        } else {
          dispatch(triggerToast(err || 'Failed to add service', 'error'));
        }
      });
  };

  // Save Hospital Main Phone Number & Email Handler
  const handleSaveHospitalContact = async (e) => {
    e.preventDefault();
    const cleanPhone = hospPhone.trim();
    const cleanEmail = hospEmail.trim().toLowerCase();

    if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 6) {
      dispatch(triggerToast('Please enter a valid hospital main phone number (at least 6 digits).', 'warning'));
      return;
    }

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      dispatch(triggerToast('Please enter a valid hospital main contact email address.', 'warning'));
      return;
    }

    const currentHospId = selectedHospital?._id || user?.hospitalId;
    const otherBranches = (publicHospitals || []).filter(
      (h) => h && h._id !== currentHospId && h.hospitalCode !== selectedHospital?.hospitalCode
    );
    const dupEmailBranch = otherBranches.find(
      (h) => (h.email || h.contactEmail || '').trim().toLowerCase() === cleanEmail
    );
    if (dupEmailBranch) {
      dispatch(
        showDuplicatePopup(
          buildDuplicateConflictPayload({
            section: 'Hospital Contact Settings',
            field: 'Main Contact Email',
            value: cleanEmail,
            message: `Email "${cleanEmail}" is already registered to "${dupEmailBranch.hospitalName || dupEmailBranch.name}".`
          })
        )
      );
      return;
    }
    const normCleanPhone = cleanPhone.replace(/\D/g, '');
    const dupPhoneBranch = otherBranches.find(
      (h) => (h.phone || '').replace(/\D/g, '') === normCleanPhone
    );
    if (dupPhoneBranch) {
      dispatch(
        showDuplicatePopup(
          buildDuplicateConflictPayload({
            section: 'Hospital Contact Settings',
            field: 'Main Phone Number',
            value: cleanPhone,
            message: `Main phone number "${cleanPhone}" is already registered to "${dupPhoneBranch.hospitalName || dupPhoneBranch.name}".`
          })
        )
      );
      return;
    }

    setSavingHospitalContact(true);
    try {
      const updated = await dispatch(
        updateHospitalProfileThunk({
          phone: cleanPhone,
          email: cleanEmail,
          address: hospAddress.trim(),
          city: hospCity.trim(),
          state: hospState.trim(),
          postalCode: hospPostalCode.trim()
        })
      ).unwrap();

      dispatch(triggerToast('Hospital main phone number and email updated successfully!', 'success'));
      addNotification({
        title: 'Hospital Contact Updated',
        message: `${updated?.hospitalName || 'Hospital'} main phone (${cleanPhone}) & email (${cleanEmail}) updated.`,
        type: 'success',
        channel: 'Hospital Admin'
      });
    } catch (err) {
      if (isDuplicateErrorMessage(err)) {
        dispatch(
          showDuplicatePopup(
            buildDuplicateConflictPayload({
              section: 'Hospital Contact Settings',
              value: err.toLowerCase().includes('phone') ? cleanPhone : cleanEmail,
              message: err
            })
          )
        );
      } else {
        dispatch(triggerToast(err || 'Failed to save hospital contact details.', 'error'));
      }
    } finally {
      setSavingHospitalContact(false);
    }
  };

  const appointments = adminStats?.appointments || [];
  const totalRegisteredPatients = adminStats?.totalRegisteredUsers || 14;
  const scopedDoctors = (doctors || []).filter(
    (d) => String(d?.hospitalId || 'hosp_default_1') === String(adminHospitalId)
  );
  const totalEmployeesCount = employees.length || scopedDoctors.length;
  const combinedEarnings = adminStats?.combinedEarnings || 0;

  // Filtered Appointments
  const filteredAppointments = appointments.filter(app => {
    const matchesCategory = filterCategory === 'All' || app.type === filterCategory;
    const matchesDoctor = filterDoctor === 'All' || app.doctorId === filterDoctor;
    const matchesStatus = filterStatus === 'All' || app.status === filterStatus;
    return matchesCategory && matchesDoctor && matchesStatus;
  });

  const unreadInbox = inboxMessages.filter((m) => m.status === 'Unread').length;

  const adminNavGroups = buildHospitalAdminNavGroups({ unreadInbox });

  // Derived unique patients registered/booked at this hospital
  const uniqueHospitalPatients = Array.from(
    new Map(
      appointments
        .filter((a) => a.patientEmail || a.patientName)
        .map((a) => [
          (a.patientEmail || a.patientName).toLowerCase(),
          {
            name: a.patientName || 'Patient',
            email: a.patientEmail || '—',
            phone: a.patientPhone || '—',
            lastVisit: a.date || '—',
            lastService: a.doctorName || a.serviceName || 'Consultation'
          }
        ])
    ).values()
  );

  return (
    <DashboardShell
      workspaceTitle="Hospital Admin Console"
      roleLabel="Hospital Admin"
      hospitalName={managedHospitalName}
      hospitalCode={managedHospitalCode}
      navGroups={adminNavGroups}
      activeTab={adminTab}
      onSelectTab={handleSelectAdminTab}
      accent="blue"
      theme={theme}
      setTheme={setTheme}
      subscriptionPlan={managedHospital?.subscriptionPlan || 'ENTERPRISE'}
    >
      <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6">
        {/* HOSPITAL ADMIN DASHBOARD OVERVIEW */}
        {adminTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-3.5 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-left space-y-1 shadow-sm dark:shadow-md min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-tight">Doctors &amp; Staff</p>
                <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums">{totalEmployeesCount}</p>
                <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 truncate">
                  <CheckCircle2 className="w-3 h-3 shrink-0" /> <span className="truncate">{scopedDoctors.length} Active Doctors</span>
                </p>
              </div>

              <div className="p-3.5 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-left space-y-1 shadow-sm dark:shadow-md min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-tight">Registered Patients</p>
                <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums">{totalRegisteredPatients}</p>
                <p className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold flex items-center gap-1 truncate">
                  <Users className="w-3 h-3 shrink-0" /> <span className="truncate">Active Health Portfolios</span>
                </p>
              </div>

              <div className="p-3.5 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-left space-y-1 shadow-sm dark:shadow-md min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-tight">Appointments</p>
                <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums">{appointments.length}</p>
                <p className="text-[10px] text-teal-600 dark:text-teal-400 font-semibold flex items-center gap-1 truncate">
                  <CalendarCheck className="w-3 h-3 shrink-0" /> <span className="truncate">OPD &amp; Diagnostics</span>
                </p>
              </div>

              <div className="p-3.5 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-left space-y-1 shadow-sm dark:shadow-md min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-tight">Hospital Inflow</p>
                <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums truncate">${combinedEarnings || 3820}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold truncate">Cleared Invoices</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
              <button type="button" onClick={() => handleSelectAdminTab('doctors')} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500/40 transition text-left space-y-1.5 cursor-pointer">
                <h4 className="font-bold text-sm flex items-center gap-2"><Stethoscope className="w-4 h-4 text-blue-500" /> Manage Doctors ({scopedDoctors.length})</h4>
                <p className="text-xs text-slate-500">View active physicians, consultation fees, and schedules for {managedHospitalName}.</p>
              </button>
              <button type="button" onClick={() => handleSelectAdminTab('appointments')} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 transition text-left space-y-1.5 cursor-pointer">
                <h4 className="font-bold text-sm flex items-center gap-2"><CalendarCheck className="w-4 h-4 text-emerald-500" /> Hospital Appointments ({appointments.length})</h4>
                <p className="text-xs text-slate-500">Monitor OPD consultations and diagnostic scan bookings in real time.</p>
              </button>
              <button type="button" onClick={() => handleSelectAdminTab('reports')} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/40 transition text-left space-y-1.5 cursor-pointer">
                <h4 className="font-bold text-sm flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-indigo-500" /> Reports &amp; Patient Inbox ({unreadInbox})</h4>
                <p className="text-xs text-slate-500">Review financial metrics, audit trail, and patient inquiry messages.</p>
              </button>
            </div>
          </div>
        )}

        {/* DOCTORS DIRECTORY */}
        {adminTab === 'doctors' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4 text-left">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-3">
              <div>
                <h3 className="font-bold text-base">Assigned Hospital Doctors ({scopedDoctors.length})</h3>
                <p className="text-xs text-slate-500">Physicians practicing at {managedHospitalName}</p>
              </div>
              <button
                type="button"
                onClick={() => { setEmpRole('doctor'); handleSelectAdminTab('staff'); }}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add / Onboard Doctor
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {scopedDoctors.map((doc) => (
                <div key={doc._id || doc.id || doc.email} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center gap-3">
                    <img src={getDoctorPhoto(doc)} alt={doc.name} className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700" />
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm truncate">{doc.name}</h4>
                      <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 truncate">{doc.specialty}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/70 dark:border-white/10">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">${doc.fees || 150} / Consult</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Remove ${doc.name} from ${managedHospitalName}?`)) {
                          dispatch(pruneDoctorThunk({ id: doc._id || doc.id, email: doc.email }));
                        }
                      }}
                      className="text-rose-500 hover:underline font-bold cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
              {scopedDoctors.length === 0 && (
                <p className="col-span-full py-8 text-center text-xs text-slate-400">No doctors onboarded for this hospital yet.</p>
              )}
            </div>
          </div>
        )}

        {/* TAB 1: HOSPITAL STAFF & EMPLOYEE DIRECTORY */}
        {(adminTab === 'staff' || adminTab === 'employees') && (
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">

            {/* Onboard Employee Form (5 Columns) */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 rounded-2xl sm:rounded-3xl space-y-5 sm:space-y-6 shadow-sm dark:shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Plus className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">Register / Onboard Staff &amp; Doctors</h3>
                </div>
                <span className="text-[10px] bg-blue-500/10 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/20 dark:border-blue-500/30 px-2 py-0.5 rounded-full font-bold uppercase">
                  Admin Exclusive
                </span>
              </div>

              <form onSubmit={handleOnboardEmployee} className="space-y-4">

                {/* Role Selection */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Employee Role *</label>
                  <BoundedSelect
                    ariaLabel="Employee Role"
                    value={empRole}
                    options={EMPLOYEE_ROLE_OPTIONS}
                    onChange={(nextRole) => {
                      setEmpRole(nextRole);
                      if (nextRole === 'doctor') {
                        setEmpDepartment('Cardiology');
                        setEmpSpecialty('Cardiologist');
                      } else if (nextRole === 'nurse') {
                        setEmpDepartment('ICU / Ward');
                        setEmpSpecialty('Critical Care RN');
                      } else if (nextRole === 'receptionist') {
                        setEmpDepartment('Front Desk Intake');
                        setEmpSpecialty('Admissions Coordinator');
                      } else if (nextRole === 'pharmacist') {
                        setEmpDepartment('Dispensary Pharmacy');
                        setEmpSpecialty('Pharmacist In-Charge');
                      } else if (nextRole === 'lab_technician') {
                        setEmpDepartment('Diagnostic Lab');
                        setEmpSpecialty('Senior Lab Technologist');
                      }
                    }}
                  />
                </div>

                {/* Name & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={empName}
                      onChange={(e) => setEmpName(e.target.value)}
                      placeholder={empRole === 'doctor' ? "Dr. Shalini Sharma" : "Sarah Jenkins"}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Email ID *</label>
                    <input
                      type="email"
                      required
                      value={empEmail}
                      onChange={(e) => setEmpEmail(e.target.value)}
                      placeholder="doctor@medicare.com"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Department & Specialization */}
                <div className="grid grid-cols-1 xs:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Department</label>
                    <input
                      type="text"
                      value={empDepartment}
                      onChange={(e) => setEmpDepartment(e.target.value)}
                      placeholder="Cardiology / Pharmacy"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Specialization / Title</label>
                    <input
                      type="text"
                      value={empSpecialty}
                      onChange={(e) => setEmpSpecialty(e.target.value)}
                      placeholder="Cardiologist / RN"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Employee ID & Initial Status */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Employee ID</label>
                    <input
                      type="text"
                      value={empEmployeeId}
                      onChange={(e) => setEmpEmployeeId(e.target.value)}
                      placeholder="DOC-882"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Account Status *</label>
                    <BoundedSelect
                      ariaLabel="Account Status"
                      value={empStatus}
                      options={ACCOUNT_STATUS_OPTIONS}
                      onChange={setEmpStatus}
                      triggerClassName="py-2"
                    />
                  </div>
                </div>

                {/* Temp Password & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Temporary Password</label>
                    <input
                      type="text"
                      value={empPassword}
                      onChange={(e) => setEmpPassword(e.target.value)}
                      placeholder="password123"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white font-mono placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={empPhone}
                      onChange={(e) => setEmpPhone(e.target.value)}
                      placeholder="+1 (555) 019-2831"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Gender & Photo Controls */}
                <div className="p-3.5 sm:p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/60 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase">Gender &amp; Photo Profile</span>
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEmpGender('Male');
                          if (photoSourceType === 'default') setDocImage('');
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${empGender === 'Male' ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                      >
                        👨 Male
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEmpGender('Female');
                          if (photoSourceType === 'default') setDocImage('');
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${empGender === 'Female' ? 'bg-rose-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                      >
                        👩 Female
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <img
                      src={empImage || (empGender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg')}
                      alt="Preview"
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-600 shadow-sm shrink-0"
                    />
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        accept="image/*"
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 text-xs font-bold rounded-lg flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsCameraOpen(true)}
                        className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Take Photo</span>
                      </button>
                      {empImage && (
                        <button
                          type="button"
                          onClick={handleResetPhoto}
                          className="px-2.5 py-1.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg text-xs cursor-pointer"
                          title="Reset photo"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Consultation Fees (for Doctors) */}
                {empRole === 'doctor' && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Consultation Fees ($)</label>
                    <input
                      type="number"
                      value={empFees}
                      onChange={(e) => setEmpFees(e.target.value)}
                      placeholder="150"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-600/30 transition cursor-pointer"
                >
                  Onboard &amp; Authorize in Firebase Firestore
                </button>
              </form>
            </div>

            {/* Staff & Doctor Directory Table (7 Columns) */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 rounded-2xl sm:rounded-3xl space-y-5 sm:space-y-6 shadow-sm dark:shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">Staff &amp; Doctor Security Directory</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Managing <strong className="text-slate-700 dark:text-slate-200">{managedHospitalName} ({managedHospitalCode})</strong> • Role verification &amp; access controls
                  </p>
                </div>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-3 py-1 rounded-full font-bold">
                  {totalEmployeesCount} Active Records
                </span>
              </div>

              <div className="overflow-x-auto hide-scrollbar rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                      <th className="py-3 px-3 whitespace-nowrap">Employee</th>
                      <th className="py-3 px-3 whitespace-nowrap">Role / Dept</th>
                      <th className="py-3 px-3 text-center whitespace-nowrap">Status</th>
                      <th className="py-3 px-3 text-right whitespace-nowrap">Access Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {employees.map(emp => {
                      const empStatusVal = (emp.status || 'active').toLowerCase();
                      return (
                        <tr key={emp.id || emp.uid || emp.email} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                          <td className="py-3.5 px-3 flex items-center gap-3">
                            <img
                              src={getDoctorPhoto({ ...emp, name: emp.fullName || emp.name })}
                              alt={emp.fullName || emp.name}
                              onError={(e) => {
                                e.currentTarget.src = emp.gender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
                              }}
                              className="w-10 h-10 rounded-xl object-cover object-top border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white text-sm">{emp.fullName || emp.name}</p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">{emp.email}</p>
                              <p className="text-[10px] text-slate-400 dark:text-slate-500">ID: {emp.employeeId || 'STF-001'}</p>
                            </div>
                          </td>

                          <td className="py-3.5 px-3">
                            <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 mb-1">
                              {emp.role || 'Staff'}
                            </span>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">{emp.department || emp.specialization || 'Clinical Operations'}</p>
                          </td>

                          <td className="py-3.5 px-3 text-center whitespace-nowrap">
                            {empStatusVal === 'active' || empStatusVal === 'approved' ? (
                              <span className="inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 dark:border-emerald-500/30">
                                Active Access
                              </span>
                            ) : empStatusVal === 'pending' ? (
                              <span className="inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/20 dark:border-amber-500/30">
                                Pending Approval
                              </span>
                            ) : (
                              <span className="inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/10 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/20 dark:border-rose-500/30">
                                Deactivated
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                              {empStatusVal === 'pending' || empStatusVal === 'disabled' ? (
                                <button
                                  onClick={() => handleToggleStatus(emp, 'active')}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold transition cursor-pointer whitespace-nowrap"
                                  title="Approve and activate access"
                                >
                                  Approve
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleToggleStatus(emp, 'disabled')}
                                  className="px-2.5 py-1 bg-amber-600/80 hover:bg-amber-500 text-white rounded-lg text-[10px] font-bold transition cursor-pointer whitespace-nowrap"
                                  title="Deactivate / Revoke access"
                                >
                                  Deactivate
                                </button>
                              )}

                              <button
                                onClick={() => handleDeleteEmployee(emp)}
                                className="p-1.5 text-rose-500 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition cursor-pointer shrink-0 inline-flex items-center justify-center"
                                title="Delete record"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

            </div>

          </div>
        )}

        {/* TAB 2: DIAGNOSTIC PROCEDURES & SERVICES */}
        {adminTab === 'services' && (
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl space-y-6 shadow-sm dark:shadow-xl">
              <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <FlaskConical className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Setup Diagnostic Procedure</h3>
              </div>

              <form onSubmit={handleAddDiagnostics} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Procedure Name *</label>
                  <input
                    type="text"
                    required
                    value={diagName}
                    onChange={(e) => setDiagName(e.target.value)}
                    placeholder="CT Abdomen / Lipid Profile"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Category *</label>
                    <input
                      type="text"
                      required
                      value={diagCategory}
                      onChange={(e) => setDiagCategory(e.target.value)}
                      placeholder="Laboratory Tests"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Fee ($) *</label>
                    <input
                      type="number"
                      required
                      value={diagFees}
                      onChange={(e) => setDiagFees(e.target.value)}
                      placeholder="55"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Illustration Icon</label>
                  <BoundedSelect
                    ariaLabel="Illustration Icon"
                    value={diagImage}
                    options={DIAGNOSTIC_IMAGE_OPTIONS}
                    onChange={setDiagImage}
                    accent="teal"
                    triggerClassName="py-2 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Description</label>
                  <textarea
                    rows="2"
                    value={diagDesc}
                    onChange={(e) => setDiagDesc(e.target.value)}
                    placeholder="Clinical evaluation and blood analysis..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 resize-none focus:outline-none focus:border-teal-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs shadow-md shadow-teal-600/30 transition cursor-pointer"
                >
                  Register Diagnostic Service
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl space-y-6 shadow-sm dark:shadow-xl">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Active Diagnostic Catalog</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {services.slice(0, 8).map(serv => (
                  <div key={serv._id || serv.id} className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl flex items-center gap-3 shadow-sm">
                    <img src={serv.image || '/blood_pressure_3d.png'} alt={serv.name} className="w-12 h-12 object-contain" />
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-xs">{serv.name}</h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">{serv.category}</p>
                      <p className="text-xs font-black text-emerald-600 dark:text-emerald-400 mt-1">${serv.fees}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MASTER APPOINTMENTS QUEUE */}
        {adminTab === 'appointments' && (
          <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl space-y-6 shadow-sm dark:shadow-xl text-left">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Hospital-wide Appointments Matrix</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">View real-time bookings across doctors, clinics, and diagnostic wings</p>
              </div>

              <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                <div className="w-44 max-w-full">
                  <BoundedSelect
                    ariaLabel="Filter by Category"
                    value={filterCategory}
                    options={CATEGORY_FILTER_OPTIONS}
                    onChange={setFilterCategory}
                    triggerClassName="py-1.5 rounded-lg"
                  />
                </div>

                <div className="w-40 max-w-full">
                  <BoundedSelect
                    ariaLabel="Filter by Status"
                    value={filterStatus}
                    options={STATUS_FILTER_OPTIONS}
                    onChange={setFilterStatus}
                    triggerClassName="py-1.5 rounded-lg"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto hide-scrollbar rounded-2xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                    <th className="py-3 px-3">Patient</th>
                    <th className="py-3 px-3">Procedure / Doctor</th>
                    <th className="py-3 px-3">Date &amp; Slot</th>
                    <th className="py-3 px-3 text-right">Fees</th>
                    <th className="py-3 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredAppointments.map(app => (
                    <tr key={app._id || app.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">{app.patientName}</td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{app.doctorName || app.serviceName || 'Consultation'}</td>
                      <td className="py-3 px-3 text-slate-500 dark:text-slate-400">{app.date} • {app.slot}</td>
                      <td className="py-3 px-3 text-right font-black text-emerald-600 dark:text-emerald-400">${app.fees}</td>
                      <td className="py-3 px-3 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${app.status === 'Confirmed' ? 'bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 dark:border-emerald-500/30' :
                            app.status === 'Completed' ? 'bg-blue-500/10 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/20 dark:border-blue-500/30' :
                              app.status === 'Cancelled' ? 'bg-rose-500/10 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/20 dark:border-rose-500/30' :
                                'bg-amber-500/10 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/20 dark:border-amber-500/30'
                          }`}>
                          {app.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: UNIFIED SETTINGS + HOSPITAL BRANDING & CONTACT DETAILS */}
        {(adminTab === 'settings' || adminTab === 'hospital-contact') && (
          <UnifiedSettingsPanel
            theme={theme}
            setTheme={setTheme}
            hospitalName={managedHospitalName}
            hospitalCode={managedHospitalCode}
            extraRoleContent={
              <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
                <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 rounded-2xl sm:rounded-3xl space-y-5 sm:space-y-6 shadow-sm dark:shadow-xl">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-base text-slate-900 dark:text-white">Hospital Main Contact Details</h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Update primary helpline phone and official contact email displayed to patients
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] bg-blue-500/10 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/20 dark:border-blue-500/30 px-2.5 py-1 rounded-full font-bold uppercase shrink-0">
                      Admin Control
                    </span>
                  </div>

                  <form onSubmit={handleSaveHospitalContact} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1.5">
                          Main Phone Number *
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            required
                            value={hospPhone}
                            onChange={(e) => setHospPhone(e.target.value)}
                            placeholder="+91 1800-452-9000"
                            className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1.5">
                          Main Contact Email *
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            required
                            value={hospEmail}
                            onChange={(e) => setHospEmail(e.target.value)}
                            placeholder="contact@hospital.com"
                            className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1.5">
                        Campus Street Address (Optional)
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={hospAddress}
                          onChange={(e) => setHospAddress(e.target.value)}
                          placeholder="100 Medical Center Blvd"
                          className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                          City
                        </label>
                        <input
                          type="text"
                          value={hospCity}
                          onChange={(e) => setHospCity(e.target.value)}
                          placeholder="Metro City"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                          State
                        </label>
                        <input
                          type="text"
                          value={hospState}
                          onChange={(e) => setHospState(e.target.value)}
                          placeholder="Central"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                          Postal Code
                        </label>
                        <input
                          type="text"
                          value={hospPostalCode}
                          onChange={(e) => setHospPostalCode(e.target.value)}
                          placeholder="110001"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        disabled={savingHospitalContact}
                        className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl font-bold text-xs shadow-lg shadow-blue-600/20 transition flex items-center gap-2 cursor-pointer"
                      >
                        {savingHospitalContact ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Saving Contact Info...</span>
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4" />
                            <span>Save Hospital Phone &amp; Email</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl space-y-4 shadow-sm dark:shadow-xl">
                  <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">Live Public Directory Preview</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Updated numbers immediately power patient helplines, WhatsApp support, footer links, and email inquiries.
                    </p>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Hospital Branch</span>
                      <p className="text-sm font-black text-slate-900 dark:text-white">
                        {selectedHospital?.name || user?.hospitalName || 'MediCare+ Central Hospital'}
                      </p>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                        {[hospAddress, hospCity, hospState, hospPostalCode].filter(Boolean).join(', ') || 'Medical District'}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-3">
                      <Phone className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-300 block">
                          Main Helpline Phone
                        </span>
                        <p className="font-mono font-black text-sm text-slate-900 dark:text-white truncate">
                          {hospPhone || 'Not set'}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3">
                      <Mail className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300 block">
                          Main Contact Email
                        </span>
                        <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {hospEmail || 'Not set'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            }
          />
        )}

        {/* TAB 5: ADMIN INBOX & PATIENT MESSAGES */}
        {adminTab === 'inbox' && (
          <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl space-y-5 shadow-sm dark:shadow-xl text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Inbox className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">Patient &amp; External Inquiries Inbox</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Messages sent via the hospital inquiry form, Email Desk, or direct queries appear here immediately.
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {loadingInbox ? 'Refreshing...' : `${inboxMessages.length} message(s)`}
              </span>
            </div>

            {inboxMessages.length === 0 ? (
              <div className="py-12 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
                <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="font-bold text-slate-700 dark:text-slate-300">No inquiry messages received yet</p>
                <p>Incoming emails and inquiries from the Contact form will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {inboxMessages.map((msg) => {
                  const msgId = msg._id || msg.id;
                  const replyEmail = msg.senderEmail || msg.recipientEmail || '';
                  const gmailReplyUrl = replyEmail
                    ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(replyEmail)}&su=${encodeURIComponent(`Re: ${msg.subject || 'MediCare+ Inquiry'}`)}`
                    : '';
                  return (
                    <div
                      key={msgId}
                      className={`p-4 rounded-2xl border text-xs space-y-2 transition ${msg.status === 'Unread'
                          ? 'bg-blue-50/70 dark:bg-blue-500/[0.07] border-blue-200 dark:border-blue-500/30'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                        }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">{msg.senderName}</span>
                          {msg.senderEmail && (
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">({msg.senderEmail})</span>
                          )}
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                            To: {msg.recipientName || msg.recipientEmail || 'Support Desk'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${msg.emailDelivered
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              }`}
                          >
                            {msg.emailDelivered ? 'SMTP Sent' : msg.channel || 'In-App'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {msg.status === 'Unread' && (
                            <button
                              type="button"
                              onClick={async () => {
                                setInboxMessages((prev) =>
                                  prev.map((m) => ((m._id || m.id) === msgId ? { ...m, status: 'Read' } : m))
                                );
                                try {
                                  const token = localStorage.getItem('sh_token');
                                  await axios.put(`${ADMIN_API_URL}/messages/${msgId}/read`, {}, {
                                    headers: token ? { Authorization: `Bearer ${token}` } : {}
                                  });
                                } catch {
                                  // Offline update already reflected locally
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition cursor-pointer"
                            >
                              Mark Read
                            </button>
                          )}
                          {gmailReplyUrl && (
                            <a
                              href={gmailReplyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[10px] font-bold hover:bg-blue-700 transition"
                            >
                              <Mail className="w-3 h-3" />
                              <span>Reply via Gmail</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      </div>

                      <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{msg.message}</p>
                      {msg.createdAt && (
                        <span className="text-[10px] text-slate-400 block">
                          {new Date(msg.createdAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Camera Capture Modal */}
        <CameraCaptureModal
          isOpen={isCameraOpen}
          onClose={() => setIsCameraOpen(false)}
          onCapture={handleCameraCapture}
        />

        {/* NEW SAAS MODULES IN ADMIN PANEL */}
        {adminTab === 'patients' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4 text-left">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Hospital Patients Directory ({uniqueHospitalPatients.length})</h3>
              <button
                type="button"
                onClick={() => exportRecordsToCsv('hospital-patients.csv', [{ label: 'Patient', key: 'name' }, { label: 'Email', key: 'email' }, { label: 'Phone', key: 'phone' }, { label: 'Last Visit', key: 'lastVisit' }], uniqueHospitalPatients)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export Patients
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-400">
                  <tr><th className="py-2.5 px-3">Patient</th><th className="py-2.5 px-3">Contact</th><th className="py-2.5 px-3">Last Visit</th><th className="py-2.5 px-3">Service</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {uniqueHospitalPatients.map((p, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-3 font-bold">{p.name}</td>
                      <td className="py-2.5 px-3">{p.email} • {p.phone}</td>
                      <td className="py-2.5 px-3 font-mono">{p.lastVisit}</td>
                      <td className="py-2.5 px-3">{p.lastService}</td>
                    </tr>
                  ))}
                  {uniqueHospitalPatients.length === 0 && (
                    <tr><td colSpan={4} className="py-8 text-center text-slate-400">No patient visits recorded for this hospital yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(adminTab === 'admissions' || adminTab === 'beds') && (
          <ReceptionistDashboard activeTab={adminTab === 'admissions' ? 'admissions' : 'beds'} />
        )}
        {adminTab === 'pharmacy' && <PharmacyDashboard activeTab="inventory" />}
        {adminTab === 'lab' && <LabDashboard activeTab="reports" />}
        {adminTab === 'reports' && (
          <div className="space-y-6 text-left">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-base">Hospital Reports &amp; Analytics</h3>
                <button
                  type="button"
                  onClick={() => exportRecordsToCsv('hospital-appointments-report.csv', [{ label: 'Patient', key: 'patientName' }, { label: 'Doctor / Service', key: 'doctorName' }, { label: 'Date', key: 'date' }, { label: 'Fees', key: 'fees' }, { label: 'Status', key: 'status' }], appointments)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export Report CSV
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10"><span className="text-slate-400 block">Total Appointments</span><strong className="text-lg font-black">{appointments.length}</strong></div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10"><span className="text-slate-400 block">Doctors Roster</span><strong className="text-lg font-black">{scopedDoctors.length}</strong></div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10"><span className="text-slate-400 block">Total Staff</span><strong className="text-lg font-black">{totalEmployeesCount}</strong></div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10"><span className="text-slate-400 block">Gross Revenue</span><strong className="text-lg font-black text-emerald-500">${combinedEarnings || 3820}</strong></div>
              </div>
            </div>
            <SaaSModulesPanel mode="audit" hospitalId={adminHospitalId} />
          </div>
        )}
        {['departments', 'radiology', 'billing', 'inventory', 'audit', 'support'].includes(adminTab) && (
          <SaaSModulesPanel mode={adminTab} hospitalId={adminHospitalId} />
        )}

      </div>
    </DashboardShell>
  );
}
