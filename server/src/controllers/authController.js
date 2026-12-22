const asyncHandler = require('../utils/asyncHandler');
const { register, login, getMe } = require('../services/authService');

const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;

  if (password !== confirmPassword) {
    return res.status(400).json({ error: { message: 'Passwords do not match' } });
  }

  const result = await register({ name, email, password });

  res.status(201).json({
    message: 'Registration successful',
    user: result.user,
    token: result.token
  });
});

const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const result = await login(email, password);

  res.json({
    message: 'Login successful',
    user: result.user,
    token: result.token
  });
});

const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await getMe(req.user._id);
  res.json({ user });
});

module.exports = { registerUser, loginUser, getCurrentUser };
