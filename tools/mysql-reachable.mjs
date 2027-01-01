import { connect } from 'node:net';

const host = process.env.DB_HOST || '127.0.0.1';
const port = Number(process.env.DB_PORT || 3306);
const socket = connect({ host, port, timeout: 1500 });
const finish = (code) => {
  socket.destroy();
  process.exit(code);
};
socket.on('connect', () => finish(0));
socket.on('timeout', () => finish(1));
socket.on('error', () => finish(1));
