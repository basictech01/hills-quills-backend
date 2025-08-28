import { NextFunction, Router, Request, Response } from 'express';
import {
  getArticles,
  getPendingArticles,
  getApprovedArticles,
  searchApprovedArticles,
  getApprovedArticlesByCategory,
  getApprovedArticlesByRegion,
  getApprovedArticleById,
  createArticle,
  approveArticle,
  rejectArticle,
  deleteArticle,
  updateArticle
} from '../controller/article.controller.ts';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.ts';
import z from 'zod';
import validateRequest from '@middleware/validate-request.middleware.ts';
import { successResponse } from '@utils/response.ts';
import { ERRORS } from '@utils/error.ts';
import { errorHandler } from '@middleware/error.middleware.ts';


const articleRouter = Router();

const SCHEMA = {
  GET_PUBLISHED_ARTICLES: z.object({
    cursor: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).default(10),
  }),
  GET_SEARCH_ARTICLES: z.object({
    cursor: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).default(10),
    search: z.string(),
  }),
  GET_APPROVED_ARTICLES_BY_CATEGORY: z.object({
    cursor: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).default(10),
  }),
  GET_APPROVED_ARTICLES_BY_REGION: z.object({
    cursor: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).default(10),
  }),
  GET_PENDING_ARTICLES: z.object({
    cursor: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).default(10),
  }),
  CREATE_ARTICLE: z.object({
    authorId: z.number(),
    title: z.string(),
    description: z.string(),
    content: z.string(),
    category: z.string(),
    region: z.string(),
    image: z.string(),
  }),
  REJECT_ARTICLE: z.object({
    rejection_reason: z.string().optional(),
  }),
  UPDATE_ARTICLE: z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    content: z.string().optional(),
    category: z.string().optional(),
    region: z.string().optional(),
    image: z.string().optional(),
  }),
}

articleRouter.get('/',
  validateRequest({
    query: SCHEMA.GET_PUBLISHED_ARTICLES,
  }),
  async function (req: Request, res: Response, next: NextFunction) {

    const query = SCHEMA.GET_PUBLISHED_ARTICLES.parse(req.query);
    const result = await getApprovedArticles(query.cursor, query.limit)
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)
    );
});

articleRouter.get('/search',
  validateRequest({
    query: SCHEMA.GET_SEARCH_ARTICLES,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const query = SCHEMA.GET_SEARCH_ARTICLES.parse(req.query);
    const result = await searchApprovedArticles(query.cursor, query.limit, query.search)
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)
    );
  }
)

articleRouter.get('/category/:category', 
  validateRequest({
    query: SCHEMA.GET_APPROVED_ARTICLES_BY_CATEGORY,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const category = req.params.category;
    const query = SCHEMA.GET_APPROVED_ARTICLES_BY_CATEGORY.parse(req.query);
    const result = await getApprovedArticlesByCategory(category, query.cursor, query.limit)
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)
    );
  }
);

// Region-specific routes
articleRouter.get('/region/:region', 
  validateRequest({
    query: SCHEMA.GET_APPROVED_ARTICLES_BY_REGION,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const region = req.params.region;
    const query = SCHEMA.GET_APPROVED_ARTICLES_BY_REGION.parse(req.query);
    const result = await getApprovedArticlesByRegion(region, query.cursor, query.limit)
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)
    );
  }
);


// Single article route (with view count increment)
articleRouter.get('/articles/:id', 
  async function (req: Request, res: Response, next: NextFunction) {
    const id = Number(req.params.id);
    if(!Number.isInteger(id) || id <= 0) {
      return next(ERRORS.INVALID_PARAMS);
    }
    const result = await getApprovedArticleById(id);
    result.match(
      (data) => res.json(successResponse(data, 'Article fetched successfully')),
      (error) => next(error)
    );
  } 
);

articleRouter.get('/all',
  authenticate,
  requireAdmin,
  validateRequest({
    query: SCHEMA.GET_PUBLISHED_ARTICLES,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const query = SCHEMA.GET_PUBLISHED_ARTICLES.parse(req.query);
    const result = await getArticles(query.cursor, query.limit);
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)
    );
  }
);

articleRouter.get('/pending', authenticate, requireAdmin, 
  validateRequest({
    query: SCHEMA.GET_PENDING_ARTICLES,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const query = SCHEMA.GET_PENDING_ARTICLES.parse(req.query);
    const result = await getPendingArticles(query.cursor, query.limit); 
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)
    );
  }
);


articleRouter.post('/', 
  authenticate,
  validateRequest({
    body: SCHEMA.CREATE_ARTICLE,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const body = SCHEMA.CREATE_ARTICLE.parse(req.body);
    const result = await createArticle(body.authorId, body.title, body.description, body.content, body.category, body.region, body.image);
    result.match(
      (data) => res.json(successResponse(data, 'Article created successfully')),
      (error) => next(error)
    );  
  }
);

articleRouter.post('/:id/approve', 
  authenticate, requireAdmin,
  async function (req: Request, res: Response, next: NextFunction) {
    const id = Number(req.params.id);
    if(!Number.isInteger(id) || id <= 0) {
      return next(ERRORS.INVALID_PARAMS);
    }
    const result = await approveArticle(id);
    result.match(
      (data) => res.json(successResponse(data, 'Article approved successfully')),
      (error) => next(error)
    );
  }
);

articleRouter.post('/:id/reject', 
  validateRequest({
    body: SCHEMA.REJECT_ARTICLE,
  }),
  authenticate,
  requireAdmin,
  async function (req: Request, res: Response, next: NextFunction) {
    const id = Number(req.params.id);
    if(!Number.isInteger(id) || id <= 0) {
      return next(ERRORS.INVALID_PARAMS);
    }
    const body = SCHEMA.REJECT_ARTICLE.parse(req.body);

    const result = await rejectArticle(id, body.rejection_reason);
    result.match(
      (data) => res.json(successResponse(data, 'Article rejected successfully')),
      (error) => next(error)
    );
  }
)

articleRouter.put('/:id',
  authenticate,
  validateRequest({
    body: SCHEMA.UPDATE_ARTICLE,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const id = Number(req.params.id);
    if(!Number.isInteger(id) || id <= 0) {
      return next(ERRORS.INVALID_PARAMS);
    }
    const authorId = Number(req.user!.id);
  
    const body = SCHEMA.UPDATE_ARTICLE.parse(req.body);
    const result = await updateArticle(id, authorId, body.title, body.description, body.content, body.category, body.region, body.image);
    result.match(
      (data) => res.json(successResponse(data, 'Article updated successfully')),
      (error) => next(error)
    );
  }
)


articleRouter.delete('/:id', 
  authenticate,
  requireAdmin,
  async function (req: Request, res: Response, next: NextFunction) {
    const id = Number(req.params.id);
    if(!Number.isInteger(id) || id <= 0) {
      return next(ERRORS.INVALID_PARAMS);
    }
    const result = await deleteArticle(id);
    result.match(
      (data) => res.json(successResponse(data, 'Article deleted successfully')),
      (error) => next(error)
    )
  }
);

articleRouter.use(errorHandler);


export default articleRouter;