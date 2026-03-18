import { admin, db } from "../config/firebase.js";

/*
  🔐 Verify Firebase ID Token
  - Extract Bearer token
  - Verify via Firebase Admin
  - Check Firestore role === admin
*/

async function verifyAdminMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const idToken = authHeader.split("Bearer ")[1];

    // 🔥 Verify Firebase token
    const decodedToken = await admin.auth().verifyIdToken(idToken);

    const uid = decodedToken.uid;

    // 🔥 Check role in Firestore
    const userSnap = await db
      .collection("ISPWebAppUser")
      .doc(uid)
      .get();

    if (!userSnap.exists) {
      return res.status(403).json({ message: "User not found" });
    }

    const userData = userSnap.data();

    if (!userData.role || userData.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    // Attach user to request
    req.adminUser = {
      uid: uid,
      email: decodedToken.email
    };

    next();

  } catch (error) {
    return res.status(401).json({ message: "Invalid token" });
  }
}

export { verifyAdminMiddleware };