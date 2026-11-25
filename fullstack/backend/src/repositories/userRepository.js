/**
 * userRepository.js
 * Adapter data access layer untuk user & autentikasi sistem Toko Rina 2.
 */

const baseRepo = require('../../repositories/userRepository');

module.exports = {
  ...baseRepo,
  create: (userData) => {
    const id = userData.id || `USR-${Date.now()}`;
    return baseRepo.createUser({
      id,
      name: userData.nama || userData.name || userData.username,
      username: userData.username,
      pin: userData.password || userData.pin || '1234',
      role: userData.role || 'kasir',
      status: userData.status || 'pending',
    });
  }
};
