import express from "express";
import cors from "cors";
import csvRoutes from "./routes/csv.routes.js";
import authRoutes from "./routes/auth.routes.js";

const app = express();

// ✅ Enable CORS
app.use(
  cors({
    origin: "http://localhost:4200",
    methods: ["GET", "POST"],
  })
);

app.use(express.json());

// 🔹 CSV APIs
app.use("/api", csvRoutes);

// 🔹 Auth + Admin APIs
app.use("/api", authRoutes);

app.get("/", (req, res) => {
  res.send("ISP Backend Running");
});

export default app;