/**
 * Supported database types
 */
export enum DatabaseType {
  SQLITE = 'sqlite',
  POSTGRESQL = 'postgresql',
  MYSQL = 'mysql',
}

/**
 * Database capabilities matrix
 * Describes what features each database supports
 */
export interface DatabaseCapabilities {
  supportsForeignKeys: boolean;
  supportsJsonColumns: boolean;
  supportsArrayColumns: boolean;
  supportsFullTextSearch: boolean;
  supportsConnectionPooling: boolean;
  defaultPort: number;
  defaultSchema: string;
}

/**
 * Database capabilities for each supported database type
 */
export const DATABASE_CAPABILITIES: Record<DatabaseType, DatabaseCapabilities> = {
  [DatabaseType.SQLITE]: {
    supportsForeignKeys: true,
    supportsJsonColumns: true,
    supportsArrayColumns: false,
    supportsFullTextSearch: true, // FTS5 extension
    supportsConnectionPooling: false, // File-based, no pooling
    defaultPort: 0, // N/A for file-based
    defaultSchema: 'main',
  },
  [DatabaseType.POSTGRESQL]: {
    supportsForeignKeys: true,
    supportsJsonColumns: true, // JSONB
    supportsArrayColumns: true,
    supportsFullTextSearch: true,
    supportsConnectionPooling: true,
    defaultPort: 5432,
    defaultSchema: 'public',
  },
  [DatabaseType.MYSQL]: {
    supportsForeignKeys: true,
    supportsJsonColumns: true, // Since 5.7.8
    supportsArrayColumns: false,
    supportsFullTextSearch: true,
    supportsConnectionPooling: true,
    defaultPort: 3306,
    defaultSchema: 'duenoted', // Use dedicated schema
  },
};
