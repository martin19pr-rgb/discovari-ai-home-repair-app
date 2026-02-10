import { NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { supabase } from '../supabaseClient';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

export interface ApiRequest {
  method?: string;
  headers: Headers;
  user?: any;
  params?: Record<string, string>;
  query?: Record<string, string | string[] | undefined>;
  body?: any;
}

type ApiHandler = (
  req: ApiRequest,
  res: NextApiResponse
) => Promise<void> | void;

interface RouteHandlerConfig {
  GET?: ApiHandler;
  POST?: ApiHandler;
  PUT?: ApiHandler;
  DELETE?: ApiHandler;
  PATCH?: ApiHandler;
}

export function createApiHandler(handlers: RouteHandlerConfig) {
  return async (req: ApiRequest, res: NextApiResponse) => {
    const method = req.method as HttpMethod;
    const handler = handlers[method];

    if (!handler) {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
      // Add user to request if authenticated
      const authHeader = req.headers.get('authorization') || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;
      if (token) {
        const { data: { user }, error } = await supabase.auth.getUser(token);
        if (!error && user) {
          req.user = user;
        }
      }

      await handler(req, res);
    } catch (error) {
      console.error('API Error:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  };
}

export function withErrorHandler(handler: ApiHandler): ApiHandler {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (error) {
      console.error('API Error:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  };
}

export function validateRequiredFields(body: any, fields: string[]): string | null {
  for (const field of fields) {
    if (body[field] === undefined || body[field] === null || body[field] === '') {
      return `Missing required field: ${field}`;
    }
  }
  return null;
}
