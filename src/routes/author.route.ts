import { NextFunction, Router, Request, Response } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.ts';
import { updateAuthorProfile, getPaginatedAllAuthors, getAuthorById, updateAuthorStatus, deleteAuthor, refreshToken } from '@controller/author.controller.ts';
import z from 'zod';
import validateRequest from '@middleware/validate-request.middleware.ts';
import { successResponse } from '@utils/response.ts';
import { ERRORS } from '@utils/error.ts';
import { signupAuthor, loginAuthor, getProfile } from '@controller/author.controller.ts';
import { errorHandler } from '@middleware/error.middleware.ts';

const authorRouter = Router();

const SCHEMA = {
  AUTHOR_PROFILE: z.object({
    name: z.string().optional(),
    email: z.string().email().optional(),
    about: z.string().optional(),
    profession: z.string().optional(),
    profile_photo_url: z.string().url().optional(),
  }),
  GET_ALL_AUTHORS: z.object({
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).default(10),
    search: z.string().optional(),
  }),
  UPDATE_AUTHOR_STATUS: z.object({
    authorID: z.number().int().positive(),
    is_active: z.boolean()
  }),
  SIGNUP_AUTHOR: z.object({
    name: z.string(),
    email: z.email(),
    password: z.string(),
    about: z.string().optional(),
    profession: z.string().optional(),
    profile_photo_url: z.url().optional(),
  }),
  LOGIN_AUTHOR: z.object({
    email: z.email(),
    password: z.string(),
  }),
  REFRESH_TOKEN: z.object({
    refresh_token: z.string(),
  }),
}

// Get All Authors
authorRouter.get(
  '/all',
  authenticate,
  requireAdmin,
  validateRequest({
    query: SCHEMA.GET_ALL_AUTHORS,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const query = SCHEMA.GET_ALL_AUTHORS.parse(req.query);
    const { page, limit, search } = query;

    const result = await getPaginatedAllAuthors(page, limit, search);
    result.match(
      (data) => res.json(successResponse(data, 'Authors fetched successfully')),
      (error) => next(error)
    );
  }
);

// Get Self Author Profile
authorRouter.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  const authorId = req.user!.id;
  const result = await getProfile(authorId);
  result.match(
    (data) => res.json(successResponse(data, 'Author profile retrieved successfully')),
    (error) => next(error)
  );
});

// Get Author by ID for admin
authorRouter.get(
  '/:authorId',
  authenticate,
  requireAdmin,
  async function (req: Request, res: Response, next: NextFunction) {
    const authorId = Number(req.params.authorId);
    if (!Number.isInteger(authorId)) {
      return next(ERRORS.INVALID_AUTHOR_ID);
    }

    const result = await getAuthorById(authorId);
    result.match(
      (data) => res.json(successResponse(data, 'Author fetched successfully')),
      (error) => next(error)
    );
  }
);

// Signup Author
authorRouter.post('/signup', validateRequest({ body: SCHEMA.SIGNUP_AUTHOR }), async (req: Request, res: Response, next: NextFunction) => {
  const body: z.infer<typeof SCHEMA.SIGNUP_AUTHOR> = req.body;
  const { name, email, password, about, profession, profile_photo_url } = body;
  const result = await signupAuthor(name, email, password, about, profession, profile_photo_url);
  result.match(
    (data) => res.json(successResponse(data, 'Author signed up successfully')),
    (error) => next(error)
  );
});

// Login Author
authorRouter.post('/login', validateRequest({ body: SCHEMA.LOGIN_AUTHOR }), async (req: Request, res: Response, next: NextFunction) => {
  const body: z.infer<typeof SCHEMA.LOGIN_AUTHOR> = req.body;
  const { email, password } = body;
  const result = await loginAuthor(email, password);
  result.match(
    (data) => res.json(successResponse(data, 'Author logged in successfully')),
    (error) => next(error)
  );
});

// Update Author Status
authorRouter.put(
  '/authors/status',
  authenticate,
  requireAdmin,
  validateRequest({
    body: SCHEMA.UPDATE_AUTHOR_STATUS,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const body: z.infer<typeof SCHEMA.UPDATE_AUTHOR_STATUS> = req.body;
    const { authorID, is_active } = body;
    console.log(authorID, is_active)

    const result = await updateAuthorStatus(authorID, is_active);
    result.match(
      (data) => res.json(successResponse(data, 'Author status updated successfully')),
      (error) => next(error)
    );
  }
);

// Update Author Profile
authorRouter.put('/',
  authenticate, 
  validateRequest({ body: SCHEMA.AUTHOR_PROFILE }),
  async (req, res, next) => {
      const authorId = req.user!.id; // Assuming user ID is stored in req.user
      const body: z.infer<typeof SCHEMA.AUTHOR_PROFILE> = req.body;
      const { name, email, about, profession, profile_photo_url } = body;
      const result = await updateAuthorProfile(authorId, name, email, about, profession, profile_photo_url);
      
      result.match(
          (data) => res.json({ success: true, data }),
          (error) => next(error)
      );
  }
);

// Update Author Profile by Admin
authorRouter.put(
  '/:authorId',
  authenticate,
  requireAdmin,
  validateRequest({
    body: SCHEMA.AUTHOR_PROFILE,
  }),
  async function (req: Request, res: Response, next: NextFunction) {
    const authorId = Number(req.params.authorId);
    if (!Number.isInteger(authorId)) {
      return next(ERRORS.INVALID_AUTHOR_ID);
    }

    const body: z.infer<typeof SCHEMA.AUTHOR_PROFILE> = req.body;

    if (!body.name && !body.email && !body.about && !body.profession && !body.profile_photo_url) {
      return next(ERRORS.INVALID_REQUEST_BODY);
    }

    const result = await updateAuthorProfile(
      authorId,
      body.name,
      body.email,
      body.about,
      body.profession,
      body.profile_photo_url
    );

    result.match(
      (data) => res.json(successResponse(data, 'Author profile updated successfully')),
      (error) => next(error)
    );
  }
);

// Delete Author by Admin
authorRouter.delete(
  '/:authorID',
  authenticate,
  requireAdmin,
  async function (req: Request, res: Response, next: NextFunction) {
    const { authorID: authorIDString } = req.params;
    const authorID = Number(authorIDString);
    if (!Number.isInteger(authorID)) {
      return next(ERRORS.INVALID_AUTHOR_ID);
    }
    const result = await deleteAuthor(authorID);
    result.match(
      (data) => res.json(successResponse(data, 'Author deleted successfully')),
      (error) => next(error)
    );
  }
);

authorRouter.post('/refresh-token',
  validateRequest({ body: SCHEMA.REFRESH_TOKEN }),
  async (req: Request, res: Response, next: NextFunction) => {
  const { refresh_token } = req.body;
  const result = await refreshToken(refresh_token);
  result.match(
    (data) => res.json(successResponse(data, 'Token refreshed successfully')),
    (error) => next(error)
  );
});

authorRouter.use(errorHandler);

export default authorRouter;
