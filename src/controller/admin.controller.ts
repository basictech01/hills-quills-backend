import { ERRORS, RequestError } from "../utils/error.ts";
import {  AdminView } from "@models/admin.model.ts";
import { AdminRepository } from "@repositories/admin.repository.ts";
import createLogger from "@utils/logger.ts";
import { err, ok, Result } from "neverthrow";
import { LoginResponse } from "../types/login.ts";
import { createAuthToken, createRefreshToken, decodeRefreshToken, TokenData } from "@utils/jwt.ts";
import bcrypt from "bcryptjs";

const logger = createLogger('@admin.controller')

export const getProfile = async (adminId: number): Promise<Result<AdminView, RequestError>> => {
    const admin = await AdminRepository.getAdminById(adminId);
    if (admin.isErr()) {
        return err(admin.error);
    }
    return ok({
        id: admin.value.id,
        username: admin.value.username,
        email: admin.value.email,
        role: admin.value.role,
    });
};


// Update admin profile (for admins themselves)
export const updateAdminProfile = async (userID: number, email: string): Promise<Result<AdminView, RequestError>>  => {

    // Check if email already exists (excluding current user)
    let existingEmail = await AdminRepository.findAdminByEmail(email);
    existingEmail = existingEmail.andThen((admins) => {
        if (admins.length > 0) {
            return err(ERRORS.ADMIN_EMAIL_EXISTS);
        }
        return ok(admins);
    })
    if(existingEmail.isErr()) {
        return err(existingEmail.error);
    }
    const updatedAdmin = await AdminRepository.updateAdmin( email, userID);
    if (updatedAdmin.isErr()) {
        return err(updatedAdmin.error);
    }
    return ok({
        id: updatedAdmin.value.id,
        username: updatedAdmin.value.username,
        email: updatedAdmin.value.email,
        role: updatedAdmin.value.role,
    });
};


export const signupAdmin = async (email: string, password: string): Promise<Result<LoginResponse<AdminView>, RequestError>> => {

        // Check if email already exists
        let result_email = await AdminRepository.findAdminByEmail(email);
        result_email = result_email.andThen((admins) => {
            if (admins.length > 0) {
                return err(ERRORS.ADMIN_EMAIL_EXISTS);
            }
            return ok(admins);
        })
        if(result_email.isErr()) {
            return err(result_email.error);
        }

        // Hash password
        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Insert new admin
        const result = await AdminRepository.createAdmin(email, hashedPassword);
        if (result.isErr()) {
            return err(result.error);
        }

        // Create token data
        const tokenData: TokenData = {
            id: result.value.id,
            is_admin: true,
            email,
        };

        // Generate JWT token
        const token = createAuthToken(tokenData);
        const refreshToken = createRefreshToken(tokenData);

        return ok({ 
            id: result.value.id,
            email: result.value.email,
            role: result.value.role,
            token,
            refresh_token: refreshToken,
        });
};

export const loginAdmin = async (email: string, password: string): Promise<Result<LoginResponse<AdminView>, RequestError>> => {
    const admin = await AdminRepository.findAdminByEmail(email);
    if (admin.isErr()) {
        return err(admin.error);
    }
    if (admin.value.length === 0) {
        return err(ERRORS.ADMIN_NOT_FOUND);
    }
    const isPasswordValid = await bcrypt.compare(password, admin.value[0].password_hash);
    if (!isPasswordValid) {
        return err(ERRORS.INVALID_ADMIN_CREDENTIALS);
    }
    const tokenData: TokenData = {
        id: admin.value[0].id,
        is_admin: true,
        email: admin.value[0].email,
        username: admin.value[0].username,
    };
    const token = createAuthToken(tokenData);
    const refreshToken = createRefreshToken(tokenData);
    return ok({
        id: admin.value[0].id,
        username: admin.value[0].username,
        email: admin.value[0].email,
        role: admin.value[0].role,
        token,
        refresh_token: refreshToken,
    });
}

export const refreshToken = async (refresh_token: string): Promise<Result<string, RequestError>> => {
    try {
        const decoded = decodeRefreshToken(refresh_token);
        const newToken = createAuthToken({
            id: decoded.id,
            is_admin: decoded.is_admin,
            email: decoded.email,
        });
        return ok(newToken);
    } catch (error) {
        console.log('error in refreshToken', error);
        return err(ERRORS.INVALID_REFRESH_TOKEN);
    }
}