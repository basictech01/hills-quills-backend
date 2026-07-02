import { Result, err, ok } from 'neverthrow';
import { WebStoryRepository } from '@repositories/web-story.repository';
import { Slide, WebStory, WebStoryView } from '@models/web_story.model';
import { ERRORS, RequestError } from '@utils/error';
import { Region } from '../types/region';
import { Status } from '../types/status';
import { Category } from '../types/category';


export const getAllStories = async (cursor: number, limit: number): Promise<Result<WebStory[], RequestError>> => {
    const result = await WebStoryRepository.getWebStories(cursor, limit);
    if (result.isErr()) {
        return err(result.error);
    }
    return result;
}


export const createWebStory = async (
    author_id: number,
    title: string,
    cover_image_url: string,
    status: Status,
    region: Region,
    category: Category,
    slides: { image_url: string; caption: string; slide_order: number, duration: number }[],
    tags: string[],
): Promise<Result<WebStory, RequestError>> => {

    const result = await WebStoryRepository.createWebStory(author_id, title, cover_image_url, status, region, category);
    if (result.isErr()) {
        return err(result.error);
    }

    const webStory = result.value;
    for (const slide of slides) {
        await WebStoryRepository.createSlide(webStory.id, slide.image_url, slide.caption, slide.slide_order, slide.duration);
        if (result.isErr()) {
            return err(result.error);
        }
    }

    const tagResult = await WebStoryRepository.addTagsToWebStory(webStory.id, tags);
    if (tagResult.isErr()) {
        return err(tagResult.error);
    }
    return ok(webStory);
}

export const updateStoryStatus = async (id: number, status: Status, rejection_reason?: string): Promise<Result<WebStory, RequestError>> => {
    const existing = await WebStoryRepository.getWebStoryById(id);  
    if (existing.isErr()) {
        return err(existing.error);
    }

    if (status === Status.Rejected && (!rejection_reason || rejection_reason.trim() === '')) {
        return err(ERRORS.REJECTION_REASON_REQUIRED);
    }
    if(status !== Status.Rejected) {
        return await WebStoryRepository.updateWebStoryStatus(id, status, null);
    } else {
        return await WebStoryRepository.updateWebStoryStatus(id, status, rejection_reason!);
    }
}

export const deleteWebStory = async (id: number): Promise<Result<WebStory, RequestError>> => {
    const slides = await WebStoryRepository.getSlidesByWebStoryId(id);
    if (slides.isErr()) {
        return err(slides.error);
    }
    for (const slide of slides.value) {
        const delSlide = await WebStoryRepository.deleteSlidesById(slide.id);
        if (delSlide.isErr()) {
            return err(delSlide.error);
        }
    }
    return await WebStoryRepository.deleteWebStory(id);
}

export const getTagsForWebStory = async (web_story_id: number): Promise<Result<string[], RequestError>> => {
    const tags = await WebStoryRepository.getWebStoryTags(web_story_id);
    if (tags.isErr()) {
        return err(tags.error);
    }
    return ok(tags.value.map(tag => tag.name));
}

export const getSlidesByWebStoryId = async (web_story_id: number): Promise<Result<Slide[], RequestError>> => {
  const slides = await WebStoryRepository.getSlidesByWebStoryId(web_story_id);
  if (slides.isErr()) {
      return err(slides.error);
  }
  return ok(slides.value);
}

export const getPublicWebStory = async (id: number): Promise<Result<WebStoryView, RequestError>> => {
    const webStoryResult = await WebStoryRepository.getWebStoryById(id);
    if (webStoryResult.isErr()) {
        return err(webStoryResult.error);
    }
    const webStoryId = webStoryResult.value.id;
    const webStory = await getSlidesByWebStoryId(webStoryId);
    if (webStory.isErr()) {
        return err(webStory.error);
    }
    const tagsResult = await getTagsForWebStory(webStoryId);
    if (tagsResult.isErr()) {
        return err(tagsResult.error);
    }

    return ok({
        id: webStoryResult.value.id,
        title: webStoryResult.value.title,
        author_id: webStoryResult.value.author_id,
        cover_image_url: webStoryResult.value.cover_image_url,
        region: webStoryResult.value.region,
        rejection_reason: webStoryResult.value.rejection_reason,
        category: webStoryResult.value.category,
        updated_at: webStoryResult.value.updated_at,
        slides: webStory.value,
        tags: tagsResult.value,
    });
}


export const getApprovedGarhwalStories = async (cursor: number, limit: number): Promise<Result<WebStory[], RequestError>> => {
    const regions = [Region.PauriGarhwal, Region.TehriGarhwal, Region.Dehradun, Region.Haridwar, Region.Chamoli, Region.Rudraprayag];
    const result = await WebStoryRepository.getWebStoriesForRegions(regions, cursor, limit);
    return result;
}

export const getApprovedKumaonStories = async (cursor: number, limit: number): Promise<Result<WebStory[], RequestError>> => {
    const regions = [Region.Almora, Region.Bageshwar, Region.Champawat, Region.Nainital, Region.Pithoragarh, Region.UdhamSinghNagar];
    const result = await WebStoryRepository.getWebStoriesForRegions(regions, cursor, limit);
    return result;
}

export const updateWebStory = async (id: number, authorId: number, isAdmin: boolean, title?: string, cover_image_url?: string, status?: Status, tags?: string[], region?: Region, category?: Category): Promise<Result<WebStory, RequestError>> => {
    const existing = await WebStoryRepository.getWebStoryById(id);
    if (existing.isErr()) {
        return err(existing.error);
    }
    if (existing.value.author_id !== authorId && !isAdmin) {
        return err(ERRORS.FORBIDDEN);
    }
    
    return await WebStoryRepository.updateWebStory(id, title, cover_image_url, status, tags, region, category);
}

export const deleteWebStorySlides = async (id: number, slide_ids: number[]): Promise<Result<Slide[], RequestError>> => {
    return await WebStoryRepository.deleteSlidesByIds(slide_ids);
}

export const addWebStorySlides = async (id: number, slides: { image_url: string; caption: string; slide_order: number, duration: number }[]): Promise<Result<Slide[], RequestError>> => {
    const addedSlides = [];
    for (const slide of slides) {
        const result = await WebStoryRepository.createSlide(id, slide.image_url, slide.caption, slide.slide_order, slide.duration);
        if (result.isErr()) {
            return err(result.error);
        }
        addedSlides.push(result.value);
    }
    return ok(addedSlides);
}

export const updateWebStorySlide = async (id: number, authorId: number, isAdmin: boolean, image_url?: string, caption?: string, slide_order?: number, duration?: number): Promise<Result<Slide, RequestError>> => {
    const existing = await WebStoryRepository.getSlideByID(id);
    if (existing.isErr()) {
        return err(existing.error);
    }
    // TODO CHECK if the slide is owned by the author
    return await WebStoryRepository.updateSlide(id, image_url, caption, slide_order, duration);
}