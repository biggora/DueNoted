import { createSwaggerSpec } from 'next-swagger-doc';
import { generateSwaggerSchemas } from './swagger-schema-generator';

export const getApiDocs = async () => {
  // Generate schemas automatically from entities
  const entitySchemas = generateSwaggerSchemas();

  return createSwaggerSpec({
    apiFolder: 'src/app/api',
    definition: {
      openapi: '3.0.0',
      info: {
        title: 'NoteMe API',
        version: '1.0.0',
        description: 'API documentation for NoteMe application',
      },
      components: {
        securitySchemes: {
          BearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
        schemas: entitySchemas,
      },
      security: [
        {
          BearerAuth: [],
        },
      ],
    },
  });
};
