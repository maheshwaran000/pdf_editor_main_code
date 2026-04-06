import { exec } from "child_process";
import fs from "fs";
import path from "path";

const getFileSizeKB = (filePath) => {
  try {
    const stats = fs.statSync(filePath);
    return stats.size / 1024;
  } catch (e) {
    return 0;
  }
};

const runGhostscript = (input, output, quality, advanced = false) => {
  return new Promise((resolve, reject) => {
    const absInput = path.resolve(input);
    const absOutput = path.resolve(output);

    // Ensure output directory exists
    const outputDir = path.dirname(absOutput);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    let command;
    if (advanced) {
      command = `gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/${quality} -dDownsampleColorImages=true -dColorImageResolution=72 -dGrayImageResolution=72 -dMonoImageResolution=72 -dNOPAUSE -dQUIET -dBATCH -sOutputFile="${absOutput}" "${absInput}"`;
    } else {
      command = `gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/${quality} -dNOPAUSE -dQUIET -dBATCH -sOutputFile="${absOutput}" "${absInput}"`;
    }

    console.log(`Running: ${command}`);

    exec(command, (err, stdout, stderr) => {
      if (err) {
        console.error(`GS Error: ${stderr}`);
        reject(new Error(`Ghostscript failed: ${stderr || err.message}`));
      } else {
        resolve();
      }
    });
  });
};

const compressPDF = async (inputPath, targetKB) => {
  const qualities = ["screen", "ebook"];

  let bestOutput = null;
  let bestSize = Infinity;

  // Ensure directories exist relative to project root
  if (!fs.existsSync("output")) fs.mkdirSync("output", { recursive: true });

  // 🔹 Phase 1: Normal
  for (let quality of qualities) {
    const outputPath = `output/normal-${Date.now()}.pdf`;

    try {
      await runGhostscript(inputPath, outputPath, quality, false);
      const size = getFileSizeKB(outputPath);
      console.log(`Normal ${quality} → ${size.toFixed(2)} KB`);

      if (size > 0 && size < bestSize && size > 5) {
        bestSize = size;
        bestOutput = outputPath;
      }

      if (size > 0 && size <= targetKB) return outputPath;
    } catch (e) {
      console.error(`Compression failed for ${quality}: ${e.message}`);
    }
  }

  // 🔥 Phase 2: Advanced mode
  if (!bestOutput || bestSize > targetKB) {
    for (let quality of qualities) {
      const outputPath = `output/advanced-${Date.now()}.pdf`;

      try {
        await runGhostscript(inputPath, outputPath, quality, true);
        const size = getFileSizeKB(outputPath);
        console.log(`Advanced ${quality} → ${size.toFixed(2)} KB`);

        if (size > 0 && size < bestSize && size > 5) {
          bestSize = size;
          bestOutput = outputPath;
        }

        if (size > 0 && size <= targetKB) return outputPath;
      } catch (e) {
        console.error(`Advanced compression failed for ${quality}: ${e.message}`);
      }
    }
  }

  return bestOutput;
};

export default compressPDF;