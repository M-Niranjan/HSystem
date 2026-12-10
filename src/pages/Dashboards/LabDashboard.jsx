import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchLabReportsThunk, 
  uploadLabResultThunk,
  clearDataError 
} from '../../store/slices/dataSlice';
import MetricCard from '../../components/MetricCard';
import { FlaskConical, ClipboardCheck, Timer, Upload, Check, X } from 'lucide-react';

export default function LabDashboard({ activeTab }) {
  const dispatch = useDispatch();
  const { labReports, loading } = useSelector(state => state.data);

  // Edit states for result upload
  const [activeReportId, setActiveReportId] = useState(null);
  const [testResults, setTestResults] = useState('');

  useEffect(() => {
    dispatch(fetchLabReportsThunk());
    dispatch(clearDataError());
  }, [dispatch]);

  const handleResultSubmit = (e) => {
    e.preventDefault();
    if (!activeReportId || !testResults) return;

    dispatch(uploadLabResultThunk({
      id: activeReportId,
      results: testResults
    })).unwrap().then(() => {
      setActiveReportId(null);
      setTestResults('');
      alert('Lab report findings updated successfully.');
    });
  };

  const pendingReports = labReports.filter(r => r.status === 'Pending');
  const completedReports = labReports.filter(r => r.status === 'Completed');
  const showPendingSection = !['results', 'reports'].includes(activeTab);
  const showCompletedSection = !['requests', 'samples'].includes(activeTab);
  const pendingHeading = activeTab === 'samples'
    ? `Sample Collection Queue (${pendingReports.length})`
    : activeTab === 'processing'
    ? `Active Test Processing Queue (${pendingReports.length})`
    : `Awaiting Results Processing (${pendingReports.length})`;
  const completedHeading = activeTab === 'reports'
    ? `Published Lab Reports Archive (${completedReports.length})`
    : `Completed Records Log (${completedReports.length})`;

  return (
    <div className="space-y-8 text-left">
      
      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5">
        <MetricCard
          title="Awaiting Lab Analysis"
          value={pendingReports.length}
          icon={Timer}
          color="bg-amber-50 text-amber-600 border-amber-100"
        />
        <MetricCard
          title="Completed Lab Tests"
          value={completedReports.length}
          icon={ClipboardCheck}
          color="bg-emerald-50 text-emerald-700 border-emerald-100"
        />
        <div className="col-span-2 sm:col-span-1">
          <MetricCard
            title="Total Requisitions"
            value={labReports.length}
            icon={FlaskConical}
            color="bg-blue-50 text-blue-600 border-blue-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Reports lists */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Pending queue */}
          {showPendingSection && (
          <div className="space-y-4">
            <h3 className="text-sm font-black font-heading text-slate-800 dark:text-white uppercase tracking-wider border-b border-slate-200 dark:border-slate-800 pb-3">
              {pendingHeading}
            </h3>
            
            {pendingReports.length > 0 ? (
              <div className="space-y-4 animate-fade-in">
                {pendingReports.map(report => (
                  <div key={report._id || report.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row justify-between gap-4">
                    <div className="space-y-2">
                      <span className="text-[9px] uppercase font-black tracking-widest text-amber-600 dark:text-amber-400">Pending test</span>
                      <h4 className="font-extrabold text-slate-800 dark:text-white text-sm leading-tight">{report.testName}</h4>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-medium space-y-0.5">
                        <p>Patient Name: <strong className="text-slate-800 dark:text-slate-200">{report.patientName}</strong></p>
                        <p>Requested by: <strong className="text-slate-800 dark:text-slate-200">{report.doctorName || 'General Staff'}</strong> on {report.date}</p>
                      </div>
                    </div>

                    <button
                      onClick={() => setActiveReportId(report._id || report.id)}
                      className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow self-end sm:self-center shrink-0 cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      Log Findings
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic py-6 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl text-center">No pending lab analysis requests.</p>
            )}
          </div>
          )}

          {/* Completed history */}
          {showCompletedSection && (
          <div className="space-y-4 pt-4">
            <h3 className="text-sm font-black font-heading text-slate-800 dark:text-white uppercase tracking-wider border-b border-slate-200 dark:border-slate-800 pb-3">
              {completedHeading}
            </h3>

            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="overflow-x-auto hide-scrollbar">
                <table className="w-full text-left text-xs divide-y divide-slate-100 dark:divide-slate-800">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 uppercase text-[9px] font-black tracking-wider bg-slate-50/50 dark:bg-slate-800/40">
                      <th className="py-3 px-4">Test Name</th>
                      <th className="py-3 px-4">Patient Name</th>
                      <th className="py-3 px-4">Date Completed</th>
                      <th className="py-3 px-4">Findings Record</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                    {completedReports.map(report => (
                      <tr key={report._id || report.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                        <td className="py-3.5 px-4 font-bold text-slate-800 dark:text-slate-200">{report.testName}</td>
                        <td className="py-3.5 px-4 font-semibold text-slate-700 dark:text-slate-300">{report.patientName}</td>
                        <td className="py-3.5 px-4 text-slate-400 dark:text-slate-500 font-semibold">{report.date}</td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 italic font-medium truncate max-w-[200px]" title={report.results}>
                          {report.results}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[9px] font-bold uppercase">
                            Completed
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          )}

        </div>

        {/* Edit Form */}
        {activeReportId && (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-emerald-500/20 dark:border-emerald-500/30 shadow-sm dark:shadow-xl space-y-6 text-left animate-fade-in sticky top-20">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-slate-800 dark:text-white">Upload Findings</h3>
                <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-extrabold uppercase">Log diagnostic values</p>
              </div>
              <button onClick={() => setActiveReportId(null)} className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-400 transition cursor-pointer">
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <form onSubmit={handleResultSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Testing Results String *</label>
                <textarea
                  rows="4"
                  required
                  value={testResults}
                  onChange={(e) => setTestResults(e.target.value)}
                  placeholder="e.g. Platelets: 250,000 /mcL (Normal), Hemoglobin: 14.2 g/dL..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white resize-none"
                ></textarea>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4.5 h-4.5" />
                Submit Lab Results
              </button>
            </form>
          </div>
        )}

      </div>

    </div>
  );
}
