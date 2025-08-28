import { RowDataPacket } from "mysql2";

export const AD_TABLE = 'ads'

export const CREATE_AD_TABLE_QUERY = `
CREATE TABLE ads (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  type                ENUM('horizontal','vertical', 'square') NOT NULL,
  image_url           VARCHAR(255),
  title               VARCHAR(255),
  link_url            VARCHAR(255),
  description         TEXT,
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)
`;

export interface Ad extends RowDataPacket {
  id: number;
  type: 'horizontal' | 'vertical' | 'square';
  image_url: string | null;
  title: string | null;
  link_url: string | null;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}
