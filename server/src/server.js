import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { loadFaceModels } from './services/face.service.js';

const start = async () => {
  await connectDB();
  await loadFaceModels();
  console.log('Face recognition models loaded');

  app.listen(env.port, () => {
    console.log(`API running on http://localhost:${env.port}/api/v1`);
    console.log(`Swagger docs at http://localhost:${env.port}/api/docs`);
  });
};

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
