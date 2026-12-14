/**
 * VSR Config (res.vsr — Vulkano Standard Response)
 */

module.exports = {

  // Lowest status code res.vsr() logs to stderr (method, URL, status and the
  // error with its stack, also in production). 4xx are expected answers and
  // morgan already logs them, so the default logs server errors only.
  // 400 logs every error response, Infinity logs none.
  // @type Number
  logStatus: 500

};
