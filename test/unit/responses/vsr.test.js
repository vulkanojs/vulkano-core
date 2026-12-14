/**
 * responses/vsr.js — unit tests
 */

const vsr = require('../../../responses/vsr');

function run(promise, { config, PRODUCTION = false } = {}) {
  global.app = { PRODUCTION, config };
  return new Promise((resolve) => {
    const res = {
      headersSent: false,
      status: (code) => ({ jsonp: (body) => resolve({ code, body }) })
    };
    const req = { res, method: 'GET', originalUrl: '/api/items?id=1' };
    vsr.call({ req }, promise);
  });
}

function reject(statusCode, message = 'Boom') {
  const err = new Error(message);
  err.statusCode = statusCode;
  return Promise.reject(err);
}

describe('vsr', () => {

  let errorSpy;
  let logSpy;

  beforeEach(() => {
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('resolves null as 200 with data null (no crash)', async () => {
    const { code, body } = await run(Promise.resolve(null));
    expect(code).toBe(200);
    expect(body).toEqual({ success: true, statusCode: 200, data: null });
  });

  describe('error logging', () => {

    it('does not log a 4xx answer by default', async () => {
      const { code } = await run(reject(406, 'Restricted state'));
      expect(code).toBe(406);
      expect(errorSpy).not.toHaveBeenCalled();
      expect(logSpy).not.toHaveBeenCalled();
    });

    it('logs a 5xx to stderr with method, URL, status and the error, also in production', async () => {
      const { code, body } = await run(reject(500, 'DB down'), { PRODUCTION: true });
      expect(code).toBe(500);
      expect(body.error).not.toHaveProperty('output');
      expect(errorSpy).toHaveBeenCalledTimes(1);
      const [line, err] = errorSpy.mock.calls[0];
      expect(line).toBe('[VSR] GET /api/items?id=1 500');
      expect(err).toBeInstanceOf(Error);
      expect(err.message).toBe('DB down');
    });

    it('logs 4xx when app/config/express/vsr.js sets logStatus: 400', async () => {
      await run(reject(406), { config: { express: { vsr: { logStatus: 400 } } } });
      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(errorSpy.mock.calls[0][0]).toBe('[VSR] GET /api/items?id=1 406');
    });

    it('logs nothing with logStatus: Infinity', async () => {
      await run(reject(500), { config: { express: { vsr: { logStatus: Infinity } } } });
      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('treats a rejection without statusCode as 400 and does not log it', async () => {
      const { code } = await run(Promise.reject(new Error('Bad input')));
      expect(code).toBe(400);
      expect(errorSpy).not.toHaveBeenCalled();
    });

  });

});
