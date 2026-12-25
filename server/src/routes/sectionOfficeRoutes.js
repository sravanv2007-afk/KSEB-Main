const express = require('express');
const {
  listSectionOffices,
  listJurisdictionMembers,
} = require('../controllers/sectionOfficeController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Public so Login, Register, and Consumer form can populate the Section Office dropdown
router.get('/', listSectionOffices);

// Restricted: Section Office sees ONLY its own consumers & workers
router.get(
  '/members',
  authenticate,
  authorize('section_office', 'admin'),
  listJurisdictionMembers
);

module.exports = router;
