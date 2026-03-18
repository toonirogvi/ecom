import express from "express";
import cors from "cors";
import admin from "firebase-admin";
// import { createRequire } from "module";

// const require = createRequire(import.meta.url);
// const serviceAccount = require("./serviceAccountKey.json");
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

const app = express();

app.use(cors());
app.use(express.json());

// 🔥 Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

app.post("/validate-coupon", async (req, res) => {
  try {
    const { code, cartTotal } = req.body;

    if (!code || !cartTotal) {
      return res.status(400).json({ error: "Coupon and cartTotal required" });
    }

    const couponRef = db.collection("COUPONS").doc(code.toUpperCase());
    const couponSnap = await couponRef.get();

    if (!couponSnap.exists) {
      return res.status(404).json({ error: "Invalid coupon code" });
    }

    const coupon = couponSnap.data();

    if (!coupon.active) {
      return res.status(400).json({ error: "Coupon inactive" });
    }

    if (new Date(coupon.expiresAt) < new Date()) {
      return res.status(400).json({ error: "Coupon expired" });
    }

    if (cartTotal < coupon.minOrder) {
      return res.status(400).json({
        error: `Minimum order ₹${coupon.minOrder} required`,
      });
    }

    let discount =
      coupon.type === "percent"
        ? Math.round(cartTotal * (coupon.value / 100))
        : coupon.value;

    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }

    return res.json({
      valid: true,
      discount,
      finalTotal: cartTotal - discount,
    });
  } catch (error) {
    console.error("Coupon validation error:", error);
    return res.status(500).json({ error: "Server error" });
  }
});

// app.listen(8000, () => {
//   console.log("Server running on http://localhost:8000");
// });

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});