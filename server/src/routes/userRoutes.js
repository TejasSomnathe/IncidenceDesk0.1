const express = require('express');
const { getUsers, createUser, updateUser, toggleUserStatus } = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/', getUsers);
router.post('/', createUser);
router.patch('/:id', updateUser);
router.patch('/:id/toggle-status', toggleUserStatus);

module.exports = router;
