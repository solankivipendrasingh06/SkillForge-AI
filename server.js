// Root server entry point for deployment platforms (Render, Heroku, Railway, etc.)
// Resolves the module when services are started from repository root
const path = require('path');

process.chdir(path.join(__dirname, 'BACKEND'));
require('./BACKEND/server.js');
