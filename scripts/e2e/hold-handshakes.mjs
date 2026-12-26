// Loaded into the preview server's process before Astro. It leaves a websocket handshake unanswered.
//
// The site opens no websocket, but Cypress's own page does, to its own server, through its proxy. On
// Linux, WebKit sends that handshake in a form the proxy does not know for its own and passes on to
// the site. Astro's preview answers 404, WebKit drops the connection, and Cypress ends the run with
// `read ECONNRESET`: the ending that cypress-io/cypress#26847 reports, which names no cause. This
// one was found by trial here. A handshake left unanswered is dropped by nobody.
import http from 'node:http';

const listen = http.Server.prototype.listen;
http.Server.prototype.listen = function (...args) {
  this.on('upgrade', (_request, socket) => {
    socket.on('error', () => {});
  });
  return listen.apply(this, args);
};
