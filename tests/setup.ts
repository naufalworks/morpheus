/**
 * Jest setup file for global polyfills
 */

import { TextEncoder, TextDecoder } from 'util';
import { ReadableStream, WritableStream, TransformStream } from 'stream/web';
import { MessageChannel, MessagePort } from 'worker_threads';

// Polyfill TextEncoder/TextDecoder for JSDOM
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as any;

// Polyfill Web Streams API for JSDOM
global.ReadableStream = ReadableStream as any;
global.WritableStream = WritableStream as any;
global.TransformStream = TransformStream as any;

// Polyfill MessageChannel/MessagePort for JSDOM
global.MessageChannel = MessageChannel as any;
global.MessagePort = MessagePort as any;
