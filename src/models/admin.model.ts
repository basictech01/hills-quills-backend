import { RowDataPacket } from "mysql2";

export const ADMIN_TABLE = 'admins'
export const CREATE_ADMIN_TABLE_QUERY = `
CREATE TABLE admins (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  email          VARCHAR(150) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  role           ENUM('super','editor') NOT NULL DEFAULT 'editor',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
)
`;

export interface Admin extends RowDataPacket {
  id: number;
  email: string;
  password_hash: string;
  role: 'super' | 'editor';
  created_at: Date;
}

export type AdminView = {
  id: number;
  email: string;
  role: 'super' | 'editor';
}
