import pino from 'pino';
import { config } from '../config.js';

const options =
  config.NODE_ENV === 'development'
    ? { transport: { target: 'pino-pretty', options: { colorize: true } } }
    : {};

export const logger = pino(options);
