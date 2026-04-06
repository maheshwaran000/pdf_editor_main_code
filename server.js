import app from "./app.js";
import { startCleanup } from "./cleanup.js";

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// 🔥 start background cleanup
startCleanup();