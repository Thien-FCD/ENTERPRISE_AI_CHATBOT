import express from 'express';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const publicDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public');

app.get('/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.use(express.static(publicDirectory));

export default app;
