import { NextResponse } from 'next/server';
import { hasAdminSession } from '@/lib/blog-auth';
import { getMongoDbDatabase } from '@/lib/mongodb';
import type { IWinterSchoolRegistration } from '@/lib/schemas';

export const dynamic = 'force-dynamic';

const COLLECTION_NAME = 'winterSchoolRegistrations';

export async function GET() {
  try {
    if (!(await hasAdminSession())) {
      return NextResponse.json(
        { success: false, message: 'Admin authentication required.' },
        { status: 401 }
      );
    }

    const db = await getMongoDbDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, message: 'MongoDB not configured or unavailable.' },
        { status: 503 }
      );
    }

    const docs = await db
      .collection<IWinterSchoolRegistration>(COLLECTION_NAME)
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    const applicants = docs.map((doc) => {
      const legacyDoc = doc as IWinterSchoolRegistration & { name?: string };
      const fullName = doc.fullName || legacyDoc.name || '';
      return {
        _id: String(doc._id),
        schemaVersion: doc.schemaVersion ?? 1,
        name: fullName,
        fullName,
        email: doc.email || '',
        country: doc.country || '',
        institution: doc.institution || '',
        academicStatus: doc.academicStatus || '',
        academicStatusOther: doc.academicStatusOther || '',
        fieldOfStudy: doc.fieldOfStudy || '',
        quantumExperience: doc.quantumExperience || '',
        aiMlExperience: doc.aiMlExperience || '',
        tools: Array.isArray(doc.tools) ? doc.tools : [],
        toolsOther: doc.toolsOther || '',
        primaryInterest: doc.primaryInterest || '',
        whyInterested: doc.whyInterested || '',
        hopesToGain: doc.hopesToGain || '',
        winternshipInterest: doc.winternshipInterest || '',
        linkedinUrl: doc.linkedinUrl || '',
        githubUrl: doc.githubUrl || '',
        howDidYouHear: doc.howDidYouHear || '',
        howDidYouHearOther: doc.howDidYouHearOther || '',
        additionalComments: doc.additionalComments || '',
        createdAt:
          doc.createdAt instanceof Date
            ? doc.createdAt.toISOString()
            : doc.createdAt || null,
        lastEmailedAt:
          doc.lastEmailedAt instanceof Date
            ? doc.lastEmailedAt.toISOString()
            : doc.lastEmailedAt || null,
        emailStatus: doc.emailStatus === 'sent' ? ('sent' as const) : ('not_sent' as const),
      };
    });

    return NextResponse.json({
      success: true,
      data: applicants,
      total: applicants.length,
    });
  } catch (error: unknown) {
    console.error('[Admin WinterSchool GET] Error fetching applicants:', error);
    const message = error instanceof Error ? error.message : 'Failed to fetch Winter School applicants.';
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}
