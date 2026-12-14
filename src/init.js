const mongoose = require("mongoose");
const { assertNonEmptyString } = require("./utils/helpers");

/**
 * Connects Mongoose to MongoDB if not already connected.
 * @param {string} MONGO_URI - MongoDB connection URI.
 * @param {object} [options] - Optional Mongoose connect options.
 */
const init = async (MONGO_URI, options = {}) => {
  const uri = assertNonEmptyString(MONGO_URI, "MONGO_URI");
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  await mongoose.connect(uri, options);
  return mongoose.connection;
};

module.exports = {
  init,
};
