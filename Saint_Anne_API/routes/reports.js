const router  = require('express').Router();
const ctrl    = require('../controllers/reportController');
const protect = require('../middleware/auth');

router.use(protect);

router.get('/stock-status',  ctrl.stockStatus);   // ?from=&to=
router.get('/daily',         ctrl.dailyReport);   // ?date=
router.get('/transactions',  ctrl.transactions);  // ?from=&to=

module.exports = router;
