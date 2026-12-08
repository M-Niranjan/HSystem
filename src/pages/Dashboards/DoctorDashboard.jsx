import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchDoctorDashboardThunk, 
  addPrescriptionThunk, 
  requestLabTestThunk,
  clearDataError 
} from '../../store/slices/dataSlice';
import MetricCard from '../../components/MetricCard';
import BoundedSelect from '../../components/BoundedSelect';
import { CalendarRange, Clipboard, IndianRupee, CheckCircle2, User, Clock, FileText, FlaskConical, Plus, Trash2, X } from 'lucide-react';

export default function DoctorDashboard({ activeTab }) {
  const dispatch = useDispatch();
  const { doctorDashboard, loading } = useSelector(state => state.data);

  // Modal control states
  const [activePrescriptionApp, setActivePrescriptionApp] = useState(null);
  const [activeLabTestApp, setActiveLabTestApp] = useState(null);

  // Prescription Form State
  const [diagnosis, setDiagnosis] = useState('');
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medFreq, setMedFreq] = useState('');
  const [medDur, setMedDur] = useState('');
  const [medicines, setMedicines] = useState([]);
  const [presNotes, setPresNotes] = useState('');

  // Lab Test Form State
  const [testName, setTestName] = useState('Comprehensive Blood Panel');

  useEffect(() => {
    dispatch(fetchDoctorDashboardThunk());
    dispatch(clearDataError());
  }, [dispatch]);

  const handleAddMedicine = (e) => {
    e.preventDefault();
    if (!medName || !medDosage) return;
    setMedicines(prev => [...prev, { name: medName, dosage: medDosage, frequency: medFreq || 'Once daily', duration: medDur || '5 days' }]);
    setMedName('');
    setMedDosage('');
    setMedFreq('');
    setMedDur('');
  };

  const handleRemoveMedicine = (idx) => {
    setMedicines(prev => prev.filter((_, i) => i !== idx));
  };

  const handlePrescriptionSubmit = (e) => {
    e.preventDefault();
    if (!diagnosis || medicines.length === 0) {
      alert('Please provide a diagnosis and at least one medicine.');
      return;
    }

    dispatch(addPrescriptionThunk({
      appointmentId: activePrescriptionApp._id || activePrescriptionApp.id,
      patientId: activePrescriptionApp.patient,
      diagnosis,
      medicines,
      notes: presNotes
    })).unwrap().then(() => {
      // Clear
      setActivePrescriptionApp(null);
      setDiagnosis('');
      setMedicines([]);
      setPresNotes('');
    });
  };

  const handleLabSubmit = (e) => {
    e.preventDefault();
    if (!testName) return;

    dispatch(requestLabTestThunk({
      patientId: activeLabTestApp.patient,
      patientName: activeLabTestApp.patientName,
      testName
    })).unwrap().then(() => {
      setActiveLabTestApp(null);
      alert(`Lab test requisition sent successfully: ${testName}`);
    });
  };

  const renderDashboard = () => (
    <div className="space-y-6 text-left">
      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5">
        <MetricCard
          title="Appointments Queue"
          value={doctorDashboard?.totalAppointments || 0}
          icon={CalendarRange}
          color="bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-500/20"
        />
        <MetricCard
          title="Completed Consultations"
          value={doctorDashboard?.completedAppointments || 0}
          icon={CheckCircle2}
          color="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20"
        />
        <div className="col-span-2 sm:col-span-1">
          <MetricCard
            title="Accumulated Earnings"
            value={`₹${doctorDashboard?.totalEarnings || 0}.00`}
            icon={IndianRupee}
            color="bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-100 dark:border-teal-500/20"
          />
        </div>
      </div>

      {/* Patients Queue Board */}
      <div className="space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">Patient Visit Queue</h3>
          <span className="text-[10px] bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30 px-2.5 py-0.5 rounded font-extrabold uppercase">Live</span>
        </div>

        {doctorDashboard.appointments && doctorDashboard.appointments.filter(a => ['Pending', 'Confirmed'].includes(a.status)).length > 0 ? (
          <div className="space-y-3">
            {doctorDashboard.appointments.filter(a => ['Pending', 'Confirmed'].includes(a.status)).map(app => (
              <div key={app._id || app.id} className="bg-white dark:bg-slate-900/90 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row justify-between gap-4 transition-colors">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                      {app.patientName ? app.patientName[0] : 'P'}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">{app.patientName}</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Timeslot Reserved: {app.date} at {app.slot}</p>
                    </div>
                  </div>
                  {app.notes && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 leading-tight">
                      <strong className="text-slate-700 dark:text-slate-200 font-bold">Inquiry Symptom: </strong>{app.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto justify-end shrink-0">
                  <button
                    onClick={() => setActivePrescriptionApp(app)}
                    className="flex-1 md:flex-initial justify-center flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-sm transition cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    Prescribe
                  </button>
                  <button
                    onClick={() => setActiveLabTestApp(app)}
                    className="flex-1 md:flex-initial justify-center flex items-center gap-1.5 px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    <FlaskConical className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Request Lab
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900/60 text-slate-500 dark:text-slate-400">
            <p className="font-bold text-sm">No active patients in queue</p>
            <p className="text-xs mt-1">Incoming patient registrations will appear here in real-time.</p>
          </div>
        )}
      </div>

      {/* Modal 1: Write Prescription */}
      {activePrescriptionApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden text-left flex flex-col max-h-[90vh]">
            
            <div className="bg-slate-50 dark:bg-slate-950 px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-sm">Write Prescription Pad</h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-extrabold uppercase">Patient: {activePrescriptionApp.patientName}</p>
              </div>
              <button onClick={() => setActivePrescriptionApp(null)} className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto hide-scrollbar space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">Diagnosis / Clinical Findings *</label>
                <input
                  type="text"
                  required
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="e.g. Acute Bronchitis"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              {/* Medicine items selector */}
              <div className="bg-slate-50 dark:bg-slate-950/80 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <span className="text-[10px] uppercase font-bold text-slate-600 dark:text-slate-400">Append Medicines:</span>
                
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={medName}
                    onChange={(e) => setMedName(e.target.value)}
                    placeholder="Medicine Name (e.g. Lisinopril)"
                    className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={medDosage}
                    onChange={(e) => setMedDosage(e.target.value)}
                    placeholder="Dosage (e.g. 10mg)"
                    className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={medFreq}
                    onChange={(e) => setMedFreq(e.target.value)}
                    placeholder="Frequency (e.g. Once daily)"
                    className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={medDur}
                    onChange={(e) => setMedDur(e.target.value)}
                    placeholder="Duration (e.g. 10 days)"
                    className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddMedicine}
                  className="w-full py-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-emerald-600 dark:hover:bg-emerald-600 text-white rounded-lg text-[10px] font-bold uppercase transition cursor-pointer"
                >
                  Append Medicine to Prescription
                </button>

                {/* List of added medicines */}
                {medicines.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                    {medicines.map((med, idx) => (
                      <div key={idx} className="flex justify-between items-center text-xs bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{med.name} ({med.dosage})</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">{med.frequency} • {med.duration}</p>
                        </div>
                        <button type="button" onClick={() => handleRemoveMedicine(idx)} className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 p-1 rounded-md cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">General Advice / Notes</label>
                <textarea
                  rows="2"
                  value={presNotes}
                  onChange={(e) => setPresNotes(e.target.value)}
                  placeholder="Drink plenty of fluids..."
                  className="w-full px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white resize-none"
                ></textarea>
              </div>

              <button
                onClick={handlePrescriptionSubmit}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition shadow-md cursor-pointer"
              >
                Sign & Finalize Prescription
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Modal 2: Requisition Lab Test */}
      {activeLabTestApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden text-left flex flex-col">
            
            <div className="bg-slate-50 dark:bg-slate-950 px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-sm">Lab Test Requisition</h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-extrabold uppercase">Patient: {activeLabTestApp.patientName}</p>
              </div>
              <button onClick={() => setActiveLabTestApp(null)} className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLabSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">Select Procedure *</label>
                <BoundedSelect
                  ariaLabel="Select Procedure"
                  value={testName}
                  options={[
                    { value: 'Comprehensive Blood Panel', label: 'Comprehensive Blood Panel' },
                    { value: 'Digital Chest X-Ray', label: 'Digital Chest X-Ray' },
                    { value: 'Electrocardiogram (ECG)', label: 'Electrocardiogram (ECG)' },
                    { value: 'Brain MRI Scan', label: 'Brain MRI Scan' }
                  ]}
                  onChange={setTestName}
                  accent="emerald"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition shadow-md cursor-pointer"
              >
                Dispatch Test Request
              </button>
            </form>

          </div>
        </div>
      )}

    </div>
  );

  return renderDashboard();
}
