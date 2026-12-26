const test = require("node:test");
const assert = require("node:assert/strict");
process.env.NODE_ENV = "test";
const app = require("../server");
const { init, pool, prefix } = require("../src/config/database");
test("Заказы, конкуренция за остаток, перенос, отгрузка и очистка", async (t) => {
  assert.match(prefix, /^trvp_test_[a-f0-9]{32}_$/);
  const server = app.listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    try {
      for (const table of ["items", "orders", "products", "clock"])
        await pool.query("DROP TABLE IF EXISTS " + prefix + table);
    } finally {
      await pool.end();
    }
  });
  await init();
  async function request(
    path = "state",
    body,
    method = body ? "POST" : "GET",
    status = 200,
  ) {
    const res = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + path,
      {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    const data = await res.json();
    if (status) assert.equal(res.status, status, JSON.stringify(data));
    return status ? data : res.status;
  }
  const { today, products } = await request();
  const p = products.find((x) => x.stock > 1);
  const customer = "Иванов Иван Иванович";
  await request("orders", { customer, due: "2000-01-01" }, "POST", 400);
  const a = await request("orders", { customer, due: today });
  const b = await request("orders", { customer, due: today });
  await request("orders/" + b.id, { customer, due: "9999-12-31" }, "PUT");
  const item = { orderId: a.id, product: p.id, qty: p.stock };
  await request("items", { ...item, qty: 1.5 }, "POST", 400);
  const results = await Promise.all(
    [1, 2].map(() => request("items", item, "POST", 0)),
  );
  assert.deepEqual(results.sort(), [200, 409]);
  const path = "items/" + (await request()).items[0].id;
  await request(path, { ...item, qty: p.stock + 1 }, "PUT", 409);
  await request(path, { ...item, orderId: b.id }, "PUT");
  assert.equal((await request()).items[0].orderId, b.id);
  await request(path, undefined, "DELETE");
  await request("items", item);
  assert.equal((await request("advance", { today })).shipped, 1);
  await request("advance", { today }, "POST", 409);
  const after = await request();
  assert.equal(after.orders.length, 1);
  assert.equal(after.items.length, 0);
  const stock = after.products.find((x) => x.id === p.id).stock;
  assert.ok(stock >= 1 && stock <= 20);
  await request("orders/" + b.id, undefined, "DELETE");
  await pool.query(
    "INSERT INTO " +
      prefix +
      "orders(id,customer,due) VALUES('old','Test','2000-01-01')",
  );
  await init();
  assert.equal((await request()).orders.length, 0);
});
