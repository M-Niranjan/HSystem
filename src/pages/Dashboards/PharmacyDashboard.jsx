import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchMedicinesThunk, 
  updateMedicineStockThunk, 
  addMedicineStockThunk,
  clearDataError 
} from '../../store/slices/dataSlice';
import { triggerToast, showDuplicatePopup } from '../../store/slices/medicareSlice';
import { buildDuplicateConflictPayload, isDuplicateErrorMessage } from '../../utils/duplicatePopup';
import MetricCard from '../../components/MetricCard';
import { Pill, ShieldAlert, Plus, Edit2, AlertTriangle, BadgeAlert, Layers } from 'lucide-react';

export default function PharmacyDashboard({ activeTab }) {
  const dispatch = useDispatch();
  const { pharmacyMeds, loading } = useSelector(state => state.data);

  // Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [medName, setMedName] = useState('');
  const [medMfg, setMedMfg] = useState('');
  const [medExpiry, setMedExpiry] = useState('');
  const [medPrice, setMedPrice] = useState('');
  const [medQty, setMedQty] = useState('');

  // Edit stock quantity states
  const [editMedId, setEditMedId] = useState(null);
  const [editQty, setEditQty] = useState(0);

  useEffect(() => {
    dispatch(fetchMedicinesThunk());
    dispatch(clearDataError());
  }, [dispatch]);

  const handleAddMedicine = (e) => {
    e.preventDefault();
    const cleanMedName = (medName || '').trim();
    if (!cleanMedName || !medExpiry || !medPrice || !medQty) return;

    const existingMed = (pharmacyMeds || []).find(
      (m) => (m?.name || '').trim().toLowerCase() === cleanMedName.toLowerCase()
    );
    if (existingMed) {
      dispatch(
        showDuplicatePopup(
          buildDuplicateConflictPayload({
            section: 'Pharmacy Inventory',
            field: 'Medicine Name',
            value: cleanMedName,
            message: `Medicine "${cleanMedName}" already exists in this pharmacy inventory (Current stock: ${existingMed.stockQuantity ?? 0}).`
          })
        )
      );
      return;
    }

    dispatch(addMedicineStockThunk({
      name: cleanMedName,
      manufacturer: medMfg || 'Generic Labs',
      expiryDate: medExpiry,
      price: Number(medPrice),
      stockQuantity: Number(medQty)
    }))
      .unwrap()
      .then(() => {
        setShowAddForm(false);
        setMedName('');
        setMedMfg('');
        setMedExpiry('');
        setMedPrice('');
        setMedQty('');
        dispatch(triggerToast('New medicine stock registered successfully.', 'success'));
      })
      .catch((err) => {
        if (isDuplicateErrorMessage(err)) {
          dispatch(
            showDuplicatePopup(
              buildDuplicateConflictPayload({
                section: 'Pharmacy Inventory',
                field: 'Medicine Name',
                value: cleanMedName,
                message: err
              })
            )
          );
        } else {
          dispatch(triggerToast(err || 'Failed to register medicine stock.', 'error'));
        }
      });
  };

  const handleUpdateStockSubmit = (e) => {
    e.preventDefault();
    if (!editMedId || editQty < 0) return;

    dispatch(updateMedicineStockThunk({
      id: editMedId,
      stockQuantity: Number(editQty)
    })).unwrap().then(() => {
      setEditMedId(null);
      alert('Stock quantity adjusted successfully.');
    });
  };

  // Identify low stock medicine lists & inventory valuation for alerts/reports
  const lowStockMeds = pharmacyMeds.filter(m => m.stockQuantity <= m.lowStockLimit);
  const totalMedsCount = pharmacyMeds.length;
  const totalInventoryValue = pharmacyMeds.reduce((sum, m) => sum + Number(m.price || 0) * Number(m.stockQuantity || 0), 0);
  const soonExpiringMeds = pharmacyMeds.filter((m) => {
    if (!m.expiryDate) return false;
    const diffDays = (new Date(m.expiryDate) - new Date()) / (1000 * 60 * 60 * 24);
    return diffDays <= 90;
  });
  const displayedMeds = activeTab === 'alerts'
    ? pharmacyMeds.filter((m) => m.stockQuantity <= m.lowStockLimit || soonExpiringMeds.includes(m))
    : pharmacyMeds;

  return (
    <div className="space-y-8 text-left">
      
      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5">
        <MetricCard
          title="Total Medicines Catalog"
          value={totalMedsCount}
          icon={Pill}
          color="bg-purple-50 text-purple-600 border-purple-100"
        />
        <MetricCard
          title={activeTab === 'reports' ? 'Estimated Inventory Value' : 'Low Stock Medicines'}
          value={activeTab === 'reports' ? `₹${totalInventoryValue.toLocaleString()}` : lowStockMeds.length}
          icon={activeTab === 'reports' ? Layers : AlertTriangle}
          color={lowStockMeds.length > 0 && activeTab !== 'reports' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-purple-50 text-purple-600 border-purple-100'}
        />
        <div className="col-span-2 sm:col-span-1">
          <MetricCard
            title={activeTab === 'alerts' ? 'Expiring ≤ 90 Days' : 'Critical Alerts'}
            value={activeTab === 'alerts' ? soonExpiringMeds.length : (lowStockMeds.length > 0 ? 'Action Required' : 'All Wards Stocked')}
            icon={BadgeAlert}
            color={lowStockMeds.length > 0 || soonExpiringMeds.length > 0 ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-slate-50 text-slate-400'}
          />
        </div>
      </div>

      {/* Main Stock Table & Stock Add Form split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Medicine stock grid */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-black font-heading text-slate-800 dark:text-white uppercase tracking-wider">
                {activeTab === 'alerts' ? 'Stock & Expiry Alert Watchlist' : activeTab === 'reports' ? 'Pharmacy Inventory & Valuation Report' : 'Pharmacy Inventory Directory'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeTab === 'alerts'
                  ? `Showing ${displayedMeds.length} medicine entries below reorder threshold or nearing expiry.`
                  : activeTab === 'reports'
                  ? `${totalMedsCount} SKUs tracked • Total retail valuation ₹${totalInventoryValue.toLocaleString()}`
                  : 'Track and adjust stock levels. Low stock items are flagged.'}
              </p>
            </div>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center gap-1 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-purple-600 hover:bg-purple-700 dark:hover:bg-purple-500 text-white text-xs font-bold transition shadow-md cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Register New Drug
            </button>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden animate-fade-in">
            <div className="overflow-x-auto hide-scrollbar">
              <table className="w-full text-left text-xs divide-y divide-slate-100 dark:divide-slate-800">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 uppercase text-[9px] font-black tracking-wider bg-slate-50/50 dark:bg-slate-800/40">
                    <th className="py-3 px-4">Medicine Item</th>
                    <th className="py-3 px-4">Manufacturer</th>
                    <th className="py-3 px-4">Expiry Date</th>
                    <th className="py-3 px-4 text-right">Price</th>
                    <th className="py-3 px-4 text-center">In-Stock Quantity</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                  {displayedMeds.map(med => {
                    const isLow = med.stockQuantity <= med.lowStockLimit;
                    const isEditing = editMedId === (med._id || med.id);
                    
                    return (
                      <tr key={med._id || med.id} className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition ${isLow ? 'bg-rose-50/20 dark:bg-rose-950/20' : ''}`}>
                        <td className="py-3.5 px-4 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          {med.name}
                          {isLow && (
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" title="Low stock limit alert"></span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-500 dark:text-slate-400">{med.manufacturer}</td>
                        <td className="py-3.5 px-4 text-slate-400 dark:text-slate-500 font-semibold">{med.expiryDate}</td>
                        <td className="py-3.5 px-4 text-right font-bold text-slate-800 dark:text-white">₹{med.price}</td>
                        <td className="py-3.5 px-4 text-center font-extrabold">
                          {isEditing ? (
                            <form onSubmit={handleUpdateStockSubmit} className="flex justify-center items-center gap-1">
                              <input
                                type="number"
                                required
                                value={editQty}
                                onChange={(e) => setEditQty(Number(e.target.value))}
                                className="w-16 px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-center text-xs text-slate-900 dark:text-white"
                              />
                              <button type="submit" className="px-2 py-1 bg-purple-700 dark:bg-purple-600 text-white rounded text-[9px] font-bold cursor-pointer">Save</button>
                            </form>
                          ) : (
                            <span className={isLow ? 'text-rose-600 dark:text-rose-400 font-black' : 'text-slate-700 dark:text-slate-300'}>
                              {med.stockQuantity}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {!isEditing && (
                            <button
                              onClick={() => {
                                setEditMedId(med._id || med.id);
                                setEditQty(med.stockQuantity);
                              }}
                              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 transition cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Add stock form */}
        {showAddForm && (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-purple-500/20 dark:border-purple-500/30 shadow-sm dark:shadow-xl space-y-6 text-left animate-fade-in sticky top-20">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-slate-800 dark:text-white">Register Medicine</h3>
                <p className="text-[10px] text-purple-600 dark:text-purple-400 font-extrabold uppercase">Add new drug entries</p>
              </div>
              <button onClick={() => setShowAddForm(false)} className="text-slate-400 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-[10px] font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-1 rounded cursor-pointer">
                Close
              </button>
            </div>

            <form onSubmit={handleAddMedicine} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Medicine Name *</label>
                <input
                  type="text"
                  required
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                  placeholder="e.g. Lisinopril 20mg"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Manufacturer</label>
                <input
                  type="text"
                  value={medMfg}
                  onChange={(e) => setMedMfg(e.target.value)}
                  placeholder="Generic Labs"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Expiry Date *</label>
                  <input
                    type="date"
                    required
                    value={medExpiry}
                    onChange={(e) => setMedExpiry(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Retail Price (₹) *</label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    value={medPrice}
                    onChange={(e) => setMedPrice(e.target.value)}
                    placeholder="15.00"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Initial Stock Count *</label>
                <input
                  type="number"
                  required
                  value={medQty}
                  onChange={(e) => setMedQty(e.target.value)}
                  placeholder="100"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-purple-700 dark:bg-purple-600 hover:bg-purple-800 dark:hover:bg-purple-500 text-white font-bold text-xs rounded-xl transition shadow-md cursor-pointer"
              >
                Register Stock Item
              </button>
            </form>
          </div>
        )}

      </div>

    </div>
  );
}
