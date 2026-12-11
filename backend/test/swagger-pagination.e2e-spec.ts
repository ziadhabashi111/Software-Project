import type { OpenAPIObject } from '@nestjs/swagger';
import { AdminModule } from '../src/admin/admin.module';
import { AuditModule } from '../src/audit/audit.module';
import { buildSwaggerDocument } from '../src/app.setup';
import { createTestApp, TestApp } from './helpers/app';

interface Parameter {
  name: string;
  in: string;
  schema?: { type?: string; allOf?: unknown[]; $ref?: string };
}

/**
 * GEN-05: `page` and `limit` were documented as objects (`allOf` an empty
 * `Object` schema), so Swagger UI refused to send any paginated request
 * ("Could not parse parameter value string as JSON Object").
 */
describe('Swagger pagination parameters (GEN-05)', () => {
  let ctx: TestApp;
  let doc: OpenAPIObject;

  beforeAll(async () => {
    ctx = await createTestApp({ extraModules: [AuditModule, AdminModule] });
    doc = buildSwaggerDocument(ctx.app);
  }, 180_000);

  afterAll(async () => {
    await ctx.close();
  });

  const queryParameters = (): { path: string; parameter: Parameter }[] =>
    Object.entries(doc.paths).flatMap(([path, item]) =>
      Object.values(item as Record<string, { parameters?: Parameter[] }>)
        .flatMap((operation) => operation?.parameters ?? [])
        .filter((parameter) => parameter.in === 'query')
        .map((parameter) => ({ path, parameter })),
    );

  it('documents page and limit as numbers', () => {
    const paging = queryParameters().filter(({ parameter }) =>
      ['page', 'limit'].includes(parameter.name),
    );
    expect(paging.length).toBeGreaterThan(0);
    for (const { path, parameter } of paging) {
      expect({
        path,
        name: parameter.name,
        type: parameter.schema?.type,
      }).toEqual({ path, name: parameter.name, type: 'number' });
      expect(parameter.schema?.allOf).toBeUndefined();
    }
  });

  it('documents no query parameter as a bare object', () => {
    const objects = queryParameters().filter(({ parameter }) =>
      JSON.stringify(parameter.schema ?? {}).includes('schemas/Object'),
    );
    expect(
      objects.map(({ path, parameter }) => `${path} ${parameter.name}`),
    ).toEqual([]);
  });
});
