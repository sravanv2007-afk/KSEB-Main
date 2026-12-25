const express = require('express');
const { listUsers, createUser, updateUser } = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Admin has global access; section_office is strictly scoped inside userController
// to ONLY consumers and technicians belonging to its own section_office_id.
router.use(authenticate, authorize('admin', 'section_office'));

router.get('/', listUsers);
router.post('/', createUser);
router.patch('/:id', updateUser);

module.exports = router;
