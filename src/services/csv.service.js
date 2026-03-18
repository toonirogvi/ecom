import csv from "csv-parser";
import { db, bucket, admin } from "../config/firebase.js";
import { validateAndExtract } from "../utils/filename.util.js";

const MAX_ROWS_PER_DOC = 1000;

// async function processCSV(rawName) {
//   const validation = validateAndExtract(rawName);

//   if (!validation) {
//     throw { status: 400, message: "Invalid filename format" };
//   }

//   const filename = rawName + ".csv";
//   const file = bucket.file(`uploads/${filename}`);

//   const rows = [];

//   // Read CSV
//   await new Promise((resolve, reject) => {
//     file
//       .createReadStream()
//       .pipe(csv())
//       .on("data", (data) => {

//         const isADWT =
//           validation.type === "adwt_disp" || validation.type === "adwt_resp";

//         if (isADWT) {
//           const seconds = timeToSeconds(data.wait_time);

//           // 🔥 Apply filter only for adwt_disp
//           if (validation.type === "adwt_disp") {
//             if (seconds < 300 || seconds > 1020) {
//               return; // skip this row
//             }
//           }

//           rows.push({
//             restaurant: data.restaurant,
//             location: data.location,
//             id: data.order_number,
//             value: seconds,
//             rawTime: data.wait_time,
//             status: data.dispute_status,
//           });
//         } else {
//           rows.push({
//             restaurant: data.restaurant,
//             location: data.location,
//             id: data.order_number,
//             value: parseFloat(data.refund_amount),
//             rawTime: null,
//             status: data.dispute_status,
//           });
//         }
//       })
//       .on("end", resolve)
//       .on("error", reject);
//   });

//   // Group by restaurant
//   const grouped = {};

//   for (const row of rows) {
//     if (!grouped[row.restaurant]) {
//       grouped[row.restaurant] = [];
//     }
//     grouped[row.restaurant].push(row);
//   }

//   // Sort each restaurant by refund DESC
//   for (const restaurant in grouped) {
//     // grouped[restaurant].sort((a, b) => b.refund - a.refund);
//     grouped[restaurant].sort((a, b) => b.value - a.value);
//   }

//   // Create main file document (auto ID)
//   const docRef = db.collection("admin-data").doc();
//   const docID = docRef.id;

//   await docRef.set({
//     docID,
//     fileName: filename,
//     type: validation.type,
//     uploadedAt: admin.firestore.FieldValue.serverTimestamp(),
//     completed: false,
//   });

//   // Create subcollection restaurants
//   for (const restaurantName in grouped) {
//     const formattedDocId = restaurantName.toLowerCase().replace(/\s+/g, "");

//     const restaurantRef = docRef.collection("restaurants").doc(formattedDocId);

//     // await restaurantRef.set({
//     //   restaurant: restaurantName,
//     //   completed: false,
//     //   workedBy: "",
//     //   workStarted: "",
//     //   workDone: "",
//     //   data: grouped[restaurantName],
//     // });
//     await restaurantRef.set({
//       restaurant: restaurantName,
//       completed: false,
//       workedBy: "",
//       workStarted: null,
//       workDone: null,
//       data: grouped[restaurantName],
//     });
//   }

//   return {
//     docID,
//     totalRestaurants: Object.keys(grouped).length,
//     totalRows: rows.length,
//   };
// }

// async function processCSV(rawName) {
//   const validation = validateAndExtract(rawName);

//   if (!validation) {
//     throw { status: 400, message: "Invalid filename format" };
//   }

//   const filename = rawName + ".csv";
//   const file = bucket.file(`uploads/${filename}`);

//   const rows = [];

//   const isADWT =
//     validation.type === "adwt_disp" || validation.type === "adwt_resp";

//   let tresSet = new Set();

//   // 🔥 Load exclusion list only for adwt_disp
//   if (validation.type === "adwt_disp") {
//     const tresDoc = await db.collection("admin-data").doc("adwt-tres").get();

//     if (tresDoc.exists) {
//       const tresArray = tresDoc.data().tres || [];

//       tresSet = new Set(
//         tresArray.map((loc) => (loc || "").trim().toLowerCase())
//       );
//     }
//   }

//   // Read CSV
//   await new Promise((resolve, reject) => {
//     file
//       .createReadStream()
//       .pipe(csv())
//       .on("data", (data) => {
//         try {
//           if (isADWT) {
//             const seconds = timeToSeconds(data.wait_time);

//             // 🔥 Apply time filter (5–17 min) only for adwt_disp
//             if (validation.type === "adwt_disp") {
//               if (seconds < 300 || seconds > 1020) {
//                 return;
//               }

//               // 🔥 Exclusion by location
//               const locationNormalized = (data.location || "")
//                 .trim()
//                 .toLowerCase();

//               if (tresSet.has(locationNormalized)) {
//                 return;
//               }
//             }

//             rows.push({
//               restaurant: data.restaurant,
//               location: data.location,
//               id: data.order_number,
//               value: seconds,
//               rawTime: data.wait_time,
//               status: data.dispute_status,
//             });
//           } else {
//             // DD / UE files
//             rows.push({
//               restaurant: data.restaurant,
//               location: data.location,
//               id: data.order_number,
//               value: parseFloat(data.refund_amount) || 0,
//               rawTime: null,
//               status: data.dispute_status,
//             });
//           }
//         } catch (err) {
//           console.error("Row parse error:", err);
//         }
//       })
//       .on("end", resolve)
//       .on("error", reject);
//   });

//   // 🔥 Group by restaurant
//   const grouped = {};

//   for (const row of rows) {
//     if (!grouped[row.restaurant]) {
//       grouped[row.restaurant] = [];
//     }
//     grouped[row.restaurant].push(row);
//   }

//   // 🔥 Sort each restaurant by highest value
//   for (const restaurant in grouped) {
//     grouped[restaurant].sort((a, b) => b.value - a.value);
//   }

//   // 🔥 Create main file document
//   const docRef = db.collection("admin-data").doc();
//   const docID = docRef.id;

//   await docRef.set({
//     docID,
//     fileName: filename,
//     type: validation.type,
//     uploadedAt: admin.firestore.FieldValue.serverTimestamp(),
//     completed: false,
//   });

//   // 🔥 Create restaurants subcollection
//   for (const restaurantName in grouped) {
//     const formattedDocId = restaurantName.toLowerCase().replace(/\s+/g, "");

//     await docRef.collection("restaurants").doc(formattedDocId).set({
//       restaurant: restaurantName,
//       completed: false,
//       workedBy: "",
//       workStarted: null,
//       workDone: null,
//       data: grouped[restaurantName],
//     });
//   }

//   return {
//     docID,
//     totalRestaurants: Object.keys(grouped).length,
//     totalRows: rows.length,
//   };
// }

async function processCSV(rawName) {
  const validation = validateAndExtract(rawName);
  if (!validation) {
    throw { status: 400, message: "Invalid filename format" };
  }

  const filename = rawName + ".csv";
  const file = bucket.file(`uploads/${filename}`);

  const rows = [];

  const isADWT =
    validation.type === "adwt_disp" || validation.type === "adwt_resp";

  let tresSet = new Set();

  if (validation.type === "adwt_disp") {
    const tresDoc = await db.collection("admin-data").doc("adwt-tres").get();

    if (tresDoc.exists) {
      const tresArray = tresDoc.data().tres || [];
      tresSet = new Set(
        tresArray.map((loc) => (loc || "").trim().toLowerCase())
      );
    }
  }

  await new Promise((resolve, reject) => {
    file
      .createReadStream()
      .pipe(csv())
      .on("data", (data) => {
        if (isADWT) {
          const seconds = timeToSeconds(data.wait_time);

          if (validation.type === "adwt_disp") {
            if (seconds < 300 || seconds > 1020) return;

            const loc = (data.location || "").trim().toLowerCase();

            if (tresSet.has(loc)) return;
          }

          rows.push({
            restaurant: data.restaurant,
            value: seconds,
          });
        } else {
          const refund = parseFloat(data.refund_amount) || 0;

          rows.push({
            restaurant: data.restaurant,
            value: refund,
          });
        }
      })
      .on("end", resolve)
      .on("error", reject);
  });

  // 🔹 Group + summarize
  const summary = {};

  for (const row of rows) {
    if (!summary[row.restaurant]) {
      summary[row.restaurant] = {
        totalRows: 0,
        totalValue: 0,
      };
    }

    summary[row.restaurant].totalRows++;
    summary[row.restaurant].totalValue += row.value;
  }

  // 🔹 Create file doc
  const fileRef = db.collection("admin-data").doc();
  const docID = fileRef.id;

  await fileRef.set({
    docID,
    fileName: filename,
    type: validation.type,
    uploadedAt: admin.firestore.FieldValue.serverTimestamp(),
    completed: false,
  });

  // 🔹 Create restaurant subcollection
  for (const name of Object.keys(summary)) {
    const restaurantId = name.toLowerCase().replace(/\s+/g, "");

    await fileRef.collection("restaurants").doc(restaurantId).set({
      id: restaurantId,
      name,
      totalRows: summary[name].totalRows,
      totalValue: summary[name].totalValue,

      workedBy: "",
      isCompleted: false,
      startedWorking: null,
      completedOn: null,
    });
  }

  return {
    docID,
    totalRestaurants: Object.keys(summary).length,
    totalRows: rows.length,
  };
}

async function fetchByType(type) {
  const snapshot = await db
    .collection("admin-data")
    .where("type", "==", type)
    .get();

  const result = [];

  for (const fileDoc of snapshot.docs) {
    const fileData = fileDoc.data();

    const restaurantsSnapshot = await fileDoc.ref
      .collection("restaurants")
      .get();

    const restaurants = restaurantsSnapshot.docs.map((doc) => doc.data());

    result.push({
      fileDocID: fileDoc.id,
      fileName: fileData.fileName,
      completed: fileData.completed,
      restaurants,
    });
  }

  return result;
}

// async function startWork(fileDocID, restaurantId, userName) {
//   const restaurantRef = db
//     .collection("admin-data")
//     .doc(fileDocID)
//     .collection("restaurants")
//     .doc(restaurantId);

//   await db.runTransaction(async (tx) => {
//     const snap = await tx.get(restaurantRef);

//     if (!snap.exists) {
//       throw new Error("Restaurant not found");
//     }

//     const data = snap.data();

//     if (data.workedBy && data.workedBy !== "") {
//       throw new Error("Already assigned");
//     }

//     tx.update(restaurantRef, {
//       workedBy: userName,
//       startedWorking: admin.firestore.FieldValue.serverTimestamp(),
//     });
//   });

//   return { success: true };
// }
async function startWork(fileDocID, restaurantId, userName) {
  const restaurantRef = db
    .collection("admin-data")
    .doc(fileDocID)
    .collection("restaurants")
    .doc(restaurantId);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(restaurantRef);

    if (!snap.exists) {
      throw new Error("Restaurant not found");
    }

    const data = snap.data();

    // 🔥 If already completed, block
    if (data.isCompleted === true) {
      throw new Error("Already completed");
    }

    // 🔥 If someone already working, block
    if (data.workedBy && data.workedBy !== "") {
      throw new Error("Already assigned to " + data.workedBy);
    }

    tx.update(restaurantRef, {
      workedBy: userName,
      startedWorking: admin.firestore.FieldValue.serverTimestamp(),
    });
  });

  return { success: true };
}

async function markCompleted(fileDocID, restaurantId) {
  const fileRef = db.collection("admin-data").doc(fileDocID);
  const restaurantRef = fileRef.collection("restaurants").doc(restaurantId);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(restaurantRef);

    if (!snap.exists) {
      throw new Error("Restaurant not found");
    }

    tx.update(restaurantRef, {
      isCompleted: true,
      completedOn: admin.firestore.FieldValue.serverTimestamp(),
    });

    const allRestaurants = await fileRef.collection("restaurants").get();

    const allDone = allRestaurants.docs.every(
      (doc) => doc.id === restaurantId || doc.data().isCompleted === true
    );

    if (allDone) {
      tx.update(fileRef, {
        completed: true,
      });
    }
  });

  return { success: true };
}

// async function getUserProductivity() {
//   const snapshot = await db
//     .collectionGroup("restaurants")
//     .where("completed", "==", true)
//     .get();

//   const productivity = {};

//   snapshot.forEach((doc) => {
//     const data = doc.data();

//     if (!data.workedBy) return;

//     if (!productivity[data.workedBy]) {
//       productivity[data.workedBy] = {
//         totalRestaurants: 0,
//         totalRefund: 0,
//         totalTimeMinutes: 0,
//       };
//     }

//     productivity[data.workedBy].totalRestaurants++;

//     const refundSum = (data.data || []).reduce(
//       (sum, row) => sum + (row.refund || 0),
//       0
//     );

//     productivity[data.workedBy].totalRefund += refundSum;

//     if (
//       data.workStarted &&
//       data.workDone &&
//       typeof data.workStarted.toMillis === "function" &&
//       typeof data.workDone.toMillis === "function"
//     ) {
//       const minutes =
//         (data.workDone.toMillis() - data.workStarted.toMillis()) / 60000;

//       productivity[data.workedBy].totalTimeMinutes += minutes;
//     }
//   });

//   return productivity;
// }
async function getUserProductivity() {
  const snapshot = await db.collectionGroup("restaurants").get();

  const productivity = {};

  snapshot.forEach((doc) => {
    const data = doc.data();

    if (!data.completed) return;
    if (!data.workedBy) return;

    if (!productivity[data.workedBy]) {
      productivity[data.workedBy] = {
        totalRestaurants: 0,
        totalRows: 0,
        totalTimeMinutes: 0,
      };
    }

    productivity[data.workedBy].totalRestaurants++;

    const rowCount = Array.isArray(data.data) ? data.data.length : 0;

    if (!productivity[data.workedBy].totalRows) {
      productivity[data.workedBy].totalRows = 0;
    }

    productivity[data.workedBy].totalRows += rowCount;

    if (
      data.workStarted &&
      data.workDone &&
      typeof data.workStarted.toMillis === "function" &&
      typeof data.workDone.toMillis === "function"
    ) {
      const minutes =
        (data.workDone.toMillis() - data.workStarted.toMillis()) / 60000;

      productivity[data.workedBy].totalTimeMinutes += minutes;
    }
  });

  return productivity;
}

function timeToSeconds(timeStr) {
  if (!timeStr) return 0;

  const parts = timeStr.split(":").map(Number);

  if (parts.length !== 3) return 0;

  const [hh, mm, ss] = parts;

  return hh * 3600 + mm * 60 + ss;
}

async function getRestaurantData(fileName, restaurantId) {
  const file = bucket.file(`uploads/${fileName}.csv`);

  const result = [];

  await new Promise((resolve, reject) => {
    file
      .createReadStream()
      .pipe(csv())
      .on("data", (data) => {
        const normalized = (data.restaurant || "")
          .toLowerCase()
          .replace(/\s+/g, "");

        if (normalized === restaurantId) {
          result.push(data);
        }
      })
      .on("end", resolve)
      .on("error", reject);
  });

  return result;
}

export {
  processCSV,
  fetchByType,
  startWork,
  markCompleted,
  getUserProductivity,
  getRestaurantData,
};
