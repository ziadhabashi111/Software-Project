import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { REFRESH_COOKIE } from './auth/auth.constants';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { originCheck } from './common/security/origin-check';
import {
  RateLimiter,
  RouteRateLimit,
  routeRateLimits,
} from './common/security/rate-limit';
import { securityHeaders } from './common/security/security-headers';
import { buildValidationException } from './common/validation/validation-errors';
import { corsOrigin } from './config/cors';
import { proxyCount } from './config/trust-proxy';

/**
 * Shared HTTP setup. Used by main.ts and by the e2e tests so tests run
 * against the same pipes, filters and prefix as production.
 */
export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService);
  const env = config.get<string>('NODE_ENV');
  const frontend = corsOrigin(config);

  const express = app as NestExpressApplication;
  express.disable('x-powered-by');
  // Behind a proxy (deployment), req.ip and Secure cookies need the real client.
  const proxies = proxyCount(config.get<string>('TRUST_PROXY'));
  if (proxies > 0) express.set('trust proxy', proxies);

  app.setGlobalPrefix('api');
  // First, so the 403 and 429 below carry the CORS headers too: without them
  // the browser hides the answer and the UI can only report a network error.
  app.enableCors({
    origin: frontend,
    credentials: true, // httpOnly auth cookies
  });
  app.use(securityHeaders({ production: env === 'production' }));
  app.use(originCheck(frontend));
  // The e2e suites log in hundreds of times from one address.
  if (env !== 'test') app.use(routeRateLimits(AUTH_AND_UPLOAD_LIMITS()));
  app.use(cookieParser());

  // Backend validation is mandatory: strip unknown fields and reject extras.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: buildValidationException,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
}

const MINUTE = 60_000;
const SESSION_COOKIE = new RegExp(`(?:^|;\\s*)${REFRESH_COOKIE}=`);

/** Per client IP and minute: bcrypt-heavy auth routes and disk-filling uploads. */
function AUTH_AND_UPLOAD_LIMITS(): RouteRateLimit[] {
  const uploads = new RateLimiter(20, MINUTE);
  return [
    {
      method: 'POST',
      path: /^\/api\/auth\/login$/,
      name: 'login',
      limiter: new RateLimiter(10, MINUTE),
    },
    {
      method: 'POST',
      path: /^\/api\/auth\/register$/,
      name: 'register',
      // Generous on purpose: someone testing every role in Swagger, or a class
      // sharing one address, signs up several accounts in a minute.
      limiter: new RateLimiter(20, MINUTE),
    },
    {
      method: 'POST',
      path: /^\/api\/auth\/refresh$/,
      name: 'refresh',
      limiter: new RateLimiter(30, MINUTE),
      // A guest's page load asks once for a session. Without the cookie that
      // is a plain 401, so it must not use up the budget of real sessions.
      counts: (req) => SESSION_COOKIE.test(req.headers.cookie ?? ''),
    },
    {
      method: 'PATCH',
      path: /^\/api\/auth\/change-password$/,
      name: 'change-password',
      limiter: new RateLimiter(5, MINUTE),
    },
    {
      // Sends an email each time, so it cannot be used to flood an inbox.
      method: 'POST',
      path: /^\/api\/auth\/forgot-password$/,
      name: 'forgot-password',
      limiter: new RateLimiter(10, MINUTE),
    },
    {
      // Takes a secret token, so guessing is limited.
      method: 'POST',
      path: /^\/api\/auth\/reset-password$/,
      name: 'reset-password',
      limiter: new RateLimiter(10, MINUTE),
    },
    {
      // Sends an email each time.
      method: 'POST',
      path: /^\/api\/auth\/resend-verification$/,
      name: 'resend-verification',
      limiter: new RateLimiter(5, MINUTE),
    },
    {
      // Takes a secret token, so guessing is limited.
      method: 'GET',
      path: /^\/api\/auth\/verify-email$/,
      name: 'verify-email',
      limiter: new RateLimiter(20, MINUTE),
    },
    {
      method: 'POST',
      path: /^\/api\/(uploads\/images|(posts|hotels|activities)\/[^/]+\/images)$/,
      name: 'uploads',
      limiter: uploads,
    },
  ];
}

/** The OpenAPI document of every controller (Milestone 1 is evaluated through it). */
export function buildSwaggerDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Travel Planning and Booking Platform API')
    .setDescription(
      'Milestone 1 backend. Reference requirement IDs (e.g. FLT-22, HTL-16, PAY-01) in each endpoint description.',
    )
    .setVersion('1.0')
    .addCookieAuth('access_token')
    .build();
  return SwaggerModule.createDocument(app, config);
}

export function setupSwagger(app: INestApplication): void {
  SwaggerModule.setup('api/docs', app, buildSwaggerDocument(app));
}
