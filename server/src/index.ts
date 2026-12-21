import cors from 'cors';
import express from 'express';
import { arcadeRouter } from './routes/arcade.js';
import { briefingRouter } from './routes/briefing.js';
import { dimensionsRouter } from './routes/dimensions.js';
import { eventsRouter } from './routes/events.js';
import { exploreRouter } from './routes/explore.js';
import { knowledgeRouter } from './routes/knowledge.js';
import { newsRouter } from './routes/news.js';
import { radioRouter } from './routes/radio.js';
import { spaceRouter } from './routes/space.js';
import { voiceRouter } from './routes/voice.js';
import { weatherRouter } from './routes/weather.js';
import { yourWorldRouter } from './routes/yourWorld.js';

const app = express();
const PORT = Number(process.env.PORT ?? 4001);

app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    service: 'EARTH//LIVE API Gateway',
    status: 'ok',
    modules: [
      'geoCatalog',
      'newsIngestion',
      'eventClustering',
      'economyService',
      'spaceAviation',
      'historyTravelExplore',
      'earthLiveArcade',
      'dimensionsEngine',
      'worldKnowledgeStudio',
      'radio',
      'weather',
      'events',
    ],
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/news', newsRouter);
app.use('/api/radio', radioRouter);
app.use('/api/weather', weatherRouter);
app.use('/api/events', eventsRouter);
app.use('/api/briefing', briefingRouter);
app.use('/api/space', spaceRouter);
app.use('/api/explore', exploreRouter);
app.use('/api/arcade', arcadeRouter);
app.use('/api/voice', voiceRouter);
app.use('/api/yourworld', yourWorldRouter);
app.use('/api/dimensions', dimensionsRouter);
app.use('/api/knowledge', knowledgeRouter);

app.listen(PORT, () => {
  console.log(`EARTH//LIVE API running on http://localhost:${PORT}`);
});
