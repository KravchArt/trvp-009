const router = require("express").Router();
const controller = require("../controllers/itemController");
router.post("/", controller.save);
router.put("/:id", controller.save);
router.delete("/:id", controller.remove);
module.exports = router;
