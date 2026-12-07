const { getEnv } = require('../config/env');
const AppError = require('../utils/AppError');
const { safeEqual } = require('../utils/crypto');

function requirePiIrrigationDevice(req, _res, next) {
  try {
    const env = getEnv();
    if (!env.piIrrigationApiKey || !env.piIrrigationDeviceId) {
      throw new AppError('Y-Farm Pi device credentials are not configured.', 503);
    }
    const suppliedId = req.get('X-Irrigation-Device-Id');
    const suppliedKey = req.get('X-Pi-Irrigation-Key');
    if (!safeEqual(suppliedId, env.piIrrigationDeviceId) || !safeEqual(suppliedKey, env.piIrrigationApiKey)) {
      throw new AppError('Invalid Raspberry Pi irrigation credentials.', 401);
    }
    req.irrigationDeviceId = env.piIrrigationDeviceId;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { requirePiIrrigationDevice };
