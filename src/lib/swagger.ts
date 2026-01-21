import { createSwaggerSpec } from 'next-swagger-doc';
import { generateSwaggerSchemas } from './swagger-schema-generator';
import { APP_NAME } from './constants';

export const getApiDocs = async () => {
  // Generate schemas automatically from entities
  const entitySchemas = generateSwaggerSchemas();

  return createSwaggerSpec({
    apiFolder: 'src/app/api',
    definition: {
      openapi: '3.0.0',
      info: {
        title: `${APP_NAME} API`,
        version: '1.0.0',
        description: `API documentation for ${APP_NAME} application`,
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
