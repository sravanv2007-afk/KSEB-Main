const express = require('express');
const {
  createComplaint,
  listComplaints,
  getComplaintById,
  assignTechnician,
  acceptJob,
  updateStatus,
} = require('../controllers/complaintController');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadComplaintPhoto } = require('../middleware/upload');

const router = express.Router();

// Every complaint route requires a valid JWT
router.use(authenticate);

// Consumer registers a new complaint (supports optional multipart photo upload)
router.post(
  '/',
  authorize('consumer'),
  uploadComplaintPhoto.single('photo'),
  createComplaint
);

// Role-scoped list (controller scopes results by req.user.role)
router.get(
  '/',
  authorize('consumer', 'section_office', 'technician', 'admin'),
  listComplaints
);

// Role-scoped detail view with ownership/assignment verification
router.get(
  '/:id',
  authorize('consumer', 'section_office', 'technician', 'admin'),
  getComplaintById
);

// Section Office assigns technician and sets/updates ETA
router.patch(
  '/:id/assign',
  authorize('section_office'),
  assignTechnician
);

// Technician accepts an assigned job
router.post(
  '/:id/accept',
  authorize('technician'),
  acceptJob
);

// Technician updates job status (on_the_way | work_in_progress | resolved)
router.patch(
  '/:id/status',
  authorize('technician'),
  updateStatus
);

module.exports = router;
