import express, { NextFunction, Request, Response } from 'express';
import { createAd, getAllAds, getAdById, updateAd, deleteAd } from '../controller/ad.controller.ts';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.ts';
import { successResponse } from '@utils/response.ts';
import z from 'zod';
import validateRequest from '@middleware/validate-request.middleware.ts';
import { ERRORS } from '@utils/error.ts';
import { errorHandler } from '@middleware/error.middleware.ts';

const router = express.Router();

const SCHEMA = {
    CREATE_AD: z.object({
        type: z.string(),
        image_url: z.string(),
        title: z.string(),
        link_url: z.string(),
        description: z.string(),
    }),
    UPDATE_AD: z.object({
        id: z.number(),
        type: z.string().optional(),
        image_url: z.string().optional(),
        title: z.string().optional(),
        link_url: z.string().optional(),
        description: z.string().optional(),
    }),
};


router.get('/', 
    async function (req: Request, res: Response, next: NextFunction) {
        const result = await getAllAds();
        result.match(
            (data) => res.json(successResponse(data, 'Advertisements retrieved successfully')),
            (error) => next(error)
        );
    }
);

router.get('/:id', 
    async function (req: Request, res: Response, next: NextFunction) {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return next(ERRORS.INVALID_PARAMS);
        }
        const result = await getAdById(id);
        result.match(
            (data) => res.json(successResponse(data, 'Advertisement retrieved successfully')),
            (error) => next(error)
        );
    }
);

// Admin-only endpoints - use both authenticate (to decode token) and requireAdmin (to check admin role)
router.post('/', 
    authenticate, 
    requireAdmin,
    validateRequest({ body: SCHEMA.CREATE_AD }),
    async (req: Request, res: Response, next: NextFunction) => {
    const body: z.infer<typeof SCHEMA.CREATE_AD> = req.body;
    const result = await createAd(body.type, body.image_url, body.title, body.link_url, body.description);
    result.match(
        (data) => res.json(successResponse(data, 'Advertisement created successfully')),
        (error) => next(error)
    );
});


router.put('/:id', 
    authenticate, 
    requireAdmin, 
    validateRequest({ body: SCHEMA.UPDATE_AD }),
    async (req: Request, res: Response, next: NextFunction) => {
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
            return next(ERRORS.INVALID_PARAMS);
        }
        const body: z.infer<typeof SCHEMA.UPDATE_AD> = req.body;
        const result = await updateAd(id, body.type, body.image_url, body.title, body.link_url, body.description);
        result.match(
            (data) => res.json(successResponse(data, 'Advertisement updated successfully')),
            (error) => next(error)
        );
    }
);


router.delete('/:id', 
    authenticate, 
    requireAdmin, 
    async (req: Request, res: Response, next: NextFunction) => {
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
            return next(ERRORS.INVALID_PARAMS);
        }
        const result = await deleteAd(id);
        result.match(
            (data) => res.json(successResponse(data, 'Advertisement deleted successfully')),
            (error) => next(error)
        );
    }
);

router.use(errorHandler);

export default router;