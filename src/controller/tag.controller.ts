import { ArticleRepository } from '@repositories/article.repository.ts';
import {  RequestError } from '../utils/error.ts';
import { Result, err, ok } from 'neverthrow';

export const getTrendingTags = async () : Promise<Result<string[], RequestError>> => {
    const result = await ArticleRepository.getTrendingTags();
    if (result.isErr()) {
        return err(result.error);
    }
    return ok(result.value.map(tag => tag.name));
}