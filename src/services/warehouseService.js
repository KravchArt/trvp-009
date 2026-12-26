const { randomInt } = require("node:crypto");
const { check } = require("./validation");
async function state(q, today) {
  return {
    today,
    orders: await q(
      "SELECT id,customer,due FROM trvp_orders ORDER BY due,created DESC",
    ),
    items: await q("SELECT * FROM trvp_items ORDER BY product,id"),
    products:
      await q(`SELECT p.*,CAST(COALESCE(SUM(i.qty),0) AS SIGNED) reserved FROM trvp_products p
    LEFT JOIN trvp_items i ON i.product=p.id GROUP BY p.id ORDER BY p.id`),
  };
}
async function advance(q, today, body) {
  check(body.today === today, "Дата уже изменилась. Обновите страницу.", 409);
  await q(
    `UPDATE trvp_products p JOIN (SELECT product,SUM(qty) n FROM trvp_items i
    JOIN trvp_orders o ON o.id=i.orderId WHERE due=? GROUP BY product) s ON s.product=p.id
    SET stock=stock-s.n`,
    [today],
  );
  const shipped = (await q("DELETE FROM trvp_orders WHERE due=?", [today]))
    .affectedRows;
  let received = 0;
  for (const { id } of await q("SELECT id FROM trvp_products")) {
    const n = randomInt(1, 21);
    await q("UPDATE trvp_products SET stock=stock+? WHERE id=?", [n, id]);
    received += n;
  }
  await q("UPDATE trvp_clock SET today=today+INTERVAL 1 DAY WHERE id=1");
  return { shipped, received };
}
module.exports = { state, advance };
