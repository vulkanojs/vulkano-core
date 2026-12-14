module.exports = {

  // Echoes the received body back to the caller and exposes the
  // authenticated user set by the socket auth middleware.
  echo({ socket, body }, callback) {
    callback({
      echo: body,
      userId: (socket.request.user || {})._id || null
    });
  },

  // Emits the body to every connected client through io — with a
  // multi-node adapter (mongodb/redis) it must reach clients on other nodes.
  broadcast({ body }, callback) {
    global.io.emit('broadcast', body);
    callback({ ok: true });
  }

};
