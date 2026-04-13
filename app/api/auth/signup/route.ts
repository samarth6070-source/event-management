import { NextRequest, NextResponse } from 'next/server';
import { randomUUID, scryptSync } from 'crypto';
import { MongoService } from '@/lib/mongodb';

type AppUser = {
  id: string;
  email: string;
  passwordHash: string;
  user_metadata: {
    full_name: string;
    isPremium: boolean;
    is_premium: boolean;
    plan: string;
    created_at: string;
    updated_at: string;
  };
};

function makePasswordHash(password: string): string {
  return scryptSync(password, 'event-app-auth-salt', 64).toString('hex');
}

export async function POST(request: NextRequest) {
  try {
    const { email, password, fullName } = await request.json();

    if (!email || !password || !fullName) {
      return NextResponse.json(
        { error: 'Name, email, and password are required.' },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const safeName = String(fullName).trim();

    if (!normalizedEmail.includes('@')) {
      return NextResponse.json({ error: 'Please provide a valid email.' }, { status: 400 });
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    const users = (await MongoService.jsonGet<AppUser[]>('users')) || [];
    const existing = users.find((u) => u.email === normalizedEmail);

    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    const now = new Date().toISOString();
    const newUser: AppUser = {
      id: randomUUID(),
      email: normalizedEmail,
      passwordHash: makePasswordHash(String(password)),
      user_metadata: {
        full_name: safeName,
        isPremium: false,
        is_premium: false,
        plan: 'Free',
        created_at: now,
        updated_at: now,
      },
    };

    await MongoService.jsonSet('users', '$', [...users, newUser]);

    return NextResponse.json({
      success: true,
      user: {
        id: newUser.id,
        email: newUser.email,
        user_metadata: newUser.user_metadata,
      },
    });
  } catch (error) {
    console.error('Signup failed:', error);
    return NextResponse.json({ error: 'Failed to create account.' }, { status: 500 });
  }
}
