const path = require("node:path");
const { readFileSync } = require("node:fs");
const mysql = require("mysql2/promise");
const { randomUUID } = require("node:crypto");
const env = process.env;
const pool = mysql.createPool({
  host: "127.0.0.1",
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  dateStrings: true,
  charset: "utf8mb4",
});
const prefix =
  env.NODE_ENV !== "test"
    ? "trvp_"
    : "trvp_test_" + randomUUID().replaceAll("-", "") + "_";
const sqlText = (sql) => sql.replaceAll("trvp_", prefix);

async function transaction(action) {
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const result = await action(
      async (sql, args) => (await c.execute(sqlText(sql), args))[0],
    );
    await c.commit();
    return result;
  } catch (e) {
    await c.rollback();
    throw e;
  } finally {
    c.release();
  }
}

function readSql(file) {
  return readFileSync(
    path.join(__dirname, "../../database", file),
    "utf8",
  ).trim();
}
async function init() {
  for (const sql of readSql("schema.sql").split(";")) {
    if (sql.trim()) await pool.query(sqlText(sql));
  }
  await transaction(async (q) => {
    const clock = await q("INSERT IGNORE INTO trvp_clock VALUES(1,CURDATE())");
    if (clock.affectedRows) await q(readSql("seed.sql"));
    await q("UPDATE trvp_clock SET today=GREATEST(today,CURDATE()) WHERE id=1");
    await q(
      "DELETE FROM trvp_orders WHERE due<(SELECT today FROM trvp_clock WHERE id=1)",
    );
  });
}

async function withWarehouse(action) {
  return transaction(async (q) => {
    // Блокировка одной строки защищает остатки от одновременного резервирования.
    const [{ today }] = await q(
      "SELECT today FROM trvp_clock WHERE id=1 FOR UPDATE",
    );
    return action(q, today);
  });
}
module.exports = { init, withWarehouse, pool, prefix };
