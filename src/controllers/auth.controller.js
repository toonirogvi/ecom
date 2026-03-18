import { db, admin } from "../config/firebase.js";
import {
  logLoginAttempt,
  handleFailedLogin,
  unlockUser
} from "../services/auth.service.js";

/* 🔐 Secure login validation */
async function secureLogin(req, res) {
  try {
    const { uid, ip, location } = req.body;

    const userRef = db.collection("ISPWebAppUser").doc(uid);
    const snap = await userRef.get();

    if (!snap.exists) {
      return res.status(404).json({ message: "User not found" });
    }

    const data = snap.data();

    if (data.locked) {
      await logLoginAttempt(uid, data.email, "LOCKED", ip, location);
      return res.status(403).json({ message: "Account locked" });
    }

    if (data.lastLoginAt) {
      const lastLogin = data.lastLoginAt.toDate();
      const diffHours =
        (Date.now() - lastLogin.getTime()) / (1000 * 60 * 60);

      if (diffHours < 24) {
        return res.status(403).json({
          message: "Login allowed only once every 24 hours",
        });
      }
    }

    await userRef.update({
      failedAttempts: 0,
      lastLoginAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    await logLoginAttempt(uid, data.email, "SUCCESS", ip, location);

    res.json({ success: true });

  } catch (error) {
    res.status(500).json({ success: false });
  }
}

/* 🔓 Admin unlock */
async function unlockUserController(req, res) {
  try {
    const { uid } = req.body;

    await unlockUser(uid);

    res.json({ success: true });

  } catch (error) {
    res.status(500).json({ success: false });
  }
}

async function handleFailedLoginController(req, res) {
  try {
    const { email, ip, location } = req.body;

    const snap = await db
      .collection("ISPWebAppUser")
      .where("email", "==", email)
      .limit(1)
      .get();

    if (snap.empty) {
      return res.status(404).json({ message: "User not found" });
    }

    const doc = snap.docs[0];
    const uid = doc.id;

    await handleFailedLogin(uid, ip, location);

    const updated = await doc.ref.get();

    res.json({
      success: true,
      failedAttempts: updated.data().failedAttempts,
      locked: updated.data().locked
    });

  } catch (err) {
    res.status(500).json({ success: false });
  }
}

export {
  secureLogin,
  unlockUserController,
  handleFailedLoginController
};