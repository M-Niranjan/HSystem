/**
 * MediCare+ SaaS Operational Workflows, Security & Routing Verification Suite
 */
import {
  createRadiologyOrder,
  updateRadiologyOrder,
  createNursingLog,
  toggleNursingTask,
  getBillingOverview,
  createBillingInvoice,
  payBillingInvoice,
  refundBillingInvoice,
  dispensePrescription,
  dischargeBedWithInvoice,
  createHRRecord,
  updateHRStatus,
  createInventoryItem,
  adjustInventoryItem,
  getNotifications,
  markNotificationRead
} from '../controllers/saasController.js';
import {
  getPlatformHealth,
  getPlatformAuditLogs,
  getPlatformUsers,
  updatePlatformSettings
} from '../controllers/platformController.js';
import { sanitizeInputs, createRateLimiter } from '../middleware/securityMiddleware.js';
import { sandboxDB } from '../controllers/apiController.js';

const mockRes = () => {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(k, v) {
      this.headers[k] = v;
    },
    json(data) {
      this.body = data;
      return this;
    }
  };
  return res;
};

async function runSaaSWorkflowTests() {
  let passed = 0;
  let failed = 0;
  const assert = (cond, msg) => {
    if (cond) {
      console.log(`  ✔ PASS: ${msg}`);
      passed += 1;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      failed += 1;
    }
  };

  console.log('\n======================================================');
  console.log('🧪 MEDICARE+ SAAS WORKFLOWS & SECURITY VERIFICATION');
  console.log('======================================================');

  // 1. Security Sanitizer (XSS & NoSQL Injection)
  const sanReq = {
    body: {
      name: 'Alice<script>alert(1)</script>',
      email: { $ne: '' },
      notes: 'Clean note'
    },
    query: { $where: '1==1', status: 'ACTIVE' }
  };
  sanitizeInputs(sanReq, mockRes(), () => {});
  assert(!sanReq.body.name.includes('<script>'), 'XSS <script> stripped from request body');
  assert(Object.keys(sanReq.body.email).length === 0, 'NoSQL $-operator dropped from body');
  assert(sanReq.query.$where === undefined && sanReq.query.status === 'ACTIVE', 'NoSQL $-operator stripped from query');

  // 2. Rate Limiter enforcement
  const limiter = createRateLimiter({ windowMs: 60_000, max: 2, keyPrefix: 'test-rl' });
  const rlReq = { headers: {}, socket: { remoteAddress: '127.0.0.99' } };
  let nextCount = 0;
  limiter(rlReq, mockRes(), () => { nextCount += 1; });
  limiter(rlReq, mockRes(), () => { nextCount += 1; });
  const rlRes3 = mockRes();
  limiter(rlReq, rlRes3, () => { nextCount += 1; });
  assert(nextCount === 2 && rlRes3.statusCode === 429, 'Rate limiter enforces max threshold with HTTP 429');

  const hospitalId = 'hosp_default_1';
  const doctorUser = { id: 'usr_doc1', email: 'shalini.sharma@medicare.com', role: 'DOCTOR', fullName: 'Dr. Shalini Sharma' };
  const radUser = { id: 'usr_rad1', email: 'radiology@medicare.com', role: 'RADIOLOGIST', fullName: 'Dr. R. Nair' };
  const pharmUser = { id: 'usr_pharm', email: 'pharm@medicare.com', role: 'PHARMACIST', fullName: 'Mary Pharmacist' };
  const accUser = { id: 'usr_acc1', email: 'accounts@medicare.com', role: 'ACCOUNTANT', fullName: 'Vikram Kapoor' };

  // 3. Radiology Workflow -> Auto-Invoice + Doctor Notification
  const radReq = mockRes();
  await createRadiologyOrder({ hospitalId, user: doctorUser, body: { patientName: 'Alice Miller', patientId: 'usr_pat1', modality: 'CT Scan', bodyPart: 'Thorax', fees: 195 } }, radReq);
  assert(radReq.statusCode === 201 && radReq.body?.status === 'Requested', 'Doctor creates Radiology CT order');

  const radUpdRes = mockRes();
  await updateRadiologyOrder({ hospitalId, user: radUser, params: { id: radReq.body.id }, body: { status: 'Verified', findings: 'Clear parenchyma', impression: 'Normal scan' } }, radUpdRes);
  assert(radUpdRes.body?.status === 'Verified' && radUpdRes.body?.verifiedBy === 'Dr. R. Nair', 'Radiologist verifies report cleanly');

  // 4. Pharmacy Dispense -> Stock Decrement + Negative Stock Block + Invoice
  const med = sandboxDB.medicines.find((m) => m.hospitalId === hospitalId);
  const initialQty = med.stockQuantity;
  const dispOkRes = mockRes();
  await dispensePrescription({ hospitalId, user: pharmUser, body: { medicineId: med.id, quantity: 2, patientName: 'Alice Miller' } }, dispOkRes);
  assert(dispOkRes.statusCode === 200 && dispOkRes.body?.medicine?.stockQuantity === initialQty - 2 && dispOkRes.body?.invoice?.category === 'Pharmacy', 'Pharmacy dispense atomically decrements stock and issues Pharmacy invoice');

  const dispBadRes = mockRes();
  await dispensePrescription({ hospitalId, user: pharmUser, body: { medicineId: med.id, quantity: 999999, patientName: 'Alice Miller' } }, dispBadRes);
  assert(dispBadRes.statusCode === 400, 'Negative pharmacy inventory blocked cleanly');

  // 5. Nursing Vitals & Care Task Toggle
  const nRes = mockRes();
  await createNursingLog({ hospitalId, user: { fullName: 'Sarah Jenkins, RN', role: 'NURSE' }, body: { patientName: 'Alice Miller', bp: '118/76', heartRate: 72, spo2: 99, careTask: 'Check IV line' } }, nRes);
  const tRes = mockRes();
  await toggleNursingTask({ hospitalId, params: { id: nRes.body.id } }, tRes);
  assert(tRes.body?.taskCompleted === true, 'Nursing care task toggles cleanly');

  // 6. Billing Invoice -> Payment -> Refund Guard
  const bCreateRes = mockRes();
  await createBillingInvoice({ hospitalId, user: accUser, body: { patientName: 'Alice Miller', category: 'Consultation', label: 'OPD Visit', amount: 125 } }, bCreateRes);
  const refBad = mockRes();
  await refundBillingInvoice({ hospitalId, user: accUser, params: { id: bCreateRes.body.id }, body: { reason: 'Test' } }, refBad);
  assert(refBad.statusCode === 400, 'Refund blocked on unpaid invoice');

  const payRes = mockRes();
  await payBillingInvoice({ hospitalId, user: accUser, params: { id: bCreateRes.body.id }, body: { paymentMethod: 'Card' } }, payRes);
  const refOk = mockRes();
  await refundBillingInvoice({ hospitalId, user: accUser, params: { id: bCreateRes.body.id }, body: { reason: 'Duplicate charge' } }, refOk);
  const billOv = mockRes();
  await getBillingOverview({ hospitalId, user: accUser }, billOv);
  assert(payRes.body?.paymentStatus === 'Paid' && refOk.body?.paymentStatus === 'Refunded' && billOv.body?.summary?.totalInvoices > 0, 'Billing settle, refund & financial ledger accurate');

  // 7. Bed Discharge -> Frees Bed + Generates Admission Invoice
  const occBed = sandboxDB.bedRooms.find((b) => b.hospitalId === hospitalId && b.status === 'Occupied');
  const disRes = mockRes();
  await dischargeBedWithInvoice({ hospitalId, user: doctorUser, body: { bedId: occBed.id, stayDays: 3, dailyRate: 200 } }, disRes);
  assert(disRes.body?.bed?.status === 'Available' && disRes.body?.invoice?.totalAmount === 600, 'Discharge frees occupied bed and generates Admission settlement invoice');

  // 8. HR & Inventory Negative Stock Block
  const hrRes = mockRes();
  await createHRRecord({ hospitalId, user: { fullName: 'Priya Menon' }, body: { employeeName: 'Dr. Ananya Sen', recordType: 'Leave' } }, hrRes);
  const hrUpd = mockRes();
  await updateHRStatus({ hospitalId, user: { fullName: 'Priya Menon' }, params: { id: hrRes.body.id }, body: { status: 'Approved' } }, hrUpd);
  assert(hrUpd.body?.status === 'Approved', 'HR leave approval persists cleanly');

  const invCreate = mockRes();
  await createInventoryItem({ hospitalId, user: { fullName: 'Karan Mehta' }, body: { sku: `SKU-${Date.now()}`, name: 'Test Gauze', quantity: 5 } }, invCreate);
  const invNeg = mockRes();
  await adjustInventoryItem({ hospitalId, user: { fullName: 'Karan Mehta' }, params: { id: invCreate.body.id }, body: { quantity: -2 } }, invNeg);
  assert(invNeg.statusCode === 400, 'Inventory adjustment blocks negative quantity');

  // 9. Notifications & Super Admin Governance Telemetry
  const notifRes = mockRes();
  await getNotifications({ hospitalId, user: accUser }, notifRes);
  assert(Array.isArray(notifRes.body) && notifRes.body.length > 0, 'Tenant notifications populated across workflows');
  if (notifRes.body[0]) {
    const readRes = mockRes();
    await markNotificationRead({ hospitalId, params: { id: notifRes.body[0]._id || notifRes.body[0].id } }, readRes);
    assert(readRes.body?.readStatus === true, 'Notification read status updates');
  }

  const healthRes = mockRes();
  await getPlatformHealth({}, healthRes);
  const usersRes = mockRes();
  await getPlatformUsers({ query: {} }, usersRes);
  const auditRes = mockRes();
  await getPlatformAuditLogs({}, auditRes);
  const setRes = mockRes();
  await updatePlatformSettings({ user: { email: 'superadmin@medicare.com' }, body: { sessionTimeoutMinutes: 45 } }, setRes);
  assert(healthRes.body?.ok === true && usersRes.body?.users?.length > 0 && auditRes.body?.length > 0 && setRes.body?.sessionTimeoutMinutes === 45, 'Super Admin health, users, audit logs, and settings endpoints operational');

  console.log(`\n📊 SAAS WORKFLOW RESULTS: ${passed} PASSED, ${failed} FAILED`);
  if (failed > 0) process.exit(1);
}

runSaaSWorkflowTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
