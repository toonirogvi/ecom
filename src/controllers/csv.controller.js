import {
  processCSV,
  fetchByType,
  startWork,
  markCompleted,
  getUserProductivity,
  getRestaurantData
} from "../services/csv.service.js";

async function handleCSV(req, res) {
  try {
    const { filename } = req.params;

    const result = await processCSV(filename);

    res.json({
      success: true,
      ...result,
      message: "CSV processed successfully",
    });
  } catch (error) {
    console.error(error);

    res.status(error.status || 500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
}

async function getDataByType(req, res) {
  try {
    const { type } = req.params;

    const data = await fetchByType(type);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false });
  }
}

async function startWorkController(req, res) {
  try {
    const { fileDocID, restaurantId, userName } = req.body;

    await startWork(fileDocID, restaurantId, userName);

    res.json({ success: true });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

async function completeController(req, res) {
  try {
    const { fileDocID, restaurantId } = req.body;

    await markCompleted(fileDocID, restaurantId);

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false });
  }
}

async function productivityController(req, res) {
  try {
    const data = await getUserProductivity();
    res.json({ success: true, data });
  } catch (error) {
    console.error("Productivity Error:", error);
    res.status(500).json({ success: false });
  }
}

async function getRestaurantDataController(req, res) {
  try {
    const { fileName, restaurantId } = req.params;

    const data = await getRestaurantData(fileName, restaurantId);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Restaurant fetch error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch restaurant data",
    });
  }
}

export {
  handleCSV,
  getDataByType,
  startWorkController,
  completeController,
  productivityController,
  getRestaurantDataController
};
