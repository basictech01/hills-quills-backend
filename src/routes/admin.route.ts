import { NextFunction, Router, Request, Response } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.ts';
import {
  updateAdminProfile,
  loginAdmin,
  signupAdmin,
  getProfile,
  refreshToken,
} from '../controller/admin.controller.ts';
import z from 'zod';
import validateRequest from '@middleware/validate-request.middleware.ts';
import { successResponse } from '@utils/response.ts';
import { errorHandler } from '@middleware/error.middleware.ts';

const SCHEMA = {
  PROFILE: z.object({
    email: z.email()
  }),
  SIGNUP_ADMIN: z.object({
    email: z.email(),
    password: z.string(),
  }),
  LOGIN_ADMIN: z.object({
    email: z.email(),
    password: z.string(),
  }),
};
const adminRouter = Router();

// Update Admin Profile
adminRouter.get('/', 
  authenticate, requireAdmin, 
  async function (req: Request, res: Response, next: NextFunction) {
    const result = await getProfile(req.user!.id);
    result.match(
      (data) => res.json(successResponse(data, 'Profile retrieved successfully')),
      (error) => next(error)
    );
  }
);


adminRouter.put(
  '/',
  authenticate,
  requireAdmin,
  validateRequest({ body: SCHEMA.PROFILE }),
  async function (req: Request, res: Response, next: NextFunction) {
    const body: z.infer<typeof SCHEMA.PROFILE> = req.body;

    const result = await updateAdminProfile(req.user!.id, body.email);
    result.match(
      (data) => res.json(successResponse(data, 'Profile updated successfully')),
      (error) => next(error)
    );
  },
);


adminRouter.post('/signup', validateRequest({ body: SCHEMA.SIGNUP_ADMIN }), async (req: Request, res: Response, next: NextFunction) => {
  const body: z.infer<typeof SCHEMA.SIGNUP_ADMIN> = req.body;
  const { email, password } = body;
  const result = await signupAdmin( email, password);
  result.match(
    (data) => res.json(successResponse(data, 'Admin signed up successfully')),
    (error) => next(error)
  );
});


adminRouter.post('/login', validateRequest({ body: SCHEMA.LOGIN_ADMIN }), async (req: Request, res: Response, next: NextFunction) => {
  const body: z.infer<typeof SCHEMA.LOGIN_ADMIN> = req.body;
  const { email, password } = body;
  const result = await loginAdmin(email, password);

  result.match(
    (data) => res.json(successResponse(data, 'Admin logged in successfully')),
    (error) => next(error)
  );
});


adminRouter.post('/refresh-token', async (req: Request, res: Response, next: NextFunction) => {
  const { refresh_token } = req.body;
  const result = await refreshToken(refresh_token);
  
  result.match(
    (data) => res.json(successResponse(data, 'Token refreshed successfully')),
    (error) => next(error)
  );
});

adminRouter.use(errorHandler);

export default adminRouter;
