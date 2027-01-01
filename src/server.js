import app from './app.js';

const host = process.env.HOST || '127.0.0.1';
const port = Number.parseInt(process.env.PORT || '8000', 10);

app.listen(port, host, () => {
  console.log(`Server listening on http://${host}:${port}`);
});
