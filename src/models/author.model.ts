import { RowDataPacket } from "mysql2";

export const CREATE_AUTHOR_TABLE = `
CREATE TABLE authors (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  name              VARCHAR(100) NOT NULL,
  about             TEXT,
  profession        VARCHAR(100),
  profile_photo_url VARCHAR(255),
  email             VARCHAR(150) NOT NULL UNIQUE,
  password_hash     VARCHAR(255) NOT NULL,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
)
`;

export const AUTHOR_TABLE = 'authors';

export interface Author extends RowDataPacket {
  id: number;
  name: string;
  about: string;
  profession: string ;
  profile_photo_url: string ;
  email: string;
  password_hash: string;
  is_active: boolean;
  created_at: Date;
}

export type AuthorView = {
  id: number;
  name: string;
  about: string | null;
  profession: string | null;
  profile_photo_url: string | null;
  is_active: boolean;
  email: string;
}

export const convertAuthorToView = (author: Author) => {
  return {
    id: author.id,
    name: author.name,
    about: author.about,
    profession: author.profession,
    profile_photo_url: author.profile_photo_url,
    email: author.email,
    is_active: author.is_active,
  };
};
