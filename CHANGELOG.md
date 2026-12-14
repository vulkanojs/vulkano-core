# Changelog

All notable changes to `@vulkano/core` are documented here.

## [Unreleased]

## [2.4.1] - 2026-12-14

### Fixed
- **The 2.4.0 package shipped `coverage/`** (63 files, ~1.5 MB: an istanbul report with local
  absolute paths, no secrets). `coverage/` is now in `.npmignore` and `.gitignore`. No code
  changes from 2.4.0.

## [2.4.0] - 2026-12-14

### Changed
- **`res.vsr()` error logging.** It logged `ERROR PATH <path>` (stdout) for every rejected
  response, 4xx included, and the error itself only outside production, so a production 5xx left
  no message or stack. Now it logs from `logStatus` up (default `500`) to stderr, in every
  environment, as `[VSR] <METHOD> <originalUrl> <status>` followed by the error. 4xx answers are
  no longer logged by `vsr`: morgan already logs them with the full URL. Set
  `app/config/express/vsr.js` → `{ logStatus: 400 }` to log every error response again, or
  `Infinity` to log none (`examples/config/express/vsr.js`). Covered by
  `test/unit/responses/vsr.test.js`.
- **`helmet` 9** (was 8). Invalid options now throw at startup instead of warning: a
  `Referrer-Policy` of `''`, an HSTS `max-age` over ~100 years, or a CSP directive value that is
  not a string, an array or a `Set`. Core's defaults are unaffected; check
  `app/config/express/helmet.js` if it sets any of these.
- **`i18next` 27** (was 26). Core already sets `lng`/`fallbackLng: 'en'`, so lookups don't
  change. Visible to apps: interpolated values no longer escape `/` (`image/svg`, not
  `image&#x2F;svg`; `& < > " '` are still escaped), an empty translation (`''`) now falls back to
  `en` instead of rendering blank, and language codes without a region are lower-cased
  (`'EN'` → `'en'`). See the
  [i18next migration guide](https://www.i18next.com/misc/migration-guide#v26.x.x-to-v27.0.0).

### Security
- **Dependency advisories.** `pnpm audit` reports none (prod and dev).
  - `express-handlebars` `^9.0.6` (`glob@^14.0.6`, GHSA-qxr8-q827-836c / GHSA-c6wh-w8c3-cv3g).
    Not 10.x: it requires Node 26 and only bumps `glob` to 15.
  - Lockfile refresh inside existing ranges: `mongodb@7.10.0` under
    `@socket.io/mongo-adapter` (was 7.7.0, critical/high advisories fixed in 7.8.0/7.9.0),
    `engine.io@6.6.13` and `ws@8.23.2` under `socket.io`, `minimatch@11.0.13`.
  - Dev only: `vite-plus` `^1.10.0` (GHSA-p4f5-76q4-ffq7, RCE in the dev server, fixed in
    1.5.1). The `vite` overrides are gone: vite-plus 1.10 resolves `vite` to
    `@voidzero-dev/vite-plus-core`, so no real `vite` is installed. New overrides
    `glob@>=10 <14.0.6` → `^14.0.6` and `minimatch@>=7 <11.0.8` → `^11.0.8` for what jest 30.5
    still pulls in (`cross-spawn` resolves to 7.1.2 without one).
  - Minor/patch: `cron` 4.4.2, `dotenv` 18.0.10, `express-rate-limit` 8.7.6,
    `express-useragent` 2.2.6, `jwt-simple` 0.6.1 (deprecated upstream), `mongoose` 9.13.4,
    `redis` 6.4.0, `socket.io-adapter` 2.5.9, `undici` 8.14.1.

### Tests
- `test/integration/sockets-mongo-adapter.test.js` — two fixture servers (`mongo-a`,
  `mongo-b`, `TEST_SOCKETS_ADAPTER=mongodb`) share the `@socket.io/mongo-adapter` collection; an
  `io.emit()` on one node must reach a client on the other, both ways. Fails with the `memory`
  adapter.

## [2.2.0 – 2.3.2]

### Added
- **Socket.io Redis adapter options.** `app/config/sockets/adapters/redis.js` now reaches
  `@socket.io/redis-adapter`: `key` and `requestsTimeout` (or `SOCKETS_REDIS_KEY` /
  `SOCKETS_REDIS_TIMEOUT` in `.env`), plus `options` for any other adapter option (e.g.
  `publishOnSpecificResponseChannel`), passed as-is. 2.0.0–2.3.0 called the adapter with no
  options, so every app/environment sharing a Redis server used the same `socket.io` channel;
  1.x read `options`, and that shape works again. Adapter-only keys are no longer sent to the
  Redis client. Precedence: env > `key`/`requestsTimeout` > `options`. Helper
  `splitRedisAdapterConfig` in `bootstrap/redisCompat.js`, covered by
  `test/unit/bootstrap/redisCompat.test.js`.
- **Basic Auth middleware** (`libs/BasicAuth.js`, `app/config/express/basicAuth.js`). It is opt-in
  (`enabled: false` by default), and `path` scopes it like `rateLimit.path`. Passwords can be plain
  text, compared in constant time, or bcrypt hashes. A failed request gets `401` with the
  `WWW-Authenticate` challenge. A successful one gets `req.basicAuth = { user }`. Basic Auth runs
  before JWT, and both can protect the same path because JWT reads its token from its own header.
  The server refuses to start when `jwt.header` is `authorization` (both would share the header)
  or when no user has a password. Covered by `test/unit/libs/BasicAuth.test.js` and
  `test/integration/security-middleware.test.js` (`/basic`, `/both`).

### Security
- **Dependency advisories.** `express-handlebars` floor raised to `^9.0.4`, which moves it to
  `glob@14` / `minimatch@11` (GHSA-3g3m-2fjr-6pw4, GHSA-g3hv-75wg-m249). The dev-only vite
  override floor goes from `^8.1.4` to `^8.1.6` (GHSA-rq7h-c2jc-7f22, GHSA-9jrq-w75r-8gcw and the
  launch-editor advisories). The lockfile was refreshed to pick up `body-parser@2.4.0`,
  `qs@6.16.1`, `ip-address@10.7.5`, `engine.io@6.6.11` and `brace-expansion@5.0.12`, all of them
  inside the existing caret ranges. Apps on an older lockfile get these fixes by re-resolving
  (`pnpm update`); no `package.json` change is needed for them.
- **`Encrypter` used AES-256-CBC without authentication.** A wrong key or a tampered value
  only threw when the padding came out invalid; about 1 in 256 times `dencrypt` returned
  garbage instead (the intermittent `decrypting with the wrong key throws` test), and CBC
  without a MAC is malleable. AES-256-GCM is **opt-in** in 2.x so projects in production
  change nothing on upgrade:
  - `ENCRYPT_ALGORITHM` unset: `encrypt` keeps writing `ciphertext|iv` with
    `encryption.algorithm` (aes-256-cbc), so a rollback to an older core reads every value.
  - `ENCRYPT_ALGORITHM=aes-256-gcm`: `encrypt` writes `ciphertext|iv|authTag`; a wrong key
    or tampering always throws. New projects (`bin/setup.js`) get it in `.env`.
  - `dencrypt` always reads both formats, so the variable can be turned on or off at any
    time (turn it on only once every instance runs this core).
  - A value that is not a 256-bit GCM cipher is logged (`console.error`) and ignored.
  - With GCM on, the first legacy value decrypted logs a `console.warn` once per process;
    `Encrypter.isLegacy(value)` finds stored values to re-encrypt. GCM becomes the default
    and the CBC fallback is dropped in a future major, once legacy values are gone.
  - The JWT path is not exposed to padding-oracle attacks: `Jwt.decode` and `express-jwt`
    verify the HMAC signature before decrypting.
- **`?fields=` / `?populate=rel:fields` exposed `select: false` paths.** Request field
  selection went straight into Mongoose's `.select()`, and Mongoose returns a
  `select: false` path (e.g. a password hash) when it's named explicitly or prefixed with
  `+` — so `GET /api/users?fields=+password` on any `getAll(req.query)` endpoint (scaffold
  included), or `?populate=author:+password` on an `autopopulate` relation, leaked it.
  New model method `_sanitizeFields(fields)` (scaffold, so every model has it) drops
  `+field` overrides and any `select: false` path (or sub-path); `Paginate.get` and
  `_buildPopulate` run request fields through it — a model without it gets no request
  field selection. Model code keeps `.select('+field')` for the cases that need it
  (login). Covered by `test/integration/hidden-fields.test.js` + unit tests.

### Fixed
- **`startVulkano()` resolved before the app was ready.** It returned as soon as it called the
  project's `app/config/bootstrap.js`, while `app.server.start()` (listen, `app.vite`, the
  after-start callback) was still running, so a caller awaiting it as the readiness signal (e.g.
  the Vulkano Framework test helper `waitForReady()`) could send a request before the server
  listened or before `app.vite` was set (500 in the `vite()` view helper). It now resolves after
  the after-start callback, and rejects if `app.server.start()` throws. Projects that call
  `vulkano()` without awaiting it are unaffected. Covered by `test/integration/startup.test.js`
  (`test/fixtures/startup-probe.js`).
- **A JSON body that failed to parse answered 500 when JWT was enabled.** The JWT error
  handler in `bootstrap/server.js` called a bare `next()` for every error that wasn't an
  `UnauthorizedError`, which dropped the error and resumed the request: the route then ran
  without `res.vsr` (registered after the body parser) and threw
  `res.vsr is not a function`. It now calls `next(err)`, so the error reaches the error
  handler with its own status (400 for `entity.parse.failed`).
- **API clients got the HTML error page.** The error handler only answered JSON to XHR
  requests. It now also answers JSON when the request sends a JSON body or prefers JSON over
  HTML (`Accept`), with no stack in production.
- **A 400 rendered the 500 page in production.** The 4xx check was `> 400`; it's now
  `>= 400`, so a 400 renders `_shared/errors/404.html` like the other 4xx statuses.
- Covered by `test/integration/errors-json.test.js` (default, JWT-secured and production
  fixtures).
- **Scaffold soft delete did nothing on a model with `fillable`.** `delete(id)` called
  `update(id, { active: false })`, and `update` drops every field outside `fillable` —
  `active` included — so `DELETE /api/<resource>/:id` answered 204 and left the record
  active. `delete` now writes `{ active: false, updatedAt }` directly (still 404 for a
  missing record). `fillable` stays an update-only allowlist.
- **Scaffold `create` response included `select: false` paths.** `save()` returns the
  whole document, so `POST` echoed back a password hash. `create` now resolves to a plain
  object (`toObject({ transform: true })`, same shape as `update`/`get<Model>`) without
  hidden paths (new `_stripHidden`). Code that used the resolved value as a Mongoose
  document (`.save()` on it) must re-fetch it.
- Covered by `test/integration/scaffold-fillable.test.js` (Member fixture).
- **`?populate=` ignored on single-record GET.** The generated `get<Model>(id)` called
  `getByField(id)` without props, and the scaffold `get :id` route didn't pass
  `req.query`, so `GET /api/<resource>/:id?populate=x` never populated (lists did).
  Now `get<Model>(id, props)` forwards props and the scaffold route passes `req.query`.
  The `_buildPopulate` allowlist (`autopopulate: true`) still applies. The integration
  fixture's hand-written `get :id` (which hid the bug) was removed.
- **View engine from `config/views.js` was ignored.** `app.js` only read `views.config`
  (the `config/views/config.js` shape), so a flat `config/views.js` with
  `engine: 'handlebars'` silently fell back to Nunjucks — and, since include-all maps the
  file and the `views/` folder to the same key, adding the file also hid the folder's
  `config.js`. `bootstrap/views.js` now reads `app.config.views` in either shape (file
  wins when both exist). Covered by `test/unit/bootstrap/views.test.js`.

### Docs
- README § Built-in Global Libs: `Encrypter` is reversible AES encryption (was described as bcrypt password hashing); `VSError` lists `reject`/`notFound` only (no `badRequest`).

## [2.1.2]

### Fixed
- **fix: 404 in production returned 500.** With `NODE_ENV=production`, any URL without a
  matching route (`/nope`, `/api/nope`, `/nope.css`, ...) answered 500 instead of 404. The
  "ERROR 404" middleware in `bootstrap/server.js` referenced `views.path`, but `views` isn't
  in scope there, so it threw a `ReferenceError` that the error handler turned into the 500
  page. It now uses `vulkano.get('views')`, like the 5xx handler. Covered by
  `test/integration/errors-production.test.js`.

## [2.1.1]

### Fixed
- **`npm test` no longer hard-fails when `TEST_DB_URI` isn't set.** `test/global-setup.js`
  used to `throw` before any test ran if `core/.env.test` had no `TEST_DB_URI` — killing the
  entire run, including the `unit` project, which never touches a database.
  `jest.config.js` now loads `.env.test` and only adds the `integration` project (the one
  that spins up a real MongoDB) when `TEST_DB_URI` is present; otherwise it logs a warning
  and runs `unit` alone.
- **Redis client compat with `@redis/client` v6** (`bootstrap/server.js`, new
  `bootstrap/redisCompat.js`), affecting both `app.redisClient`
  (`app/config/redis.js`) and the Socket.io Redis adapter
  (`app/config/sockets/adapters/redis.js`):
  - **Flat `host`/`port` was silently ignored.** `@redis/client` v6's
    `createClient()` only ever reads `options.socket.host` /
    `options.socket.port` — confirmed by reading the installed
    `@redis/client@6.2.1` source (`RedisClient.parseOptions`,
    `RedisSocket`'s `#createSocketFactory`). A flat `{ host, port }` at the
    config root — which is exactly Vulkano's own documented shape, shipped
    in every `app/config/redis.js` template and in the README — was never
    read, so the client silently fell back to `localhost:6379` no matter
    what the app configured. Both call sites now normalize `host`/`port`
    under `socket` right before `createClient()`; the app-facing config
    shape (`host`/`port`/`password`) is unchanged.
  - **`HELLO` broke every Redis <6.0 server.** `@redis/client` v6 defaults
    to the RESP3 handshake and sends `HELLO` unconditionally
    (`DEFAULT_RESP = 3`, read in `#getHandshakeCommands()`) — Redis added
    `HELLO` in 6.0, so any older server rejects it with
    `ERR unknown command 'HELLO'` and the connection never completes.
    Connecting now auto-retries once with the classic RESP2/AUTH handshake
    (`RESP: 2`) when that specific error is detected, so a project talking
    to Redis <6.0 doesn't need to know about RESP versions or set anything
    itself.
  - The Socket.io Redis adapter's `pubClient`/`subClient` are now connected
    *before* `io.adapter(...)` is wired up (previously connected afterwards,
    unawaited, via a `Promise.all` that is now a no-op) — this also matches
    `@socket.io/redis-adapter`'s own documented connect-then-adapter order.

### Tests
- `test/unit/bootstrap/redisCompat.test.js` (new) — `normalizeRedisOptions`
  (flat → nested `socket`, nested takes precedence, url-based config
  untouched), `isMissingHelloError`, and `connectRedisClient` (normalizes
  + connects, propagates a real connection error without retrying, retries
  exactly once with `RESP: 2` on a missing-`HELLO` error, doesn't loop a
  second time if `RESP: 2` was already set).

## [2.0.0]

**This is the start of the v2.x line, built on Express 5.** Existing Express 4 projects that
aren't ready to upgrade should stay on the `1.x` branch (maintenance fixes only, no new
features from this point on).

### Changed
- **Requires Node.js `>=24`** (was `>=20`).
- **Bumped `mongoose` to `^9.9.5`** (was `^8.12.1`). Mongoose 9 stopped passing a `next` callback
  to `pre` middleware — it now calls hooks with zero arguments and expects a synchronous function
  or one returning a Promise, so Vulkano's own hook convention (every `beforeSave`/`beforeUpdate`/
  `beforeFindOneAndUpdate`/`beforeRemove`/`beforeValidate` written as `(next) => { ...; next(); }`,
  in `database/models.js`'s defaults and in every model that defines its own) would otherwise
  crash with `TypeError: next is not a function` on save/update/validate/remove — verified this
  directly against the installed mongoose@9 before writing the fix. `database/mongodb.js` now
  wraps any such `(next)`-style hook into a Promise-returning function Mongoose 9 accepts, so
  existing models — in this framework and in consuming apps — keep working unchanged; a hook
  already written with zero parameters (already Promise/async-style) passes through untouched.
  Post-hooks (`afterSave(doc, cb)`, etc.) needed no change — confirmed Mongoose 9 still calls
  them with a real callback, unlike pre-hooks. Also switched `database/scaffold.js`'s
  `findOneAndUpdate(..., { new: true })` to the non-deprecated `{ returnDocument: 'after' }` (the
  old option still worked, just logged a deprecation warning on every update).
- Bumped `undici` to `^8.10.2` (was `^7.28.0`) and `vite-plus` to `^0.3.1` (was `^0.3.0`) — no
  code changes needed for either; `libs/ApiClient.js`'s narrow `Agent`/`fetch` usage is
  unaffected by undici 8's breaking changes (HTTP/2-by-default, legacy handler wrapper removal,
  stricter Blob validation — none apply here).
- Migrated from Express 4 to Express 5 (`^5.2.1`), used natively — **no compatibility layer
  restoring old Express 4 API** (`req.param()`, legacy `res.send/json/jsonp` two-argument forms,
  `res.redirect`'s old argument order, `res.redirect('back')`, etc.), and **the query-string
  parser is Express 5's native `'simple'` default**, not forced back to `'extended'` — verified
  `Paginate.serializeQuery()` only reads flat top-level query keys and never a `filter` key, so
  the nested-bracket parser wasn't protecting anything Vulkano's own scaffold relies on. If your
  app's own code calls the old `res.*`/`req.param()` APIs directly, or needs nested query
  objects for something of its own outside Paginate, update/configure it explicitly (see the
  README's "Express 5" section). One Vulkano-owned routing convention DOES carry over as a
  permanent framework default, not app-code compat: the wildcard/optional-param route translator
  (`'/admin*'`, bare `'*'`/`'/*'`, and legacy `':id?'` routes all still work, translated
  internally to path-to-regexp v8 syntax via `bootstrap/routeCompat.js`).

### Added
- `database/scaffold.js`: new `getSubdoc(key, parent, subdoc)` — finds a single subdocument by id
  (404 if the parent or the subdocument doesn't exist), alongside the existing `createSubdoc`/
  `updateSubdoc`/`removeSubdoc`. Verified end-to-end through both a hand-written controller
  (`ItemController`'s `comments`) and, for the first time, a `scaffold: true` controller with
  extra subdoc routes layered on top (`ExampleController`'s new `lines` field) — confirmed live
  via curl: `POST /api/example/:id/lines`, `GET /api/example/:id/lines/:lineId`,
  `PUT /api/example/:id/lines/:lineId`, plus `GET /api/example/:id` showing the parent's `lines`
  array.
- **`ScaffoldController` now supports subdocuments generically**, opt-in via a `subdocs` array
  (`scaffold: 'Product', subdocs: ['reviews']`) — same on/off convention as `allowedMethods`.
  Generates `POST/GET/PUT/DELETE /api/products/:id/:key(/:subId)` wired to
  `createSubdoc`/`getSubdoc`/`updateSubdoc`/`removeSubdoc`; `GET .../:id/:key` with no `subId`
  lists every item under that key. `:key` is restricted to the `subdocs` allowlist — an
  unlisted key (including a real but non-array field) 404s rather than reaching
  `Model.createSubdoc()` and blowing up. `controllers/controllers.js` now extracts `subdocs`
  from the controller definition and passes it through as a third argument. Verified live via
  curl on a bare scaffold controller (`SchoolController` + a new `grades` field) with no
  hand-written subdoc code at all.
- `res.vsr()` now also accepts a function (async or plain) instead of only a Promise —
  `res.vsr(async () => { ... })` — so async/await controllers don't need an explicit
  `try`/`catch`. A thrown error or an awaited rejection inside the function both funnel into
  VSR's existing `.catch()` the same way a rejected Promise does. See README's "Responses"
  section.

### Fixed
- **Guarded against a soft-delete filter bypass**: confirmed (and pinned with a regression
  test) that a `filter` key in the raw request query — e.g. `?filter[active]=false` — can never
  override a model's own hardcoded `filter` default in `Paginate.serializeQuery()`. Verified
  live under both `'simple'` (Express 5 default, where the bracket key doesn't even parse into
  an object) and `'extended'` (where it does parse into an object, but is still never read).
  Documented the safe pattern for custom `getAll(props)` overrides in the README.
- Fixed `database/scaffold.js`'s `update()` and its mirrored pattern in `examples/models/Example.js`
  / `test/fixtures/app/models/Item.js` to use `{ returnDocument: 'after' }` instead of the
  deprecated `{ new: true }` (see Mongoose bump above).

### Tests
- `test/unit/controllers/ScaffoldController.test.js` — new cases for the generic `subdocs`
  feature (on/off, route generation, delegation to each Model.*Subdoc method, 404 on an
  unlisted `:key`).
- `test/integration/scaffold-subdoc.test.js` (new) — `getSubdoc` + the existing subdoc methods
  through a hand-wired `scaffold: true` controller (`ExampleController`'s `lines`).
- `test/integration/scaffold-generic-subdoc.test.js` (new) — the fully generic `subdocs: [...]`
  path end-to-end (`SchoolController`'s `grades`, zero hand-written subdoc code).
- `test/unit/database/mongodb.test.js` — new cases for the Mongoose 9 pre-hook compatibility
  wrapper (zero-arg passthrough, argument-ignoring, async delay respected, `next(err)` rejection,
  `this` preserved). Existing `test/integration/hooks.test.js` (hook firing order) and
  `test/integration/subdoc.test.js` (subdocument CRUD) both re-verified green against Mongoose 9,
  the latter also confirmed live via curl (create → update → verify → remove → confirm gone).
- `test/unit/bootstrap/routeCompat.test.js` (new).
- `test/unit/libs/Paginate.test.js` — new case locking down the filter-bypass guard above.
- `test/integration/vsr.test.js` — new cases for the async-function `res.vsr()` support.
- `test/integration/security-middleware.test.js` (new) — JWT (401/200), rate limiting (429 past
  the fixture's 3/min limit), and session-cookie persistence, run against a new "secured"
  fixture server variant (`TEST_ENABLE_SECURITY=1`, see `test/global-setup.js`) that actually
  enables JWT/rate-limit/cookies/session — previously `enabled: false` everywhere and never
  exercised at runtime. All three additionally confirmed live via curl against a manually
  booted server.

## [1.30.1]

### Fixed
- `database/mongodb.js` — registered `error`/`disconnected` listeners on `mongoose.connection`
  before connecting. Node throws an uncaught exception on an EventEmitter `'error'` event with
  no listener — a MongoDB connection drop after the initial connect (network blip, DB restart)
  was crashing the entire process instead of just failing the queries in flight. Guarded against
  duplicate registration if the loader is invoked more than once in the same process.

### Tests
- `test/unit/database/mongodb.test.js` — listeners registered before connect, no duplicate
  registration on a second call, and emitting `'error'` on the connection no longer throws.

## [1.30.0]

### Added
- `bootstrap/express.js` — default multer `limits.fileSize` of **25MB**. Previously unbounded:
  an upload could buffer to disk in full before `Upload.js`'s own `maxSize` check ever ran,
  a real DoS surface (disk/memory/bandwidth) for any controller receiving uploads without an
  explicit limit. Override via `app/config/express/multer.js` (`limits.fileSize`) — deep-merges,
  doesn't drop the existing `fieldNestingDepth: 5` default.

### Tests
- `test/unit/bootstrap/express.test.js` — default `fileSize`, override, and that
  `fieldNestingDepth` survives a partial `limits` override (deep merge).

### Docs
- `README.md` / `AGENTS.md`: documented the default and the override path.

## [1.29.0]

### Changed — BREAKING (default behavior)
- `Crontab.schedule()` default `timeZone` is now `UTC`, was `America/New_York`. Any job that
  relied on the implicit New York default without passing `timeZone` explicitly now runs on a
  different schedule relative to wall-clock time in that zone — pass `timeZone: 'America/New_York'`
  explicitly to keep the old behavior. A job with an explicit `timeZone` is unaffected.

### Tests
- `test/unit/libs/Crontab.test.js` — default/override timezone, `start: true/false`, manual tick.

### Docs
- `AGENTS.md` / `README.md`: documented the `UTC` default; removed the now-resolved
  `Crontab` timezone known-issue entry.

## [1.28.1]

### Changed (internal, no runtime/public API impact)
- `test/unit/` — added `test/unit/helpers/globals.js`, a shared `setupGlobals()` /
  `setupEncrypter()` / `setupFilter()` bootstrap for unit-testing a core lib in isolation.
  Replaces 4 duplicated, hand-rolled `VSError` stand-in classes across
  `ApiClient.test.js` / `Encrypter.test.js` / `Jwt.test.js` with the real `libs/VSError.js`,
  and a fragile `delete global.app` pattern in `Encrypter.test.js` with restoring the
  baseline via `setupGlobals()`.
- Removed two stale `Known issues / tech debt` entries from `AGENTS.md` (`bluebird` and
  `path`/`fs` as dependencies) — neither is present in the codebase or `package.json` anymore.

## [1.28.0]

### Changed
- `ApiClient` — SSL verification stays enabled (secure) by default, but the default itself can
  now be flipped app-wide via `.env` with `API_CLIENT_REJECT_UNAUTHORIZED=false` (e.g. same-server
  calls to other internal services on self-signed certs). A per-call `rejectUnauthorized` still
  always wins over the env default, in either direction.

### Tests
- Env-driven default, per-call override in both directions, and non-`"false"` values keeping
  verification on.

### Docs
- `AGENTS.md` / `README.md`: documented `API_CLIENT_REJECT_UNAUTHORIZED`; removed the stale
  "SSL disabled by default" known-issue entry and the outdated "Axios wrapper" description.

## [1.27.0]

### Added
- Global `View` lib — `View.render(view, data)` returns a Promise<html>, rendering a view
  outside the normal request/response cycle (email bodies, PDF generation, etc.), without
  the `req.app.render` boilerplate.

### Tests
- Nunjucks and Handlebars coverage for `View.render()`, verifying markup matches `res.render()`
  on the same template.

### Docs
- `AGENTS.md` / `README.md`: documented the `View` global.

## [1.26.0]

### Added
- Controllers support **arbitrary nesting depth** under `app/controllers/` (e.g.
  `api/config/VatTypesController.js` → `/api/config/vat-types/...`), not just one subfolder
  level — ideal for grouping controllers by module/domain. The route loader
  (`controllers/controllers.js`) now walks the folder tree recursively instead of handling
  a single hardcoded nesting level.

### Tests
- `test/integration/nested-modules.test.js` — same controller name (`VatTypesController`) at
  root, one, and two levels of nesting, all 5 CRUD methods, verifying full route isolation.

### Docs
- `AGENTS.md` / `README.md`: documented multi-level controller nesting.
