import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import path from 'node:path';
import { HeaderMap, type ApolloServer } from '@apollo/server';
import type { Context } from './context.js';
import { COVER_TYPES, COVERS_DIR } from './covers.js';

const MAX_BODY_BYTES = 4_000_000;
const COVER_PREFIX = '/covers/';

class PayloadTooLargeError extends Error {}

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    request.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new PayloadTooLargeError());
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    request.on('error', reject);
  });
}

function setCors(response: ServerResponse): void {
  response.setHeader('access-control-allow-origin', '*');
  response.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');
  response.setHeader(
    'access-control-allow-headers',
    'content-type, authorization, apollo-require-preflight',
  );
}

async function serveCover(
  request: IncomingMessage,
  response: ServerResponse,
  name: string,
  dir: string,
): Promise<void> {
  const file = decodeURIComponent(name);
  const type = COVER_TYPES[path.extname(file).toLowerCase()];
  if (!type || file !== path.basename(file)) {
    response.writeHead(404).end();
    return;
  }
  const fullPath = path.join(dir, file);
  try {
    const info = await stat(fullPath);
    if (!info.isFile()) {
      throw new Error('not a file');
    }
    response.writeHead(200, {
      'content-type': type,
      'content-length': info.size,
      'cache-control': 'public, max-age=86400',
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    createReadStream(fullPath).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
}

export function createHttpServer(
  apollo: ApolloServer<Context>,
  context: (authorization: string | undefined) => Promise<Context>,
  coversDir = COVERS_DIR,
): Server {
  return createServer(async (request, response) => {
    try {
      setCors(response);
      if (request.method === 'OPTIONS') {
        response.writeHead(204).end();
        return;
      }
      const url = new URL(request.url ?? '/', 'http://localhost');
      if (
        url.pathname.startsWith(COVER_PREFIX) &&
        (request.method === 'GET' || request.method === 'HEAD')
      ) {
        await serveCover(request, response, url.pathname.slice(COVER_PREFIX.length), coversDir);
        return;
      }
      const headers = new HeaderMap();
      for (const [key, value] of Object.entries(request.headers)) {
        if (value !== undefined) {
          headers.set(key, Array.isArray(value) ? value.join(', ') : value);
        }
      }
      const raw = request.method === 'POST' ? await readBody(request) : '';
      let body: unknown = {};
      if (raw && headers.get('content-type')?.includes('application/json')) {
        try {
          body = JSON.parse(raw);
        } catch {
          response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
          response.end('Некоректний JSON у тілі запиту');
          return;
        }
      }
      const result = await apollo.executeHTTPGraphQLRequest({
        httpGraphQLRequest: {
          method: (request.method ?? 'GET').toUpperCase(),
          headers,
          search: url.search,
          body,
        },
        context: () => context(request.headers.authorization),
      });
      for (const [key, value] of result.headers) {
        response.setHeader(key, value);
      }
      response.statusCode = result.status ?? 200;
      if (result.body.kind === 'complete') {
        response.end(result.body.string);
        return;
      }
      for await (const chunk of result.body.asyncIterator) {
        response.write(chunk);
      }
      response.end();
    } catch (error) {
      if (!response.headersSent) {
        response.writeHead(error instanceof PayloadTooLargeError ? 413 : 500);
      }
      response.end();
    }
  });
}
