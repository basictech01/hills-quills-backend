import { NextFunction, Router, Request, Response } from 'express';
import z from 'zod';

import {
  getArticles,
  getPendingArticles,
  searchApprovedArticles,
  getApprovedArticlesByCategory,
  getApprovedArticlesByRegion,
  getApprovedArticleById,
  createArticle,
  approveArticle,
  rejectArticle,
  deleteArticle,
  updateArticle,
  updateArticleStatus,
  getTagsForArticle,
  getArticleByID,
  getLatestApprovedArticles,
  getApprovedTopArticles,
  getApprovedForEachRegion,
  getApprovedArticlesByTag,
  getApprovedGarhwalArticles,
  getApprovedKumaonArticles
} from '../controller/article.controller.ts';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.ts';
import validateRequest from '@middleware/validate-request.middleware.ts';
import { successResponse } from '@utils/response.ts';
import { ERRORS } from '@utils/error.ts';
import { errorHandler } from '@middleware/error.middleware.ts';
import { Status } from '../types/status.ts';
import { Region } from '../types/region.ts';
import { cacheMiddleware } from '@middleware/cache.middleware.ts';


const articleRouter = Router();

const SCHEMA = {
  GET_PUBLISHED_ARTICLES: z.object({
    cursor: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).default(10),
  }),
  GET_PAGINATED_ARTICLES: z.object({
    cursor: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).default(10),
  }),
  GET_SEARCH_ARTICLES: z.object({
    cursor: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).default(10),
    search: z.string(),
  }),
  CREATE_ARTICLE: z.object({
    authorId: z.number(),
    title: z.string(),
    content: z.string(),
    category: z.string(),
    region: z.enum(Region),
    image: z.string(),
    tags: z.array(z.string()),
    status: z.string().default('draft')
  }),
  UPDATE_ARTICLE_STATUS: z.object({
    status: z.enum(Status),
    rejection_reason: z.string().optional()
  }),
  REJECT_ARTICLE: z.object({
    rejection_reason: z.string().optional(),
  }),
  UPDATE_ARTICLE: z.object({
    title: z.string().optional(),
    content: z.string().optional(),
    category: z.string().optional(),
    region: z.string().optional(),
    image: z.string().optional(),
    tags: z.array(z.string()).optional(),
  }),
}


// ***********************************
// *************** GET ***************
// ***********************************


articleRouter.get('/approved/latest',
  validateRequest({
    query: SCHEMA.GET_PAGINATED_ARTICLES,
  }),
  async function (req: Request, res: Response, next: NextFunction) {

    const query = SCHEMA.GET_PUBLISHED_ARTICLES.parse(req.query);
    const result = await getLatestApprovedArticles(query.cursor, query.limit)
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

articleRouter.get('/approved/category/:category', 
  validateRequest({
    query: SCHEMA.GET_PAGINATED_ARTICLES,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const category = req.params.category;
    const query = SCHEMA.GET_PAGINATED_ARTICLES.parse(req.query);
    const result = await getApprovedArticlesByCategory(category, query.cursor, query.limit)
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)
    );
  }
);

// Region-specific routes
articleRouter.get('/approved/region/:region', 
  validateRequest({
    query: SCHEMA.GET_PAGINATED_ARTICLES,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const region = req.params.region;
    const query = SCHEMA.GET_PAGINATED_ARTICLES.parse(req.query);
    const result = await getApprovedArticlesByRegion(region, query.cursor, query.limit)
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)
    );
  }
);

articleRouter.get('/approved/tag/:tag', 
  validateRequest({
    query: SCHEMA.GET_PAGINATED_ARTICLES,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const tag = req.params.tag;
    const query = SCHEMA.GET_PAGINATED_ARTICLES.parse(req.query);
    const result = await getApprovedArticlesByTag(tag, query.cursor, query.limit)
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)
    );
  }
);

articleRouter.get('/approved/region-set', 
  async function (req: Request, res: Response, next: NextFunction) {
    const result = await getApprovedForEachRegion()
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)
    );
  }
);

articleRouter.get('/approved/top',
  cacheMiddleware(1800),
  validateRequest({
    query: SCHEMA.GET_PAGINATED_ARTICLES,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const query = SCHEMA.GET_PUBLISHED_ARTICLES.parse(req.query);
    const result = await getApprovedTopArticles(query.cursor, query.limit);
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)
    );
  }
)

articleRouter.get('/approved/garhwal',
  validateRequest({
    query: SCHEMA.GET_PAGINATED_ARTICLES,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const query = SCHEMA.GET_PAGINATED_ARTICLES.parse(req.query);
    const result = await getApprovedGarhwalArticles(query.cursor, query.limit);
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)  
    );
  }
)

articleRouter.get('/approved/kumaon',
  validateRequest({
    query: SCHEMA.GET_PAGINATED_ARTICLES,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const query = SCHEMA.GET_PAGINATED_ARTICLES.parse(req.query);
    const result = await getApprovedKumaonArticles(query.cursor, query.limit);
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)  
    );
  }
)





articleRouter.get('/approved/:id', 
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

articleRouter.get('/tags/:id',
  authenticate,
  async function (req: Request, res: Response, next: NextFunction) {
    const id = Number(req.params.id);
    if(!Number.isInteger(id) || id <= 0) {
      return next(ERRORS.INVALID_PARAMS);
    }
    const result = await getTagsForArticle(id);
    result.match(
      (data) => res.json(successResponse(data, 'Tags fetched successfully')),
      (error) => next(error)
    );
  }
)

articleRouter.get('/pending', authenticate, requireAdmin, 
  validateRequest({
    query: SCHEMA.GET_PAGINATED_ARTICLES,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const query = SCHEMA.GET_PAGINATED_ARTICLES.parse(req.query);
    const result = await getPendingArticles(query.cursor, query.limit); 
    result.match(
      (data) => res.json(successResponse(data, 'Articles fetched successfully')),
      (error) => next(error)
    );
  }
);

articleRouter.get('/view/:id', 
  authenticate,
  async function (req: Request, res: Response, next: NextFunction) {
    const id = Number(req.params.id);
    if(!Number.isInteger(id) || id <= 0) {
      return next(ERRORS.INVALID_PARAMS);
    }
    const result = await getArticleByID(id);
    result.match(
      (data) => res.json(successResponse(data, 'Article fetched successfully')),
      (error) => next(error)
    );
  } 
);



// ***********************************
// *************** POST **************
// ***********************************


articleRouter.post('/', 
  authenticate,
  validateRequest({
    body: SCHEMA.CREATE_ARTICLE,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const body = SCHEMA.CREATE_ARTICLE.parse(req.body);
    const result = await createArticle(body.authorId, body.title, body.content, body.category, body.region, body.image, body.tags, body.status);
    result.match(
      (data) => res.json(successResponse(data, 'Article created successfully')),
      (error) => next(error)
    );  
  }
);

// may not be used
articleRouter.post('/:id/approve', 
  authenticate,
  requireAdmin,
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

// may not be used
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

// ***********************************
// *************** PATCH **************
// ***********************************

articleRouter.patch('/:id/status',
  authenticate,
  requireAdmin,
  validateRequest(
    { body: SCHEMA.UPDATE_ARTICLE_STATUS }
  ),
  async function (req: Request, res: Response, next: NextFunction) {
    const id = Number(req.params.id);
    if(!Number.isInteger(id) || id <= 0) {
      return next(ERRORS.INVALID_PARAMS);
    }
    const body = SCHEMA.UPDATE_ARTICLE_STATUS.parse(req.body);
    let result = await updateArticleStatus(id, body.status, body.rejection_reason); 
    result.match(
      (data) => res.json(successResponse(data, 'Article status updated successfully')),
      (error) => next(error)
    );
  }
)

// ***********************************
// *************** PUT ***************
// ***********************************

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
    const isAdmin = req.user!.is_admin;
  
    const body = SCHEMA.UPDATE_ARTICLE.parse(req.body);
    const result = await updateArticle(id, authorId, isAdmin, body.title, body.content, body.category, body.region, body.image, body.tags);
    result.match(
      (data) => res.json(successResponse(data, 'Article updated successfully')),
      (error) => next(error)
    );
  }
)

// ***********************************
// *************** DELETE ************
// ***********************************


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