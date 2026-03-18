import { db, admin } from "../config/firebase.js";

/* 🔹 Log every login attempt */
async function logLoginAttempt(uid, email, status, ip, location) {
  await db.collection("login-audit").add({
    uid: uid || "",
    email: email || "",
    status,
    ip: ip || "",
    location: location || "",
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
  });
}

/* 🔹 Handle failed login attempts */
async function handleFailedLogin(uid, ip, location) {
  const userRef = db.collection("ISPWebAppUser").doc(uid);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    const data = snap.data();

    const attempts = (data.failedAttempts || 0) + 1;

    if (attempts >= 5) {
      tx.update(userRef, {
        locked: true,
        failedAttempts: attempts,
        lockInfo: {
          ip,
          location,
          timestamp: admin.firestore.FieldValue.serverTimestamp(),
        },
      });

      await logLoginAttempt(uid, data.email, "LOCKED", ip, location);
    } else {
      tx.update(userRef, { failedAttempts: attempts });

      await logLoginAttempt(uid, data.email, "FAILED", ip, location);
    }
  });
}

/* 🔹 Unlock user manually */
async function unlockUser(uid) {
  const userRef = db.collection("ISPWebAppUser").doc(uid);

  await userRef.update({
    locked: false,
    failedAttempts: 0,
    lockInfo: {
      ip: "",
      location: "",
      timestamp: null,
    }
  });

  return { success: true };
}

export {
  logLoginAttempt,
  handleFailedLogin,
  unlockUser
};