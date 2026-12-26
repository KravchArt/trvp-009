const express = require("express");
const path = require("node:path");
const { init } = require("./src/config/database");
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use("/api/orders", require("./src/routes/orders"));
app.use("/api/items", require("./src/routes/items"));
app.use("/api", require("./src/routes/warehouse"));
app.use((e, req, res, next) => {
  if (!e.public) console.error(e.code || e.message);
  res
    .status(e.status || 500)
    .json({ error: e.public ? e.message : "Ошибка обработки запроса" });
});
if (require.main === module)
  init()
    .then(() =>
      app.listen(3000, "127.0.0.1", () => console.log("http://127.0.0.1:3000")),
    )
    .catch((e) => {
      console.error(e.message);
      process.exit(1);
    });

module.exports = app;
