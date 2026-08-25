require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const app = express();
const allowedOrigins = [process.env.FRONTEND_URL].filter(Boolean);
const ngrokOriginRegex = /^https:\/\/[a-z0-9-]+\.ngrok(-free)?\.(app|dev)$/i;
const vercelOriginRegex = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i;
app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      const isLocalhost =
        origin.match(/^http:\/\/localhost(:\d+)?$/) ||
        origin.match(/^http:\/\/127\.0\.0\.1(:\d+)?$/);
      const isConfiguredOrigin = allowedOrigins.includes(origin);
      const isNgrokOrigin = ngrokOriginRegex.test(origin);
      const isVercelOrigin = vercelOriginRegex.test(origin);
      if (
        isLocalhost ||
        isConfiguredOrigin ||
        isNgrokOrigin ||
        isVercelOrigin
      ) {
        return callback(null, true);
      }
      callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "HealthChain Backend",
    timestamp: new Date().toISOString(),
    env: {
      supabase: !!process.env.SUPABASE_URL,
      pinata: !!process.env.PINATA_API_KEY,
      anthropic: !!process.env.ANTHROPIC_API_KEY,
      blockchain: !!process.env.INFURA_SEPOLIA_URL,
    },
  });
});
const authMiddleware = require("./middlewares/auth");
const roleMiddleware = require("./middlewares/role");
app.use("/api/auth", require("./routes/auth"));
app.use(
  "/api/patient",
  authMiddleware,
  roleMiddleware("patient"),
  require("./routes/patient"),
);
app.use(
  "/api/hospital",
  authMiddleware,
  roleMiddleware("hospital"),
  require("./routes/hospital"),
);
app.use(
  "/api/insurer",
  authMiddleware,
  roleMiddleware("insurer"),
  require("./routes/insurer"),
);
const frontendPath = path.join(__dirname, "../frontend");
app.use(express.static(frontendPath));
app.get("*", (req, res) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res
    .status(500)
    .json({ error: "Internal server error", message: err.message });
});
const PORT = process.env.PORT || 5000;
if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\n🏥 HealthChain Backend running on http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`🌐 Frontend served from /`);
  });
}
module.exports = app;
