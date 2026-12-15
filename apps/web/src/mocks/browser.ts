import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';
import { loadDb, saveDb } from './persist';

loadDb();

export const worker = setupWorker(...handlers);

// Handlers change the data in place. Save after each request so a reload keeps it.
worker.events.on('request:end', saveDb);
