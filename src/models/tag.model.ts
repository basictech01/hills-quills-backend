import { RowDataPacket } from "mysql2";

export const CREATE_TAGS_TABLE = `
CREATE TABLE tags (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  name      VARCHAR(100) NOT NULL UNIQUE
)`;

export const TAGS_TABLE = 'tags';

export interface Tag extends RowDataPacket {
  id: number;
  name: string;
}