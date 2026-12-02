import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_DIR = path.resolve(__dirname, '../data');
const STORE_PATH = path.join(STORE_DIR, 'sandbox-store.json');

export const readSandboxSnapshot = () => {
  try {
    if (!fs.existsSync(STORE_PATH)) return null;
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    if (!raw || !raw.trim()) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (err) {
    console.warn('Could not read sandbox store snapshot:', err.message);
    return null;
  }
};

export const hydrateSandboxStore = (sandboxDB) => {
  if (!sandboxDB) return;
  if (!Array.isArray(sandboxDB.removedHospitalIds)) {
    sandboxDB.removedHospitalIds = [];
  }
  const snap = readSandboxSnapshot();
  if (!snap) return;

  if (Array.isArray(snap.removedHospitalIds)) {
    sandboxDB.removedHospitalIds = Array.from(new Set(snap.removedHospitalIds.map(String)));
  }

  if (Array.isArray(snap.hospitals) && snap.hospitals.length > 0) {
    sandboxDB.hospitals = snap.hospitals.filter(
      (h) =>
        h &&
        !sandboxDB.removedHospitalIds.includes(String(h._id)) &&
        !sandboxDB.removedHospitalIds.includes(String(h.id)) &&
        !sandboxDB.removedHospitalIds.includes(String(h.hospitalCode))
    );
  } else if (sandboxDB.removedHospitalIds.length > 0) {
    sandboxDB.hospitals = sandboxDB.hospitals.filter(
      (h) =>
        h &&
        !sandboxDB.removedHospitalIds.includes(String(h._id)) &&
        !sandboxDB.removedHospitalIds.includes(String(h.id)) &&
        !sandboxDB.removedHospitalIds.includes(String(h.hospitalCode))
    );
  }

  if (Array.isArray(snap.users) && snap.users.length > 0) {
    const byEmail = new Map();
    for (const u of sandboxDB.users) {
      if (u?.email) byEmail.set(u.email.toLowerCase(), u);
    }
    for (const su of snap.users) {
      if (!su?.email) continue;
      if (
        su.hospitalId &&
        sandboxDB.removedHospitalIds.includes(String(su.hospitalId))
      ) {
        continue;
      }
      byEmail.set(su.email.toLowerCase(), su);
    }
    sandboxDB.users = Array.from(byEmail.values());
  }
};

export const saveSandboxStore = (sandboxDB) => {
  if (!sandboxDB) return;
  try {
    if (!fs.existsSync(STORE_DIR)) {
      fs.mkdirSync(STORE_DIR, { recursive: true });
    }
    const payload = {
      hospitals: sandboxDB.hospitals || [],
      users: sandboxDB.users || [],
      removedHospitalIds: sandboxDB.removedHospitalIds || [],
      updatedAt: new Date().toISOString()
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(payload, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist sandbox store:', err.message);
  }
};
