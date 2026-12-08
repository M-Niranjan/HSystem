import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchEmergencyDashboardThunk, 
  createEmergencyCaseThunk, 
  updateAmbulanceStatusThunk,
  fetchBedsThunk,
  clearDataError 
} from '../../store/slices/dataSlice';
import { triggerToast } from '../../store/slices/medicareSlice';
import MetricCard from '../../components/MetricCard';
import BoundedSelect from '../../components/BoundedSelect';
import { ShieldAlert, Activity, Truck, UserPlus, BedDouble } from 'lucide-react';

export default function EmergencyDashboard({ activeTab }) {
  const dispatch = useDispatch();
  const { emergencyData, beds } = useSelector(state => state.data);

  // Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [patName, setPatName] = useState('');
  const [severity, setSeverity] = useState('Moderate');
  const [bedAllocated, setBedAllocated] = useState('ICU-Bed-03');
  const [ambulanceAssigned, setAmbulanceAssigned] = useState('');

  useEffect(() => {
    dispatch(fetchEmergencyDashboardThunk());
    dispatch(fetchBedsThunk());
    dispatch(clearDataError());
  }, [dispatch]);

  // Set default ambulance selection
  const availableAmbs = useMemo(
    () => emergencyData?.ambulances?.filter(a => a.status === 'Available') || [],
    [emergencyData]
  );
  useEffect(() => {
    if (availableAmbs.length > 0 && !ambulanceAssigned) {
      setAmbulanceAssigned(`${availableAmbs[0].vehicleNumber} (${availableAmbs[0].driverName})`);
    }
  }, [availableAmbs, ambulanceAssigned]);

  const handleCreateCase = (e) => {
    e.preventDefault();
    if (!patName) return;

    dispatch(createEmergencyCaseThunk({
      patientName: patName,
      severity,
      bedAllocated,
      ambulanceAssigned
    }))
      .unwrap()
      .then(() => {
        setShowAddForm(false);
        setPatName('');
        setBedAllocated('ICU-Bed-03');
        setAmbulanceAssigned('');
        dispatch(triggerToast('Emergency case registered successfully.', 'success'));
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Failed to register emergency case.', 'error'));
      });
  };

  const handleToggleAmbulance = (id, currentStatus) => {
    const nextStatus = currentStatus === 'Available' ? 'On Duty' : 'Available';
    dispatch(updateAmbulanceStatusThunk({ id, status: nextStatus }))
      .unwrap()
      .then(() => dispatch(triggerToast(`Ambulance status updated to ${nextStatus}.`, 'info')))
      .catch((err) => dispatch(triggerToast(err || 'Failed to update ambulance status.', 'error')));
  };

  const criticalCases = emergencyData?.cases?.filter(c => c.severity === 'Critical') || [];
  const totalCases = emergencyData?.cases?.length || 0;
  const availableBedCount = (beds || []).filter(b => b.status === 'Available').length;
  const totalBedCount = (beds || []).length;

  return (
    <div className="space-y-8 text-left" data-active-tab={activeTab || 'triage'}>
      
      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <MetricCard
          title="Active Trauma Cases"
          value={totalCases}
          icon={Activity}
          color="bg-rose-50 text-rose-600 border-rose-100"
        />
        <MetricCard
          title="Critical Patients"
          value={criticalCases.length}
          icon={ShieldAlert}
          color={criticalCases.length > 0 ? 'bg-rose-100 text-rose-700 border-rose-200' : 'bg-slate-50 text-slate-400'}
        />
        <MetricCard
          title="Ambulances Active"
          value={`${emergencyData?.ambulances?.filter(a => a.status === 'On Duty').length || 0} deployed`}
          icon={Truck}
          color="bg-amber-50 text-amber-600 border-amber-100"
        />
        <MetricCard
          title="ICU & Ward Beds Open"
          value={totalBedCount > 0 ? `${availableBedCount} / ${totalBedCount}` : '0'}
          icon={BedDouble}
          color="bg-teal-50 text-teal-600 border-teal-100"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Cases list */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Trauma queue */}
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black font-heading text-slate-800 dark:text-white uppercase tracking-wider">Active Emergency Cases Log</h3>
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="flex items-center gap-1 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition shadow cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Intake Trauma Case
              </button>
            </div>

            {emergencyData?.cases && emergencyData.cases.length > 0 ? (
              <div className="space-y-4">
                {emergencyData.cases.map(c => (
                  <div key={c._id || c.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${
                          c.severity === 'Critical' ? 'bg-rose-500 animate-ping' :
                          c.severity === 'Moderate' ? 'bg-amber-500' : 'bg-slate-400'
                        }`}></span>
                        <h4 className="font-extrabold text-slate-800 dark:text-white text-sm">{c.patientName}</h4>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                          c.severity === 'Critical' ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}>{c.severity}</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4 text-xs text-slate-500 dark:text-slate-400">
                        <p>Bed Allocation: <strong className="text-slate-800 dark:text-slate-200">{c.bedAllocated || 'Awaiting bed...'}</strong></p>
                        <p>Ambulance Dispatch: <strong className="text-slate-800 dark:text-slate-200">{c.ambulanceAssigned || 'None'}</strong></p>
                      </div>

                      {c.notes && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 leading-tight">
                          {c.notes}
                        </p>
                      )}
                    </div>

                    <div className="self-end sm:self-center shrink-0">
                      <span className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[9px] font-black uppercase text-slate-600 dark:text-slate-300">
                        {c.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic py-6 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl text-center">No active trauma cases logged.</p>
            )}
          </div>

          {/* Ambulances status */}
          <div className="space-y-4 pt-4">
            <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider border-b border-slate-200 dark:border-slate-800 pb-3">
              Ambulance Fleet Control Directory
            </h3>

            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="overflow-x-auto hide-scrollbar">
                <table className="w-full text-left text-xs divide-y divide-slate-100 dark:divide-slate-800">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 uppercase text-[9px] font-black tracking-wider bg-slate-50/50 dark:bg-slate-800/40">
                      <th className="py-3 px-4">Vehicle Tag</th>
                      <th className="py-3 px-4">Assigned Driver</th>
                      <th className="py-3 px-4">Contact Phone</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                    {emergencyData?.ambulances?.map(amb => (
                      <tr key={amb._id || amb.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                        <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200">{amb.vehicleNumber}</td>
                        <td className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">{amb.driverName}</td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-semibold">{amb.driverPhone}</td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase ${
                            amb.status === 'Available' ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                          }`}>
                            {amb.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => handleToggleAmbulance(amb._id || amb.id, amb.status)}
                            className="px-2 py-1 bg-slate-900 dark:bg-rose-700 hover:bg-rose-700 dark:hover:bg-rose-600 text-white rounded text-[9px] font-bold uppercase transition cursor-pointer"
                          >
                            Toggle Status
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </div>

        {/* Intake form */}
        {showAddForm && (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-rose-500/20 dark:border-rose-500/30 shadow-sm dark:shadow-xl space-y-6 text-left animate-fade-in sticky top-20">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-slate-800 dark:text-white">Trauma Intake</h3>
                <p className="text-[10px] text-rose-600 dark:text-rose-400 font-extrabold uppercase">Register emergency cases</p>
              </div>
              <button onClick={() => setShowAddForm(false)} className="text-[10px] font-bold text-slate-400 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-1 rounded cursor-pointer">
                Close
              </button>
            </div>

            <form onSubmit={handleCreateCase} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Patient Name *</label>
                <input
                  type="text"
                  required
                  value={patName}
                  onChange={(e) => setPatName(e.target.value)}
                  placeholder="e.g. Charlie Brown"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Severity *</label>
                  <BoundedSelect
                    ariaLabel="Severity"
                    value={severity}
                    options={[
                      { value: 'Critical', label: 'Critical (ICU)', dot: 'bg-rose-500' },
                      { value: 'Moderate', label: 'Moderate (ER)', dot: 'bg-amber-400' },
                      { value: 'Minor', label: 'Minor (Observation)', dot: 'bg-emerald-500' }
                    ]}
                    onChange={setSeverity}
                    accent="rose"
                    triggerClassName="py-2"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Trauma Bed</label>
                  <input
                    type="text"
                    required
                    value={bedAllocated}
                    onChange={(e) => setBedAllocated(e.target.value)}
                    placeholder="ICU-Bed-03"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Ambulance Vehicle</label>
                <BoundedSelect
                  ariaLabel="Ambulance Vehicle"
                  value={ambulanceAssigned}
                  options={
                    availableAmbs.length > 0
                      ? availableAmbs.map((a) => ({
                          value: `${a.vehicleNumber} (${a.driverName})`,
                          label: `${a.vehicleNumber} (${a.driverName})`
                        }))
                      : [{ value: '', label: 'No vehicles available', disabled: true }]
                  }
                  onChange={setAmbulanceAssigned}
                  accent="rose"
                  triggerClassName="py-2"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition shadow-md cursor-pointer"
              >
                Dispatch Rescue Alert
              </button>
            </form>
          </div>
        )}

      </div>

    </div>
  );
}
