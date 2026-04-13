import { NextRequest, NextResponse } from 'next/server';
import { MongoService } from '@/lib/mongodb';

type AppUser = {
  id: string;
  email: string;
  user_metadata?: {
    full_name?: string;
    isPremium?: boolean;
    is_premium?: boolean;
  };
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    const users = (await MongoService.jsonGet<AppUser[]>('users')) || [];
    const user = users.find((u) => u.id === userId);
    if (!user) {
      const fallbackUser = {
        id: userId,
        email: 'unknown@example.com',
        full_name: 'Event Attendee',
        isPremium: false,
      };

      return NextResponse.json({
        success: true,
        user: fallbackUser,
      });
    }

    const userInfo = {
      id: user.id,
      email: user.email ?? 'unknown@example.com',
      full_name:
        user.user_metadata?.full_name ??
        user.email?.split('@')[0] ??
        'Event Attendee',
      isPremium:
        user.user_metadata?.isPremium ??
        user.user_metadata?.is_premium ??
        false,
    };

    return NextResponse.json({
      success: true,
      user: userInfo,
    });

  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user' },
      { status: 500 }
    );
  }
}
