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
    expect(callArgs.definition.components.schemas).toEqual({ TestSchema: { type: 'object' } });
  });
});
