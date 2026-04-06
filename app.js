import express from "express";
import cors from "cors";
import compressRoutes from "./routes/compressRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/output", express.static("output"));
app.use("/api", compressRoutes);

// 🔥 GLOBAL ERROR HANDLER
app.use((err, req, res, next) => {
  console.error(err);

  if (err.message === "Only PDF files are allowed") {
    return res.status(400).json({ error: err.message });
  }

  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ error: "File too large (max 5MB)" });
  }

  res.status(500).json({ error: "Something went wrong" });
});

export default app;