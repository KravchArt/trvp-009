const { withWarehouse } = require("../config/database");
const service = require("../services/warehouseService");
exports.state = async (req, res) =>
  res.json(await withWarehouse(service.state));
exports.advance = async (req, res) =>
  res.json(
    await withWarehouse((q, today) =>
      service.advance(q, today, req.body || {}),
    ),
  );
