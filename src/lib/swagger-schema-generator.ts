import * as ts from 'typescript';
import * as fs from 'fs';
import * as path from 'path';

interface PropertySchema {
  type?: string;
  format?: string;
  enum?: string[];
  nullable?: boolean;
  description?: string;
  properties?: Record<string, PropertySchema>;
  items?: PropertySchema;
}

interface SchemaDefinition {
  type: string;
  properties: Record<string, PropertySchema>;
}

type TypeMapping = {
  [key: string]: { type: string; format?: string };
};

const TYPE_MAPPING: TypeMapping = {
  String: { type: 'string' },
  Number: { type: 'number' },
  Boolean: { type: 'boolean' },
  Date: { type: 'string', format: 'date-time' },
  uuid: { type: 'string', format: 'uuid' },
  decimal: { type: 'number' },
  integer: { type: 'integer' },
  text: { type: 'string' },
  json: { type: 'object' },
};

class SwaggerSchemaGenerator {
  private program: ts.Program;
  private checker: ts.TypeChecker;

  constructor(projectPath: string) {
    const configPath = ts.findConfigFile(projectPath, ts.sys.fileExists, 'tsconfig.json');

    if (!configPath) {
      throw new Error('Could not find tsconfig.json');
    }

    const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
    const compilerOptions = ts.parseJsonConfigFileContent(
      configFile.config,
      ts.sys,
      path.dirname(configPath)
    );

    this.program = ts.createProgram(compilerOptions.fileNames, compilerOptions.options);
    this.checker = this.program.getTypeChecker();
  }

  /**
   * Get all entities from the entities directory
   */
  private getEntityFiles(): string[] {
    const entitiesDir = path.join(process.cwd(), 'src', 'entities');
    const files = fs.readdirSync(entitiesDir);
    return files
      .filter((file) => file.endsWith('.ts') && file !== 'BaseEntity.ts')
      .map((file) => path.join(entitiesDir, file));
  }

  /**
   * Extract enum values from an enum declaration
   */
  private extractEnumValues(enumNode: ts.EnumDeclaration): string[] {
    const values: string[] = [];
    enumNode.members.forEach((member) => {
      if (member.initializer) {
        const value = (member.initializer as ts.StringLiteral).text;
        values.push(value);
      }
    });
    return values;
  }

  /**
   * Get the type of a property node
   */
  private getPropertyType(propertyNode: ts.PropertyDeclaration): {
    type: string;
    format?: string;
    enum?: string[];
  } {
    const typeNode = propertyNode.type;
    if (!typeNode) {
      return { type: 'string' };
    }

    // Handle union types (enums defined as string literals)
    if (ts.isUnionTypeNode(typeNode)) {
      const enumValues: string[] = [];
      typeNode.types.forEach((t) => {
        if (ts.isLiteralTypeNode(t) && ts.isStringLiteral(t.literal)) {
          enumValues.push(t.literal.text);
        }
      });
      if (enumValues.length > 0) {
        return { type: 'string', enum: enumValues };
      }
    }

    return this.getPropertyTypeFromNode(typeNode);
  }

  /**
   * Get property type from a type node
   */
  private getPropertyTypeFromNode(typeNode: ts.TypeNode): {
    type: string;
    format?: string;
    enum?: string[];
  } {
    // Handle string literals
    if (ts.isLiteralTypeNode(typeNode)) {
      return { type: 'string' };
    }

    const typeName = typeNode.getText();
    const mapped = TYPE_MAPPING[typeName];
    if (mapped) {
      return mapped;
    }

    // Check for Date type
    if (typeName === 'Date') {
      return { type: 'string', format: 'date-time' };
    }

    // Default to string
    return { type: 'string' };
  }

  /**
   * Extract JSDoc comments from a node
   */
  private getJSDocComment(node: ts.Node): string | undefined {
    const jsDocTags = ts.getJSDocTags(node);
    if (jsDocTags.length > 0) {
      const comments = jsDocTags
        .filter((tag) => tag.tagName.text === 'description' || tag.tagName.text === 'remark')
        .map((tag) => {
          if (tag.comment) {
            return typeof tag.comment === 'string'
              ? tag.comment
              : tag.comment.map((c) => c.text).join('');
          }
          return '';
        })
        .join('\n');

      if (comments) return comments;
    }

    // Try to get regular JSDoc comments before the node
    const sourceFile = node.getSourceFile();
    const fullText = sourceFile.getFullText();
    const nodeStart = node.getStart(sourceFile);

    // Look for JSDoc comments before the node
    const jsDocRegex = /\/\*\*[\s\S]*?\*\//g;
    let match: RegExpExecArray | null;
    let lastComment: string | undefined;

    while ((match = jsDocRegex.exec(fullText)) !== null) {
      if (match.index < nodeStart && nodeStart - match.index < 200) {
        // Extract description from JSDoc
        const jsDocText = match[0];
        const descriptionMatch = jsDocText.match(/\*[\s]*([\s\S]*?)\*/);
        if (descriptionMatch) {
          lastComment = descriptionMatch[1]
            .split('\n')
            .map((line) => line.replace(/^\s*\*\s?/, '').trim())
            .filter((line) => line && !line.startsWith('@'))
            .join('\n');
        }
      }
    }

    return lastComment;
  }

  /**
   * Check if a property is nullable from decorators
   */
  private isNullable(property: ts.PropertyDeclaration): boolean {
    const nullable =
      ts.getDecorators(property)?.some((decorator) => {
        const expression = decorator.expression;
        if (!expression) return false;

        const decoratorText = expression.getText();
        return (
          decoratorText.includes('nullable: true') ||
          property.type?.getText().includes('undefined') ||
          property.questionToken !== undefined
        );
      }) ?? false;

    return nullable;
  }

  /**
   * Extract properties from a class declaration
   */
  private extractClassProperties(
    classDeclaration: ts.ClassDeclaration
  ): Record<string, PropertySchema> {
    const properties: Record<string, PropertySchema> = {};

    // First, collect all enums in the file
    const sourceFile = classDeclaration.getSourceFile();
    const enums: Record<string, string[]> = {};
    sourceFile.statements.forEach((stmt) => {
      if (ts.isEnumDeclaration(stmt)) {
        const enumName = stmt.name.getText();
        enums[enumName] = this.extractEnumValues(stmt);
      }
    });

    // Now process class properties
    classDeclaration.members.forEach((member) => {
      if (!ts.isPropertyDeclaration(member) || !this.hasPropertyDecorator(member)) {
        return;
      }

      const propertyName = member.name?.getText();
      if (!propertyName) return;

      // Skip relations (ManyToOne, OneToMany, etc.)
      const decorators = ts.getDecorators(member) ?? [];
      const hasRelationDecorator = decorators.some((decorator) => {
        const text = decorator.expression?.getText() ?? '';
        return (
          text.includes('ManyToOne') || text.includes('OneToMany') || text.includes('Collection')
        );
      });

      if (hasRelationDecorator) return;

      const typeInfo = this.getPropertyType(member);
      const nullable = this.isNullable(member);
      const description = this.getJSDocComment(member);

      properties[propertyName] = {
        ...typeInfo,
        nullable,
        ...(description && { description }),
      };
    });

    return properties;
  }

  /**
   * Check if property has a @Property or @Enum decorator
   */
  private hasPropertyDecorator(member: ts.PropertyDeclaration): boolean {
    const decorators = ts.getDecorators(member) ?? [];
    return decorators.some((decorator) => {
      const text = decorator.expression?.getText() ?? '';
      return text.includes('Property') || text.includes('Enum');
    });
  }

  /**
   * Generate schema for a single entity
   */
  private generateEntitySchema(sourceFile: ts.SourceFile): SchemaDefinition | null {
    let entityClass: ts.ClassDeclaration | null = null;

    // Find the exported class that extends BaseEntity
    sourceFile.statements.forEach((stmt) => {
      if (
        ts.isClassDeclaration(stmt) &&
        stmt.heritageClauses?.some(
          (clause) =>
            clause.token === ts.SyntaxKind.ExtendsKeyword &&
            clause.types.some((t) => t.getText().includes('BaseEntity'))
        )
      ) {
        entityClass = stmt;
      }
    });

    if (!entityClass) return null;

    const properties = this.extractClassProperties(entityClass);

    // Add BaseEntity properties
    const baseProperties: Record<string, PropertySchema> = {
      id: { type: 'string', format: 'uuid', description: 'Unique identifier' },
      createdAt: { type: 'string', format: 'date-time', description: 'Creation timestamp' },
      updatedAt: { type: 'string', format: 'date-time', description: 'Last update timestamp' },
    };

    return {
      type: 'object',
      properties: { ...baseProperties, ...properties },
    };
  }

  /**
   * Generate all schemas from entities
   */
  public generateSchemas(): Record<string, SchemaDefinition> {
    const schemas: Record<string, SchemaDefinition> = {
      Pagination: {
        type: 'object',
        properties: {
          total: { type: 'integer', description: 'Total number of items' },
          page: { type: 'integer', description: 'Current page number' },
          limit: { type: 'integer', description: 'Items per page' },
          pages: { type: 'integer', description: 'Total number of pages' },
        },
      },
    };

    const entityFiles = this.getEntityFiles();

    entityFiles.forEach((file) => {
      const sourceFile = this.program.getSourceFile(file);
      if (!sourceFile) return;

      const schema = this.generateEntitySchema(sourceFile);
      if (schema) {
        const entityName = path.basename(file, '.ts');
        schemas[entityName] = schema;
      }
    });

    return schemas;
  }
}

/**
 * Generate OpenAPI schemas from entity files
 */
export function generateSwaggerSchemas(): Record<string, SchemaDefinition> {
  const generator = new SwaggerSchemaGenerator(process.cwd());
  return generator.generateSchemas();
}
