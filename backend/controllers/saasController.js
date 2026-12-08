import mongoose from 'mongoose';
import {
  RadiologyOrder,
  Invoice,
  InventoryItem,
  HRRecord,
  NursingLog,
  AuditLog,
  SupportTicket
} from '../models/SaaSEntities.js';
import {
  Department,
  Medicine,
  BedRoom,
  Prescription,
  Notification
} from '../models/HospitalEntities.js';
import Hospital from '../models/Hospital.js';
import { sandboxDB } from './apiController.js';
import { saveSandboxStore } from '../utils/sandboxStore.js';

const isDBConnected = () => mongoose.connection.readyState === 1;

export const ensureSandboxSaaS = () => {
  if (!Array.isArray(sandboxDB.radiologyOrders)) {
    sandboxDB.radiologyOrders = [
      {
        _id: 'rad_1',
        id: 'rad_1',
        hospitalId: 'hosp_default_1',
        patientId: 'usr_pat1',
        patientName: 'Alice Miller',
        doctorId: 'usr_doc1',
        doctorName: 'Dr. Shalini Sharma',
        modality: 'X-Ray',
        bodyPart: 'Chest PA View',
        clinicalNotes: 'Mild dyspnea check',
        scheduledDate: new Date().toISOString().split('T')[0],
        findings: 'Clear lung fields, normal cardiothoracic ratio.',
        impression: 'Normal chest radiograph.',
        verifiedBy: 'Dr. R. Nair (Radiologist)',
        status: 'Verified',
        fees: 85,
        createdAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        _id: 'rad_2',
        id: 'rad_2',
        hospitalId: 'hosp_default_1',
        patientId: 'usr_pat_rahul',
        patientName: 'Rahul Sharma',
        doctorId: 'usr_doc2',
        doctorName: 'Dr. Rajesh Malhotra',
        modality: 'MRI',
        bodyPart: 'Brain / Cranial 3T',
        clinicalNotes: 'Persistent migraine screening',
        scheduledDate: new Date().toISOString().split('T')[0],
        findings: '',
        impression: '',
        verifiedBy: '',
        status: 'Requested',
        fees: 240,
        createdAt: new Date().toISOString()
      }
    ];
  }

  if (!Array.isArray(sandboxDB.invoices)) {
    sandboxDB.invoices = [
      {
        _id: 'inv_1001',
        id: 'inv_1001',
        hospitalId: 'hosp_default_1',
        invoiceNumber: 'INV-MED-1001',
        patientId: 'usr_pat1',
        patientName: 'Alice Miller',
        category: 'Consultation',
        referenceId: 'app_1',
        items: [{ label: 'Cardiology Consultation - Dr. Shalini Sharma', quantity: 1, unitPrice: 150, total: 150 }],
        totalAmount: 150,
        paidAmount: 150,
        refundAmount: 0,
        paymentMethod: 'Stripe',
        paymentStatus: 'Paid',
        insuranceProvider: '',
        insuranceClaimStatus: 'None',
        createdAt: new Date(Date.now() - 172800000).toISOString()
      },
      {
        _id: 'inv_1002',
        id: 'inv_1002',
        hospitalId: 'hosp_default_1',
        invoiceNumber: 'INV-MED-1002',
        patientId: 'usr_pat_rahul',
        patientName: 'Rahul Sharma',
        category: 'Radiology',
        referenceId: 'rad_2',
        items: [{ label: 'Brain MRI 3T Scan', quantity: 1, unitPrice: 240, total: 240 }],
        totalAmount: 240,
        paidAmount: 0,
        refundAmount: 0,
        paymentMethod: 'Insurance',
        paymentStatus: 'Pending',
        insuranceProvider: 'Star Health Shield',
        insuranceClaimStatus: 'Submitted',
        createdAt: new Date(Date.now() - 43200000).toISOString()
      }
    ];
  }

  if (!Array.isArray(sandboxDB.inventoryItems)) {
    sandboxDB.inventoryItems = [
      {
        _id: 'invitem_1',
        id: 'invitem_1',
        hospitalId: 'hosp_default_1',
        sku: 'SUP-PPE-01',
        name: 'N95 Surgical Respirator Box (50 pcs)',
        category: 'PPE',
        quantity: 42,
        reorderLevel: 15,
        unit: 'Boxes',
        supplier: 'Medline Surgical Supply',
        unitCost: 28,
        location: 'Central Sterile Store',
        status: 'In Stock'
      },
      {
        _id: 'invitem_2',
        id: 'invitem_2',
        hospitalId: 'hosp_default_1',
        sku: 'EQP-MON-04',
        name: 'Multiparameter ICU Bedside Monitor',
        category: 'Equipment',
        quantity: 6,
        reorderLevel: 2,
        unit: 'Units',
        supplier: 'Philips Healthcare',
        unitCost: 1850,
        location: 'ICU Ward B',
        status: 'In Stock'
      },
      {
        _id: 'invitem_3',
        id: 'invitem_3',
        hospitalId: 'hosp_default_1',
        sku: 'CON-IVC-09',
        name: 'Sterile IV Cannula Set 20G',
        category: 'Consumables',
        quantity: 9,
        reorderLevel: 20,
        unit: 'Packs',
        supplier: 'Becton Dickinson',
        unitCost: 14,
        location: 'Emergency Triage Bay',
        status: 'Low Stock'
      }
    ];
  }

  if (!Array.isArray(sandboxDB.hrRecords)) {
    sandboxDB.hrRecords = [
      {
        _id: 'hr_1',
        id: 'hr_1',
        hospitalId: 'hosp_default_1',
        employeeId: 'NUR-201',
        employeeName: 'Sarah Jenkins, RN',
        department: 'ICU Ward',
        recordType: 'Shift',
        shiftSlot: 'Morning (07:00 - 15:00)',
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        baseSalary: 4800,
        bonus: 250,
        status: 'Present',
        notes: 'Assigned to ICU Beds 1-4'
      },
      {
        _id: 'hr_2',
        id: 'hr_2',
        hospitalId: 'hosp_default_1',
        employeeId: 'PHM-401',
        employeeName: 'Mary Pharmacist',
        department: 'Pharmacy',
        recordType: 'Leave',
        leaveType: 'Casual Leave',
        startDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
        endDate: new Date(Date.now() + 86400000 * 4).toISOString().split('T')[0],
        status: 'Pending',
        notes: 'Family travel request'
      }
    ];
  }

  if (!Array.isArray(sandboxDB.nursingLogs)) {
    sandboxDB.nursingLogs = [
      {
        _id: 'nlog_1',
        id: 'nlog_1',
        hospitalId: 'hosp_default_1',
        patientId: 'usr_pat1',
        patientName: 'Alice Miller',
        wardBed: 'General • Room 101 • Bed B',
        nurseName: 'Sarah Jenkins, RN',
        bp: '122/78',
        heartRate: 74,
        temperature: '98.4 F',
        spo2: 99,
        medicationGiven: 'Lisinopril 10mg Oral (09:00 AM)',
        careTask: 'Monitor BP post morning dose',
        taskCompleted: true,
        handoverNote: 'Patient resting comfortably; vitals stable.'
      }
    ];
  }

  if (!Array.isArray(sandboxDB.auditLogs)) {
    sandboxDB.auditLogs = [
      {
        _id: 'aud_1',
        id: 'aud_1',
        hospitalId: 'hosp_default_1',
        actorEmail: 'admin@medicare.com',
        actorRole: 'HOSPITAL_ADMIN',
        action: 'Tenant Initialized',
        module: 'Security',
        target: 'MediCare+ Central Hospital',
        details: 'Multi-tenant isolation policies and RBAC guards verified.',
        severity: 'info',
        createdAt: new Date(Date.now() - 3600000).toISOString()
      }
    ];
  }

  if (!Array.isArray(sandboxDB.supportTickets)) {
    sandboxDB.supportTickets = [
      {
        _id: 'tkt_101',
        id: 'tkt_101',
        hospitalId: 'hosp_default_1',
        hospitalName: 'MediCare+ Central Hospital',
        submittedBy: 'admin@medicare.com',
        subject: 'Enable Automated PACS DICOM Webhook',
        category: 'Technical',
        priority: 'Medium',
        description: 'Requesting imaging bridge credentials for Radiology CT workstation.',
        resolutionNote: 'Pending platform infrastructure review.',
        status: 'Open',
        createdAt: new Date(Date.now() - 86400000).toISOString()
      }
    ];
  }

  if (!sandboxDB.platformSettings) {
    sandboxDB.platformSettings = {
      platformName: 'MediCare+ SaaS Cloud',
      maintenanceMode: false,
      allowPublicHospitalRegistration: true,
      enforceStrictTenantLock: true,
      sessionTimeoutMinutes: 60,
      defaultPlan: 'BASIC',
      supportEmail: 'platform@medicareplus.health'
    };
  }
};

export const recordAudit = async ({
  hospitalId = 'PLATFORM',
  user = null,
  action,
  module,
  target = '',
  details = '',
  severity = 'info'
}) => {
  ensureSandboxSaaS();
  const entry = {
    hospitalId: hospitalId ? String(hospitalId) : 'PLATFORM',
    actorId: user?.id || user?._id || 'system',
    actorEmail: user?.email || 'system@medicareplus.health',
    actorRole: user?.role || 'SYSTEM',
    action,
    module,
    target,
    details,
    severity,
    createdAt: new Date().toISOString()
  };

  if (isDBConnected()) {
    try {
      await AuditLog.create(entry);
    } catch {
      // Do not fail primary operation on audit persistence error
    }
  } else {
    sandboxDB.auditLogs.unshift({ _id: `aud_${Date.now()}`, id: `aud_${Date.now()}`, ...entry });
    if (sandboxDB.auditLogs.length > 250) sandboxDB.auditLogs.pop();
    saveSandboxStore(sandboxDB);
  }
};

export const pushTenantNotification = async ({
  hospitalId,
  message,
  type = 'info',
  roleTarget = 'all',
  userId = null
}) => {
  if (!hospitalId || !message) return;
  const payload = {
    hospitalId,
    message,
    type,
    roleTarget,
    ...(userId && mongoose.Types.ObjectId.isValid(userId) ? { user: userId } : {}),
    readStatus: false,
    createdAt: new Date().toISOString()
  };

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      await Notification.create(payload);
    } catch {
      // Ignore notification error
    }
  } else {
    if (!Array.isArray(sandboxDB.notifications)) sandboxDB.notifications = [];
    sandboxDB.notifications.unshift({
      _id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      id: `notif_${Date.now()}`,
      ...payload,
      hospitalId: String(hospitalId)
    });
    if (sandboxDB.notifications.length > 200) sandboxDB.notifications.pop();
    saveSandboxStore(sandboxDB);
  }
};

const createScopedInvoice = async ({
  hospitalId,
  patientId = '',
  patientName,
  category = 'General',
  referenceId = '',
  items = [],
  paymentMethod = 'Cash',
  paymentStatus = 'Pending',
  insuranceProvider = '',
  notes = ''
}) => {
  const totalAmount = items.reduce((sum, it) => sum + Number(it.total || it.unitPrice * (it.quantity || 1)), 0);
  const paidAmount = paymentStatus === 'Paid' ? totalAmount : 0;
  const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    return Invoice.create({
      hospitalId,
      invoiceNumber,
      patientId,
      patientName,
      category,
      referenceId,
      items,
      totalAmount,
      paidAmount,
      paymentMethod,
      paymentStatus,
      insuranceProvider,
      insuranceClaimStatus: paymentMethod === 'Insurance' ? 'Submitted' : 'None',
      notes
    });
  }

  ensureSandboxSaaS();
  const newInv = {
    _id: `inv_${Date.now()}`,
    id: `inv_${Date.now()}`,
    hospitalId: String(hospitalId),
    invoiceNumber,
    patientId,
    patientName,
    category,
    referenceId,
    items,
    totalAmount,
    paidAmount,
    refundAmount: 0,
    paymentMethod,
    paymentStatus,
    insuranceProvider,
    insuranceClaimStatus: paymentMethod === 'Insurance' ? 'Submitted' : 'None',
    notes,
    createdAt: new Date().toISOString()
  };
  sandboxDB.invoices.unshift(newInv);
  saveSandboxStore(sandboxDB);
  return newInv;
};

// --- 1. RADIOLOGY WORKFLOW ---

export const getRadiologyOrders = async (req, res) => {
  const hospitalId = req.hospitalId;
  const isPatient = req.user?.role === 'PATIENT';
  ensureSandboxSaaS();

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const query = { hospitalId };
    if (isPatient) query.patientId = req.user.id;
    const orders = await RadiologyOrder.find(query).sort({ createdAt: -1 });
    return res.json(orders);
  }

  const hId = String(hospitalId || 'hosp_default_1');
  const orders = sandboxDB.radiologyOrders.filter((o) => {
    if (String(o.hospitalId) !== hId) return false;
    if (isPatient && o.patientId !== req.user.id && (o.patientName || '').toLowerCase() !== (req.user.fullName || '').toLowerCase()) {
      return false;
    }
    return true;
  });
  return res.json(orders);
};

export const createRadiologyOrder = async (req, res) => {
  const hospitalId = req.hospitalId;
  const { patientId = '', patientName, modality = 'X-Ray', bodyPart, clinicalNotes = '', scheduledDate, fees = 120 } = req.body;
  if (!patientName || !bodyPart) {
    return res.status(400).json({ message: 'Patient name and anatomical region / body part are required.' });
  }

  ensureSandboxSaaS();
  const sched = scheduledDate || new Date().toISOString().split('T')[0];

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const order = await RadiologyOrder.create({
      hospitalId,
      patientId,
      patientName,
      doctorId: req.user?.id || '',
      doctorName: req.user?.fullName || 'Attending Physician',
      modality,
      bodyPart,
      clinicalNotes,
      scheduledDate: sched,
      fees: Number(fees || 120),
      status: 'Requested'
    });
    await pushTenantNotification({
      hospitalId,
      roleTarget: 'RADIOLOGIST',
      message: `New ${modality} imaging order for ${patientName} (${bodyPart}) requested by ${req.user?.fullName || 'Doctor'}.`,
      type: 'info'
    });
    await recordAudit({ hospitalId, user: req.user, action: 'Radiology Requested', module: 'Radiology', target: `${modality} - ${patientName}` });
    return res.status(201).json(order);
  }

  const newOrder = {
    _id: `rad_${Date.now()}`,
    id: `rad_${Date.now()}`,
    hospitalId: String(hospitalId || 'hosp_default_1'),
    patientId,
    patientName,
    doctorId: req.user?.id || '',
    doctorName: req.user?.fullName || 'Attending Physician',
    modality,
    bodyPart,
    clinicalNotes,
    scheduledDate: sched,
    findings: '',
    impression: '',
    verifiedBy: '',
    status: 'Requested',
    fees: Number(fees || 120),
    createdAt: new Date().toISOString()
  };
  sandboxDB.radiologyOrders.unshift(newOrder);
  await pushTenantNotification({
    hospitalId: newOrder.hospitalId,
    roleTarget: 'RADIOLOGIST',
    message: `New ${modality} imaging order for ${patientName} (${bodyPart}).`,
    type: 'info'
  });
  await recordAudit({ hospitalId: newOrder.hospitalId, user: req.user, action: 'Radiology Requested', module: 'Radiology', target: `${modality} - ${patientName}` });
  return res.status(201).json(newOrder);
};

export const updateRadiologyOrder = async (req, res) => {
  const { id } = req.params;
  const hospitalId = req.hospitalId;
  const { status, scheduledDate, findings, impression } = req.body;
  ensureSandboxSaaS();

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const order = await RadiologyOrder.findOne({ _id: id, hospitalId });
    if (!order) return res.status(404).json({ message: 'Radiology order not found in this hospital.' });

    if (scheduledDate) order.scheduledDate = scheduledDate;
    if (findings !== undefined) order.findings = findings;
    if (impression !== undefined) order.impression = impression;
    if (status) order.status = status;
    if (status === 'Verified' || status === 'Completed') {
      order.verifiedBy = req.user?.fullName || 'Specialist Radiologist';
      await createScopedInvoice({
        hospitalId,
        patientId: order.patientId,
        patientName: order.patientName,
        category: 'Radiology',
        referenceId: order._id.toString(),
        items: [{ label: `${order.modality} (${order.bodyPart})`, quantity: 1, unitPrice: order.fees || 120, total: order.fees || 120 }]
      });
      await pushTenantNotification({
        hospitalId,
        roleTarget: 'DOCTOR',
        message: `Radiology report verified for ${order.patientName}: ${order.modality} (${order.bodyPart}).`,
        type: 'success'
      });
    }
    await order.save();
    await recordAudit({ hospitalId, user: req.user, action: `Radiology ${order.status}`, module: 'Radiology', target: `${order.modality} - ${order.patientName}` });
    return res.json(order);
  }

  const hId = String(hospitalId || 'hosp_default_1');
  const order = sandboxDB.radiologyOrders.find((o) => (o._id === id || o.id === id) && String(o.hospitalId) === hId);
  if (!order) return res.status(404).json({ message: 'Radiology order not found in this hospital.' });

  if (scheduledDate) order.scheduledDate = scheduledDate;
  if (findings !== undefined) order.findings = findings;
  if (impression !== undefined) order.impression = impression;
  if (status) order.status = status;
  if (status === 'Verified' || status === 'Completed') {
    order.verifiedBy = req.user?.fullName || 'Specialist Radiologist';
    await createScopedInvoice({
      hospitalId: hId,
      patientId: order.patientId,
      patientName: order.patientName,
      category: 'Radiology',
      referenceId: order.id,
      items: [{ label: `${order.modality} (${order.bodyPart})`, quantity: 1, unitPrice: order.fees || 120, total: order.fees || 120 }]
    });
    await pushTenantNotification({
      hospitalId: hId,
      roleTarget: 'DOCTOR',
      message: `Radiology report verified for ${order.patientName}: ${order.modality} (${order.bodyPart}).`,
      type: 'success'
    });
  }
  await recordAudit({ hospitalId: hId, user: req.user, action: `Radiology ${order.status}`, module: 'Radiology', target: `${order.modality} - ${order.patientName}` });
  return res.json(order);
};

// --- 2. NURSING CARE, VITALS & SHIFT HANDOVER ---

export const getNursingLogs = async (req, res) => {
  const hospitalId = req.hospitalId;
  ensureSandboxSaaS();

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const logs = await NursingLog.find({ hospitalId }).sort({ createdAt: -1 }).limit(50);
    return res.json(logs);
  }
  const hId = String(hospitalId || 'hosp_default_1');
  return res.json(sandboxDB.nursingLogs.filter((l) => String(l.hospitalId) === hId));
};

export const createNursingLog = async (req, res) => {
  const hospitalId = req.hospitalId;
  const { patientId = 'usr_pat1', patientName, wardBed = '', bp, heartRate, temperature, spo2, medicationGiven = '', careTask = '', handoverNote = '' } = req.body;
  if (!patientName) return res.status(400).json({ message: 'Patient name is required.' });
  ensureSandboxSaaS();

  const payload = {
    hospitalId,
    patientId,
    patientName,
    wardBed,
    nurseName: req.user?.fullName || 'Duty Nurse',
    bp: bp || '120/80',
    heartRate: Number(heartRate || 75),
    temperature: temperature || '98.6 F',
    spo2: Number(spo2 || 98),
    medicationGiven,
    careTask,
    taskCompleted: false,
    handoverNote
  };

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const log = await NursingLog.create(payload);
    await recordAudit({ hospitalId, user: req.user, action: 'Vitals & Nursing Note Recorded', module: 'Nursing', target: patientName });
    return res.status(201).json(log);
  }

  const created = { _id: `nlog_${Date.now()}`, id: `nlog_${Date.now()}`, ...payload, hospitalId: String(hospitalId || 'hosp_default_1'), createdAt: new Date().toISOString() };
  sandboxDB.nursingLogs.unshift(created);
  await recordAudit({ hospitalId: created.hospitalId, user: req.user, action: 'Vitals & Nursing Note Recorded', module: 'Nursing', target: patientName });
  return res.status(201).json(created);
};

export const toggleNursingTask = async (req, res) => {
  const { id } = req.params;
  const hospitalId = req.hospitalId;
  ensureSandboxSaaS();

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const log = await NursingLog.findOne({ _id: id, hospitalId });
    if (!log) return res.status(404).json({ message: 'Nursing task record not found.' });
    log.taskCompleted = !log.taskCompleted;
    await log.save();
    return res.json(log);
  }
  const hId = String(hospitalId || 'hosp_default_1');
  const log = sandboxDB.nursingLogs.find((l) => (l._id === id || l.id === id) && String(l.hospitalId) === hId);
  if (!log) return res.status(404).json({ message: 'Nursing task record not found.' });
  log.taskCompleted = !log.taskCompleted;
  saveSandboxStore(sandboxDB);
  return res.json(log);
};

// --- 3. BILLING, INVOICES, INSURANCE CLAIMS & REFUNDS ---

export const getBillingOverview = async (req, res) => {
  const hospitalId = req.hospitalId;
  const isPatient = req.user?.role === 'PATIENT';
  ensureSandboxSaaS();

  let invoices;
  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const query = { hospitalId };
    if (isPatient) query.patientId = req.user.id;
    invoices = await Invoice.find(query).sort({ createdAt: -1 });
  } else {
    const hId = String(hospitalId || 'hosp_default_1');
    invoices = sandboxDB.invoices.filter((i) => {
      if (String(i.hospitalId) !== hId) return false;
      if (isPatient && i.patientId !== req.user.id && (i.patientName || '').toLowerCase() !== (req.user.fullName || '').toLowerCase()) {
        return false;
      }
      return true;
    });
  }

  const totalBilled = invoices.reduce((s, i) => s + Number(i.totalAmount || 0), 0);
  const totalCollected = invoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const totalRefunded = invoices.reduce((s, i) => s + Number(i.refundAmount || 0), 0);
  const pendingReceivables = Math.max(0, totalBilled - totalCollected);
  const insuranceClaimsPending = invoices.filter((i) => i.insuranceClaimStatus === 'Submitted').length;

  return res.json({
    invoices,
    summary: {
      totalInvoices: invoices.length,
      totalBilled,
      totalCollected,
      totalRefunded,
      netRevenue: Math.max(0, totalCollected - totalRefunded),
      pendingReceivables,
      insuranceClaimsPending
    }
  });
};

export const createBillingInvoice = async (req, res) => {
  const hospitalId = req.hospitalId;
  const { patientId = '', patientName, category = 'General', label, amount, paymentMethod = 'Cash', insuranceProvider = '', notes = '' } = req.body;
  if (!patientName || !label || !amount || Number(amount) <= 0) {
    return res.status(400).json({ message: 'Patient name, line item label, and positive amount are required.' });
  }

  const inv = await createScopedInvoice({
    hospitalId,
    patientId,
    patientName,
    category,
    items: [{ label, quantity: 1, unitPrice: Number(amount), total: Number(amount) }],
    paymentMethod,
    paymentStatus: 'Pending',
    insuranceProvider,
    notes
  });

  await recordAudit({ hospitalId, user: req.user, action: 'Invoice Created', module: 'Billing', target: `${inv.invoiceNumber} - ${patientName}` });
  return res.status(201).json(inv);
};

export const payBillingInvoice = async (req, res) => {
  const { id } = req.params;
  const hospitalId = req.hospitalId;
  const { paymentMethod = 'Card' } = req.body;
  ensureSandboxSaaS();

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const inv = await Invoice.findOne({ _id: id, hospitalId });
    if (!inv) return res.status(404).json({ message: 'Invoice not found in this hospital.' });
    if (inv.paymentStatus === 'Paid') return res.status(400).json({ message: 'Invoice is already settled.' });
    inv.paymentStatus = 'Paid';
    inv.paidAmount = inv.totalAmount;
    inv.paymentMethod = paymentMethod;
    await inv.save();
    await pushTenantNotification({ hospitalId, message: `Payment confirmed for invoice ${inv.invoiceNumber} ($${inv.totalAmount}).`, type: 'success' });
    await recordAudit({ hospitalId, user: req.user, action: 'Payment Settled', module: 'Billing', target: inv.invoiceNumber });
    return res.json(inv);
  }

  const hId = String(hospitalId || 'hosp_default_1');
  const inv = sandboxDB.invoices.find((i) => (i._id === id || i.id === id) && String(i.hospitalId) === hId);
  if (!inv) return res.status(404).json({ message: 'Invoice not found in this hospital.' });
  inv.paymentStatus = 'Paid';
  inv.paidAmount = inv.totalAmount;
  inv.paymentMethod = paymentMethod;
  await pushTenantNotification({ hospitalId: hId, message: `Payment confirmed for invoice ${inv.invoiceNumber} ($${inv.totalAmount}).`, type: 'success' });
  await recordAudit({ hospitalId: hId, user: req.user, action: 'Payment Settled', module: 'Billing', target: inv.invoiceNumber });
  return res.json({ ...inv });
};

export const refundBillingInvoice = async (req, res) => {
  const { id } = req.params;
  const hospitalId = req.hospitalId;
  const { reason = 'Billing adjustment' } = req.body;
  ensureSandboxSaaS();

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const inv = await Invoice.findOne({ _id: id, hospitalId });
    if (!inv) return res.status(404).json({ message: 'Invoice not found.' });
    if (inv.paidAmount <= 0 || inv.paymentStatus === 'Refunded') {
      return res.status(400).json({ message: 'Only paid invoices with settled funds can be refunded.' });
    }
    inv.refundAmount = inv.paidAmount;
    inv.paymentStatus = 'Refunded';
    inv.notes = `${inv.notes ? `${inv.notes} | ` : ''}Refunded: ${reason}`;
    await inv.save();
    await recordAudit({ hospitalId, user: req.user, action: 'Invoice Refunded', module: 'Billing', target: inv.invoiceNumber, severity: 'warning' });
    return res.json(inv);
  }

  const hId = String(hospitalId || 'hosp_default_1');
  const inv = sandboxDB.invoices.find((i) => (i._id === id || i.id === id) && String(i.hospitalId) === hId);
  if (!inv) return res.status(404).json({ message: 'Invoice not found.' });
  if (inv.paidAmount <= 0 || inv.paymentStatus === 'Refunded') {
    return res.status(400).json({ message: 'Only paid invoices with settled funds can be refunded.' });
  }
  inv.refundAmount = inv.paidAmount;
  inv.paymentStatus = 'Refunded';
  inv.notes = `${inv.notes ? `${inv.notes} | ` : ''}Refunded: ${reason}`;
  await recordAudit({ hospitalId: hId, user: req.user, action: 'Invoice Refunded', module: 'Billing', target: inv.invoiceNumber, severity: 'warning' });
  return res.json({ ...inv });
};

export const updateInsuranceClaim = async (req, res) => {
  const { id } = req.params;
  const hospitalId = req.hospitalId;
  const { claimStatus } = req.body;
  if (!['Submitted', 'Approved', 'Rejected'].includes(claimStatus)) {
    return res.status(400).json({ message: 'Invalid insurance claim status.' });
  }
  ensureSandboxSaaS();

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const inv = await Invoice.findOne({ _id: id, hospitalId });
    if (!inv) return res.status(404).json({ message: 'Invoice not found.' });
    inv.insuranceClaimStatus = claimStatus;
    if (claimStatus === 'Approved') {
      inv.paymentStatus = 'Paid';
      inv.paidAmount = inv.totalAmount;
    }
    await inv.save();
    await recordAudit({ hospitalId, user: req.user, action: `Insurance Claim ${claimStatus}`, module: 'Billing', target: inv.invoiceNumber });
    return res.json(inv);
  }

  const hId = String(hospitalId || 'hosp_default_1');
  const inv = sandboxDB.invoices.find((i) => (i._id === id || i.id === id) && String(i.hospitalId) === hId);
  if (!inv) return res.status(404).json({ message: 'Invoice not found.' });
  inv.insuranceClaimStatus = claimStatus;
  if (claimStatus === 'Approved') {
    inv.paymentStatus = 'Paid';
    inv.paidAmount = inv.totalAmount;
  }
  await recordAudit({ hospitalId: hId, user: req.user, action: `Insurance Claim ${claimStatus}`, module: 'Billing', target: inv.invoiceNumber });
  return res.json(inv);
};

// --- 4. PHARMACY PRESCRIPTION DISPENSE -> STOCK UPDATE -> INVOICE ---

export const getPharmacyPrescriptions = async (req, res) => {
  const hospitalId = req.hospitalId;
  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const prescriptions = await Prescription.find({ hospitalId }).sort({ createdAt: -1 });
    return res.json(prescriptions);
  }
  const hId = String(hospitalId || 'hosp_default_1');
  return res.json((sandboxDB.prescriptions || []).filter((p) => String(p.hospitalId) === hId));
};

export const dispensePrescription = async (req, res) => {
  const { medicineId, quantity = 1, patientName = 'Patient', patientId = '', prescriptionId = '' } = req.body;
  const hospitalId = req.hospitalId;
  const qty = Number(quantity);
  if (!medicineId || !Number.isFinite(qty) || qty <= 0) {
    return res.status(400).json({ message: 'Medicine selection and positive dispense quantity are required.' });
  }

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    // Atomic conditional decrement prevents negative stock under concurrent requests
    const med = await Medicine.findOneAndUpdate(
      { _id: medicineId, hospitalId, stockQuantity: { $gte: qty } },
      { $inc: { stockQuantity: -qty } },
      { new: true }
    );
    if (!med) {
      return res.status(400).json({ message: 'Insufficient medicine stock or medicine not found in this hospital.' });
    }
    const invoice = await createScopedInvoice({
      hospitalId,
      patientId,
      patientName,
      category: 'Pharmacy',
      referenceId: prescriptionId || med._id.toString(),
      items: [{ label: `${med.name} x${qty}`, quantity: qty, unitPrice: med.price, total: med.price * qty }]
    });
    if (med.stockQuantity <= med.lowStockLimit) {
      await pushTenantNotification({
        hospitalId,
        roleTarget: 'PHARMACIST',
        message: `Low Stock Alert: ${med.name} dropped to ${med.stockQuantity} units.`,
        type: 'warning'
      });
    }
    await pushTenantNotification({
      hospitalId,
      roleTarget: 'PATIENT',
      message: `Pharmacy dispensed ${med.name} x${qty}. Bill ${invoice.invoiceNumber} generated.`,
      type: 'success'
    });
    await recordAudit({ hospitalId, user: req.user, action: 'Medicine Dispensed', module: 'Pharmacy', target: `${med.name} x${qty} for ${patientName}` });
    return res.json({ medicine: med, invoice });
  }

  const hId = String(hospitalId || 'hosp_default_1');
  const med = (sandboxDB.medicines || []).find((m) => (m._id === medicineId || m.id === medicineId) && String(m.hospitalId) === hId);
  if (!med) return res.status(404).json({ message: 'Medicine not found in this hospital.' });
  if (med.stockQuantity < qty) {
    return res.status(400).json({ message: `Insufficient stock. Available: ${med.stockQuantity}` });
  }
  med.stockQuantity -= qty;
  const invoice = await createScopedInvoice({
    hospitalId: hId,
    patientId,
    patientName,
    category: 'Pharmacy',
    referenceId: prescriptionId || med.id,
    items: [{ label: `${med.name} x${qty}`, quantity: qty, unitPrice: med.price, total: med.price * qty }]
  });
  if (med.stockQuantity <= med.lowStockLimit) {
    await pushTenantNotification({
      hospitalId: hId,
      roleTarget: 'PHARMACIST',
      message: `Low Stock Alert: ${med.name} dropped to ${med.stockQuantity} units.`,
      type: 'warning'
    });
  }
  await pushTenantNotification({
    hospitalId: hId,
    roleTarget: 'PATIENT',
    message: `Pharmacy dispensed ${med.name} x${qty}. Bill ${invoice.invoiceNumber} generated.`,
    type: 'success'
  });
  await recordAudit({ hospitalId: hId, user: req.user, action: 'Medicine Dispensed', module: 'Pharmacy', target: `${med.name} x${qty} for ${patientName}` });
  return res.json({ medicine: med, invoice });
};

// --- 5. HR MANAGEMENT (LEAVE, SHIFTS & PAYROLL) ---

export const getHRRecords = async (req, res) => {
  const hospitalId = req.hospitalId;
  ensureSandboxSaaS();
  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const rows = await HRRecord.find({ hospitalId }).sort({ createdAt: -1 });
    return res.json(rows);
  }
  const hId = String(hospitalId || 'hosp_default_1');
  return res.json(sandboxDB.hrRecords.filter((r) => String(r.hospitalId) === hId));
};

export const createHRRecord = async (req, res) => {
  const hospitalId = req.hospitalId;
  const { employeeId = 'STF-001', employeeName, department = 'Clinical Ops', recordType = 'Leave', leaveType = 'Annual', startDate, endDate, shiftSlot, baseSalary = 4500, bonus = 0, notes = '' } = req.body;
  if (!employeeName) return res.status(400).json({ message: 'Employee name is required.' });
  ensureSandboxSaaS();

  const status = recordType === 'Shift' ? 'Present' : recordType === 'Payroll' ? 'Processed' : 'Pending';
  const payload = {
    hospitalId,
    employeeId,
    employeeName,
    department,
    recordType,
    leaveType,
    startDate: startDate || new Date().toISOString().split('T')[0],
    endDate: endDate || new Date().toISOString().split('T')[0],
    shiftSlot: shiftSlot || 'Morning (08:00 - 16:00)',
    baseSalary: Number(baseSalary || 4500),
    bonus: Number(bonus || 0),
    status,
    notes
  };

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const rec = await HRRecord.create(payload);
    await recordAudit({ hospitalId, user: req.user, action: `HR ${recordType} Logged`, module: 'HR', target: employeeName });
    return res.status(201).json(rec);
  }
  const created = { _id: `hr_${Date.now()}`, id: `hr_${Date.now()}`, ...payload, hospitalId: String(hospitalId || 'hosp_default_1'), createdAt: new Date().toISOString() };
  sandboxDB.hrRecords.unshift(created);
  await recordAudit({ hospitalId: created.hospitalId, user: req.user, action: `HR ${recordType} Logged`, module: 'HR', target: employeeName });
  return res.status(201).json(created);
};

export const updateHRStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const hospitalId = req.hospitalId;
  ensureSandboxSaaS();

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const rec = await HRRecord.findOneAndUpdate({ _id: id, hospitalId }, { status }, { new: true });
    if (!rec) return res.status(404).json({ message: 'HR record not found.' });
    await recordAudit({ hospitalId, user: req.user, action: `HR Record ${status}`, module: 'HR', target: rec.employeeName });
    return res.json(rec);
  }
  const hId = String(hospitalId || 'hosp_default_1');
  const rec = sandboxDB.hrRecords.find((r) => (r._id === id || r.id === id) && String(r.hospitalId) === hId);
  if (!rec) return res.status(404).json({ message: 'HR record not found.' });
  rec.status = status;
  await recordAudit({ hospitalId: hId, user: req.user, action: `HR Record ${status}`, module: 'HR', target: rec.employeeName });
  return res.json(rec);
};

// --- 6. INVENTORY & SUPPLIES MANAGEMENT ---

export const getInventoryItems = async (req, res) => {
  const hospitalId = req.hospitalId;
  ensureSandboxSaaS();
  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const items = await InventoryItem.find({ hospitalId }).sort({ createdAt: -1 });
    return res.json(items);
  }
  const hId = String(hospitalId || 'hosp_default_1');
  return res.json(sandboxDB.inventoryItems.filter((i) => String(i.hospitalId) === hId));
};

export const createInventoryItem = async (req, res) => {
  const hospitalId = req.hospitalId;
  const { sku, name, category = 'Medical Supplies', quantity = 10, reorderLevel = 15, unit = 'Units', supplier = 'MedSupply Corp', unitCost = 10, location = 'Central Store' } = req.body;
  if (!name || !sku) return res.status(400).json({ message: 'Item SKU and name are required.' });
  ensureSandboxSaaS();

  const qty = Math.max(0, Number(quantity || 0));
  const status = qty === 0 ? 'Out of Stock' : qty <= Number(reorderLevel || 15) ? 'Low Stock' : 'In Stock';

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const item = await InventoryItem.create({
      hospitalId,
      sku: sku.toUpperCase().trim(),
      name: name.trim(),
      category,
      quantity: qty,
      reorderLevel: Number(reorderLevel || 15),
      unit,
      supplier,
      unitCost: Number(unitCost || 10),
      location,
      status
    });
    await recordAudit({ hospitalId, user: req.user, action: 'Inventory Item Added', module: 'Inventory', target: `${sku} - ${name}` });
    return res.status(201).json(item);
  }

  const hId = String(hospitalId || 'hosp_default_1');
  if (sandboxDB.inventoryItems.some((i) => String(i.hospitalId) === hId && (i.sku || '').toUpperCase() === sku.toUpperCase().trim())) {
    return res.status(409).json({ message: `SKU "${sku.toUpperCase()}" already exists in this hospital store.` });
  }
  const created = {
    _id: `invitem_${Date.now()}`,
    id: `invitem_${Date.now()}`,
    hospitalId: hId,
    sku: sku.toUpperCase().trim(),
    name: name.trim(),
    category,
    quantity: qty,
    reorderLevel: Number(reorderLevel || 15),
    unit,
    supplier,
    unitCost: Number(unitCost || 10),
    location,
    status
  };
  sandboxDB.inventoryItems.unshift(created);
  await recordAudit({ hospitalId: hId, user: req.user, action: 'Inventory Item Added', module: 'Inventory', target: `${created.sku} - ${created.name}` });
  return res.status(201).json(created);
};

export const adjustInventoryItem = async (req, res) => {
  const { id } = req.params;
  const { quantity, location } = req.body;
  const hospitalId = req.hospitalId;
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty < 0) {
    return res.status(400).json({ message: 'Stock quantity cannot be negative.' });
  }
  ensureSandboxSaaS();

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const item = await InventoryItem.findOne({ _id: id, hospitalId });
    if (!item) return res.status(404).json({ message: 'Inventory item not found.' });
    item.quantity = qty;
    if (location) item.location = location;
    item.status = qty === 0 ? 'Out of Stock' : qty <= item.reorderLevel ? 'Low Stock' : 'In Stock';
    await item.save();
    await recordAudit({ hospitalId, user: req.user, action: 'Inventory Stock Adjusted', module: 'Inventory', target: `${item.name} -> ${qty}` });
    return res.json(item);
  }
  const hId = String(hospitalId || 'hosp_default_1');
  const item = sandboxDB.inventoryItems.find((i) => (i._id === id || i.id === id) && String(i.hospitalId) === hId);
  if (!item) return res.status(404).json({ message: 'Inventory item not found.' });
  item.quantity = qty;
  if (location) item.location = location;
  item.status = qty === 0 ? 'Out of Stock' : qty <= item.reorderLevel ? 'Low Stock' : 'In Stock';
  await recordAudit({ hospitalId: hId, user: req.user, action: 'Inventory Stock Adjusted', module: 'Inventory', target: `${item.name} -> ${qty}` });
  return res.json(item);
};

// --- 7. DEPARTMENTS, NOTIFICATIONS, AUDIT LOGS & SUPPORT TICKETS ---

export const getDepartments = async (req, res) => {
  const hospitalId = req.query.hospitalId || req.hospitalId || 'hosp_default_1';
  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const depts = await Department.find({ hospitalId }).sort({ name: 1 });
    return res.json(depts);
  }
  return res.json((sandboxDB.departments || []).filter((d) => String(d.hospitalId || 'hosp_default_1') === String(hospitalId)));
};

export const createDepartment = async (req, res) => {
  const hospitalId = req.hospitalId;
  const { name, description = '', head = '' } = req.body;
  if (!name) return res.status(400).json({ message: 'Department name is required.' });

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const dept = await Department.create({ hospitalId, name: name.trim(), description, head });
    await recordAudit({ hospitalId, user: req.user, action: 'Department Created', module: 'Departments', target: name });
    return res.status(201).json(dept);
  }
  const hId = String(hospitalId || 'hosp_default_1');
  if ((sandboxDB.departments || []).some((d) => String(d.hospitalId) === hId && d.name.toLowerCase() === name.trim().toLowerCase())) {
    return res.status(409).json({ message: `Department "${name}" already exists.` });
  }
  const created = { _id: `dept_${Date.now()}`, id: `dept_${Date.now()}`, hospitalId: hId, name: name.trim(), description, head };
  sandboxDB.departments.push(created);
  await recordAudit({ hospitalId: hId, user: req.user, action: 'Department Created', module: 'Departments', target: name });
  return res.status(201).json(created);
};

export const getNotifications = async (req, res) => {
  const hospitalId = req.hospitalId;
  const userRole = (req.user?.role || '').toUpperCase();
  ensureSandboxSaaS();

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const notes = await Notification.find({ hospitalId }).sort({ createdAt: -1 }).limit(40);
    return res.json(notes);
  }
  const hId = String(hospitalId || 'hosp_default_1');
  const filtered = (sandboxDB.notifications || []).filter((n) => {
    if (String(n.hospitalId) !== hId) return false;
    if (!n.roleTarget || n.roleTarget === 'all' || userRole === 'HOSPITAL_ADMIN' || userRole === 'PLATFORM_SUPER_ADMIN') return true;
    return String(n.roleTarget).toUpperCase() === userRole;
  });
  return res.json(filtered.slice(0, 40));
};

export const markNotificationRead = async (req, res) => {
  const { id } = req.params;
  const hospitalId = req.hospitalId;
  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const n = await Notification.findOneAndUpdate({ _id: id, hospitalId }, { readStatus: true }, { new: true });
    if (!n) return res.status(404).json({ message: 'Notification not found.' });
    return res.json(n);
  }
  const n = (sandboxDB.notifications || []).find((item) => (item._id === id || item.id === id) && String(item.hospitalId) === String(hospitalId || 'hosp_default_1'));
  if (!n) return res.status(404).json({ message: 'Notification not found.' });
  n.readStatus = true;
  saveSandboxStore(sandboxDB);
  return res.json(n);
};

export const getHospitalAuditLogs = async (req, res) => {
  const hospitalId = String(req.hospitalId || 'hosp_default_1');
  ensureSandboxSaaS();
  if (isDBConnected()) {
    const logs = await AuditLog.find({ hospitalId }).sort({ createdAt: -1 }).limit(100);
    return res.json(logs);
  }
  return res.json(sandboxDB.auditLogs.filter((l) => String(l.hospitalId) === hospitalId).slice(0, 100));
};

export const getHospitalTickets = async (req, res) => {
  const hospitalId = String(req.hospitalId || 'hosp_default_1');
  ensureSandboxSaaS();
  if (isDBConnected()) {
    const tickets = await SupportTicket.find({ hospitalId }).sort({ createdAt: -1 });
    return res.json(tickets);
  }
  return res.json(sandboxDB.supportTickets.filter((t) => String(t.hospitalId) === hospitalId));
};

export const createHospitalTicket = async (req, res) => {
  const hospitalId = String(req.hospitalId || 'hosp_default_1');
  const { subject, category = 'Technical', priority = 'Medium', description } = req.body;
  if (!subject || !description) return res.status(400).json({ message: 'Subject and description are required.' });
  ensureSandboxSaaS();

  let hospitalName = 'Hospital Tenant';
  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const h = await Hospital.findById(hospitalId).select('hospitalName');
    if (h) hospitalName = h.hospitalName;
    const ticket = await SupportTicket.create({
      hospitalId,
      hospitalName,
      submittedBy: req.user?.email || 'admin',
      subject,
      category,
      priority,
      description
    });
    return res.status(201).json(ticket);
  }

  const h = (sandboxDB.hospitals || []).find((item) => String(item._id) === hospitalId);
  if (h) hospitalName = h.hospitalName;
  const ticket = {
    _id: `tkt_${Date.now()}`,
    id: `tkt_${Date.now()}`,
    hospitalId,
    hospitalName,
    submittedBy: req.user?.email || 'admin',
    subject,
    category,
    priority,
    description,
    resolutionNote: '',
    status: 'Open',
    createdAt: new Date().toISOString()
  };
  sandboxDB.supportTickets.unshift(ticket);
  saveSandboxStore(sandboxDB);
  return res.status(201).json(ticket);
};

// Atomic Bed Discharge with Automatic Final Billing Invoice
export const dischargeBedWithInvoice = async (req, res) => {
  const { bedId, stayDays = 2, dailyRate = 180, notes = '' } = req.body;
  const hospitalId = req.hospitalId;
  if (!bedId) return res.status(400).json({ message: 'Bed ID is required to discharge.' });

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const bed = await BedRoom.findOne({ _id: bedId, hospitalId });
    if (!bed || bed.status !== 'Occupied') {
      return res.status(400).json({ message: 'Selected bed is not currently occupied.' });
    }
    const patientName = bed.patientName || 'Admitted Patient';
    const patientId = bed.patient ? bed.patient.toString() : '';
    bed.status = 'Available';
    bed.patient = null;
    bed.patientName = null;
    await bed.save();

    const invoice = await createScopedInvoice({
      hospitalId,
      patientId,
      patientName,
      category: 'Admission',
      referenceId: bed._id.toString(),
      items: [
        {
          label: `${bed.wardName} Stay (${bed.roomNumber} / ${bed.bedNumber}) x ${Number(stayDays)} days`,
          quantity: Number(stayDays),
          unitPrice: Number(dailyRate),
          total: Number(stayDays) * Number(dailyRate)
        }
      ],
      notes
    });
    await recordAudit({ hospitalId, user: req.user, action: 'Patient Discharged & Billed', module: 'Admissions', target: `${patientName} - ${bed.bedNumber}` });
    return res.json({ bed, invoice });
  }

  const hId = String(hospitalId || 'hosp_default_1');
  const bed = (sandboxDB.bedRooms || []).find((b) => (b._id === bedId || b.id === bedId) && String(b.hospitalId) === hId);
  if (!bed || bed.status !== 'Occupied') {
    return res.status(400).json({ message: 'Selected bed is not currently occupied.' });
  }
  const patientName = bed.patientName || 'Admitted Patient';
  const patientId = bed.patientId || '';
  bed.status = 'Available';
  bed.patientId = null;
  bed.patientName = null;
  const invoice = await createScopedInvoice({
    hospitalId: hId,
    patientId,
    patientName,
    category: 'Admission',
    referenceId: bed.id,
    items: [
      {
        label: `${bed.wardName} Stay (${bed.roomNumber} / ${bed.bedNumber}) x ${Number(stayDays)} days`,
        quantity: Number(stayDays),
        unitPrice: Number(dailyRate),
        total: Number(stayDays) * Number(dailyRate)
      }
    ],
    notes
  });
  await recordAudit({ hospitalId: hId, user: req.user, action: 'Patient Discharged & Billed', module: 'Admissions', target: `${patientName} - ${bed.bedNumber}` });
  return res.json({ bed, invoice });
};
