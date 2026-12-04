import { config } from './config/env.js';
import app from './app.js';
import { seedSystemAdmin } from './services/systemAdmin.js';

async function startServer() {
  await seedSystemAdmin();
  console.log(`[Authentication] System administrator ready: ${config.systemAdminEmail}`);

  const server = app.listen(config.port, () => {
  console.log(`=======================================================`);
  console.log(`🚀 AcadeMe Operating System Core Active`);
  console.log(`🌐 Server Port: ${config.port}`);
  console.log(`📡 Meta WhatsApp Webhook: /api/v1/admissions/whatsapp-webhook`);
  console.log(`💳 Razorpay Route Fee Split: /api/v1/finance/process-fee-split`);
  console.log(`🤖 Autonomous Agent Matrix: /api/v1/agents/matrix`);
  console.log(`=======================================================`);
  });

  return server;
}

startServer().catch((error) => {
  console.error('AcadeMe could not start:', error);
  process.exitCode = 1;
});

export default app;
