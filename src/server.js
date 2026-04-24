import Fastify from 'fastify';
import { config } from './config.js';
import { healthRoutes } from './routes/health.js';

const fastify = Fastify({
  logger:
    config.NODE_ENV === 'development'
      ? { transport: { target: 'pino-pretty', options: { colorize: true } } }
      : true,
});

fastify.register(healthRoutes);

const start = async () => {
  try {
    await fastify.listen({ port: config.PORT, host: config.HOST });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
