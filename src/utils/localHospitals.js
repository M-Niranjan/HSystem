const LOCAL_HOSPITALS_KEY = 'sh_local_hospitals';
const PENDING_NOTICE_KEY = 'sh_pending_hospital_notices';
const REMOVED_HOSPITALS_KEY = 'sh_removed_hospital_ids';

export const DEFAULT_SEEDED_HOSPITALS = [
  {
    _id: 'hosp_default_1',
    id: 'hosp_default_1',
    name: 'MediCare+ Central Hospital',
    hospitalName: 'MediCare+ Central Hospital',
    hospitalCode: 'MED-001',
    slug: 'medicare-central',
    email: 'support@medicareplus.health',
    contactEmail: 'support@medicareplus.health',
    phone: '1800-452-9000',
    address: '100 Medical Center Blvd, Health District',
    city: 'Metro City',
    state: 'Central',
    country: 'India',
    postalCode: '110001',
    registrationNumber: 'MED-REG-2026-001',
    hospitalType: 'Multispecialty Hospital',
    status: 'ACTIVE',
    statusReason: 'Verified Primary Network Hospital',
    subscriptionPlan: 'ENTERPRISE',
    subscriptionStatus: 'ACTIVE',
    adminInfo: { fullName: 'Central Hospital Administrator', email: 'admin@medicare.com' },
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    _id: 'hosp_cch_2',
    id: 'hosp_cch_2',
    name: 'City Care Hospital',
    hospitalName: 'City Care Hospital',
    hospitalCode: 'CCH-002',
    slug: 'city-care',
    email: 'contact@citycare.org',
    contactEmail: 'contact@citycare.org',
    phone: '+91-80-2222-3344',
    address: '45 Residency Road, Ashok Nagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    postalCode: '560025',
    registrationNumber: 'CCH-REG-2026-002',
    hospitalType: 'Multispecialty Hospital',
    status: 'ACTIVE',
    statusReason: 'Verified Partner Hospital',
    subscriptionPlan: 'PROFESSIONAL',
    subscriptionStatus: 'ACTIVE',
    adminInfo: { fullName: 'City Care Administrator', email: 'admin@citycare.org' },
    createdAt: '2026-01-05T00:00:00.000Z'
  },
  {
    _id: 'hosp_amh_3',
    id: 'hosp_amh_3',
    name: 'Apollo Multispeciality Hospital',
    hospitalName: 'Apollo Multispeciality Hospital',
    hospitalCode: 'AMH-003',
    slug: 'apollo-multispeciality',
    email: 'contact@apollomulti.org',
    contactEmail: 'contact@apollomulti.org',
    phone: '+91-44-2829-0200',
    address: '21 Greams Lane, Off Greams Road',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    postalCode: '600006',
    registrationNumber: 'AMH-REG-2026-003',
    hospitalType: 'Super Specialty Clinic',
    status: 'ACTIVE',
    statusReason: 'Verified Partner Hospital',
    subscriptionPlan: 'ENTERPRISE',
    subscriptionStatus: 'ACTIVE',
    adminInfo: { fullName: 'Apollo Administrator', email: 'admin@apollomulti.org' },
    createdAt: '2026-01-10T00:00:00.000Z'
  }
];

export const isNetworkOfflineError = (error) =>
  !error?.response || error?.code === 'ERR_NETWORK' || error?.message === 'Network Error';

const normalizeHospitalRecord = (h) => {
  if (!h) return null;
  const hospitalName = h.hospitalName || h.name || 'Hospital';
  const email = h.email || h.contactEmail || '';
  return {
    ...h,
    _id: h._id || h.id,
    id: h.id || h._id,
    name: hospitalName,
    hospitalName,
    email,
    contactEmail: email
  };
};

export const getRemovedHospitalIds = () => {
  try {
    const raw = localStorage.getItem(REMOVED_HOSPITALS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

export const isHospitalRemoved = (h, removedSet) => {
  if (!h || !removedSet || removedSet.size === 0) return false;
  return (
    (h._id && removedSet.has(String(h._id))) ||
    (h.id && removedSet.has(String(h.id))) ||
    (h.hospitalCode && removedSet.has(String(h.hospitalCode)))
  );
};

export const getLocalHospitals = () => {
  const removedSet = new Set(getRemovedHospitalIds());
  try {
    const raw = localStorage.getItem(LOCAL_HOSPITALS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .map(normalizeHospitalRecord)
          .filter((h) => Boolean(h) && !isHospitalRemoved(h, removedSet));
      }
    }
    const legacy = localStorage.getItem('sh_public_hospitals');
    if (legacy) {
      const parsedLegacy = JSON.parse(legacy);
      if (Array.isArray(parsedLegacy) && parsedLegacy.length > 0) {
        const merged = [...parsedLegacy];
        DEFAULT_SEEDED_HOSPITALS.forEach((seed) => {
          if (!merged.some((m) => m._id === seed._id || m.hospitalCode === seed.hospitalCode)) {
            merged.push(seed);
          }
        });
        const cleanMerged = merged.filter((h) => Boolean(h) && !isHospitalRemoved(h, removedSet));
        saveLocalHospitals(cleanMerged);
        return cleanMerged.map(normalizeHospitalRecord).filter(Boolean);
      }
    }
  } catch {
    // Ignore storage read errors
  }
  const initial = DEFAULT_SEEDED_HOSPITALS.filter((h) => !isHospitalRemoved(h, removedSet));
  saveLocalHospitals(initial);
  return initial;
};

export const upsertLocalHospital = (hospital, { persistedOffline } = {}) => {
  if (!hospital) return;
  const normalized = normalizeHospitalRecord({
    ...hospital,
    ...(persistedOffline !== undefined ? { persistedOffline } : {})
  });
  try {
    // If re-registered, ensure its keys are no longer blocked by removed list
    const removed = getRemovedHospitalIds().filter(
      (k) =>
        k !== String(normalized._id) &&
        k !== String(normalized.id) &&
        k !== String(normalized.hospitalCode)
    );
    localStorage.setItem(REMOVED_HOSPITALS_KEY, JSON.stringify(removed));
  } catch {
    // Ignore
  }
  const current = getLocalHospitals();
  const idx = current.findIndex(
    (h) =>
      (h._id && normalized._id && h._id === normalized._id) ||
      (h.hospitalCode && normalized.hospitalCode && h.hospitalCode === normalized.hospitalCode)
  );
  let next;
  if (idx >= 0) {
    next = current.map((h, i) => (i === idx ? { ...h, ...normalized } : h));
  } else {
    next = [normalized, ...current];
  }
  saveLocalHospitals(next);
};

export const mergeServerHospitalsWithLocal = (serverList = [], { onlyActive = false } = {}) => {
  const removedSet = new Set(getRemovedHospitalIds());
  const cleanServer = (Array.isArray(serverList) ? serverList : [])
    .map(normalizeHospitalRecord)
    .filter((h) => Boolean(h) && !isHospitalRemoved(h, removedSet));

  const localList = getLocalHospitals();
  const offlineExtras = localList.filter((loc) => {
    if (!loc?.persistedOffline) return false;
    if (isHospitalRemoved(loc, removedSet)) return false;
    if (onlyActive && loc.status !== 'ACTIVE') return false;
    return !cleanServer.some(
      (srv) =>
        (srv._id && loc._id && srv._id === loc._id) ||
        (srv.hospitalCode && loc.hospitalCode && srv.hospitalCode === loc.hospitalCode) ||
        (srv.email && loc.email && srv.email.toLowerCase() === loc.email.toLowerCase())
    );
  });

  const merged = [...offlineExtras, ...cleanServer];

  if (!onlyActive) {
    // Refresh full local cache when fetched from full admin directory
    saveLocalHospitals(merged);
  } else {
    // Merge active server entries into local store while retaining local pending/other records
    const combinedFull = [...offlineExtras];
    cleanServer.forEach((srv) => {
      const existingLocal = localList.find(
        (l) =>
          (l._id && srv._id && l._id === srv._id) ||
          (l.hospitalCode && srv.hospitalCode && l.hospitalCode === srv.hospitalCode)
      );
      combinedFull.push({ ...(existingLocal || {}), ...srv });
    });
    localList.forEach((loc) => {
      if (isHospitalRemoved(loc, removedSet)) return;
      const already = combinedFull.some(
        (c) =>
          (c._id && loc._id && c._id === loc._id) ||
          (c.hospitalCode && loc.hospitalCode && c.hospitalCode === loc.hospitalCode)
      );
      if (!already && (loc.persistedOffline || loc.status === 'PENDING' || loc.status === 'SUSPENDED')) {
        combinedFull.push(loc);
      }
    });
    saveLocalHospitals(combinedFull);
  }

  return merged;
};

export const deleteOfflineHospital = (targetIdOrHospital) => {
  const targetId =
    typeof targetIdOrHospital === 'string'
      ? targetIdOrHospital
      : targetIdOrHospital?._id || targetIdOrHospital?.id || targetIdOrHospital?.hospitalCode;
  if (!targetId) return null;

  const list = getLocalHospitals();
  const target = list.find(
    (h) => h._id === targetId || h.id === targetId || h.hospitalCode === targetId
  ) || (typeof targetIdOrHospital === 'object' ? targetIdOrHospital : null);

  const next = list.filter(
    (h) => h._id !== targetId && h.id !== targetId && h.hospitalCode !== targetId && (!target?.hospitalCode || h.hospitalCode !== target.hospitalCode)
  );
  saveLocalHospitals(next);

  try {
    const removedIds = getRemovedHospitalIds();
    const keysToRecord = [targetId, target?._id, target?.id, target?.hospitalCode].filter(Boolean).map(String);
    const updatedRemoved = Array.from(new Set([...removedIds, ...keysToRecord]));
    localStorage.setItem(REMOVED_HOSPITALS_KEY, JSON.stringify(updatedRemoved));

    const notices = getPendingHospitalNotices().filter(
      (n) => !keysToRecord.includes(String(n._id)) && !keysToRecord.includes(String(n.hospitalCode))
    );
    localStorage.setItem(PENDING_NOTICE_KEY, JSON.stringify(notices));

    const rawOverrides = localStorage.getItem('sh_hospital_contact_overrides');
    if (rawOverrides) {
      const ovMap = JSON.parse(rawOverrides);
      keysToRecord.forEach((k) => delete ovMap[k]);
      localStorage.setItem('sh_hospital_contact_overrides', JSON.stringify(ovMap));
    }

    const rawSelected = localStorage.getItem('sh_selected_hospital');
    if (rawSelected) {
      const sel = JSON.parse(rawSelected);
      if (
        sel &&
        (keysToRecord.includes(String(sel._id)) || keysToRecord.includes(String(sel.hospitalCode)))
      ) {
        const nextActive = next.find((h) => h.status === 'ACTIVE') || null;
        if (nextActive) {
          localStorage.setItem('sh_selected_hospital', JSON.stringify(nextActive));
        } else {
          localStorage.removeItem('sh_selected_hospital');
        }
      }
    }

    const adminEmail = target?.adminInfo?.email?.toLowerCase();
    if (adminEmail) {
      const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
      const filteredUsers = mockUsers.filter(
        (u) => !(u.email?.toLowerCase() === adminEmail && (u.role === 'hospital_admin' || u.role === 'HOSPITAL_ADMIN' || u.role === 'admin'))
      );
      localStorage.setItem('sh_mock_users', JSON.stringify(filteredUsers));
    }
  } catch {
    // Ignore storage issues
  }

  return target || { _id: targetId };
};

export const saveLocalHospitals = (list) => {
  try {
    localStorage.setItem(LOCAL_HOSPITALS_KEY, JSON.stringify(list));
    const active = list.filter((h) => h && h.status === 'ACTIVE');
    localStorage.setItem('sh_public_hospitals', JSON.stringify(active));
  } catch {
    // Ignore storage write errors
  }
};

export const registerLocalHospitalOffline = (payload) => {
  const list = getLocalHospitals();
  const hospitalName = (payload.hospitalName || payload.name || '').trim();
  const cleanEmail = (payload.hospitalEmail || payload.contactEmail || payload.email || '').trim().toLowerCase();
  const regNo = (payload.registrationNumber || payload.licenseNumber || '').trim();
  const cleanPhone = (payload.contactNumber || payload.phone || '').trim();
  const normPhone = cleanPhone.replace(/\D/g, '');
  const adminEmail = (payload.adminEmail || '').trim().toLowerCase();

  const dupEmail = list.find((h) => h.email?.toLowerCase() === cleanEmail);
  if (dupEmail) {
    throw new Error(`Hospital contact email "${cleanEmail}" is already registered to "${dupEmail.hospitalName || dupEmail.name}".`);
  }
  const dupReg = regNo && list.find((h) => h.registrationNumber?.toLowerCase() === regNo.toLowerCase());
  if (dupReg) {
    throw new Error(`Medical registration number "${regNo}" is already registered with "${dupReg.hospitalName || dupReg.name}".`);
  }
  const dupPhone = normPhone.length >= 6 && list.find((h) => (h.phone || '').replace(/\D/g, '') === normPhone);
  if (dupPhone) {
    throw new Error(`Hospital main phone number "${cleanPhone}" is already registered to "${dupPhone.hospitalName || dupPhone.name}".`);
  }
  try {
    const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
    const dupHospitalAdmin = list.find((h) => h.adminInfo?.email?.toLowerCase() === adminEmail);
    const dupUserAdmin = mockUsers.find((u) => u.email?.toLowerCase() === adminEmail);
    if (dupHospitalAdmin || dupUserAdmin) {
      const enteredPass = payload.password || payload.adminPassword || '';
      const storedPass = dupUserAdmin?.demoPassword || (dupHospitalAdmin ? 'admin123' : '');
      if (enteredPass && storedPass && enteredPass === storedPass) {
        throw new Error(`Administrator email "${adminEmail}" and this exact password already exist.`);
      }
      throw new Error(`Administrator email "${adminEmail}" already exists in the platform.`);
    }
  } catch (err) {
    if (err.message?.includes('already exist')) throw err;
  }

  const prefix = hospitalName.replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'HSP';
  const code = `${prefix}-${Math.floor(100 + Math.random() * 900)}`;
  const id = `hosp_${Date.now()}`;
  const slug = (payload.slug || hospitalName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

  const created = normalizeHospitalRecord({
    _id: id,
    id,
    hospitalName,
    hospitalCode: code,
    slug: `${slug}-${Math.floor(100 + Math.random() * 900)}`,
    email: cleanEmail,
    phone: (payload.contactNumber || payload.phone || '').trim(),
    address: (payload.hospitalAddress || payload.address || '').trim(),
    city: (payload.city || '').trim(),
    state: (payload.state || '').trim() || 'General',
    country: (payload.country || 'India').trim() || 'India',
    postalCode: (payload.postalCode || '').trim() || '000000',
    registrationNumber: regNo,
    hospitalType: payload.hospitalType || payload.type || 'Multispecialty Hospital',
    logo: '/hospital_default.png',
    adminInfo: {
      fullName: (payload.adminFullName || payload.adminName || '').trim(),
      email: adminEmail,
      phone: (payload.adminPhone || '').trim()
    },
    status: 'PENDING',
    persistedOffline: true,
    statusReason: 'Awaiting Super Admin approval',
    subscriptionPlan: payload.subscriptionPlan || 'PROFESSIONAL',
    subscriptionStatus: 'TRIAL',
    createdAt: new Date().toISOString()
  });

  saveLocalHospitals([created, ...list]);

  // Store pending admin user in sh_mock_users for offline logins once approved
  try {
    const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
    if (adminEmail && !mockUsers.some((u) => u.email?.toLowerCase() === adminEmail)) {
      mockUsers.push({
        id: `usr_${Date.now()}`,
        uid: `usr_${Date.now()}`,
        email: adminEmail,
        role: 'hospital_admin',
        status: 'pending',
        fullName: (payload.adminFullName || payload.adminName || 'Hospital Admin').trim(),
        hospitalId: id,
        hospitalName,
        hospitalCode: code
      });
      localStorage.setItem('sh_mock_users', JSON.stringify(mockUsers));
    }
  } catch {
    // Ignore storage issues
  }

  rememberRecentRegistration(created);
  return created;
};

export const getOfflineActiveHospitalsPayload = () => {
  const all = getLocalHospitals();
  return {
    hospitals: all.filter((h) => h.status === 'ACTIVE'),
    pendingCount: all.filter((h) => h.status === 'PENDING').length,
    success: true
  };
};

export const getOfflinePlatformDashboard = () => {
  const all = getLocalHospitals();
  const activeHospitals = all.filter((h) => h.status === 'ACTIVE').length;
  const pendingHospitals = all.filter((h) => h.status === 'PENDING').length;
  const suspendedHospitals = all.filter((h) => h.status === 'SUSPENDED').length;
  const rejectedHospitals = all.filter((h) => h.status === 'REJECTED').length;
  const planRevenueMap = { BASIC: 99, PROFESSIONAL: 249, ENTERPRISE: 599 };
  const monthlyRevenue = all
    .filter((h) => h.status === 'ACTIVE')
    .reduce((sum, h) => sum + (planRevenueMap[h.subscriptionPlan] || 99), 0);

  return {
    kpis: {
      totalHospitals: all.length,
      activeHospitals,
      pendingHospitals,
      suspendedHospitals,
      rejectedHospitals,
      totalUsers: 14,
      totalDoctors: 6,
      totalPatients: 4,
      monthlyRevenue,
      annualProjectedRevenue: monthlyRevenue * 12
    },
    subscriptionStats: ['BASIC', 'PROFESSIONAL', 'ENTERPRISE'].map((code) => ({
      _id: code,
      count: all.filter((h) => h.status === 'ACTIVE' && h.subscriptionPlan === code).length
    })),
    recentRegistrations: all.slice(0, 10),
    activityLogs: []
  };
};

export const getOfflinePlatformHospitals = ({ status = 'ALL', search = '' } = {}) => {
  const all = getLocalHospitals();
  const filtered = all.filter((h) => {
    if (status && status !== 'ALL' && h.status !== status.toUpperCase()) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        (h.hospitalName || '').toLowerCase().includes(q) ||
        (h.hospitalCode || '').toLowerCase().includes(q) ||
        (h.city || '').toLowerCase().includes(q) ||
        (h.email || '').toLowerCase().includes(q)
      );
    }
    return true;
  });
  return { hospitals: filtered, total: filtered.length, page: 1, pages: 1 };
};

export const updateOfflineHospitalStatus = (id, status, reason) => {
  const list = getLocalHospitals();
  let updatedHospital = null;
  const next = list.map((h) => {
    if (h._id === id || h.id === id) {
      updatedHospital = {
        ...h,
        status,
        statusReason: reason || `Status updated to ${status}`,
        ...(status === 'ACTIVE' ? { subscriptionStatus: 'ACTIVE' } : {})
      };
      return updatedHospital;
    }
    return h;
  });
  if (updatedHospital) {
    saveLocalHospitals(next);
    try {
      const adminEmail = updatedHospital.adminInfo?.email?.toLowerCase();
      if (adminEmail) {
        const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
        const nextUsers = mockUsers.map((u) =>
          u.email?.toLowerCase() === adminEmail
            ? {
                ...u,
                status: status === 'ACTIVE' ? 'active' : status === 'REJECTED' ? 'disabled' : 'suspended'
              }
            : u
        );
        localStorage.setItem('sh_mock_users', JSON.stringify(nextUsers));
      }
    } catch {
      // Ignore storage issues
    }
  }
  return updatedHospital;
};

export const updateOfflineHospitalSubscription = (id, plan, subscriptionStatus) => {
  const list = getLocalHospitals();
  let updatedHospital = null;
  const next = list.map((h) => {
    if (h._id === id || h.id === id) {
      updatedHospital = {
        ...h,
        ...(plan ? { subscriptionPlan: plan } : {}),
        ...(subscriptionStatus ? { subscriptionStatus } : {})
      };
      return updatedHospital;
    }
    return h;
  });
  if (updatedHospital) saveLocalHospitals(next);
  return updatedHospital;
};

export const rememberRecentRegistration = (hospital) => {
  if (!hospital) return;
  try {
    const normalized = normalizeHospitalRecord(hospital);
    const existing = getPendingHospitalNotices();
    const filtered = existing.filter(
      (item) => item.hospitalCode !== normalized.hospitalCode && item._id !== normalized._id
    );
    localStorage.setItem(PENDING_NOTICE_KEY, JSON.stringify([normalized, ...filtered].slice(0, 5)));
  } catch {
    // Ignore storage issues
  }
};

export const getPendingHospitalNotices = () => {
  try {
    const raw = localStorage.getItem(PENDING_NOTICE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const reconcilePendingNoticesWithActive = (activeHospitals = []) => {
  const notices = getPendingHospitalNotices();
  if (!notices.length || !Array.isArray(activeHospitals)) return notices;
  const remaining = notices.filter(
    (n) =>
      !activeHospitals.some(
        (a) =>
          (a._id && n._id && a._id === n._id) ||
          (a.hospitalCode && n.hospitalCode && a.hospitalCode === n.hospitalCode) ||
          (a.email && n.email && a.email.toLowerCase() === n.email.toLowerCase())
      )
  );
  if (remaining.length !== notices.length) {
    try {
      localStorage.setItem(PENDING_NOTICE_KEY, JSON.stringify(remaining));
    } catch {
      // Ignore
    }
  }
  return remaining;
};
