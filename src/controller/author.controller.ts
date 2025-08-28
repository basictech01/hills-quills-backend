import { ERRORS, RequestError } from '../utils/error.ts';
import { AuthorRepository } from '../repositories/author.repository.ts';
import { AdminRepository } from '../repositories/admin.repository.ts';
import { err, Result } from 'neverthrow';
import { Author, AuthorView, convertAuthorToView } from '@models/author.model.ts';
import bcrypt from 'bcryptjs';
import { ok } from 'neverthrow';
import { LoginResponse } from '../types/login.ts';

import {
    decodeRefreshToken,
    createAuthToken,
    createRefreshToken,
    TokenData,
} from '../utils/jwt.ts';
import { Paginated } from '../types/pagination.ts';


export const updateAuthorProfile = async (
    authorId: number,
    name?: string,
    email?: string,
    about?: string,
    profession?: string,
    profile_photo_url?: string
): Promise<Result<AuthorView, RequestError>> => {
    // Check if author exists
    const author = await AuthorRepository.getAuthorById(authorId);
    if (author.isErr()) {
        return err(author.error);
    }

    if (email !== undefined) {
        // Check if email already exists (excluding current author)
        const existingEmail = await AuthorRepository.findAuthorByEmail(email);
        if (existingEmail.isErr()) {
            return err(existingEmail.error);
        }

        if (existingEmail.value.length > 0) {
            return err(ERRORS.AUTHOR_EMAIL_EXISTS);
        }
    }

    // Update author profile
    return await AuthorRepository.updateAuthor(
        authorId,
        name,
        email,
        about,
        profession,
        profile_photo_url
    );
};

export const signupAuthor = async (
    name: string,
    email: string,
    password: string,
    about?: string,
    profession?: string,
    profile_photo_url?: string
): Promise<Result<LoginResponse<AuthorView>, RequestError>> => {
    // Check if email already exists
    const find_author_result = await AuthorRepository.findAuthorByEmail(email);
    if (find_author_result.isErr()) {
        return err(find_author_result.error);
    }
    if (find_author_result.value.length > 0) {
        return err(ERRORS.AUTHOR_EMAIL_EXISTS);
    }
    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Insert new author
    const create_author_result = await AuthorRepository.createAuthor(
        name,
        email,
        hashedPassword,
        about || null,
        profession || null,
        profile_photo_url || null
    );

    if (create_author_result.isErr()) {
        return err(create_author_result.error);
    }

    // Create token data
    const tokenData: TokenData = {
        id: create_author_result.value.id,
        is_admin: false,
        email,
        name,
    };
    // Generate JWT token
    const token = createAuthToken(tokenData);
    const refreshToken = createRefreshToken(tokenData);

    return ok({
        id: create_author_result.value.id,
        name,
        email,
        about: about || null,
        profession: profession || null,
        profile_photo_url: profile_photo_url || null,
        token,
        refresh_token: refreshToken,
    });
};

export const loginAuthor = async (
    email: string,
    password: string
): Promise<Result<LoginResponse<AuthorView>, RequestError>> => {
    const find_author_result = await AuthorRepository.findAuthorByEmail(email);
    if (find_author_result.isErr()) {
        return err(find_author_result.error);
    }
    if (find_author_result.value.length === 0) {
        return err(ERRORS.INVALID_AUTHOR_CREDENTIALS);
    }

    const author = find_author_result.value[0];

    const isPasswordValid = await bcrypt.compare(password, author.password_hash);
    console.log(isPasswordValid);
    if (!isPasswordValid) {
        return err(ERRORS.INVALID_AUTHOR_CREDENTIALS);
    }

    // Create token data
    const tokenData: TokenData = {
        id: author.id,
        is_admin: false,
        email: author.email,
        name: author.name,
    };

    const token = createAuthToken(tokenData);
    const refreshToken = createRefreshToken(tokenData);

    return ok({
        ...convertAuthorToView(author),
        token: token,
        refresh_token: refreshToken,
    });
};


export const getProfile = async (authorId: number): Promise<Result<AuthorView, RequestError>> => {
    const author = await AuthorRepository.getAuthorById(authorId);
    if (author.isErr()) {
        return err(author.error);
    }

    return ok(convertAuthorToView(author.value));
};


// Admin fetches all authors
export const getPaginatedAllAuthors = async (page: number, limit: number, search?: string): Promise<Result<Paginated<AuthorView>, RequestError>> => {
    const offset = (page - 1) * limit;
    
    let authors;
    let totalCount;
    
    if (search) {
        authors = await AuthorRepository.searchAuthors(search as string, limit, offset);
        if (authors.isErr()) {
            return err(authors.error);
        }
        
        totalCount = await AuthorRepository.getAuthorsSearchCount(search as string);
        if (totalCount.isErr()) {
            return err(totalCount.error);
        }
    } else {
        authors = await AuthorRepository.getAllAuthors(limit, offset);
        if (authors.isErr()) {
            return err(authors.error);
        }
        
        totalCount = await AuthorRepository.getAuthorsCount();
        if (totalCount.isErr()) {
            return err(totalCount.error);
        }
    }
    
    return ok({
        data: authors.value.map(convertAuthorToView),
        pagination: {
            current_page: page,
            total_pages: Math.ceil(totalCount.value / limit),
            total_count: totalCount.value,
            per_page: limit
        }
    });
};

// Admin gets specific author details
export const getAuthorById = async (authorId: number): Promise<Result<AuthorView, RequestError>> => {
    const author = await AuthorRepository.getAuthorById(authorId);
    
    if (author.isErr()) {
        return err(author.error);
    }
    
    return ok(convertAuthorToView(author.value));
};

// Admin can activate or deactivate an author
export const updateAuthorStatus = async (authorID: number, is_active: boolean): Promise<Result<AuthorView, RequestError>> => {
    // Check if author exists
    const author = await AuthorRepository.getAuthorById(authorID);
    if (author.isErr()) {
        return err(author.error);
    }
    
    const updatedAuthor = await AuthorRepository.updateAuthorStatus(authorID, is_active);
    if (updatedAuthor.isErr()) {
        return err(updatedAuthor.error);
    }
    return ok(convertAuthorToView(updatedAuthor.value));
};

// Admin can delete an author
export const deleteAuthor = async (authorID: number): Promise<Result<AuthorView, RequestError>> => {
    // Check if author exists
    const author = await AuthorRepository.getAuthorById(authorID);
    if (author.isErr()) {
        return err(author.error);
    }
    
    // Check if author has articles
    let articleCount = await AuthorRepository.getAuthorArticlesCount(authorID);

    articleCount = articleCount.andThen((count) => {
        if (count > 0) {
            return err(ERRORS.AUTHOR_CANNOT_BE_DELETED_ARTICLES_FOUND);
        }
        return ok(count);
    });
    if (articleCount.isErr()) {
        return err(articleCount.error);
    }
    
    const deletedAuthor = await AuthorRepository.deleteAuthor(authorID);
    if (deletedAuthor.isErr()) {
        return err(deletedAuthor.error);
    }
    return ok(convertAuthorToView(deletedAuthor.value));
};

export const refreshToken = async (refresh_token: string): Promise<Result<string, RequestError>> => {
    try {
        const decoded = decodeRefreshToken(refresh_token);
        const newToken = createAuthToken(decoded);
        return ok(newToken);
    } catch (error) {
        return err(ERRORS.INVALID_REFRESH_TOKEN);
    }
}