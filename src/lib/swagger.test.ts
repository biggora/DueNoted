import { describe, it, expect, vi } from 'vitest';
import { getApiDocs } from './swagger';
import { createSwaggerSpec } from 'next-swagger-doc';
import { generateSwaggerSchemas } from './swagger-schema-generator';

vi.mock('next-swagger-doc', () => ({
  createSwaggerSpec: vi.fn(() => ({ openapi: '3.0.0' })),
}));

vi.mock('./swagger-schema-generator', () => ({
  generateSwaggerSchemas: vi.fn(() => ({ TestSchema: { type: 'object' } })),
}));

describe('swagger', () => {
  it('should call generateSwaggerSchemas and createSwaggerSpec', async () => {
    const docs = await getApiDocs();

    expect(generateSwaggerSchemas).toHaveBeenCalled();
    expect(createSwaggerSpec).toHaveBeenCalled();
    expect(docs).toEqual({ openapi: '3.0.0' });

    const callArgs = (createSwaggerSpec as ReturnType<typeof vi.fn>).mock.calls[0][0] as {
      definition: { components: { schemas: Record<string, unknown> } };
    };
    expect(callArgs.definition.components.schemas).toMatchObject({
      TestSchema: { type: 'object' },
      Subscription: {
        type: 'object',
        properties: expect.objectContaining({
          name: expect.objectContaining({ type: 'string' }),
          amount: expect.objectContaining({ type: 'number', nullable: true }),
          currency: expect.objectContaining({ type: 'string' }),
          billingCycle: expect.objectContaining({ type: 'string' }),
          startDate: expect.objectContaining({ type: 'string', format: 'date-time' }),
          nextBillingDate: expect.objectContaining({ type: 'string', format: 'date-time' }),
          isArchived: expect.objectContaining({ type: 'boolean' }),
          isActive: expect.objectContaining({ type: 'boolean' }),
        }),
      },
    });
  });

  it('should declare API key auth and accept either credential globally', async () => {
    await getApiDocs();

    const callArgs = (createSwaggerSpec as ReturnType<typeof vi.fn>).mock.calls.at(-1)?.[0] as {
      definition: {
        components: { securitySchemes: Record<string, unknown> };
        security: Array<Record<string, string[]>>;
      };
    };
    const { components, security } = callArgs.definition;

    expect(components.securitySchemes.ApiKeyAuth).toMatchObject({
      type: 'apiKey',
      in: 'header',
      name: 'x-api-key',
      description: expect.stringContaining('Settings'),
    });
    expect(components.securitySchemes.BearerAuth).toMatchObject({ type: 'http', scheme: 'bearer' });
    expect(security).toEqual([{ BearerAuth: [] }, { ApiKeyAuth: [] }]);
  });

  it('should mark session-only operations as Bearer-only and leave user routes inheriting global security', async () => {
    const actual = await vi.importActual<typeof import('next-swagger-doc')>('next-swagger-doc');
    const spec = (await actual.createSwaggerSpec({
      apiFolder: 'src/app/api',
      definition: { openapi: '3.0.0', info: { title: 't', version: '1' } },
    })) as {
      paths: Record<string, Record<string, { security?: unknown }>>;
    };

    const bearerOnly = [{ BearerAuth: [] }];
    expect(spec.paths['/api/admin/settings'].get.security).toEqual(bearerOnly);
    expect(spec.paths['/api/settings/api-keys'].post.security).toEqual(bearerOnly);
    expect(spec.paths['/api/users'].get.security).toEqual(bearerOnly);
    expect(spec.paths['/api/reminders'].get.security).toBeUndefined();
  });
});
