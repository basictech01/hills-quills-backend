import { Request, Response, NextFunction } from 'express';
import { Ad } from '../models/ad.model.ts';
import { AdRepository } from '../repositories/ad.repository.ts';
import { ERRORS, RequestError } from '../utils/error.ts';
import { err, Result } from 'neverthrow';

/**
 * Create a new advertisement
 */
export async function createAd (type: string, image_url: string, title: string, link_url: string, description: string): Promise<Result<Ad, RequestError>> {
    return await AdRepository.create(type, image_url, title, link_url, description);
};

/**
 * Get all advertisements
 */
export const getAllAds = async (): Promise<Result<Ad[], RequestError>> => {
  return await AdRepository.findAll();
};

/**
 * Get advertisement by ID
 */
export const getAdById = async (id: number): Promise<Result<Ad, RequestError>> => {
  return await AdRepository.findById(id);
};

/**
 * Update an advertisement
 */
export const updateAd = async (id: number, type?: string, image_url?: string, title?: string, link_url?: string, description?: string): Promise<Result<Ad, RequestError>> => {
    
    // Check if ad exists
    const existingAd = await AdRepository.findById(id);
    if (existingAd.isErr()) {
        return err(existingAd.error);
    }
    
    return await AdRepository.update(id, type, image_url, title, link_url, description);
  
};

/**
 * Delete an advertisement
 */
export const deleteAd = async (id: number): Promise<Result<Ad, RequestError>> => {
    
    // Check if ad exists
    const existingAd = await AdRepository.findById(id);
    if (existingAd.isErr()) {
        if (existingAd.error === ERRORS.AD_NOT_FOUND) {
            return err(ERRORS.AD_ALREADY_DELETED);
        }
        return err(existingAd.error);
    }
    
    return await AdRepository.delete(id);
};


