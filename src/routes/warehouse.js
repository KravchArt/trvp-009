const router = require("express").Router();
const controller = require("../controllers/warehouseController");
router.get("/state", controller.state);
router.post("/advance", controller.advance);
module.exports = router;
