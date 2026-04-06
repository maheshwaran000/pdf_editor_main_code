import compressPDF from "../services/compressService.js";
import fs from "fs";

export const compressHandler = async (req, res) => {
  const file = req.file;
  try {
    const { targetSize } = req.body;

    if (!file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const outputPath = await compressPDF(file.path, targetSize);

    if (!outputPath) {
      throw new Error("COMPRESSION_FAILED: Could not generate an output file.");
    }

    const stats = fs.statSync(outputPath);
    const finalSizeKB = (stats.size / 1024).toFixed(2);

    const success = finalSizeKB <= targetSize;

    res.json({
      success,
      filePath: outputPath,
      finalSize: finalSizeKB,
      target: targetSize,
    });

    // 🔥 CLEANUP
    setTimeout(() => {
      if (fs.existsSync(file.path)) fs.unlink(file.path, () => { });
      if (fs.existsSync(outputPath)) fs.unlink(outputPath, () => { });
    }, 60000);

  } catch (err) {
    console.error(`Handler Error: ${err.message}`);

    // Cleanup input file if it exists
    if (file && fs.existsSync(file.path)) {
      fs.unlink(file.path, () => { });
    }

    if (err.message.includes("INVALID_PDF")) {
      return res.status(400).json({ error: "The uploaded file is not a valid PDF document. Please upload a real PDF." });
    }

    res.status(500).json({ error: "Compression failed. Please ensure the PDF is valid and not password protected." });
  }
};