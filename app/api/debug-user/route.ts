import { NextRequest, NextResponse } from 'next/server';
import { MongoService } from '@/lib/mongodb';

type AppUser = {
  id: string;
  email: string;
  user_metadata?: {
    isPremium?: boolean;
    is_premium?: boolean;
    [key: string]: unknown;
  };
};

export async function GET(_request: NextRequest) {
  try {
    const users = (await MongoService.jsonGet<AppUser[]>('users')) || [];
    if (!users.length) {
      return NextResponse.json(
        { error: 'No users found' },
        { status: 404 }
      );
    }

    const user = users[0];
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        user_metadata: user.user_metadata || {},
        isPremium_check: {
          isPremium: user.user_metadata?.isPremium,
          is_premium: user.user_metadata?.is_premium,
        }
      }
    });
  } catch (error) {
    console.error('Error in debug-user API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
