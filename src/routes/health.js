export async function healthRoutes(fastify) {
  fastify.get('/health', async () => ({
    status: 'ok',
    service: 'docuchat',
    timestamp: new Date().toISOString(),
  }));
}
