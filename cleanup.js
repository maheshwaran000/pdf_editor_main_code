import fs from "fs";
import path from "path";

const CLEANUP_TIME = 10 * 60 * 1000; // 10 minutes

const cleanFolder = (folder) => {
  fs.readdir(folder, (err, files) => {
    if (err) return;

    files.forEach((file) => {
      const filePath = path.join(folder, file);

      fs.stat(filePath, (err, stats) => {
        if (err) return;

        const now = Date.now();
        const fileTime = new Date(stats.mtime).getTime();

        if (now - fileTime > CLEANUP_TIME) {
          fs.unlink(filePath, (err) => {
            if (!err) {
              console.log(`Deleted old file: ${filePath}`);
            }
          });
        }
      });
    });
  });
};

export const startCleanup = () => {
  console.log("🧹 Cleanup service started");

  setInterval(() => {
    console.log("🧹 Running cleanup...");
    cleanFolder("uploads");
    cleanFolder("output");
  }, 5 * 60 * 1000);
};