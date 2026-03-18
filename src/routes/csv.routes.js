import express from "express";
import {
  handleCSV,
  getDataByType,
  startWorkController,
  completeController,
  productivityController,
  getRestaurantDataController
} from "../controllers/csv.controller.js";

const router = express.Router();

router.get("/csv/:filename", handleCSV);
router.get("/data/:type", getDataByType);
router.post("/start-work", startWorkController);
router.post("/complete", completeController);
router.get("/productivity", productivityController);
router.get("/restaurant/:fileName/:restaurantId", getRestaurantDataController);

export default router;
