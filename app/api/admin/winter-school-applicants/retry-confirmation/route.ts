import { hasAdminSession } from '@/lib/blog-auth';
import { getMongoDbDatabase } from '@/lib/mongodb';
import { sendWinterSchoolConfirmationEmail } from '@/lib/email';
import { createWinterSchoolRetryPostHandler } from '@/lib/winter-school-email-retry';

export const maxDuration = 300;

export const POST = createWinterSchoolRetryPostHandler({
  hasAdminSession,
  getDb: getMongoDbDatabase,
  sendEmail: sendWinterSchoolConfirmationEmail,
});
