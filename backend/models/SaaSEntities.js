import mongoose from 'mongoose';

const radiologyOrderSchema = new mongoose.Schema({
  hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
  patientId: { type: String, required: true, index: true },
  patientName: { type: String, required: true },
  doctorId: { type: String },
  doctorName: { type: String },
  modality: { type: String, enum: ['X-Ray', 'CT Scan', 'MRI', 'Ultrasound'], default: 'X-Ray' },
  bodyPart: { type: String, required: true },
  clinicalNotes: { type: String, default: '' },
  scheduledDate: { type: String },
  findings: { type: String, default: '' },
  impression: { type: String, default: '' },
  verifiedBy: { type: String, default: '' },
  status: { type: String, enum: ['Requested', 'Scheduled', 'Completed', 'Verified'], default: 'Requested', index: true },
  fees: { type: Number, default: 120 }
}, { timestamps: true });
radiologyOrderSchema.index({ hospitalId: 1, status: 1 });

const invoiceSchema = new mongoose.Schema({
  hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
  invoiceNumber: { type: String, required: true, index: true },
  patientId: { type: String, index: true },
  patientName: { type: String, required: true },
  category: { type: String, enum: ['Consultation', 'Pharmacy', 'Laboratory', 'Radiology', 'Admission', 'General'], default: 'General' },
  referenceId: { type: String },
  items: [{
    label: { type: String, required: true },
    quantity: { type: Number, default: 1 },
    unitPrice: { type: Number, required: true },
    total: { type: Number, required: true }
  }],
  totalAmount: { type: Number, required: true },
  paidAmount: { type: Number, default: 0 },
  refundAmount: { type: Number, default: 0 },
  paymentMethod: { type: String, enum: ['Cash', 'Card', 'Stripe', 'Insurance', 'UPI'], default: 'Cash' },
  paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Refunded', 'PartiallyPaid'], default: 'Pending', index: true },
  insuranceProvider: { type: String, default: '' },
  insuranceClaimStatus: { type: String, enum: ['None', 'Submitted', 'Approved', 'Rejected'], default: 'None' },
  notes: { type: String, default: '' }
}, { timestamps: true });
invoiceSchema.index({ hospitalId: 1, paymentStatus: 1 });

const inventoryItemSchema = new mongoose.Schema({
  hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
  sku: { type: String, required: true },
  name: { type: String, required: true },
  category: { type: String, enum: ['Medical Supplies', 'Surgical', 'Equipment', 'Consumables', 'PPE'], default: 'Medical Supplies' },
  quantity: { type: Number, required: true, min: 0, default: 0 },
  reorderLevel: { type: Number, default: 15 },
  unit: { type: String, default: 'Units' },
  supplier: { type: String, default: 'MedSupply Corp' },
  unitCost: { type: Number, default: 10 },
  location: { type: String, default: 'Central Store' },
  status: { type: String, enum: ['In Stock', 'Low Stock', 'Out of Stock', 'Maintenance'], default: 'In Stock' }
}, { timestamps: true });
inventoryItemSchema.index({ hospitalId: 1, sku: 1 }, { unique: true });

const hrRecordSchema = new mongoose.Schema({
  hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
  employeeId: { type: String, required: true },
  employeeName: { type: String, required: true },
  department: { type: String, default: 'General' },
  recordType: { type: String, enum: ['Leave', 'Shift', 'Payroll', 'Attendance'], default: 'Leave' },
  leaveType: { type: String, default: 'Annual' },
  startDate: { type: String },
  endDate: { type: String },
  shiftSlot: { type: String, default: 'Morning (08:00 - 16:00)' },
  baseSalary: { type: Number, default: 4500 },
  bonus: { type: Number, default: 0 },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected', 'Processed', 'Present'], default: 'Pending' },
  notes: { type: String, default: '' }
}, { timestamps: true });
hrRecordSchema.index({ hospitalId: 1, recordType: 1 });

const nursingLogSchema = new mongoose.Schema({
  hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
  patientId: { type: String, required: true },
  patientName: { type: String, required: true },
  wardBed: { type: String, default: '' },
  nurseName: { type: String, required: true },
  bp: { type: String, default: '120/80' },
  heartRate: { type: Number, default: 76 },
  temperature: { type: String, default: '98.6 F' },
  spo2: { type: Number, default: 98 },
  medicationGiven: { type: String, default: '' },
  careTask: { type: String, default: '' },
  taskCompleted: { type: Boolean, default: false },
  handoverNote: { type: String, default: '' }
}, { timestamps: true });
nursingLogSchema.index({ hospitalId: 1, createdAt: -1 });

const auditLogSchema = new mongoose.Schema({
  hospitalId: { type: String, index: true, default: 'PLATFORM' },
  actorId: { type: String },
  actorEmail: { type: String },
  actorRole: { type: String },
  action: { type: String, required: true },
  module: { type: String, required: true },
  target: { type: String, default: '' },
  details: { type: String, default: '' },
  severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'info' }
}, { timestamps: true });
auditLogSchema.index({ hospitalId: 1, createdAt: -1 });

const supportTicketSchema = new mongoose.Schema({
  hospitalId: { type: String, index: true, required: true },
  hospitalName: { type: String, default: '' },
  submittedBy: { type: String, required: true },
  subject: { type: String, required: true },
  category: { type: String, enum: ['Billing', 'Technical', 'Subscription', 'Onboarding', 'Security'], default: 'Technical' },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
  description: { type: String, required: true },
  resolutionNote: { type: String, default: '' },
  status: { type: String, enum: ['Open', 'In Progress', 'Resolved', 'Closed'], default: 'Open', index: true }
}, { timestamps: true });

export const RadiologyOrder = mongoose.models.RadiologyOrder || mongoose.model('RadiologyOrder', radiologyOrderSchema);
export const Invoice = mongoose.models.Invoice || mongoose.model('Invoice', invoiceSchema);
export const InventoryItem = mongoose.models.InventoryItem || mongoose.model('InventoryItem', inventoryItemSchema);
export const HRRecord = mongoose.models.HRRecord || mongoose.model('HRRecord', hrRecordSchema);
export const NursingLog = mongoose.models.NursingLog || mongoose.model('NursingLog', nursingLogSchema);
export const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
export const SupportTicket = mongoose.models.SupportTicket || mongoose.model('SupportTicket', supportTicketSchema);
