import { createApplicationServer } from './applicationServer';
import { environmentConfiguration } from './configuration/environmentConfiguration';
import { prismaDatabaseClient } from './database/prismaDatabaseClient';
import { flushErrorMonitoring, initializeErrorMonitoring, reportUnexpectedError } from './monitoring/errorMonitoring';
import { startBackgroundWorker, stopBackgroundWorker } from './services/backgroundWorker';
import dns from 'dns'

dns.setServers(['1.1.1.1', '8.8.8.8'])
async function startServer() {
  await initializeErrorMonitoring();
  await prismaDatabaseClient.$connect();

  const applicationServer = createApplicationServer();

  const httpServer = applicationServer.listen(environmentConfiguration.serverPortNumber, () => {
    console.log(`SelahTech Academy LMS API listening on port ${environmentConfiguration.serverPortNumber}`);
  });

  startBackgroundWorker();

  const shutDownGracefully = async (receivedSignalName: string) => {
    console.log(`${receivedSignalName} received. Shutting down...`);
    stopBackgroundWorker();
    httpServer.close(async () => {
      await flushErrorMonitoring();
      await prismaDatabaseClient.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutDownGracefully('SIGTERM'));
  process.on('SIGINT', () => shutDownGracefully('SIGINT'));
}

startServer().catch((startupError) => {
  console.error('Failed to start the server:', startupError);
  reportUnexpectedError(startupError, { routePath: 'startup' });
  flushErrorMonitoring().finally(() => process.exit(1));
});
