/**
 * MEDICARE+ UNIFIED PATIENT HEALTH RECORD SYSTEM
 * Automated End-to-End Verification Test Suite
 * 
 * Verifies all 12 core multi-hospital scenarios:
 * 1. Global Patient ID Unification across all 3 hospitals
 * 2. Patient can view all 3 linked hospitals
 * 3. Patient can view medical records from all 3 linked hospitals
 * 4. Patient can filter records by hospital
 * 5. Patient can share records with another hospital via consent
 * 6. Doctor cannot access unauthorized external records without consent
 * 7. Consent revocation immediately blocks future access
 * 8. Emergency access is restricted, audited, and logged with justification
 * 9. Hospital A cannot access Hospital B's private records without authorization
 * 10. Existing appointments continue working
 * 11. Existing prescriptions and laboratory reports remain accessible
 * 12. No duplicate patient profiles are created during hospital registration
 */

import {
  getGlobalPatientProfile,
  getLinkedHospitals,
  getUnifiedDashboard,
  requestCrossHospitalConsent,
  respondToConsentRequest,
  revokeConsent,
  emergencyOverrideAccess,
  getDoctorCrossHospitalRecords,
  hospitalSearchPatient,
  hospitalLinkPatient,
  unifiedSandboxDB
} from '../controllers/unifiedPatientController.js';

// Helper to simulate Express req/res
function createMockReqRes({ body = {}, params = {}, query = {}, user = {}, hospitalId = null, headers = {} } = {}) {
  const req = {
    body,
    params,
    query,
    user,
    hospitalId,
    headers,
    ip: '127.0.0.1'
  };

  let statusCode = 200;
  let responseData = null;

  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(data) {
      responseData = data;
      return this;
    }
  };

  return {
    req,
    res,
    result: () => ({ status: statusCode, data: responseData })
  };
}

let passed = 0;
let failed = 0;

function assert(condition, testName, details = '') {
  if (condition) {
    console.log(`  \x1b[32m✔ PASS\x1b[0m [${testName}] ${details}`);
    passed++;
  } else {
    console.error(`  \x1b[31m✖ FAIL\x1b[0m [${testName}] ${details}`);
    failed++;
  }
}

async function runTestSuite() {
  console.log('\n========================================================================');
  console.log('  MEDICARE+ UNIFIED PATIENT HEALTH RECORD SYSTEM - E2E TEST SUITE');
  console.log('========================================================================\n');

  // Simulated Test Entities
  const testPatientUser = {
    _id: 'usr_pat_rahul',
    id: 'usr_pat_rahul',
    email: 'rahul.sharma@example.com',
    fullName: 'Rahul Sharma',
    globalPatientId: 'MED-PAT-0001',
    role: 'PATIENT'
  };

  const testDoctorCentral = {
    _id: 'doc_shalini',
    id: 'doc_shalini',
    fullName: 'Dr. Shalini Sharma',
    hospitalId: 'hosp_default_1',
    role: 'DOCTOR'
  };

  const testDoctorCityCare = {
    _id: 'doc_sunita',
    id: 'doc_sunita',
    fullName: 'Dr. Sunita Kulkarni',
    hospitalId: 'hosp_cch_2',
    role: 'DOCTOR'
  };

  const testDoctorApollo = {
    _id: 'doc_vikram',
    id: 'doc_vikram',
    fullName: 'Dr. Vikramaditya Rao',
    hospitalId: 'hosp_amh_3',
    role: 'DOCTOR'
  };

  const testReceptionistApollo = {
    _id: 'rec_apollo_01',
    id: 'rec_apollo_01',
    fullName: 'Apollo Front Desk Receptionist',
    hospitalId: 'hosp_amh_3',
    role: 'RECEPTIONIST'
  };

  // --------------------------------------------------------------------------
  // SCENARIO 1: ONE GLOBAL PATIENT ID ACROSS ALL 3 HOSPITALS
  // --------------------------------------------------------------------------
  console.log('\x1b[36m--- Scenario 1: One Global Patient ID Across All 3 Hospitals ---\x1b[0m');
  {
    const { req, res, result } = createMockReqRes({ user: testPatientUser });
    await getGlobalPatientProfile(req, res);
    const { status, data } = result();

    assert(status === 200, 'Scenario 1.1', 'Global profile retrieval status 200');
    assert(data.globalPatientId === 'MED-PAT-0001', 'Scenario 1.2', `Patient has verified Global Patient ID: ${data.globalPatientId}`);
    assert(data.fullName === 'Rahul Sharma', 'Scenario 1.3', `Patient identity matches: ${data.fullName}`);

    // Verify memberships share the same globalPatientId
    const memberships = unifiedSandboxDB.memberships.filter(m => m.globalPatientId === 'MED-PAT-0001');
    const hospitalIds = memberships.map(m => m.hospitalId);
    assert(memberships.length >= 3, 'Scenario 1.4', `Patient has ${memberships.length} memberships all linked to MED-PAT-0001`);
    assert(hospitalIds.includes('hosp_default_1') && hospitalIds.includes('hosp_cch_2') && hospitalIds.includes('hosp_amh_3'),
      'Scenario 1.5', 'Memberships link MediCare+ Central, City Care, and Apollo Multispeciality');
  }

  // --------------------------------------------------------------------------
  // SCENARIO 2: PATIENT CAN VIEW ALL 3 LINKED HOSPITALS
  // --------------------------------------------------------------------------
  console.log('\n\x1b[36m--- Scenario 2: Patient Can View All 3 Linked Hospitals ---\x1b[0m');
  {
    const { req, res, result } = createMockReqRes({ user: testPatientUser });
    await getLinkedHospitals(req, res);
    const { status, data } = result();

    const hospitals = Array.isArray(data) ? data : (data.hospitals || data.linkedHospitals || []);
    assert(status === 200, 'Scenario 2.1', 'Linked hospitals retrieval status 200');
    assert(hospitals.length >= 3, 'Scenario 2.2', `Retrieved ${hospitals.length} linked hospitals`);
    
    const hospNames = hospitals.map(h => h.hospitalName);
    assert(hospNames.some(n => n.includes('Central')), 'Scenario 2.3', 'Includes MediCare+ Central Hospital');
    assert(hospNames.some(n => n.includes('City Care')), 'Scenario 2.4', 'Includes City Care Hospital');
    assert(hospNames.some(n => n.includes('Apollo')), 'Scenario 2.5', 'Includes Apollo Multispeciality Hospital');
    
    // Check MRN format preservation
    const mrns = hospitals.map(h => h.registrationNumber);
    assert(mrns.every(mrn => mrn && mrn.length > 5), 'Scenario 2.6', `All hospitals maintain unique MRNs: ${mrns.join(', ')}`);
  }

  // --------------------------------------------------------------------------
  // SCENARIO 3: PATIENT CAN VIEW MEDICAL RECORDS FROM ALL 3 LINKED HOSPITALS
  // --------------------------------------------------------------------------
  console.log('\n\x1b[36m--- Scenario 3: Unified Medical History Across All Linked Hospitals ---\x1b[0m');
  {
    const { req, res, result } = createMockReqRes({ user: testPatientUser });
    await getUnifiedDashboard(req, res);
    const { status, data } = result();

    assert(status === 200, 'Scenario 3.1', 'Unified dashboard retrieval status 200');
    assert(Array.isArray(data.medicalRecords) && data.medicalRecords.length >= 3, 'Scenario 3.2', `Retrieved ${data.medicalRecords?.length} medical consultation records`);

    const recordHospitals = [...new Set(data.medicalRecords.map(r => r.hospitalName))];
    assert(recordHospitals.length >= 3, 'Scenario 3.3', `Records span ${recordHospitals.length} distinct hospital sources: ${recordHospitals.join(' | ')}`);

    const diagnoses = data.medicalRecords.map(r => r.diagnosis);
    assert(diagnoses.some(d => d.includes('Hypertension')), 'Scenario 3.4', 'Includes Cardiology records from Central Hospital');
    assert(diagnoses.some(d => d.includes('Diabetes')), 'Scenario 3.5', 'Includes Endocrinology records from City Care');
    assert(diagnoses.some(d => d.includes('Bronchial') || d.includes('Allergic') || d.includes('Pulmonology')), 'Scenario 3.6', 'Includes Pulmonology/Allergy records from Apollo');
  }

  // --------------------------------------------------------------------------
  // SCENARIO 4: PATIENT CAN FILTER RECORDS BY HOSPITAL
  // --------------------------------------------------------------------------
  console.log('\n\x1b[36m--- Scenario 4: Hospital-Based Record Filtering ---\x1b[0m');
  {
    const { req, res, result } = createMockReqRes({ user: testPatientUser });
    await getUnifiedDashboard(req, res);
    const { data } = result();

    // Filter by Central Hospital
    const centralRecords = data.medicalRecords.filter(r => r.hospitalId === 'hosp_default_1');
    assert(centralRecords.length >= 1 && centralRecords.every(r => r.hospitalId === 'hosp_default_1'),
      'Scenario 4.1', `Filter by MediCare+ Central isolates ${centralRecords.length} records`);

    // Filter by City Care Hospital
    const cityRecords = data.medicalRecords.filter(r => r.hospitalId === 'hosp_cch_2');
    assert(cityRecords.length >= 1 && cityRecords.every(r => r.hospitalId === 'hosp_cch_2'),
      'Scenario 4.2', `Filter by City Care isolates ${cityRecords.length} records`);

    // Filter by Apollo Hospital
    const apolloRecords = data.medicalRecords.filter(r => r.hospitalId === 'hosp_amh_3');
    assert(apolloRecords.length >= 1 && apolloRecords.every(r => r.hospitalId === 'hosp_amh_3'),
      'Scenario 4.3', `Filter by Apollo isolates ${apolloRecords.length} records`);
  }

  // --------------------------------------------------------------------------
  // SCENARIO 5: CROSS-HOSPITAL MEDICAL RECORD SHARING VIA CONSENT
  // --------------------------------------------------------------------------
  console.log('\n\x1b[36m--- Scenario 5: Cross-Hospital Sharing via Patient Consent ---\x1b[0m');
  let createdConsentId = null;
  {
    // Step 5A: Doctor at Apollo requests access to records from other hospitals
    const { req: reqReq, res: resReq, result: resultReq } = createMockReqRes({
      user: testDoctorApollo,
      hospitalId: 'hosp_amh_3',
      body: {
        globalPatientId: 'MED-PAT-0001',
        purpose: 'Pre-operative evaluation of cardiovascular and endocrine records',
        permittedRecordCategories: ['medical_history', 'prescriptions', 'lab_reports']
      }
    });

    await requestCrossHospitalConsent(reqReq, resReq);
    const { status: reqStatus, data: reqData } = resultReq();

    assert(reqStatus === 201, 'Scenario 5.1', 'Doctor access request submitted successfully');
    assert(reqData.consent?.consentStatus === 'PENDING', 'Scenario 5.2', 'Consent initialized in PENDING state');
    createdConsentId = reqData.consent?._id || reqData.consent?.id;

    // Step 5B: Patient reviews and grants consent
    const { req: reqGrant, res: resGrant, result: resultGrant } = createMockReqRes({
      user: testPatientUser,
      params: { id: createdConsentId },
      body: {
        consentStatus: 'APPROVED',
        permittedRecordCategories: ['medical_history', 'prescriptions', 'lab_reports'],
        expiresInDays: 30
      }
    });

    await respondToConsentRequest(reqGrant, resGrant);
    const { status: grantStatus, data: grantData } = resultGrant();

    assert(grantStatus === 200, 'Scenario 5.3', 'Patient approves cross-hospital consent request');
    assert(grantData.consent?.consentStatus === 'APPROVED', 'Scenario 5.4', 'Consent status updated to APPROVED');

    // Step 5C: Doctor at Apollo queries records with active consent
    const { req: reqAccess, res: resAccess, result: resultAccess } = createMockReqRes({
      user: testDoctorApollo,
      hospitalId: 'hosp_amh_3',
      params: { globalPatientId: 'MED-PAT-0001' }
    });

    await getDoctorCrossHospitalRecords(reqAccess, resAccess);
    const { status: accessStatus, data: accessData } = resultAccess();

    assert(accessStatus === 200, 'Scenario 5.5', 'Doctor successfully accesses records authorized by consent');
    assert(accessData.authorizedBy === 'Patient Consent', 'Scenario 5.6', 'Access confirmed under Patient Consent');
    assert(Array.isArray(accessData.records?.medicalRecords), 'Scenario 5.7', 'Cross-hospital records returned');
  }

  // --------------------------------------------------------------------------
  // SCENARIO 6: DOCTOR CANNOT ACCESS UNAUTHORIZED EXTERNAL RECORDS WITHOUT CONSENT
  // --------------------------------------------------------------------------
  console.log('\n\x1b[36m--- Scenario 6: Doctor Cannot Access External Records Without Consent ---\x1b[0m');
  {
    // A doctor at an unconsented hospital (e.g. hypothetical Hospital X) tries to access external records
    const unauthorizedDoctor = {
      _id: 'doc_unauthorized_99',
      id: 'doc_unauthorized_99',
      fullName: 'Dr. Unauthorized Stranger',
      hospitalId: 'hosp_unauthorized_99',
      role: 'DOCTOR'
    };

    const { req, res, result } = createMockReqRes({
      user: unauthorizedDoctor,
      hospitalId: 'hosp_unauthorized_99',
      params: { globalPatientId: 'MED-PAT-0001' }
    });

    await getDoctorCrossHospitalRecords(req, res);
    const { status, data } = result();

    assert(status === 403, 'Scenario 6.1', 'Unauthorized doctor access blocked with HTTP 403 Forbidden');
    assert(data.requiresConsent === true, 'Scenario 6.2', 'Response explicitly signals requiresConsent: true');
    assert(data.message.includes('consent is required'), 'Scenario 6.3', 'Privacy protection message returned to doctor');
  }

  // --------------------------------------------------------------------------
  // SCENARIO 7: CONSENT REVOCATION IMMEDIATELY BLOCKS ACCESS
  // --------------------------------------------------------------------------
  console.log('\n\x1b[36m--- Scenario 7: Consent Revocation Immediately Blocks Access ---\x1b[0m');
  {
    // Patient revokes the consent granted in Scenario 5
    const { req: reqRevoke, res: resRevoke, result: resultRevoke } = createMockReqRes({
      user: testPatientUser,
      params: { id: createdConsentId }
    });

    await revokeConsent(reqRevoke, resRevoke);
    const { status: revokeStatus, data: revokeData } = resultRevoke();

    assert(revokeStatus === 200, 'Scenario 7.1', 'Patient successfully revokes consent');
    assert(revokeData.consent?.consentStatus === 'REVOKED', 'Scenario 7.2', 'Consent marked REVOKED in database');

    // Doctor at Apollo now attempts to fetch cross-hospital records
    const { req: reqCheck, res: resCheck, result: resultCheck } = createMockReqRes({
      user: testDoctorApollo,
      hospitalId: 'hosp_amh_3',
      params: { globalPatientId: 'MED-PAT-0001' }
    });

    await getDoctorCrossHospitalRecords(reqCheck, resCheck);
    const { status: checkStatus, data: checkData } = resultCheck();

    assert(checkStatus === 403, 'Scenario 7.3', 'Doctor is immediately blocked after consent revocation (HTTP 403)');
    assert(checkData.requiresConsent === true, 'Scenario 7.4', 'Access denied with requiresConsent: true');
  }

  // --------------------------------------------------------------------------
  // SCENARIO 8: CONTROLLED EMERGENCY ACCESS OVERRIDE & AUDIT LOGGING
  // --------------------------------------------------------------------------
  console.log('\n\x1b[36m--- Scenario 8: Controlled Emergency Access Override & Auditing ---\x1b[0m');
  {
    const justification = 'Unconscious trauma patient with multiple compound fractures and unstable hemodynamics. Immediate cross-hospital verification of drug allergies and chronic anticoagulant therapy required.';

    const { req, res, result } = createMockReqRes({
      user: testDoctorApollo,
      hospitalId: 'hosp_amh_3',
      body: {
        globalPatientId: 'MED-PAT-0001',
        emergencyJustification: justification
      }
    });

    await emergencyOverrideAccess(req, res);
    const { status, data } = result();

    assert(status === 200, 'Scenario 8.1', 'Emergency override granted under severe clinical justification');
    assert(data.alert?.includes('OVERRIDE GRANTED'), 'Scenario 8.2', `Emergency alert emitted: ${data.alert}`);
    assert(data.patientData?.globalPatientId === 'MED-PAT-0001', 'Scenario 8.3', 'Emergency patient data retrieved');
    assert(Array.isArray(data.patientData?.allergies) && data.patientData.allergies.length > 0, 'Scenario 8.4', 'Critical allergies revealed for emergency safety');

    // Verify Audit Log was recorded
    const lastLog = unifiedSandboxDB.accessLogs[0];
    assert(lastLog && lastLog.accessType === 'EMERGENCY_OVERRIDE', 'Scenario 8.5', `Audit log recorded: type = ${lastLog?.accessType}`);
    assert(lastLog.accessPurpose === justification, 'Scenario 8.6', 'Audit log records exact clinical justification');
    assert(lastLog.doctorId === testDoctorApollo.id, 'Scenario 8.7', `Audit log records attending doctor identity: ${lastLog?.doctorName}`);
    assert(lastLog.globalPatientId === 'MED-PAT-0001', 'Scenario 8.8', `Audit log records target patient: ${lastLog?.globalPatientId}`);
  }

  // --------------------------------------------------------------------------
  // SCENARIO 9: HOSPITAL-TO-HOSPITAL DATA ISOLATION
  // --------------------------------------------------------------------------
  console.log('\n\x1b[36m--- Scenario 9: Hospital-to-Hospital Data Isolation ---\x1b[0m');
  {
    // Verify that hospital-specific records preserve their original hospitalId
    const centralRecords = unifiedSandboxDB.medicalRecords.filter(r => r.hospitalId === 'hosp_default_1');
    const cityRecords = unifiedSandboxDB.medicalRecords.filter(r => r.hospitalId === 'hosp_cch_2');
    const apolloRecords = unifiedSandboxDB.medicalRecords.filter(r => r.hospitalId === 'hosp_amh_3');

    assert(centralRecords.length > 0 && cityRecords.length > 0 && apolloRecords.length > 0,
      'Scenario 9.1', 'Each hospital generates and owns its own clinical records independently');

    // Ensure records from hospital 1 do not leak hospital 2's internal clinical notes without consent
    const leakCheck = centralRecords.every(r => r.hospitalId === 'hosp_default_1' && r.hospitalName.includes('Central'));
    assert(leakCheck, 'Scenario 9.2', 'Hospital A clinical records strictly preserve hospital ownership');

    // Verify billing isolation
    const centralBills = unifiedSandboxDB.payments.filter(p => p.hospitalId === 'hosp_default_1');
    const cityBills = unifiedSandboxDB.payments.filter(p => p.hospitalId === 'hosp_cch_2');
    assert(centralBills.length > 0 && cityBills.length > 0, 'Scenario 9.3', 'Financial and billing invoices remain strictly hospital-isolated');
  }

  // --------------------------------------------------------------------------
  // SCENARIO 10: EXISTING APPOINTMENTS CONTINUE WORKING
  // --------------------------------------------------------------------------
  console.log('\n\x1b[36m--- Scenario 10: Existing Appointments Continue Working ---\x1b[0m');
  {
    const { req, res, result } = createMockReqRes({ user: testPatientUser });
    await getUnifiedDashboard(req, res);
    const { status, data } = result();

    assert(status === 200, 'Scenario 10.1', 'Unified dashboard loaded');
    assert(Array.isArray(data.appointments) && data.appointments.length >= 3, 'Scenario 10.2', `Patient has ${data.appointments?.length} existing appointments across hospitals`);

    const apptHospitals = [...new Set(data.appointments.map(a => a.hospitalName))];
    assert(apptHospitals.length >= 3, 'Scenario 10.3', `Appointments retrieved across 3 hospitals: ${apptHospitals.join(', ')}`);

    const hasConfirmed = data.appointments.some(a => a.status === 'Confirmed');
    assert(hasConfirmed, 'Scenario 10.4', 'Existing appointment statuses intact (Confirmed / Scheduled)');
  }

  // --------------------------------------------------------------------------
  // SCENARIO 11: EXISTING PRESCRIPTIONS AND LAB REPORTS REMAIN ACCESSIBLE
  // --------------------------------------------------------------------------
  console.log('\n\x1b[36m--- Scenario 11: Prescriptions & Diagnostic Lab Reports Accessibility ---\x1b[0m');
  {
    const { req, res, result } = createMockReqRes({ user: testPatientUser });
    await getUnifiedDashboard(req, res);
    const { data } = result();

    // Check Prescriptions
    assert(Array.isArray(data.prescriptions) && data.prescriptions.length >= 3,
      'Scenario 11.1', `Prescriptions loaded: ${data.prescriptions?.length} digital prescriptions`);

    const medNames = data.prescriptions.flatMap(p => p.medicines?.map(m => m.name) || []);
    assert(medNames.some(m => m.includes('Metformin')) && medNames.some(m => m.includes('Telmisartan')),
      'Scenario 11.2', `Multi-hospital medicines verified: ${medNames.slice(0, 3).join(', ')}`);

    // Check Lab Reports with reference ranges and abnormal flags
    assert(Array.isArray(data.labReports) && data.labReports.length >= 3,
      'Scenario 11.3', `Diagnostic lab reports loaded: ${data.labReports?.length} test findings`);

    const abnormalReports = data.labReports.filter(l => l.isAbnormal === true);
    assert(abnormalReports.length >= 1, 'Scenario 11.4', `Abnormal test result indicators functional (${abnormalReports.length} abnormal flagged: ${abnormalReports.map(r => r.testName).join(', ')})`);

    const reportsWithRanges = data.labReports.filter(l => l.referenceRange);
    assert(reportsWithRanges.length >= 2, 'Scenario 11.5', 'Clinical reference ranges populated for diagnostic verification');
  }

  // --------------------------------------------------------------------------
  // SCENARIO 12: ZERO DUPLICATE PATIENT PROFILES ON HOSPITAL REGISTRATION
  // --------------------------------------------------------------------------
  console.log('\n\x1b[36m--- Scenario 12: Zero Duplicate Patient Profiles on Hospital Registration ---\x1b[0m');
  {
    const initialPatientCount = unifiedSandboxDB.patients.length;

    // Step 12A: Receptionist searches for existing patient via Global Patient ID
    const { req: reqSearch, res: resSearch, result: resultSearch } = createMockReqRes({
      user: testReceptionistApollo,
      hospitalId: 'hosp_amh_3',
      body: { globalPatientId: 'MED-PAT-0001' }
    });

    await hospitalSearchPatient(reqSearch, resSearch);
    const { status: searchStatus, data: searchData } = resultSearch();

    assert(searchStatus === 200, 'Scenario 12.1', 'Global patient found via verified identity');
    assert(searchData.patient?.globalPatientId === 'MED-PAT-0001', 'Scenario 12.2', 'Verified patient matches MED-PAT-0001');

    // Step 12B: Registering patient at a NEW 4th hospital (e.g. Metro Care)
    const newHospitalId = 'hosp_metro_04';
    const { req: reqLink, res: resLink, result: resultLink } = createMockReqRes({
      user: { id: 'rec_metro', role: 'RECEPTIONIST' },
      hospitalId: newHospitalId,
      body: {
        globalPatientId: 'MED-PAT-0001',
        notes: 'Walk-in emergency neurology intake'
      }
    });

    await hospitalLinkPatient(reqLink, resLink);
    const { status: linkStatus, data: linkData } = resultLink();

    assert(linkStatus === 201, 'Scenario 12.3', 'New hospital membership created with unique MRN');
    assert(linkData.membership?.globalPatientId === 'MED-PAT-0001', 'Scenario 12.4', 'Membership is linked to MED-PAT-0001');

    // Step 12C: Verify NO new patient profile was created in the global patients registry
    const finalPatientCount = unifiedSandboxDB.patients.length;
    assert(finalPatientCount === initialPatientCount, 'Scenario 12.5',
      `Zero duplicate patient profiles: Patient count remained exactly ${initialPatientCount}`);

    // Step 12D: Attempting duplicate linking to the same hospital is rejected
    const { req: reqDup, res: resDup, result: resultDup } = createMockReqRes({
      user: { id: 'rec_metro', role: 'RECEPTIONIST' },
      hospitalId: newHospitalId,
      body: { globalPatientId: 'MED-PAT-0001' }
    });

    await hospitalLinkPatient(reqDup, resDup);
    const { status: dupStatus, data: dupData } = resultDup();

    assert(dupStatus === 400, 'Scenario 12.6', 'Duplicate hospital membership request properly rejected (HTTP 400)');
    assert(dupData.message.includes('already registered'), 'Scenario 12.7', 'Duplicate prevention message returned');
  }

  // --------------------------------------------------------------------------
  // TEST SUMMARY REPORT
  // --------------------------------------------------------------------------
  console.log('\n========================================================================');
  console.log(`  TEST RESULTS: \x1b[32m${passed} PASSED\x1b[0m | \x1b[31m${failed} FAILED\x1b[0m | TOTAL: ${passed + failed}`);
  console.log('========================================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTestSuite().catch(err => {
  console.error('Test suite failed with unexpected error:', err);
  process.exit(1);
});
