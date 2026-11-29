// routes/profile_route.js
const express = require('express');
const Profile = require('../models/Profile');
const router = express.Router();

// GET route to fetch a profile by email (query param: ?email=...)
router.get('/', async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) {
      return res.status(400).json({ error: 'Email query parameter is required' });
    }
    const profile = await Profile.findOne({ email });
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }
    res.json(profile);
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// POST route to save/update a profile (upsert by email)
router.post('/', async (req, res) => {
  try {
    const { email, name, location, skills, interestedSkills } = req.body;

    if (!email || !name) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    // Upsert: update if exists, create if not
    const profile = await Profile.findOneAndUpdate(
      { email },
      { name, email, location, skills, interestedSkills },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(200).json({ message: 'Profile saved successfully!', profile });
  } catch (error) {
    console.error('Error saving profile:', error);
    res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
});

module.exports = router;
