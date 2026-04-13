import { NextRequest, NextResponse } from 'next/server';
import { scryptSync, timingSafeEqual } from 'crypto';
import { MongoService } from '@/lib/mongodb';

type AppUser = {
  id: string;
  email: string;
  passwordHash: string;
  user_metadata?: {
    full_name?: string;
    isPremium?: boolean;
    is_premium?: boolean;
    plan?: string;
    created_at?: string;
    updated_at?: string;
  };
};

function makePasswordHash(password: string): string {
  return scryptSync(password, 'event-app-auth-salt', 64).toString('hex');
}

function passwordMatches(password: string, expectedHash: string): boolean {
  const supplied = Buffer.from(makePasswordHash(password), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (supplied.length !== expected.length) return false;
  return timingSafeEqual(supplied, expected);
}

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const users = (await MongoService.jsonGet<AppUser[]>('users')) || [];
    const user = users.find((u) => u.email === normalizedEmail);

    if (!user || !passwordMatches(String(password), user.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const metadata = {
      full_name: user.user_metadata?.full_name || user.email.split('@')[0],
      isPremium: Boolean(user.user_metadata?.isPremium ?? user.user_metadata?.is_premium ?? false),
      is_premium: Boolean(user.user_metadata?.is_premium ?? user.user_metadata?.isPremium ?? false),
      plan: user.user_metadata?.plan || 'Free',
      created_at: user.user_metadata?.created_at,
      updated_at: new Date().toISOString(),
    };

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        user_metadata: metadata,
      },
    });
  } catch (error) {
    console.error('Login failed:', error);
    return NextResponse.json({ error: 'Failed to log in.' }, { status: 500 });
  }
}
