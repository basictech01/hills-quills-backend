import { NextFunction, Router, Request, Response } from 'express';
import z from 'zod';

import { authenticate, requireAdmin } from '../middleware/auth.middleware.ts';
import validateRequest from '@middleware/validate-request.middleware.ts';
import { successResponse } from '@utils/response.ts';
import {
    createWebStory,
    deleteWebStory,
    getAllStories,
    getApprovedGarhwalStories,
    getPublicWebStory,
    getSlidesByWebStoryId,
    getTagsForWebStory,
    updateStoryStatus,
    getApprovedKumaonStories,
    updateWebStory,
    deleteWebStorySlides,
    addWebStorySlides,
    updateWebStorySlide,
} from '@controller/web-story.controller.ts';
import { Status } from '../types/status.ts';
import { Region } from '../types/region.ts';
import { Category } from '../types/category.ts';
import { errorHandler } from '@middleware/error.middleware.ts';
import { ERRORS } from '@utils/error.ts';

const webStoryRouter = Router();

const SCHEMA = {
    GET_ALL_WEB_STORIES: z.object({
        cursor: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).default(10),
    }),
    GET_PAGINATED_WEB_STORIES: z.object({
        cursor: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).default(10),
    }),
    CREATE_WEB_STORY: z.object({
        authorId: z.number(),
        title: z.string().min(1).max(500),
        cover_image_url: z.url(),
        status: z.enum(Status).default(Status.Draft),
        tags: z.array(z.string()),
        region: z.enum(Region),
        category: z.enum(Category),
        slides: z
            .array(
                z.object({
                    image_url: z.string().url(),
                    caption: z.string().max(500),
                    slide_order: z.number().min(1),
                    duration: z.number().min(1).default(5),
                })
            )
            .min(1),
    }),
    UPDATE_WEB_STORY: z.object({
        authorId: z.number().optional(),
        title: z.string().min(1).max(500).optional(),
        cover_image_url: z.url().optional(),
        status: z.enum(Status).optional(),
        tags: z.array(z.string()).optional(),
        region: z.enum(Region).optional(),
        category: z.enum(Category).optional(),
    }),
    UPDATE_WEB_STORY_SLIDE: z.object({
        image_url: z.string().url().optional(),
        caption: z.string().max(500).optional(),
        slide_order: z.number().min(1).optional(),
        duration: z.number().min(1).default(5).optional(),
    }),
    UPDATE_WEB_STORY_STATUS: z.object({
        status: z.enum(Status),
        rejection_reason: z.string().optional(),
    }),
    DELETE_WEB_STORY_SLIDES: z.object({
        slide_ids: z.array(z.number()),
    }),
    ADD_WEB_STORY_SLIDES: z.object({
        slides: z.array(z.object({
            image_url: z.string().url(),
            caption: z.string().max(500),
            slide_order: z.number().min(1),
            duration: z.number().min(1).default(5),
        })),
    }),
};

// ***********************************
// *************** GET ***************
// ***********************************

webStoryRouter.get(
    '/all',
    authenticate,
    requireAdmin,
    validateRequest({
        query: SCHEMA.GET_ALL_WEB_STORIES,
    }),
    async function (req: Request, res: Response, next: NextFunction) {
        const query = SCHEMA.GET_ALL_WEB_STORIES.parse(req.query);
        const result = await getAllStories(query.cursor, query.limit);
        result.match(
            (data) => res.json(successResponse(data, 'Articles fetched successfully')),
            (error) => next(error)
        );
    }
);

webStoryRouter.get(
    '/approved/latest',
    validateRequest({
        query: SCHEMA.GET_PAGINATED_WEB_STORIES,
    }),
    async function (req: Request, res: Response, next: NextFunction) {
        const query = SCHEMA.GET_PAGINATED_WEB_STORIES.parse(req.query);
        const result = await getAllStories(query.cursor, query.limit);
        result.match(
            (data) => res.json(successResponse(data, 'Articles fetched successfully')),
            (error) => next(error)
        );
    }
);

webStoryRouter.get(
    '/approved/garhwal',
    validateRequest({
        query: SCHEMA.GET_PAGINATED_WEB_STORIES,
    }),
    async function (req: Request, res: Response, next: NextFunction) {
        const query = SCHEMA.GET_PAGINATED_WEB_STORIES.parse(req.query);
        const result = await getApprovedGarhwalStories(query.cursor, query.limit);
        result.match(
            (data) => res.json(successResponse(data, 'Web stories fetched successfully')),
            (error) => next(error)
        );
    }
);

webStoryRouter.get(
    '/approved/kumaon',
    validateRequest({
        query: SCHEMA.GET_PAGINATED_WEB_STORIES,
    }),
    async function (req: Request, res: Response, next: NextFunction) {
        const query = SCHEMA.GET_PAGINATED_WEB_STORIES.parse(req.query);
        const result = await getApprovedKumaonStories(query.cursor, query.limit);
        result.match(
            (data) => res.json(successResponse(data, 'Web stories fetched successfully')),
            (error) => next(error)
        );
    }
);

webStoryRouter.get(
    '/tags/:id',
    authenticate,
    requireAdmin,
    async function (req: Request, res: Response, next: NextFunction) {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return next(ERRORS.INVALID_PARAMS);
        }
        const result = await getTagsForWebStory(id);
        result.match(
            (data) => res.json(successResponse(data, 'Tags fetched successfully')),
            (error) => next(error)
        );
    }
);

webStoryRouter.get('/slides/:id', async function (req: Request, res: Response, next: NextFunction) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return next(ERRORS.INVALID_PARAMS);
    }
    const result = await getSlidesByWebStoryId(id);
    result.match(
        (data) => res.json(successResponse(data, 'Slides fetched successfully')),
        (error) => next(error)
    );
});

webStoryRouter.get('/:id', async function (req: Request, res: Response, next: NextFunction) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return next(ERRORS.INVALID_PARAMS);
    }
    const result = await getPublicWebStory(id);
    result.match(
        (data) => res.json(successResponse(data, 'Slides fetched successfully')),
        (error) => next(error)
    );
});

// ***********************************
// *************** POST **************
// ***********************************

webStoryRouter.post(
    '/',
    authenticate,
    validateRequest({
        body: SCHEMA.CREATE_WEB_STORY,
    }),
    async function (req: Request, res: Response, next: NextFunction) {
        const body = SCHEMA.CREATE_WEB_STORY.parse(req.body);
        const result = await createWebStory(
            body.authorId,
            body.title,
            body.cover_image_url,
            body.status,
            body.region,
            body.category,
            body.slides,
            body.tags
        );
        result.match(
            (data) => res.status(201).json(successResponse(data, 'Web story created successfully')),
            (error) => next(error)
        );
    }
);

webStoryRouter.post(
    '/:id/delete_slides',
    authenticate,
    validateRequest({
        body: SCHEMA.DELETE_WEB_STORY_SLIDES,
    }),
    async function (req: Request, res: Response, next: NextFunction) {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return next(ERRORS.INVALID_PARAMS);
        }
        const body = SCHEMA.DELETE_WEB_STORY_SLIDES.parse(req.body);
        const result = await deleteWebStorySlides(id, body.slide_ids);
        result.match(
            (data) => res.json(successResponse(data, 'Slides deleted successfully')),
            (error) => next(error)
        );
    }
);

webStoryRouter.post(
    '/:id/add_slides',
    authenticate,
    validateRequest({
        body: SCHEMA.ADD_WEB_STORY_SLIDES,
    }),
    async function (req: Request, res: Response, next: NextFunction) {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return next(ERRORS.INVALID_PARAMS);
        }
        const body = SCHEMA.ADD_WEB_STORY_SLIDES.parse(req.body);
        const result = await addWebStorySlides(id, body.slides);
        result.match(
            (data) => res.json(successResponse(data, 'Slides added successfully')),
            (error) => next(error)
        );
    }
);


// ***********************************
// *************** PUT ***************
// ***********************************

webStoryRouter.put(
    '/:id/status',
    authenticate,
    validateRequest({
        body: SCHEMA.UPDATE_WEB_STORY_STATUS,
    }),
    async function (req: Request, res: Response, next: NextFunction) {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return next(ERRORS.INVALID_PARAMS);
        }

        const body = SCHEMA.UPDATE_WEB_STORY_STATUS.parse(req.body);
        const result = await updateStoryStatus(id, body.status, body.rejection_reason);
        result.match(
            (data) => res.json(successResponse(data, 'Article status updated successfully')),
            (error) => next(error)
        );
    }
);

webStoryRouter.put(
    '/:id',
    authenticate,
    validateRequest({
        body: SCHEMA.UPDATE_WEB_STORY,
    }),
    async function (req: Request, res: Response, next: NextFunction) {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return next(ERRORS.INVALID_PARAMS);
        }
        const authorId = Number(req.user!.id);
        const isAdmin = req.user!.is_admin;
        const body = SCHEMA.UPDATE_WEB_STORY.parse(req.body);
        const result = await updateWebStory(id, authorId, isAdmin, body.title, body.cover_image_url, body.status, body.tags, body.region, body.category);
        result.match(
            (data) => res.json(successResponse(data, 'Web story updated successfully')),
            (error) => next(error)
        );
    }
);

webStoryRouter.put(
    '/slides/:id',
    authenticate,
    validateRequest({
        body: SCHEMA.UPDATE_WEB_STORY_SLIDE,
    }),
    async function (req: Request, res: Response, next: NextFunction) {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return next(ERRORS.INVALID_PARAMS);
        }
        const authorId = Number(req.user!.id);
        const isAdmin = req.user!.is_admin;
        const body = SCHEMA.UPDATE_WEB_STORY_SLIDE.parse(req.body);
        const result = await updateWebStorySlide(id, authorId, isAdmin, body.image_url, body.caption, body.slide_order, body.duration);
        result.match(
            (data) => res.json(successResponse(data, 'Web story updated successfully')),
            (error) => next(error)
        );
    }
);

// ***********************************
// *************** DELETE ************
// ***********************************

webStoryRouter.delete(
    '/:id',
    authenticate,
    requireAdmin,
    async function (req: Request, res: Response, next: NextFunction) {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return next(ERRORS.INVALID_PARAMS);
        }
        const result = await deleteWebStory(id);
        result.match(
            (data) => res.json(successResponse(data, 'Article deleted successfully')),
            (error) => next(error)
        );
    }
);

webStoryRouter.use(errorHandler);
export default webStoryRouter;
