const router  = require('express').Router();
const ctrl    = require('../controllers/stockOutController');
const protect = require('../middleware/auth');

router.use(protect);

// Must be before /:id to avoid route conflict
router.get('/balance/:productId', ctrl.getProductBalance);

router.get('/',       ctrl.getAll);
router.get('/:id',    ctrl.getOne);
router.post('/',      ctrl.create);
router.put('/:id',    ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;
