import { NextFunction, Router, Request, Response } from 'express';
import { successResponse } from '@utils/response.ts';
import { getTrendingTags } from '@controller/tag.controller';
import { cacheMiddleware } from '@middleware/cache.middleware';

const tagRouter = Router();  


tagRouter.get('/trending',
    cacheMiddleware(2100),
    async (req: Request, res: Response, next: NextFunction) => {
        const result = await getTrendingTags();
        result.match(
            (data) => res.json(successResponse(data, 'Trending tags fetched successfully')),
            (error) => next(error)
        );
    })

export default tagRouter;
