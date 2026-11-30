// Worker untuk AI di perangkat (WebLLM): model berjalan di sini supaya halaman tetap lancar
import { WebWorkerMLCEngineHandler } from './web-llm.js';
const handler = new WebWorkerMLCEngineHandler();
self.onmessage = msg => handler.onmessage(msg);
