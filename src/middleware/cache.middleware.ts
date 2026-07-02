import { Request, Response, NextFunction } from "express";
import NodeCache from "node-cache";

const cache = new NodeCache({ stdTTL:  3600}); // Default 1 hour TTL

// Simple cache middleware to cache responses for 5 minutes
interface CachedResponse extends Response {
    sendResponse?: Response["json"];
}
export function cacheMiddleware(ttlSeconds: number = 300) {
  return (req: Request, res: CachedResponse, next: NextFunction): void => {
    const key = req.originalUrl; // Cache key per URL
    const invalidate = req.headers["cache-invalidate"];

    if (invalidate) {
      cache.del(key);
      return next();
    }

    const cachedResponse = cache.get(key);
    if (cachedResponse) {
      res.json(cachedResponse);
      return;
    }

    // Override res.json to store response in cache
    res.sendResponse = res.json.bind(res);
    res.json = (body: any) => {
      cache.set(key, body, ttlSeconds);
      return res.sendResponse!(body);
    };
    next();
  };
}