const mongoose = require('mongoose');

const runTransaction = async (callback, maxRetries = 3) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  let retries = 0;
  while (true) {
    try {
      const result = await callback(session);
      await session.commitTransaction();
      return result;
    } catch (error) {
      await session.abortTransaction();

      const isTransient = error.hasErrorLabel?.('TransientTransactionError') ||
                          error.message?.includes('TransientTransactionError');

      if (isTransient && retries < maxRetries) {
        retries++;
        await new Promise(resolve => setTimeout(resolve, 100 * retries));
        continue;
      }
      throw error;
    } finally {
      session.endSession();
    }
  }
};

module.exports = { runTransaction };
