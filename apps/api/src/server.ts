import "dotenv/config";
import app from "./app.js";

const PORT = Number(process.env.PORT ?? 4000);

app.listen(PORT, "127.0.0.1", () => {
  console.log(`API running at http://127.0.0.1:${PORT}`);
});
