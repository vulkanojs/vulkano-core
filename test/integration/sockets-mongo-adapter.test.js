/**
 * Sockets with @socket.io/mongo-adapter (multi-node) integration tests
 * Two fixture servers (global-setup: "mongo-a" / "mongo-b") share the
 * adapter collection on the test database. An io.emit() on one node must
 * reach clients connected to the other one.
 */

const path = require('node:path');
const { io } = require('socket.io-client');

require('dotenv').config({ path: path.join(__dirname, '../../.env.test'), quiet: !process.env.DOTENV_VERBOSE });

const NODE_A_URL = process.env.TEST_SERVER_MONGO_A_URL;
const NODE_B_URL = process.env.TEST_SERVER_MONGO_B_URL;

async function getToken(baseUrl) {
  const res = await fetch(`${baseUrl}/test/sockettoken`);
  const { data } = await res.json();
  return data.token;
}

async function connect(baseUrl) {
  const token = await getToken(baseUrl);
  const socket = io(baseUrl, {
    auth: { token },
    transports: ['websocket'],
    reconnection: false,
    forceNew: true
  });

  await new Promise((resolve, reject) => {
    socket.on('connect', resolve);
    socket.on('connect_error', reject);
  });

  return socket;
}

function waitForEvent(socket, event, timeout = 10000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`"${event}" not received in ${timeout}ms`)), timeout);
    socket.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

describe('Sockets (mongodb adapter, two nodes)', () => {

  let openSockets = [];

  afterEach(() => {
    openSockets.forEach((socket) => socket.disconnect());
    openSockets = [];
  });

  it('delivers an io.emit() from node A to a client on node B', async () => {
    const clientA = await connect(NODE_A_URL);
    const clientB = await connect(NODE_B_URL);
    openSockets.push(clientA, clientB);

    const received = waitForEvent(clientB, 'broadcast');
    const ack = await new Promise((resolve) => {
      clientA.emit('broadcast', { message: 'from A' }, resolve);
    });

    expect(ack).toEqual({ ok: true });
    await expect(received).resolves.toEqual({ message: 'from A' });
  });

  it('delivers an io.emit() from node B to a client on node A', async () => {
    const clientA = await connect(NODE_A_URL);
    const clientB = await connect(NODE_B_URL);
    openSockets.push(clientA, clientB);

    const received = waitForEvent(clientA, 'broadcast');
    clientB.emit('broadcast', { message: 'from B' }, () => {});

    await expect(received).resolves.toEqual({ message: 'from B' });
  });

});
