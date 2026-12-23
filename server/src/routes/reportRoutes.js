const express = require('express');
const { getAdminSummaryReport } = require('../controllers/reportController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/summary', authorize('admin'), getAdminSummaryReport);

module.exports = router;
