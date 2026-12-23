const express = require('express');
const { listTechnicians } = require('../controllers/technicianController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', authorize('section_office', 'admin'), listTechnicians);

module.exports = router;
